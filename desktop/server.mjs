#!/usr/bin/env node
// lilith desktop: the chat as its own app window. A small local server (no npm packages) serves the UI in
// desktop/public and talks to Ollama, llama.cpp and Claude Code the same way the terminal app does.
//   node desktop/server.mjs          start it, then open http://127.0.0.1:7477
//   node desktop/server.mjs --open   start it and open it as an app window (Edge --app); it quits when the window closes
import http from 'node:http'
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync, statSync, createReadStream } from 'node:fs'
import { join, dirname, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import os from 'node:os'
import { randomBytes } from 'node:crypto'
import { TOOLS, TOOL_NAMES, runWebTool, webPrompt, detectEngine, engineName, configure as configureWeb, privateHost, UA } from './web.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = dirname(HERE) // the terminal app's folder: her.mjs, her.json, config.json, llama.json, lilith.ico
const PUB = join(HERE, 'public')
const DATA = join(HERE, 'data')
const CHATS = join(DATA, 'chats'), IMAGES = join(DATA, 'images')
for (const d of [DATA, CHATS, IMAGES]) mkdirSync(d, { recursive: true })
const PORT = +(process.env.LILITH_PORT || 7477)
const HOST = '127.0.0.1'
const ORIGIN = `http://${HOST}:${PORT}`
const OPEN = process.argv.includes('--open')

// ---------------------------------------------------------------- settings
const readJson = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return d } }
const term = readJson(join(ROOT, 'config.json'), {}) // the terminal app's settings: first-run defaults
const SET_FILE = join(DATA, 'settings.json')
const settings = {
  model: term.chatModel || (term.model && !term.model.startsWith('claude:') ? term.model : '') || '',
  web: term.web === 'always' ? 'auto' : term.web === false ? 'off' : 'auto', // off | auto | always
  think: null, showThinking: false, sass: term.sass ?? true, system: '', ctx: term.ctx || 16384, temperature: null,
  study: { topic: term.study || '', style: 'tutor' }, pomodoro: { work: 25, rest: 5 },
  ...readJson(SET_FILE, {}),
}
const saveSettings = () => writeFileSync(SET_FILE, JSON.stringify(settings, null, 2))
configureWeb({ searxng: term.searxng || '', ctx: settings.ctx })

// ---------------------------------------------------------------- models
function ollamaBase() {
  let h = process.env.OLLAMA_HOST || '127.0.0.1:11434'
  if (!/^https?:\/\//.test(h)) h = 'http://' + h
  const u = new URL(h)
  if (u.hostname === '0.0.0.0') u.hostname = '127.0.0.1'
  if (!u.port) u.port = '11434'
  return u.origin
}
const OLLAMA = ollamaBase()
async function api(path, body, signal) {
  const res = await fetch(OLLAMA + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal } : { signal })
  if (!res.ok) throw new Error(await errorText(res))
  return res.json()
}
async function errorText(res) {
  const txt = await res.text().catch(() => '')
  try { const j = JSON.parse(txt); return typeof j.error === 'string' ? j.error : j.error?.message || txt } catch { return txt || `HTTP ${res.status}` }
}
const isClaude = n => typeof n === 'string' && n.startsWith('claude:')
const isLlama = n => typeof n === 'string' && n.startsWith('llama:')
const CLAUDE_BIN = (() => { const p = join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'claude.exe' : 'claude'); return existsSync(p) ? p : 'claude' })()
const LLAMA = { server: '', port: 8091, args: [], models: [], ...(term.llama || {}), ...readJson(join(ROOT, 'llama.json'), {}) }
const LLAMA_URL = `http://127.0.0.1:${LLAMA.port}`
const caps = new Map()
async function modelCaps(name) {
  if (isClaude(name)) return ['completion', 'tools', 'vision', 'thinking']
  if (isLlama(name)) return ['completion', 'tools', 'thinking']
  if (!caps.has(name)) { try { caps.set(name, (await api('/api/show', { model: name })).capabilities || []) } catch { return [] } }
  return caps.get(name)
}
let ollamaUp = false, ollamaLaunched = false
async function listModels() {
  const out = []
  try {
    const tags = await api('/api/tags')
    ollamaUp = true
    const ms = (tags.models || []).sort((a, b) => a.name.localeCompare(b.name))
    const cs = await Promise.all(ms.map(m => modelCaps(m.name)))
    ms.forEach((m, i) => out.push({ name: m.name, kind: 'ollama', params: m.details?.parameter_size || '', quant: m.details?.quantization_level || '', family: m.details?.family || '', size: m.size, caps: cs[i] }))
  } catch { ollamaUp = false; startOllama() }
  for (const m of LLAMA.models || []) if (m?.name && m.path) out.push({ name: `llama:${m.name}`, kind: 'llama', params: m.params || '', quant: m.quant || 'gguf', caps: ['completion', 'tools', 'thinking'] })
  for (const m of ['opus', 'sonnet', 'haiku']) out.push({ name: `claude:${m}`, kind: 'claude', params: 'cloud', quant: 'claude code', caps: ['completion', 'tools', 'vision', 'thinking'] })
  return out
}
function startOllama() {
  if (ollamaLaunched || !/^(127\.0\.0\.1|localhost)$/.test(new URL(OLLAMA).hostname)) return
  ollamaLaunched = true
  const dir = join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama')
  for (const [cmd, args] of [[join(dir, 'ollama app.exe'), []], [join(dir, 'ollama.exe'), ['serve']], ['ollama', ['serve']]]) {
    if (cmd.includes(dir) && !existsSync(cmd)) continue
    try { const c = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true }); c.on('error', () => {}); c.unref(); return } catch {}
  }
}

// llama-server for GGUF models Ollama can't load (same config as the terminal app's llama.json)
let llamaProc = null
function stopLlama() { if (llamaProc) { try { llamaProc.child.kill() } catch {} llamaProc = null } }
process.on('exit', stopLlama)
async function ensureLlama(name, signal) {
  const m = (LLAMA.models || []).find(x => `llama:${x.name}` === name)
  if (!m) throw new Error(`${name} isn't in llama.json`)
  const ctx = settings.ctx || 8192
  if (!(llamaProc && llamaProc.name === name && llamaProc.ctx === ctx && llamaProc.child.exitCode === null)) {
    stopLlama()
    if (!LLAMA.server || !existsSync(LLAMA.server)) throw new Error(`llama-server not found at ${LLAMA.server || '(llama.json "server" is empty)'}`)
    try { for (const p of (await api('/api/ps')).models || []) await api('/api/generate', { model: p.name, keep_alive: 0 }).catch(() => {}) } catch {}
    const args = ['-m', m.path, '--host', '127.0.0.1', '--port', String(LLAMA.port), '-c', String(ctx), '-ngl', '99', '--jinja', ...(LLAMA.args || []), ...(m.args || [])]
    const child = spawn(LLAMA.server, args, { cwd: dirname(LLAMA.server), stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true })
    let tail = ''
    child.stderr.on('data', d => { tail = (tail + d).slice(-2000) })
    child.on('error', e => { tail += '\n' + e.message })
    llamaProc = { child, name, ctx, ready: false, tail: () => tail }
  }
  const p = llamaProc
  if (p.ready) return
  for (let i = 0; i < 600; i++) {
    if (signal?.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' })
    if (p.child.exitCode !== null) { llamaProc = null; throw new Error(`llama-server quit while loading: ${p.tail().trim().split('\n').slice(-2).join(' · ')}`) }
    try { if ((await fetch(LLAMA_URL + '/health', { signal: AbortSignal.timeout(1000) })).ok) { p.ready = true; return } } catch {}
    await new Promise(r => setTimeout(r, 500))
  }
  throw new Error(`llama-server didn't come up on ${LLAMA_URL}`)
}

// ---------------------------------------------------------------- prompts
const HER_PERSONA = "Your name is Lilith. Answer as Lilith, the mascot of this chat app: an edgy, sassy, funny goth girl with a foul mouth. Be blunt, teasing and sarcastic, and swear casually. Keep the attitude short and still give a correct, complete, genuinely useful answer: the help comes first. Roast the user's choices, never who they are."
const STYLES = {
  tutor: t => `The user is studying ${t}. Act as their tutor: teach one idea at a time, in small steps, with a concrete example for each. Don't just hand over answers to practice problems: give a hint and let them try first. When they get something wrong, say so plainly, explain why, and let them try again. End most replies with one short question that checks they understood. Keep explanations accurate; if you aren't sure of something, say so.`,
  socratic: t => `The user is studying ${t}. Teach Socratically: don't lecture or give answers outright. Ask one guiding question at a time that leads them to work it out themselves, building on what they say. If they're stuck after two tries, give a small hint. Confirm clearly when they get it right, and sum up what they figured out.`,
  eli5: t => `The user is studying ${t} and wants it as simple as possible. Explain like they're 12: everyday words, one vivid analogy per idea, no jargon until the idea is clear (then name it). Short paragraphs. Check they followed before going deeper.`,
  cram: t => `The user has an exam on ${t} soon. Be an exam coach: concise, high-yield points only, the definitions and formulas that get tested, common traps and mistakes, and a mnemonic where one helps. Use bullets and bold key terms. When they ask about a topic, finish with one exam-style practice question.`,
  feynman: t => `The user is studying ${t} with the Feynman technique. Ask them to explain a concept in their own words as if teaching it. Then point out exactly what was wrong, vague or missing, and what was good. Ask them to try again on the weak parts. Only give a full explanation if they ask for it.`,
}
const studyPrompt = s => s?.topic ? (STYLES[s.style] || STYLES.tutor)(s.topic) : ''
const VISUAL_PROMPT = `How to show pictures while you explain (the app renders these, so use them when a picture helps):
- The user's images are labelled img1, img2, … with their size, e.g. [img1: 1280×720]. To show a cut-out of part of one, write on its own line:
  [[snip img1 x1,y1,x2,y2 | short caption]]
  The numbers are a box on a 0–1000 scale of that image's width and height (0,0 is the top-left corner, 1000,1000 the bottom-right). Leave a little margin around what you mean.
- To circle a region on the whole image instead: [[mark img1 x1,y1,x2,y2 | short caption]]
- Point at the exact part you are talking about as you go (one step of a worked solution, a label on a diagram, a line of code, a question on a worksheet) instead of describing where it is.
- For a picture from the internet: [[pic search words | short caption]] shows the top image result for those words, e.g. [[pic labelled diagram of the human heart | the heart's four chambers]]. If image_search gave you a picture, use its URL instead: [[pic https://… | caption]] shows it, and [[snip https://… x1,y1,x2,y2 | caption]] or [[mark https://… x1,y1,x2,y2 | caption]] point at part of it, the same as with the user's images. Use pictures for diagrams, maps, anatomy, charts, structures and the like, and whenever the user asks for one. Don't overdo it: one or two pictures where they really help. Never make up an image URL: use [[pic …]], or an image URL that an image_search result actually gave you.
- Math: write it in LaTeX between $…$ inline or $$…$$ on its own line.`

// ---------------------------------------------------------------- helpers
const imgPath = id => { if (!/^[\w-]+\.(png|jpe?g|webp|gif)$/i.test(id)) throw new Error('bad image id'); return join(IMAGES, id) }
const newId = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14) + '-' + randomBytes(3).toString('hex')
const oneLine = s => String(s ?? '').replace(/\s+/g, ' ').trim()
const kfmt = n => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n))
function loopCut(text) { // small models sometimes repeat a block forever: how much to cut so only one copy stays
  const s = text.slice(-2400)
  for (let p = 1; p <= 800; p++) {
    const need = Math.max(3 * p, Math.min(160, 10 * p))
    if (need > s.length) break
    if (s.slice(-need, -p) !== s.slice(-need + p)) continue
    const unit = s.slice(-p)
    if (!/\p{L}/u.test(unit)) continue
    let n = need
    while (n + p <= s.length && s.slice(-n - p, -n) === unit) n += p
    return n - p
  }
  return 0
}
function textToolCalls(text) { // tool calls some models print as text instead of making them
  const calls = []
  const clean = text.replace(/<tool_call>([\s\S]*?)(?:<\/tool_call>|$)/g, (all, body) => {
    const fx = body.match(/<function=([\w.-]+)>([\s\S]*?)(?:<\/function>|$)/)
    if (fx && TOOL_NAMES.has(fx[1])) {
      const args = {}
      for (const m of fx[2].matchAll(/<parameter=([\w.-]+)>\s*([\s\S]*?)\s*(?:<\/parameter>|(?=<parameter=)|$)/g)) args[m[1]] = m[2]
      calls.push({ function: { name: fx[1], arguments: args } }); return ''
    }
    try {
      const j = JSON.parse(body.trim())
      const name = j.name || j.function?.name, args = j.arguments ?? j.parameters ?? {}
      if (TOOL_NAMES.has(name)) { calls.push({ function: { name, arguments: typeof args === 'string' ? JSON.parse(args) : args } }); return '' }
    } catch {}
    return all
  })
  return { calls, clean: clean.replace(/\n{3,}/g, '\n\n').trimEnd() }
}
function toOpenAI(convo) {
  const out = [], ids = []
  let n = 0
  for (const m of convo) {
    if (m.role === 'tool') { out.push({ role: 'tool', tool_call_id: ids.shift() || `call_${n++}`, content: m.content }); continue }
    const o = { role: m.role, content: m.content ?? '' }
    if (m.tool_calls?.length) {
      ids.length = 0
      o.tool_calls = m.tool_calls.map(tc => { const id = `call_${n++}`; ids.push(id); const a = tc.function?.arguments; return { id, type: 'function', function: { name: tc.function?.name, arguments: typeof a === 'string' ? a : JSON.stringify(a || {}) } } })
    }
    out.push(o)
  }
  return out
}
const imgLabel = im => `[${im.label}: ${im.w}×${im.h}${im.note ? `, ${im.note}` : ''}]`
const fileBlock = f => `\n\n--- file: ${f.name}${f.cut ? ' (cut short to fit)' : ''} ---\n${f.text}\n--- end of ${f.name} ---`

// the chat as Ollama gets it: text, attached files inline, images as base64 (vision models only)
function buildConvo(messages, vision) {
  const out = []
  for (const m of messages) {
    if (m.role === 'user') {
      const imgs = m.images || []
      let content = (imgs.length ? imgs.map(imgLabel).join(' ') + '\n' : '') + (m.content || '')
      for (const f of m.files || []) content += fileBlock(f)
      const um = { role: 'user', content }
      if (vision && imgs.length) um.images = imgs.map(im => { try { return readFileSync(imgPath(im.id)).toString('base64') } catch { return null } }).filter(Boolean)
      out.push(um)
    } else if (m.role === 'assistant' && !m.error && m.content) {
      for (const tm of m.trail || []) out.push(tm.role === 'tool' ? { ...tm, content: String(tm.content).slice(0, 1500) } : tm)
      out.push({ role: 'assistant', content: m.content })
    }
  }
  return out
}

// ---------------------------------------------------------------- chat: one streamed reply
// emit(event, data) sends server-sent events to the window: think, delta, step, stats, claude, done, error
async function chatOllama({ model, messages, signal, emit, system, web, question }) {
  const c = await modelCaps(model)
  const vision = c.includes('vision')
  let tools = web !== 'off' && c.includes('tools')
  if (!vision && messages.some(m => m.images?.length)) emit('note', { text: `${model} can't see images, so they were left out. Pick a vision model (gemma, qwen-vl, llava) or Claude.` })
  const convo = [...(system ? [{ role: 'system', content: system }] : []), ...buildConvo(messages, vision)]
  const trail = []
  const steps = []
  const exec = async (calls, content = '') => {
    const am = { role: 'assistant', content, tool_calls: calls }, results = []
    for (const tc of calls) {
      const step = { name: tc.function?.name, arg: '', status: 'running', info: '' }
      steps.push(step); emit('step', { i: steps.length - 1, step })
      results.push({ role: 'tool', content: await runWebTool(tc, step, AbortSignal.any([signal, AbortSignal.timeout(25000)]), question), tool_name: step.name })
      emit('step', { i: steps.length - 1, step })
    }
    if (tools) { convo.push(am, ...results); trail.push(am, ...results) }
    else { const last = convo.findLast(m => m.role === 'user'); if (last) last.content += '\n\n---\nWeb results fetched for this question:\n\n' + results.map(r => r.content).join('\n\n---\n\n') }
  }
  // looked up up front so it happens whatever the model decides: web = always, and links in the message
  if (web !== 'off') {
    const pre = []
    if (web === 'always' && question) pre.push({ function: { name: 'web_search', arguments: { query: question.slice(0, 300) } } })
    for (const url of [...new Set(question.match(/\bhttps?:\/\/[^\s<>"'`)\]]+/g) || [])].slice(0, 3)) pre.push({ function: { name: 'fetch_url', arguments: { url: url.replace(/[.,;:!?]+$/, '') } } })
    if (pre.length) await exec(pre)
  }
  let answer = '', stats = null
  for (let round = 0; ; round++) {
    let r
    try { r = await streamRound({ model, convo, tools: tools && round < 8, signal, emit, think: c.includes('thinking') ? settings.think : null }) }
    catch (e) { if (tools && /does not support tools/i.test(e.message)) { caps.set(model, c.filter(x => x !== 'tools')); tools = false; round--; continue } throw e }
    if (r.stats) stats = { eval_count: (stats?.eval_count || 0) + (r.stats.eval_count || 0), eval_duration: (stats?.eval_duration || 0) + (r.stats.eval_duration || 0), prompt_eval_count: r.stats.prompt_eval_count }
    answer = r.content
    if (r.looped) { emit('note', { text: `${model} got stuck repeating itself, so i cut it off.` }); break }
    if (!r.toolCalls.length || round >= 8) break
    await exec(r.toolCalls, r.content)
  }
  return { answer, trail, stats }
}
async function streamRound({ model, convo, tools, signal, emit, think }) {
  const llama = isLlama(model)
  let url, body
  if (llama) {
    await ensureLlama(model, signal)
    url = LLAMA_URL + '/v1/chat/completions'
    body = { messages: toOpenAI(convo.map(({ images, ...m }) => m)), stream: true }
    if (tools) body.tools = TOOLS
    if (think !== null && think !== undefined) body.chat_template_kwargs = { enable_thinking: !!think }
    if (settings.temperature != null) body.temperature = settings.temperature
  } else {
    url = OLLAMA + '/api/chat'
    body = { model, messages: convo, stream: true, options: { num_ctx: settings.ctx || 16384 } }
    if (tools) body.tools = TOOLS
    if (think !== null && think !== undefined) body.think = think
    if (settings.temperature != null) body.options.temperature = settings.temperature
  }
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
  if (!res.ok) throw new Error(await errorText(res))
  const reader = res.body.getReader(), dec = new TextDecoder()
  let buf = '', content = '', looped = false, stats = null, chunks = 0
  const toolCalls = [], llamaCalls = []
  const parse = line => {
    if (!llama) return JSON.parse(line)
    if (!line.startsWith('data:')) return null
    const data = line.slice(5).trim()
    if (data === '[DONE]') return null
    const c = JSON.parse(data)
    if (c.error) return { error: c.error.message || JSON.stringify(c.error) }
    const ch = c.choices?.[0] || {}, d = ch.delta || {}
    for (const tc of d.tool_calls || []) {
      const slot = llamaCalls[tc.index ?? llamaCalls.length] ||= { name: '', args: '' }
      if (tc.function?.name) slot.name += tc.function.name
      if (tc.function?.arguments) slot.args += tc.function.arguments
    }
    const j = { message: { thinking: d.reasoning_content || '', content: d.content || '' } }
    if (c.timings) Object.assign(j, { done: true, eval_count: c.timings.predicted_n, eval_duration: c.timings.predicted_ms * 1e6, prompt_eval_count: (c.timings.prompt_n || 0) + (c.timings.cache_n || 0) })
    return j
  }
  while (!looped) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let nl
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1)
      if (!line) continue
      const j = parse(line)
      if (!j) continue
      if (j.error) throw new Error(j.error)
      const m = j.message || {}
      if (m.thinking) emit('think', { text: m.thinking })
      if (m.content) {
        content += m.content; chunks++
        emit('delta', { text: m.content })
        if (chunks % 6 === 0) {
          const cut = loopCut(content)
          if (cut) { content = content.slice(0, -cut); emit('trim', { n: cut }); looped = true; reader.cancel().catch(() => {}); break }
        }
      }
      if (m.tool_calls?.length) toolCalls.push(...m.tool_calls)
      if (j.done) stats = j
    }
  }
  for (const c of llamaCalls) {
    if (!c?.name) continue
    let args = {}
    try { args = c.args ? JSON.parse(c.args) : {} } catch { args = { query: c.args } }
    toolCalls.push({ function: { name: c.name, arguments: args } })
  }
  if (tools && !toolCalls.length && content.includes('<tool_call>')) {
    const { calls, clean } = textToolCalls(content)
    if (calls.length) { emit('replace', { text: clean, from: content.length }); content = clean; toolCalls.push(...calls) }
  }
  return { content, toolCalls, stats, looped }
}

// Claude through Claude Code (`claude -p`) on your own login. It runs in desktop/data with read-only tools
// plus web search, so it can open the images you attach but can't touch your files.
const CLAUDE_TOOLS = 'Read,Glob,Grep,WebSearch,WebFetch'
function claudeStep(tool, input = {}) {
  if (tool === 'WebSearch') return { name: 'web_search', arg: input.query || '' }
  if (tool === 'WebFetch') return { name: 'fetch_url', arg: input.url || '' }
  if (tool === 'Read') return { name: 'read', arg: basename(input.file_path || '') }
  return { name: tool.toLowerCase(), arg: oneLine(input.pattern ?? input.path ?? input.description ?? '').slice(0, 120) }
}
function claudePrompt(messages, sid) {
  const last = messages.at(-1) || {}
  let prompt = last.content || ''
  for (const im of last.images || []) prompt += `\n\n${imgLabel(im)} attached image, read it: ${imgPath(im.id)}`
  for (const f of last.files || []) prompt += fileBlock(f)
  if (!sid) {
    const earlier = messages.slice(0, -1).filter(m => (m.role === 'user' || m.role === 'assistant') && m.content && !m.error)
    if (earlier.length) prompt = 'Earlier in this conversation (with another model):\n\n' + earlier.map(m => {
      const imgs = (m.images || []).map(im => `${imgLabel(im)} ${imgPath(im.id)}`).join('\n')
      return `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}${imgs ? '\n' + imgs : ''}`
    }).join('\n\n') + '\n\n---\n\n' + prompt
  }
  return prompt
}
function chatClaude({ model, messages, signal, emit, system, sid }) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', model.slice(7), '--output-format', 'stream-json', '--verbose', '--include-partial-messages',
      '--permission-mode', 'default', '--allowedTools', CLAUDE_TOOLS]
    if (system) args.push('--append-system-prompt', system)
    if (sid) args.push('--resume', sid)
    const child = spawn(CLAUDE_BIN, args, { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], cwd: DATA })
    const onAbort = () => { try { child.kill() } catch {} }
    signal.addEventListener('abort', onAbort, { once: true })
    let buf = '', err = '', result = null, answer = '', newSid = sid, ctx = 0
    const byId = new Map(), steps = []
    const line = raw => {
      let j
      try { j = JSON.parse(raw) } catch { return }
      if (j.type === 'system' && j.subtype === 'init' && j.session_id) newSid = j.session_id
      if (j.type === 'assistant' && !j.parent_tool_use_id && j.message?.usage) {
        const u = j.message.usage
        ctx = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0)
      }
      if (j.type === 'stream_event') {
        const ev = j.event || {}
        if (ev.type === 'content_block_start' && ev.content_block?.type === 'text' && answer && !answer.endsWith('\n\n')) { answer += '\n\n'; emit('delta', { text: '\n\n' }) }
        if (ev.type === 'content_block_delta') {
          const d = ev.delta || {}
          if (d.type === 'thinking_delta' && d.thinking) emit('think', { text: d.thinking })
          if (d.type === 'text_delta' && d.text) { answer += d.text; emit('delta', { text: d.text }) }
        }
      } else if (j.type === 'assistant') {
        for (const c of j.message?.content || []) {
          if (c.type !== 'tool_use' || byId.has(c.id)) continue
          const step = { ...claudeStep(c.name, c.input), status: 'running', info: '' }
          byId.set(c.id, steps.length); steps.push(step)
          emit('step', { i: steps.length - 1, step })
        }
      } else if (j.type === 'user') {
        for (const c of Array.isArray(j.message?.content) ? j.message.content : []) {
          if (c.type !== 'tool_result' || !byId.has(c.tool_use_id)) continue
          const i = byId.get(c.tool_use_id), step = steps[i]
          step.status = c.is_error ? 'error' : 'done'
          const text = Array.isArray(c.content) ? c.content.map(x => x.text || '').join(' ') : String(c.content ?? '')
          step.info = c.is_error ? oneLine(text).slice(0, 80) : text ? `${kfmt(text.length)} chars` : ''
          emit('step', { i, step })
        }
      } else if (j.type === 'result') result = j
    }
    child.stdout.on('data', d => { buf += d; let nl; while ((nl = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1); if (l) line(l) } })
    child.stderr.on('data', d => { err += d })
    child.on('error', e => reject(new Error(`couldn't start claude (${CLAUDE_BIN}): ${e.message}`)))
    child.on('close', code => {
      signal.removeEventListener('abort', onAbort)
      if (buf.trim()) line(buf.trim())
      if (signal.aborted) return reject(Object.assign(new Error('stopped'), { name: 'AbortError' }))
      if (!result) return reject(new Error(oneLine(err).slice(0, 300) || `claude exited with code ${code}`))
      if (result.is_error) return reject(new Error(String(result.result || result.subtype || 'claude failed').slice(0, 300)))
      if (!answer.trim() && result.result) { answer = String(result.result); emit('delta', { text: answer }) }
      const u = result.usage || {}
      const window = Object.values(result.modelUsage || {}).sort((a, b) => (b.contextWindow || 0) - (a.contextWindow || 0))[0]?.contextWindow || null
      emit('claude', { sid: newSid, ctx, window, cost: result.total_cost_usd || 0 })
      resolve({ answer, stats: { eval_count: u.output_tokens || 0, eval_duration: (result.duration_api_ms || result.duration_ms || 1) * 1e6, prompt_eval_count: ctx } })
    })
    child.stdin.end(claudePrompt(messages, sid))
  })
}

function systemFor(body, hasImages) {
  return [settings.sass ? HER_PERSONA : '', studyPrompt(body.study ?? settings.study), VISUAL_PROMPT,
    body.web !== 'off' && !isClaude(body.model) ? webPrompt() : '', body.extraSystem || '', settings.system].filter(Boolean).join('\n\n')
}

async function handleChat(req, res, body) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
  const ctrl = new AbortController()
  res.on('close', () => ctrl.abort())
  const emit = (event, data) => { if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`) }
  const { model, messages = [] } = body
  const web = body.web || settings.web
  const question = messages.findLast(m => m.role === 'user')?.content || ''
  const system = systemFor({ ...body, web })
  const start = Date.now()
  try {
    if (!model) throw new Error('no model selected')
    const r = isClaude(model)
      ? await chatClaude({ model, messages, signal: ctrl.signal, emit, system, sid: body.claudeSid || null })
      : await chatOllama({ model, messages, signal: ctrl.signal, emit, system, web, question })
    emit('done', { trail: r.trail || [], stats: r.stats, ms: Date.now() - start })
  } catch (e) {
    if (ctrl.signal.aborted) return
    let msg = String(e.message || e)
    if (/fetch failed|ECONNREFUSED/.test(msg)) msg = isLlama(model) ? `can't reach llama-server at ${LLAMA_URL}` : `can't reach ollama at ${OLLAMA}. Is it running?`
    if (/does not support thinking/.test(msg)) msg += ' (set Thinking to auto in settings)'
    emit('error', { text: msg })
  } finally { res.end() }
}

// ---------------------------------------------------------------- study tasks: flashcards, quiz, notes (one non-streamed answer)
const TASKS = {
  flashcards: ({ about, count }) => ({
    prompt: `Make ${count} flashcards on ${about}. Cover the most important facts, definitions and ideas; one idea per card; keep answers short (under 25 words). Reply with JSON only: {"title": "short deck name", "cards": [{"q": "question or term", "a": "answer"}]}`,
    schema: { type: 'object', properties: { title: { type: 'string' }, cards: { type: 'array', items: { type: 'object', properties: { q: { type: 'string' }, a: { type: 'string' } }, required: ['q', 'a'] } } }, required: ['title', 'cards'] },
  }),
  quiz: ({ about, count }) => ({
    prompt: `Write a ${count}-question multiple-choice quiz on ${about}. Mix easy and harder questions that test understanding, not just recall. Each question has 4 options, exactly one correct; wrong options should be plausible. Reply with JSON only: {"title": "short quiz name", "questions": [{"q": "question", "options": ["A", "B", "C", "D"], "answer": 0, "why": "one or two sentences on why that's right"}]} where answer is the index (0-3) of the correct option.`,
    schema: { type: 'object', properties: { title: { type: 'string' }, questions: { type: 'array', items: { type: 'object', properties: { q: { type: 'string' }, options: { type: 'array', items: { type: 'string' } }, answer: { type: 'integer' }, why: { type: 'string' } }, required: ['q', 'options', 'answer', 'why'] } } }, required: ['title', 'questions'] },
  }),
  notes: ({ about }) => ({
    prompt: `Turn ${about} into concise study notes in markdown: a heading per topic, the key ideas as short bullets, important terms in bold with one-line definitions, formulas in LaTeX ($…$), and a short "Remember" list at the end. Reply with JSON only: {"title": "short title", "markdown": "the notes"}`,
    schema: { type: 'object', properties: { title: { type: 'string' }, markdown: { type: 'string' } }, required: ['title', 'markdown'] },
  }),
  // a tree three levels deep under the central topic (fixed depth: Ollama's JSON schemas don't do recursion)
  mindmap: ({ about }) => ({
    prompt: `Make a mind map of ${about}. The root is the central topic; give it 3-7 main branches, each with 2-5 sub-ideas, and add a third level only where it really helps. Labels are short (1-5 words). Give each node a one-sentence "note" explaining it. Reply with JSON only: {"title": "short title", "root": {"label": "central topic", "note": "…", "children": [{"label": "…", "note": "…", "children": [{"label": "…", "note": "…", "children": [{"label": "…", "note": "…"}]}]}]}}`,
    schema: (() => {
      const node = kids => ({ type: 'object', properties: { label: { type: 'string' }, note: { type: 'string' }, ...(kids ? { children: { type: 'array', items: kids } } : {}) }, required: ['label', 'note'] })
      return { type: 'object', properties: { title: { type: 'string' }, root: node(node(node(node(null)))) }, required: ['title', 'root'] }
    })(),
  }),
  recap: ({ about }) => ({
    prompt: `The student just finished a study session; ${about === 'the study material below' ? 'the material below is the session' : `the topic was ${about}`}. Write a short session recap in markdown, speaking to them directly: "## What you covered" (bullets), "## What you nailed", "## What to review" (the shaky spots, specific), and "## Next time" (2-3 concrete next steps). Be honest and specific, no filler. Reply with JSON only: {"title": "short session title", "markdown": "the recap"}`,
    schema: { type: 'object', properties: { title: { type: 'string' }, markdown: { type: 'string' } }, required: ['title', 'markdown'] },
  }),
  glossary: ({ about, count }) => ({
    prompt: `List up to ${count} key terms from ${about}, each with a one-sentence plain-English definition. Reply with JSON only: {"title": "short title", "terms": [{"term": "…", "def": "…"}]}`,
    schema: { type: 'object', properties: { title: { type: 'string' }, terms: { type: 'array', items: { type: 'object', properties: { term: { type: 'string' }, def: { type: 'string' } }, required: ['term', 'def'] } } }, required: ['title', 'terms'] },
  }),
}
function parseJsonLoose(text) {
  const s = String(text).replace(/^[\s\S]*?```(?:json)?\s*/, m => m.includes('```') ? '' : m).replace(/```[\s\S]*$/, '')
  for (const src of [text, s]) {
    const a = src.search(/[{[]/), b = Math.max(src.lastIndexOf('}'), src.lastIndexOf(']'))
    if (a >= 0 && b > a) { try { return JSON.parse(src.slice(a, b + 1)) } catch {} }
  }
  throw new Error("the model didn't return valid JSON. Try again, or a bigger model.")
}
async function runTask(body, signal) {
  const t = TASKS[body.task]
  if (!t) throw new Error('unknown task')
  const about = body.topic ? `"${body.topic}"` : 'the study material below'
  const { prompt, schema } = t({ about, count: Math.max(3, Math.min(30, +body.count || 10)) })
  const material = body.source ? `\n\nStudy material:\n"""\n${String(body.source).slice(0, Math.max(8000, (settings.ctx || 16384) * 2.5))}\n"""` : ''
  const full = prompt + material
  const model = body.model || settings.model
  if (isClaude(model)) {
    const text = await new Promise((resolve, reject) => {
      const child = spawn(CLAUDE_BIN, ['-p', '--model', model.slice(7), '--output-format', 'json', '--permission-mode', 'default', '--allowedTools', 'WebSearch'], { windowsHide: true, cwd: DATA })
      let out = '', err = ''
      signal.addEventListener('abort', () => { try { child.kill() } catch {} }, { once: true })
      child.stdout.on('data', d => { out += d }); child.stderr.on('data', d => { err += d })
      child.on('error', reject)
      child.on('close', () => { try { const j = JSON.parse(out); j.is_error ? reject(new Error(String(j.result))) : resolve(j.result) } catch { reject(new Error(oneLine(err || out).slice(0, 300) || 'claude failed')) } })
      child.stdin.end(full)
    })
    return parseJsonLoose(text)
  }
  if (isLlama(model)) {
    await ensureLlama(model, signal)
    const res = await fetch(LLAMA_URL + '/v1/chat/completions', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: full }], chat_template_kwargs: { enable_thinking: false } }) })
    if (!res.ok) throw new Error(await errorText(res))
    return parseJsonLoose((await res.json()).choices?.[0]?.message?.content || '')
  }
  const c = await modelCaps(model)
  // quizzes need the right answer marked right: let thinking models work the questions out first
  const j = await api('/api/chat', { model, messages: [{ role: 'user', content: full }], stream: false, format: schema, options: { num_ctx: settings.ctx || 16384, temperature: 0.4 }, ...(c.includes('thinking') ? { think: body.task === 'quiz' } : {}) }, signal)
  return parseJsonLoose(j.message?.content || '')
}

// ---------------------------------------------------------------- screen snip
// opens Windows' snipping overlay (Win+Shift+S) and waits for the picture to land on the clipboard
const SNIP_PS = `
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type -Namespace W -Name U -MemberDefinition '[DllImport("user32.dll")] public static extern uint GetClipboardSequenceNumber();'
$out = $args[0]
$s = [W.U]::GetClipboardSequenceNumber()
Start-Process 'ms-screenclip:'
$end = (Get-Date).AddSeconds(90)
while ((Get-Date) -lt $end) {
  Start-Sleep -Milliseconds 200
  if ([W.U]::GetClipboardSequenceNumber() -ne $s) {
    Start-Sleep -Milliseconds 250
    $img = [Windows.Forms.Clipboard]::GetImage()
    if ($img) { $img.Save($out, [Drawing.Imaging.ImageFormat]::Png); "$($img.Width)x$($img.Height)"; exit 0 }
    $s = [W.U]::GetClipboardSequenceNumber()
  }
}
'timeout'
`
function snip(signal) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') return reject(new Error('screen snips need Windows. Paste an image instead.'))
    const id = newId() + '.png', out = imgPath(id)
    const ps = spawn('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-Command', `& { ${SNIP_PS} }`, out], { windowsHide: true })
    signal.addEventListener('abort', () => { try { ps.kill() } catch {} }, { once: true })
    let txt = '', err = ''
    ps.stdout.on('data', d => { txt += d }); ps.stderr.on('data', d => { err += d })
    ps.on('error', reject)
    ps.on('close', () => {
      const m = /(\d+)x(\d+)/.exec(txt)
      if (m && existsSync(out)) resolve({ id, w: +m[1], h: +m[2] })
      else reject(new Error(/timeout/.test(txt) ? 'no snip taken' : oneLine(err).slice(0, 200) || 'snip failed'))
    })
  })
}

// ---------------------------------------------------------------- http
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' }
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(type === 'application/json' ? JSON.stringify(body) : body) }
const readBody = (req, limit = 60e6) => new Promise((resolve, reject) => {
  const parts = []; let n = 0
  req.on('data', d => { n += d.length; if (n > limit) { reject(new Error('too big')); req.destroy() } else parts.push(d) })
  req.on('end', () => resolve(Buffer.concat(parts))); req.on('error', reject)
})
const json = async req => JSON.parse((await readBody(req)).toString('utf8') || '{}')
function serveFile(res, file) {
  if (!existsSync(file) || !statSync(file).isFile()) return send(res, 404, { error: 'not found' })
  res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' })
  createReadStream(file).pipe(res)
}
// her.mjs (the mascot's animation) runs in the window as-is, with her.json inlined instead of read from disk
function herModule() {
  const src = readFileSync(join(ROOT, 'her.mjs'), 'utf8')
  return src.replace(/^import \{ readFileSync \} from 'node:fs'\s*$/m, '')
    .replace(/const DATA = JSON\.parse\(readFileSync\([^\n]*\)\)/, `const DATA = ${readFileSync(join(ROOT, 'her.json'), 'utf8').trim()}`)
}
const chatList = () => readdirSync(CHATS).filter(f => f.endsWith('.json')).map(f => {
  const c = readJson(join(CHATS, f), null)
  return c && { id: c.id, title: c.title || 'untitled', model: c.model, updated: c.updated || 0, n: (c.messages || []).filter(m => m.role === 'user').length }
}).filter(Boolean).sort((a, b) => b.updated - a.updated)
const safeId = id => { if (!/^[\w-]{4,60}$/.test(id)) throw new Error('bad id'); return id }
const imgCache = new Map()

let clients = 0, lastSeen = Date.now()
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, ORIGIN)
  const p = url.pathname
  // only this machine's window: refuse other sites' pages calling the api
  const origin = req.headers.origin
  if (origin && origin !== ORIGIN && origin !== `http://localhost:${PORT}`) return send(res, 403, { error: 'forbidden' })
  try {
    if (p === '/api/ping') return send(res, 200, { lilith: true })
    if (p === '/api/alive') { // the window holds this open; the app quits a little after the last one closes
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' })
      clients++; res.write(': hi\n\n')
      const k = setInterval(() => res.write(': k\n\n'), 15000)
      res.on('close', () => { clearInterval(k); clients--; lastSeen = Date.now() })
      return
    }
    if (p === '/api/state') {
      const models = await listModels()
      if (!settings.model || !models.some(m => m.name === settings.model)) settings.model = models.find(m => m.kind === 'ollama')?.name || models[0]?.name || ''
      return send(res, 200, { settings, models, ollama: ollamaUp, engine: engineName(), chats: chatList(), user: os.userInfo().username })
    }
    if (p === '/api/settings' && req.method === 'POST') {
      const b = await json(req)
      for (const k of Object.keys(b)) if (k in settings || k === 'study') settings[k] = b[k]
      configureWeb({ ctx: settings.ctx })
      saveSettings()
      return send(res, 200, settings)
    }
    if (p === '/api/chat' && req.method === 'POST') return handleChat(req, res, await json(req))
    if (p === '/api/task' && req.method === 'POST') {
      const ctrl = new AbortController(); res.on('close', () => ctrl.abort())
      try { return send(res, 200, await runTask(await json(req), ctrl.signal)) } catch (e) { return send(res, 500, { error: String(e.message || e) }) }
    }
    if (p === '/api/chats' && req.method === 'GET') return send(res, 200, chatList())
    let m
    if ((m = /^\/api\/chats\/([\w-]+)$/.exec(p))) {
      const file = join(CHATS, safeId(m[1]) + '.json')
      if (req.method === 'GET') return existsSync(file) ? serveFile(res, file) : send(res, 404, { error: 'no such chat' })
      if (req.method === 'PUT') { const c = await json(req); c.id = m[1]; c.updated = Date.now(); writeFileSync(file, JSON.stringify(c)); return send(res, 200, { ok: true }) }
      if (req.method === 'DELETE') { try { unlinkSync(file) } catch {} return send(res, 200, { ok: true }) }
    }
    if (p === '/api/images' && req.method === 'POST') {
      const type = req.headers['content-type'] || ''
      const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[type.split(';')[0]]
      if (!ext) return send(res, 415, { error: 'png, jpeg, webp or gif only' })
      const id = `${newId()}.${ext}`
      writeFileSync(imgPath(id), await readBody(req))
      return send(res, 200, { id })
    }
    if ((m = /^\/img\/([\w.-]+)$/.exec(p))) return serveFile(res, imgPath(m[1]))
    if (p === '/api/snip' && req.method === 'POST') {
      const ctrl = new AbortController(); res.on('close', () => ctrl.abort())
      try { return send(res, 200, await snip(ctrl.signal)) } catch (e) { return send(res, 500, { error: String(e.message || e) }) }
    }
    if (p === '/api/imagesearch') {
      const step = {}
      await runWebTool({ function: { name: 'image_search', arguments: { query: url.searchParams.get('q') || '' } } }, step, AbortSignal.timeout(15000))
      return send(res, 200, { images: step.images || [], error: step.status === 'error' ? step.info : null })
    }
    if (p === '/api/proxy') { // web images through here: no hotlink blocks, no referrer leaks
      const u = new URL(url.searchParams.get('u') || '')
      if (!/^https?:$/.test(u.protocol) || privateHost(u.hostname)) return send(res, 400, { error: 'bad url' })
      let hit = imgCache.get(u.href)
      if (!hit) {
        const r = await fetch(u.href, { headers: { ...UA, accept: 'image/*' }, signal: AbortSignal.timeout(15000) })
        const type = r.headers.get('content-type') || ''
        if (!r.ok || !/^image\//.test(type)) return send(res, 502, { error: 'not an image' })
        const buf = Buffer.from(await r.arrayBuffer())
        if (buf.length > 20e6) return send(res, 413, { error: 'too big' })
        hit = { type, buf }
        imgCache.set(u.href, hit)
        if (imgCache.size > 200) imgCache.delete(imgCache.keys().next().value)
      }
      res.writeHead(200, { 'content-type': hit.type, 'cache-control': 'max-age=86400' }); return res.end(hit.buf)
    }
    // study things kept as whole lists: flashcard decks, notes, mind maps, study stats
    if ((m = /^\/api\/(decks|notes|maps|stats)$/.exec(p))) {
      const f = join(DATA, m[1] + '.json')
      if (req.method === 'GET') return send(res, 200, readJson(f, m[1] === 'stats' ? {} : []))
      if (req.method === 'PUT') { writeFileSync(f, JSON.stringify(await json(req))); return send(res, 200, { ok: true }) }
    }
    if (p === '/api/pdf' && req.method === 'POST') {
      const b = await json(req)
      const pdf = await htmlToPdf(String(b.html || ''))
      res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': pdf.length }); return res.end(pdf)
    }
    if ((m = /^\/export\/([\w-]+\.html)$/.exec(p))) return serveFile(res, join(EXPORTS, m[1]))
    if (p === '/her.js') return send(res, 200, herModule(), MIME['.js'])
    if (p === '/favicon.ico') return serveFile(res, join(ROOT, 'lilith.ico'))
    const file = join(PUB, p === '/' ? 'index.html' : decodeURIComponent(p))
    if (!file.startsWith(PUB)) return send(res, 403, { error: 'forbidden' })
    return serveFile(res, file)
  } catch (e) {
    if (!res.headersSent) send(res, 500, { error: String(e.message || e) })
    else res.end()
  }
})

// ---------------------------------------------------------------- app window
function findBrowser() {
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
  for (const base of pf) for (const rel of ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe', 'BraveSoftware\\Brave-Browser\\Application\\brave.exe']) {
    const f = join(base, rel); if (existsSync(f)) return f
  }
  return null
}
function openWindow() {
  const b = findBrowser()
  if (!b) { spawn('cmd', ['/c', 'start', '', ORIGIN], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); return }
  // its own profile: its own window, taskbar entry and icon, separate from your browsing
  const profile = join(DATA, 'window')
  spawn(b, [`--app=${ORIGIN}`, `--user-data-dir=${profile}`, '--window-size=1440,920', '--no-first-run', '--no-default-browser-check', '--disable-features=Translate'], { detached: true, stdio: 'ignore' }).unref()
}

// ---------------------------------------------------------------- pdf export
// The window sends a finished, print-styled page; a headless Edge opens it from this server (so images,
// snips and math fonts load) and prints it with backgrounds through the DevTools protocol.
const EXPORTS = join(DATA, 'export')
async function htmlToPdf(html) {
  const b = findBrowser()
  if (!b) throw new Error('PDF export needs Edge or Chrome')
  mkdirSync(EXPORTS, { recursive: true })
  const id = newId() + '.html', file = join(EXPORTS, id)
  writeFileSync(file, html)
  const profile = join(DATA, 'print-profile')
  try { unlinkSync(join(profile, 'DevToolsActivePort')) } catch {}
  const ed = spawn(b, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  try {
    let port
    for (let i = 0; i < 80 && !port; i++) { try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim() } catch {} if (!port) await sleep(150) }
    if (!port) throw new Error("headless Edge didn't start")
    let tab
    for (let i = 0; i < 40 && !tab; i++) { try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page') } catch {} if (!tab) await sleep(150) }
    const ws = new WebSocket(tab.webSocketDebuggerUrl)
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('devtools connection failed')) })
    let n = 0
    const pend = new Map()
    ws.onmessage = e => { const msg = JSON.parse(e.data); if (msg.id && pend.has(msg.id)) { pend.get(msg.id)(msg); pend.delete(msg.id) } }
    const cmd = (method, params = {}) => new Promise((r, j) => { const i = ++n; pend.set(i, x => x.error ? j(new Error(x.error.message)) : r(x.result)); ws.send(JSON.stringify({ id: i, method, params })) })
    await cmd('Page.enable'); await cmd('Runtime.enable')
    await cmd('Page.navigate', { url: `${ORIGIN}/export/${id}` })
    // wait for every picture and font, up to 25 s
    await cmd('Runtime.evaluate', { awaitPromise: true, expression: `new Promise(done => { const t0 = Date.now(); const ok = () => document.readyState === 'complete' && [...document.images].every(i => i.complete); (function w() { if (ok() || Date.now() - t0 > 25000) document.fonts.ready.then(() => setTimeout(done, 300)); else setTimeout(w, 200) })() })` })
    const r = await cmd('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: '<div style="font:9px sans-serif;color:#999;width:100%;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      marginTop: 0.5, marginBottom: 0.6, marginLeft: 0.55, marginRight: 0.55 })
    ws.close()
    return Buffer.from(r.data, 'base64')
  } finally { try { ed.kill() } catch {} try { unlinkSync(file) } catch {} }
}

server.on('error', async e => {
  if (e.code !== 'EADDRINUSE') throw e
  // already running: just open another window onto it
  try { if ((await (await fetch(ORIGIN + '/api/ping')).json()).lilith) { if (OPEN) openWindow(); console.log(`lilith is already running at ${ORIGIN}`); process.exit(0) } } catch {}
  console.error(`port ${PORT} is taken by something else. Set LILITH_PORT to use another.`); process.exit(1)
})
server.listen(PORT, HOST, async () => {
  console.log(`lilith desktop on ${ORIGIN}`)
  detectEngine().catch(() => {})
  setInterval(() => detectEngine().catch(() => {}), 60000).unref()
  if (OPEN) {
    openWindow()
    // quit 20 s after the last window closes (a reload reconnects well inside that)
    setInterval(() => { if (clients <= 0 && Date.now() - lastSeen > 20000) { stopLlama(); process.exit(0) } }, 5000)
    lastSeen = Date.now() + 40000 // time for the window to open
  }
})
