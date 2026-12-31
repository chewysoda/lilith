// lilith desktop: the window. Chats, her, snips, and the study tools.
import { herFrame, tickHer, HW, HH } from '/her.js'

const $ = s => document.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const pick = xs => xs[Math.floor(Math.random() * xs.length)]
const sleep = ms => new Promise(r => setTimeout(r, ms))
const getJ = async (url, opts) => { const r = await fetch(url, opts); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`); return j }
const putJ = (url, body) => getJ(url, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const postJ = (url, body, signal) => getJ(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
const icon = (n, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`
const newId = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6)
const shortModel = n => (n || '').replace(/^hf\.co\/[^/]+\//, '').replace(/-GGUF/i, '')
const kfmt = n => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n))

// ---------------------------------------------------------------- state
let S = { settings: {}, models: [], chats: [], engine: '', ollama: false }
let sources = [], srcPoll = 0 // your sources (sites and saved pages), from /api/sources
let chat = null // { id, title, model, created, messages, imgCount, claude: { sid, ctx, window, cost } }
let gen = null // { ctrl, msg, el }
let pending = [] // composer attachments: { kind: 'image', id, w, h, url, note } | { kind: 'file', name, text, cut, pdf? }
let decks = [], notes = []

// ---------------------------------------------------------------- her
const HER = {
  hello: ["what fresh hell are we studying today?", "oh good, you're here. sit down.", "back again? fine. what's broken.", "snip it, paste it, i'll explain it ♱"],
  thinking: ["thinking… don't rush me", 'big brain time. shh.', 'overthinking it, as one does ✧', 'thinking. try it sometime'],
  answer: ['okay, listen up', "here's the tea", 'buckle up, buttercup', "pay attention, i'm only saying this once"],
  search: ['googling it like a peasant ⌕', 'doomscrolling for you ⌕', 'asking the internet. god help us ⌕'],
  pics: ['digging up a picture for you ◇', 'finding a diagram, since words are hard ◇'],
  wait: ['ugh, fine. on it', 'hold your damn horses', 'gimme a sec', 'processing your nonsense…'],
  done: ['done. clap for me', 'nailed it, obviously', 'there. happy now?', "that's some damn fine output ♱", 'next. i dare you', "you're welcome, btw"],
  snipped: ['ooh, a snip. let me see that ✂', 'got your screenshot. what am i looking at?', 'snipped. now ask me something about it'],
  stop: ["fine. i'll shut up", 'rude. stopping.', 'wow, okay, cutting me off. noted.'],
  error: ['well, shit. something broke ☠', 'that went straight to hell', 'error. not my fault btw'],
  pat: ["d-don't touch me… …okay one more", 'hands off, creep ♡', 'ugh, fine, you can pat me', "i'll bite. …do it again"],
  idle: ['you gonna type or just stare?', 'tick tock, genius', "staring won't make it click", 'bored. entertain me.', 'study, damn it'],
  study: t => [`${t}? fine. sit down, shut up, learn ✎`, `study mode: ${t}. no phones, no excuses ✎`, `teaching you ${t}. god help us both ✎`],
  studyOff: ['class dismissed. finally ☾', 'done studying? your brain thanks me'],
  focus: ['focus time. phone face down. now. ◷', "25 minutes. don't you dare open tiktok ◷", 'timer on. i am watching you ◷'],
  focusDone: ['time! take a break, you earned like half of it ☕', 'pomodoro done. stretch, hydrate, come back ☕', 'break time. touch grass for 5 minutes ☕'],
  restDone: ["break's over. back to the grind ◷", 'okay, rested enough. back to work ◷'],
  cards: n => [`${n} cards. let's see what actually stuck`, `${n} flashcards, fresh from the coffin ✧`],
  cardsDone: ['deck cleared. your brain is slightly less smooth now ♡', "that's all of them. go you, i guess ✧"],
  quizGood: s => [`${s}. okay, genius, i see you ♱`, `${s}. damn. i'm almost proud`],
  quizBad: s => [`${s}. we have work to do ☠`, `${s}. that's… a start. review time`],
  notes: ['notes done. prettier than yours ✎', 'there, your notes. try reading them this time ✎'],
}
let speech = '', shown = 0, mood = 'calm', moodUntil = 0, blink = 0, tick = 0, lastTok = 0, lastAct = Date.now()
function say(text) { speech = text; shown = 0 }
function setMood(m, ms = 4000) { mood = m; moodUntil = Date.now() + ms }
const herCtx = $('#herCanvas').getContext('2d')
const frameImg = herCtx.createImageData(HW, HH)
function herFace() {
  let eyes = 'open', mouth = 'rest'
  const m = mood
  if (m === 'happy') mouth = 'closed'
  if (m === 'patted') { eyes = 'squint'; mouth = 'closed' }
  if (m === 'thinking') eyes = Math.floor(tick / 20) % 2 ? 'half' : 'open'
  if (m === 'sleepy') { eyes = 'closed'; mouth = 'closed' }
  if (blink > 0 && eyes !== 'squint') eyes = blink === 2 ? 'half' : 'closed'
  if (gen && Date.now() - lastTok < 450) mouth = ['open', 'wide', 'closed', 'open'][Math.floor(tick / 2) % 4]
  return { eyes, mouth, mood: m === 'thinking' ? 'calm' : m, theme: document.body.classList.contains('claude') ? 'lavender' : '' }
}
function herTick() {
  tick++
  if (Date.now() > moodUntil && !gen) mood = Date.now() - lastAct > 180000 ? 'sleepy' : 'calm'
  if (gen && mood !== 'worried') mood = gen.phase === 'think' ? 'thinking' : 'calm'
  if (blink > 0) blink--; else if (Math.random() < 0.02) blink = 3
  tickHer(tick, mood)
  const px = herFrame(tick, herFace()), d = frameImg.data
  for (let i = 0; i < px.length; i++) { const c = px[i]; d[i * 4] = c >> 16 & 255; d[i * 4 + 1] = c >> 8 & 255; d[i * 4 + 2] = c & 255; d[i * 4 + 3] = 255 }
  herCtx.putImageData(frameImg, 0, 0)
  if (shown < speech.length) { shown = Math.min(speech.length, shown + 2); $('#say').textContent = speech.slice(0, shown) }
  if (!gen && mood !== 'sleepy' && Date.now() - lastAct > 90000 && Math.random() < 0.002) say(pick(HER.idle))
}
setInterval(herTick, 90)
$('#herCanvas').addEventListener('click', () => { setMood('patted', 2500); say(pick(HER.pat)); lastAct = Date.now() })
const wake = () => { lastAct = Date.now(); if (mood === 'sleepy') { mood = 'calm'; say("huh?! i'm awake, i'm awake, damn") } }
addEventListener('keydown', wake); addEventListener('mousedown', wake)

// ---------------------------------------------------------------- toast
function toast(text, err = false) {
  const t = document.createElement('div')
  t.className = 'toast' + (err ? ' err' : ''); t.textContent = text
  document.body.append(t); setTimeout(() => t.remove(), err ? 5000 : 2600)
}

// ---------------------------------------------------------------- markdown with math, snips and pictures
marked.use({ gfm: true, breaks: false })
const picCache = new Map() // query -> { images, i } | 'loading' | { error }
function labelMap() {
  const m = {}
  for (const msg of chat?.messages || []) for (const im of msg.images || []) m[im.label] = im
  return m
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function parseBox(s) {
  let n = (s.match(/-?\d+(\.\d+)?/g) || []).map(Number)
  if (n.length < 4) return null
  if (n.slice(0, 4).every(v => v <= 1)) n = n.map(v => v * 1000) // 0-1 fractions
  let [x1, y1, x2, y2] = n.map(v => clamp(v, 0, 1000) / 1000)
  if (x2 < x1) [x1, x2] = [x2, x1]
  if (y2 < y1) [y1, y2] = [y2, y1]
  if (x2 - x1 < 0.02) x2 = Math.min(1, x1 + 0.02)
  if (y2 - y1 < 0.02) y2 = Math.min(1, y1 + 0.02)
  return { x1, y1, x2, y2 }
}
// web pictures the model points at: their size once loaded, so a snip of one can be laid out
const webSize = new Map() // proxied url -> { w, h } | 'loading' | 'bad'
const proxied = u => '/api/proxy?u=' + encodeURIComponent(u)
// "look up": the exact words, searched in your own web browser. No model, no rewriting, no ranking in between.
// (In the standalone app, links that leave lilith open in the default browser.)
function browserSearch(q) {
  q = String(q || '').replace(/\s+/g, ' ').trim()
  if (!q) return
  window.open('https://www.google.com/search?q=' + encodeURIComponent(q.slice(0, 1000)), '_blank', 'noopener')
}
// small models copy the example's placeholder ("search words") instead of naming the thing: search the caption then
const PLACEHOLDER = /^(search[ _-]?(words|terms|query)|query|keywords?|words|image|picture|photo|\.\.\.|…)$/i
const searchFor = (q, caption) => { q = q.trim(); return !q || PLACEHOLDER.test(q) ? (caption || '').trim() || 'photo' : q }
function directive(kind, rest, caption, labels) {
  const cap = caption ? esc(caption.trim()) : ''
  const web = /^(https?:\/\/\S+)\s*(.*)$/i.exec(rest.trim())
  if (kind === 'gallery') {
    const q = searchFor(web ? '' : rest, caption)
    return `<figure class="gallery" data-q="${esc(q)}"><div class="tiles"><div class="wait">finding pictures of “${esc(q)}”…</div></div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`
  }
  if (kind === 'side') {
    if (web) return `<figure class="pic side" data-src="${esc(proxied(web[1]))}" data-cap="${cap}"><div class="frame"><img src="${esc(proxied(web[1]))}" alt="${cap}"></div><figcaption>${cap}</figcaption></figure>`
    return `<figure class="pic side" data-q="${esc(searchFor(rest, caption))}"><div class="frame"><div class="wait">finding a picture…</div></div><figcaption>${cap}</figcaption></figure>`
  }
  if (kind === 'pic') {
    if (web) return `<figure class="pic" data-src="${esc(proxied(web[1]))}" data-cap="${cap}"><div class="frame"><img src="${esc(proxied(web[1]))}" alt="${cap}"></div><figcaption>${cap}</figcaption></figure>`
    const q = searchFor(rest, caption)
    return `<figure class="pic" data-q="${esc(q)}"><div class="frame"><div class="wait">finding a picture of “${esc(q)}”…</div></div><figcaption>${cap}</figcaption></figure>`
  }
  let im, b
  if (web) {
    const src = proxied(web[1])
    b = parseBox(web[2]) || { x1: 0, y1: 0, x2: 1, y2: 1 }
    const size = webSize.get(src)
    // not measured yet: a placeholder that hydrate() swaps for the real thing
    if (!size || size === 'loading') return `<figure class="websnip" data-src="${esc(src)}" data-raw="${esc(JSON.stringify([kind, rest, caption || '']))}"><div class="frame pending"><div class="wait">loading the picture…</div></div><figcaption>${cap}</figcaption></figure>`
    if (size === 'bad') return `<figure class="pic" data-q="${esc((caption || '').trim() || 'diagram')}"><div class="frame"><div class="wait">finding a picture…</div></div><figcaption>${cap}</figcaption></figure>`
    im = { src, w: size.w, h: size.h, label: 'web' }
  } else {
    const m = /^(img\d+)\s*[:,]?\s*(.*)$/i.exec(rest.trim())
    im = m && labels[m[1].toLowerCase()]
    b = m && parseBox(m[2])
    if (!im || !b) return `<span class="bad-ref">[${esc(kind)} ${esc(rest)}${im ? '' : ' · no such image'}]</span>`
    im = { ...im, src: `/img/${im.id}` }
  }
  const data = `data-src="${esc(im.src)}" data-box="${b.x1},${b.y1},${b.x2},${b.y2}" data-cap="${cap}" data-label="${esc(im.label)}"`
  const lb = `<span class="lb">${esc(im.label)}</span>`
  if (kind === 'mark') {
    return `<figure class="mark" ${data}><div class="wrap"><img src="${esc(im.src)}" alt=""><div class="box" style="left:${b.x1 * 100}%;top:${b.y1 * 100}%;width:${(b.x2 - b.x1) * 100}%;height:${(b.y2 - b.y1) * 100}%"></div></div><figcaption>${lb}${cap}</figcaption></figure>`
  }
  // models' boxes run tight (and small ones are off by a bit): give the cut-out some room
  const padX = 0.04 + (b.x2 - b.x1) * 0.08, padY = 0.04 + (b.y2 - b.y1) * 0.08
  b.x1 = Math.max(0, b.x1 - padX); b.x2 = Math.min(1, b.x2 + padX); b.y1 = Math.max(0, b.y1 - padY); b.y2 = Math.min(1, b.y2 + padY)
  const bw = b.x2 - b.x1, bh = b.y2 - b.y1
  const aspect = (bw * im.w) / (bh * im.h)
  // its real pixel size (small cut-outs scaled up a bit), no taller than 360px, no wider than 620px
  const width = Math.round(Math.max(160, Math.min(620, Math.max(240, bw * im.w), 360 * aspect)))
  const pos = (a, w) => w >= 0.999 ? 0 : (a / (1 - w)) * 100
  return `<figure class="snip" ${data}><div class="crop" style="width:${width}px;aspect-ratio:${aspect.toFixed(4)};background-image:url('${esc(im.src)}');background-size:${100 / bw}% ${100 / bh}%;background-position:${pos(b.x1, bw)}% ${pos(b.y1, bh)}%"></div><figcaption>${lb}${cap}</figcaption></figure>`
}
function renderMd(text, labels = labelMap()) {
  const slots = []
  const slot = html => `@@L${slots.push(html) - 1}@@`
  const fig = html => `@@F${slots.push(html) - 1}@@`
  const math = (tex, display) => { try { return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore' }) } catch { return esc(tex) } }
  // only outside code: math, and [[snip|mark|pic|side|gallery …]]
  const parts = String(text).split(/(```[\s\S]*?(?:```|$)|`[^`\n]+`)/g)
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i]
      .replace(/\[\[\s*(snip|mark|pic|side|gallery)\s+([^\]|]+?)\s*(?:\|\s*([^\]]*?))?\s*\]\]/gi, (_, k, r, c) => fig(directive(k.toLowerCase(), r, c, labels)))
      .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => slot(math(t, true)))
      .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => slot(math(t, true)))
      .replace(/\\\((.+?)\\\)/g, (_, t) => slot(math(t, false)))
      .replace(/(?<![\\$\w])\$(?![\s$])([^$\n]+?)(?<![\s\\])\$(?![\w$])/g, (all, t) => /^\d+([.,]\d+)?$/.test(t.trim()) ? all : slot(math(t, false)))
  }
  let html = DOMPurify.sanitize(marked.parse(parts.join('')), { ADD_ATTR: ['target'] })
  html = html.replace(/<p>\s*((?:@@F\d+@@\s*)+)/g, '$1<p>').replace(/<p>\s*<\/p>/g, '').replace(/@@[LF](\d+)@@/g, (_, n) => slots[+n] ?? '')
  return html
}
function hydrate(el) {
  for (const pre of $$('pre', el)) {
    if (pre.querySelector('.head')) continue
    const code = pre.querySelector('code')
    const lang = (/language-([\w+#-]+)/.exec(code?.className || '') || [])[1] || ''
    if (code && !code.dataset.hl) { try { hljs.highlightElement(code) } catch {} code.dataset.hl = 1 }
    const head = document.createElement('div')
    head.className = 'head'; head.innerHTML = `<span>${esc(lang || 'code')}</span><button>copy</button>`
    head.querySelector('button').onclick = () => { navigator.clipboard.writeText(code?.innerText || ''); toast('copied') }
    pre.prepend(head)
  }
  for (const t of $$('table', el)) if (!t.parentElement.classList.contains('tablewrap')) { const w = document.createElement('div'); w.className = 'tablewrap'; t.replaceWith(w); w.append(t) }
  for (const a of $$('a', el)) { a.target = '_blank'; a.rel = 'noreferrer' }
  for (const img of $$('img', el)) {
    const src = img.getAttribute('src') || ''
    if (/^https?:/.test(src)) img.src = '/api/proxy?u=' + encodeURIComponent(src)
    if (!img.closest('figure')) {
      img.onclick = () => lightbox(img.src, img.alt)
      // models make up image links: a dead one becomes a picture search for its description
      if (/^https?:/.test(src) && img.alt.trim()) img.onerror = () => { const f = picFigure(img.alt); img.replaceWith(f); hydratePic(f) }
    }
  }
  for (const f of $$('figure.snip, figure.mark', el)) f.onclick = () => lightbox(f.dataset.src, f.dataset.label === 'web' ? f.dataset.cap : `${f.dataset.label} · ${f.dataset.cap}`, f.dataset.box.split(',').map(Number))
  for (const f of $$('figure.websnip', el)) measureWeb(f)
  for (const f of $$('figure.pic', el)) hydratePic(f)
  for (const f of $$('figure.gallery', el)) hydrateGallery(f)
}
// a web picture a snip or mark points at: measure it, then draw the real figure (a dead link becomes a picture search)
function measureWeb(f) {
  const src = f.dataset.src
  const redraw = () => {
    for (const x of $$('figure.websnip').filter(x => x.dataset.src === src)) {
      const [kind, rest, cap] = JSON.parse(x.dataset.raw)
      const tmp = document.createElement('div')
      tmp.innerHTML = directive(kind, rest, cap, {})
      const nf = tmp.firstElementChild
      x.replaceWith(nf); if (nf.parentElement) hydrate(nf.parentElement)
    }
  }
  if (webSize.get(src) && webSize.get(src) !== 'loading') return redraw()
  if (webSize.get(src) === 'loading') return
  webSize.set(src, 'loading')
  const img = new Image()
  img.onload = () => { webSize.set(src, { w: img.naturalWidth, h: img.naturalHeight }); redraw() }
  img.onerror = () => { webSize.set(src, 'bad'); redraw() }
  img.src = src
}
// for the PDF: every web picture measured before the page is laid out
async function settleWeb(root) {
  for (let i = 0; i < 3 && $$('figure.websnip', root).length; i++) {
    await Promise.all($$('figure.websnip', root).map(f => new Promise(done => {
      const src = f.dataset.src, s = webSize.get(src)
      const swap = () => { const [k, r, c] = JSON.parse(f.dataset.raw); const t = document.createElement('div'); t.innerHTML = directive(k, r, c, {}); f.replaceWith(t.firstElementChild); done() }
      if (s && s !== 'loading') return swap()
      const img = new Image()
      img.onload = () => { webSize.set(src, { w: img.naturalWidth, h: img.naturalHeight }); swap() }
      img.onerror = () => { webSize.set(src, 'bad'); swap() }
      img.src = src
    })))
  }
}
function picFigure(q, cap = q) {
  const f = document.createElement('figure')
  f.className = 'pic'; f.dataset.q = q.trim().slice(0, 120)
  f.innerHTML = `<div class="frame"><div class="wait">finding a picture…</div></div><figcaption>${esc(cap)}</figcaption>`
  return f
}
function lookup(q) {
  picCache.set(q, 'loading')
  getJ('/api/imagesearch?q=' + encodeURIComponent(q))
    .then(j => picCache.set(q, j.images?.length ? { images: j.images, i: 0 } : { error: j.error || 'no pictures found' }))
    .catch(e => picCache.set(q, { error: e.message }))
    .finally(() => rehydrate(q))
}
function rehydrate(q) {
  $$('figure.pic').filter(x => x.dataset.q === q).forEach(hydratePic)
  $$('figure.gallery').filter(x => x.dataset.q === q).forEach(hydrateGallery)
}
// a row of photos from one search; a gallery with nothing to show disappears instead of showing an error
function hydrateGallery(f) {
  const q = f.dataset.q, c = picCache.get(q), tiles = f.querySelector('.tiles')
  if (!c) return lookup(q)
  if (c === 'loading' || f.dataset.done) return
  if (c.error) { f.hidden = true; return }
  f.dataset.done = 1
  const ims = c.images.slice(0, 4)
  const count = () => { const n = $$('.tile:not([hidden])', tiles).length; tiles.className = `tiles n${n}`; f.hidden = !n }
  tiles.innerHTML = ims.map(im => `<button type="button" class="tile"><img src="/api/proxy?u=${encodeURIComponent(im.image)}" alt="${esc(im.title || '')}"></button>`).join('')
  $$('.tile', tiles).forEach((b, i) => {
    const img = b.querySelector('img'), im = ims[i]
    img.onerror = () => { b.hidden = true; count() }
    b.onclick = () => lightbox(img.src, im.title || f.querySelector('figcaption')?.textContent || '')
  })
  count()
}
function hydratePic(f) {
  if (f.dataset.src) {
    const img = f.querySelector('img')
    if (img && !img.dataset.ok) {
      img.dataset.ok = 1
      img.onclick = () => lightbox(img.src, f.dataset.cap)
      img.onerror = () => { const n = picFigure(f.dataset.cap || 'diagram', f.dataset.cap || ''); f.replaceWith(n); hydratePic(n) }
    }
    return
  }
  const q = f.dataset.q, c = picCache.get(q)
  const frame = f.querySelector('.frame')
  if (!c) return lookup(q)
  if (c === 'loading') return
  if (c.error) { frame.innerHTML = `<div class="wait">no picture: ${esc(c.error)}</div>`; return }
  const im = c.images[c.i]
  frame.innerHTML = `<img src="/api/proxy?u=${encodeURIComponent(im.image)}" alt="${esc(im.title)}"><div class="nav">${c.images.length > 1 ? `<button data-d="-1" title="another picture">‹</button><button data-d="1" title="another picture">›</button>` : ''}</div>`
  const img = frame.querySelector('img')
  img.onerror = () => { if (c.images.length > 1 && !img.dataset.skip) { img.dataset.skip = 1; c.images.splice(c.i, 1); c.i %= c.images.length; rehydrate(q) } else frame.innerHTML = `<div class="wait">picture wouldn't load</div>` }
  img.onclick = () => lightbox(img.src, im.title)
  for (const b of $$('.nav button', frame)) b.onclick = e => { e.stopPropagation(); c.i = (c.i + +b.dataset.d + c.images.length) % c.images.length; rehydrate(q) }
  let cap = f.querySelector('figcaption')
  cap.querySelector('a')?.remove()
  if (im.page) { const a = document.createElement('a'); a.href = im.page; a.target = '_blank'; a.rel = 'noreferrer'; try { a.textContent = new URL(im.page).hostname.replace(/^www\./, '') } catch { a.textContent = 'source' } cap.append(a) }
}
function lightbox(src, cap = '', box = null) {
  const lb = $('#lightbox'), inner = lb.querySelector('.lb-inner')
  inner.innerHTML = `<div class="wrap"><img src="${esc(src)}" alt="">${box ? `<div class="box" style="left:${box[0] * 100}%;top:${box[1] * 100}%;width:${(box[2] - box[0]) * 100}%;height:${(box[3] - box[1]) * 100}%"></div>` : ''}</div>${cap ? `<div class="cap">${esc(cap)}</div>` : ''}`
  lb.hidden = false
}
$('#lightbox').onclick = () => { $('#lightbox').hidden = true }

// ---------------------------------------------------------------- the log
const log = $('#log')
const atBottom = () => log.scrollHeight - log.scrollTop - log.clientHeight < 80
const toBottom = () => { log.scrollTop = log.scrollHeight }
function stepIcon(s) { return icon(s.status === 'running' ? 'spin' : s.status === 'error' ? 'x' : { web_search: 'search', fetch_url: 'link', image_search: 'image', read: 'eye', search_sources: 'book' }[s.name] || 'file') }
function stepText(s) { return ({ web_search: 'searched', fetch_url: 'read', image_search: 'pictures of', read: 'looked at', search_sources: 'your sources:' }[s.name] || s.name) }
function msgHtml(m, i) {
  if (m.role === 'note') return `<div class="msg note${m.error ? ' err' : ''}">${esc(m.content)}</div>`
  if (m.role === 'user') {
    const thumbs = (m.images || []).map(im => `<div class="thumb" data-src="/img/${esc(im.id)}" data-cap="${esc(im.label + (im.note ? ' · ' + im.note : ''))}"><img src="/img/${esc(im.id)}" alt=""><span class="lbl">${esc(im.label)}</span></div>`).join('')
    const files = (m.files || []).map(f => `<span class="fileTag">${icon('file')}${esc(f.name)}${f.pages ? ` · ${f.pages} pages` : ''}</span>`).join('')
    return `<div class="msg user" data-i="${i}"><div class="who"><span class="name">you</span></div>${thumbs ? `<div class="thumbs">${thumbs}</div>` : ''}${files ? `<div>${files}</div>` : ''}${m.content ? `<div class="body">${esc(m.content)}</div>` : ''}
      <div class="tools"><button data-act="edit">edit</button><button data-act="copy">copy</button></div></div>`
  }
  return `<div class="msg assistant" data-i="${i}">${assistantInner(m)}</div>`
}
function assistantInner(m) {
  const st = m.stats
  const speed = st?.eval_count && st.eval_duration ? `${(st.eval_count / (st.eval_duration / 1e9)).toFixed(1)} tok/s · ` : ''
  const meta = m.ms ? `${speed}${(m.ms / 1000).toFixed(1)}s` : ''
  const think = m.thinking ? `<details class="think"${m.thinkOpen ? ' open' : ''}><summary>${m.thinkMs ? `thought for ${(m.thinkMs / 1000).toFixed(0)}s` : gen?.msg === m ? 'thinking…' : 'thoughts'}</summary><div class="tt">${esc(m.thinking)}</div></details>` : ''
  const steps = (m.steps || []).length ? `<div class="steps">${m.steps.map(s => `<div class="step ${s.status}"><span class="ic">${stepIcon(s)}</span><span>${stepText(s)}</span><span class="arg">${esc(s.arg)}</span><span class="inf">${esc(s.info || '')}</span></div>`).join('')}</div>` : ''
  const live = gen?.msg === m
  const body = m.content ? `<div class="body md${live ? ' cursor' : ''}">${renderMd(m.content)}</div>` : live && !m.thinking ? `<div class="waiting">${esc(gen.phase === 'tool' ? 'looking things up…' : 'thinking…')}</div>` : ''
  const err = m.error ? `<div class="err">✗ ${esc(m.error)}</div>` : m.stopped ? `<div class="err" style="color:var(--mute)">■ stopped</div>` : ''
  const tools = live ? '' : `<div class="tools"><button data-act="copy">copy</button><button data-act="retry">retry</button><button data-act="speak">read aloud</button><button data-act="note">save as note</button><button data-act="cards">flashcards from this</button></div>`
  return `<div class="who"><span class="name">✦ ${esc(shortModel(m.model))}</span><span class="meta">${meta}</span></div>${think}${steps}${body}${err}${tools}`
}
// rebuild the conversation. It only snaps to the bottom when you were already there (or jump: a chat was just
// opened or you just sent something); if you'd scrolled up to read, you stay where you were.
function renderLog({ jump = false } = {}) {
  const stick = jump || atBottom(), keep = log.scrollTop
  $('#empty').hidden = !!chat?.messages.length
  $$('.msg', log).forEach(e => e.remove())
  if (!chat) return
  log.insertAdjacentHTML('beforeend', chat.messages.map(msgHtml).join(''))
  $$('.msg.assistant', log).forEach(hydrate)
  if (stick) toBottom(); else log.scrollTop = keep
}
let raf = 0
function renderLive() {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    if (!gen) return
    const el = log.querySelector(`.msg[data-i="${chat.messages.indexOf(gen.msg)}"]`)
    if (!el) return
    const stick = atBottom()
    const tt = el.querySelector('.think .tt'), keep = tt ? tt.scrollTop : 0
    el.innerHTML = assistantInner(gen.msg)
    const tt2 = el.querySelector('.think .tt'); if (tt2) tt2.scrollTop = gen.phase === 'think' ? tt2.scrollHeight : keep
    el.querySelector('.think')?.addEventListener('toggle', e => { gen && (gen.msg.thinkOpen = e.target.open) })
    hydrate(el)
    if (stick) toBottom()
  })
}
log.addEventListener('click', e => {
  const th = e.target.closest('.thumb')
  if (th) return lightbox(th.dataset.src, th.dataset.cap)
  const b = e.target.closest('[data-act]')
  if (!b) return
  const i = +b.closest('.msg').dataset.i, m = chat.messages[i]
  const act = b.dataset.act
  if (act === 'copy') { navigator.clipboard.writeText(m.content || ''); toast('copied') }
  if (act === 'retry') retry(i)
  if (act === 'edit') editFrom(i)
  if (act === 'note') { saveNote({ title: (chat.title || 'note').slice(0, 60), markdown: m.content, chat: chat.id }); openDrawer('notes') }
  if (act === 'cards') makeCards({ source: m.content })
  if (act === 'speak') speak(m.content, b)
})
log.addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('think')) { const i = +d.closest('.msg').dataset.i; if (chat.messages[i]) chat.messages[i].thinkOpen = d.open } }, true)

// ---------------------------------------------------------------- chats
const blankChat = () => ({ id: newId(), title: '', model: S.settings.model, created: Date.now(), messages: [], imgCount: 0, claude: null })
let saveT = 0
function saveChat(now = false) {
  if (!chat || !chat.messages.length) return
  clearTimeout(saveT)
  const go = () => {
    const c = { ...chat, messages: chat.messages.map(({ thinkOpen, ...m }) => m) }
    putJ(`/api/chats/${chat.id}`, c).then(refreshChats).catch(e => toast(`couldn't save the chat: ${e.message}`, true))
  }
  now ? go() : (saveT = setTimeout(go, 400))
}
async function refreshChats() { S.chats = await getJ('/api/chats'); drawChats() }
// ---- the chat list: your folders first (open or folded), then the rest by day
const folders = () => S.settings.folders || []
const chatBtn = c => `<button class="chatItem${chat?.id === c.id ? ' on' : ''}" data-id="${c.id}" draggable="true"><span class="t">${esc(c.title)}</span><span class="x" data-del="${c.id}" title="delete" aria-label="delete chat">${icon('x')}</span></button>`
function drawChats() {
  const q = $('#chatSearch').value.trim().toLowerCase()
  const list = S.chats.filter(c => !q || c.title.toLowerCase().includes(q))
  const day = t => { const d = new Date(t), now = new Date(), diff = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5); return diff === 0 ? 'today' : diff === 1 ? 'yesterday' : diff < 7 ? 'this week' : d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) }
  const known = new Set(folders().map(f => f.id))
  let html = ''
  for (const f of folders()) {
    const mine = list.filter(c => c.folder === f.id)
    if (q && !mine.length) continue // searching: only folders with a match
    const open = f.open !== false || !!q
    html += `<div class="folder${open ? ' open' : ''}" data-folder="${esc(f.id)}" title="click to ${open ? 'fold' : 'open'} · right-click to rename or delete">${icon('chev', 'fchev')}${icon('folder')}<span class="t">${esc(f.name)}</span><span class="n">${mine.length}</span></div>`
    if (open) html += `<div class="folder-body">${mine.map(chatBtn).join('') || '<div class="folder-empty">drag chats here</div>'}</div>`
  }
  let last = ''
  for (const c of list.filter(c => !known.has(c.folder))) {
    const d = day(c.updated)
    if (d !== last) { html += `<div class="day" data-folder="">${d}</div>`; last = d }
    html += chatBtn(c)
  }
  $('#chatList').innerHTML = html || `<div class="empty-note">${q ? 'nothing matches' : 'no chats yet'}</div>`
}
async function moveChat(id, folder) {
  const c = S.chats.find(x => x.id === id)
  if (!c || (c.folder || '') === (folder || '')) return
  try { await fetch(`/api/chats/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folder: folder || '' }) }) } catch (e) { return toast(e.message, true) }
  if (folder) c.folder = folder; else delete c.folder
  if (chat?.id === id) { if (folder) chat.folder = folder; else delete chat.folder } // the open chat saves its folder with it
  drawChats()
}
async function newFolder(thenMove = '') {
  const name = (await askText('new folder', { help: 'chats you drag onto it, or move there with right-click' }))?.trim()
  if (!name) return
  const f = { id: 'f' + Date.now().toString(36), name: name.slice(0, 40), open: true }
  await saveSettings({ folders: [...folders(), f] })
  if (thenMove) await moveChat(thenMove, f.id)
  drawChats()
}
$('#newFolder').onclick = () => newFolder()
// folders: click folds, right-click renames or deletes; chats: drag onto a folder (or a day heading to take it out)
$('#chatList').addEventListener('click', e => {
  const h = e.target.closest('.folder'); if (!h) return
  e.stopPropagation()
  saveSettings({ folders: folders().map(f => f.id === h.dataset.folder ? { ...f, open: f.open === false } : f) }).then(drawChats)
}, true)
$('#chatList').addEventListener('dragstart', e => { const b = e.target.closest('.chatItem'); if (b) { e.dataTransfer.setData('text/x-chat', b.dataset.id); e.dataTransfer.effectAllowed = 'move' } })
$('#chatList').addEventListener('dragover', e => {
  const t = e.target.closest('[data-folder]'); if (!t || !e.dataTransfer.types.includes('text/x-chat')) return
  e.preventDefault(); $$('#chatList .drop').forEach(x => x !== t && x.classList.remove('drop')); t.classList.add('drop')
})
$('#chatList').addEventListener('dragleave', e => { const t = e.target.closest('[data-folder]'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('drop') })
$('#chatList').addEventListener('drop', e => {
  const t = e.target.closest('[data-folder]'), id = e.dataTransfer.getData('text/x-chat')
  $$('#chatList .drop').forEach(x => x.classList.remove('drop'))
  if (t && id) { e.preventDefault(); moveChat(id, t.dataset.folder) }
})
// right-click menus
function showCtx(e, items) {
  e.preventDefault()
  const m = $('#ctxMenu')
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}"${it.danger ? ' class="danger"' : ''}${it.on ? ' aria-current="true"' : ''}>${it.label}</button>`).join('')
  m.hidden = false
  const r = m.getBoundingClientRect()
  m.style.left = `${Math.min(e.clientX, innerWidth - r.width - 8)}px`; m.style.top = `${Math.min(e.clientY, innerHeight - r.height - 8)}px`
  m.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; m.hidden = true; items[+b.dataset.i].run() }
}
addEventListener('pointerdown', e => { if (!$('#ctxMenu').hidden && !e.target.closest('#ctxMenu')) $('#ctxMenu').hidden = true })
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ctxMenu').hidden) { e.stopPropagation(); $('#ctxMenu').hidden = true } }, true)
$('#chatList').addEventListener('contextmenu', e => {
  const b = e.target.closest('.chatItem'), h = e.target.closest('.folder')
  if (b) {
    const c = S.chats.find(x => x.id === b.dataset.id); if (!c) return
    showCtx(e, [
      ...folders().map(f => ({ label: `${icon('folder')} ${esc(f.name)}`, on: c.folder === f.id, run: () => moveChat(c.id, f.id) })),
      ...(folders().length ? ['-'] : []),
      { label: `${icon('plus')} new folder…`, run: () => newFolder(c.id) },
      ...(c.folder ? [{ label: 'take out of folder', run: () => moveChat(c.id, '') }] : []),
    ])
  } else if (h) {
    const f = folders().find(x => x.id === h.dataset.folder); if (!f) return
    showCtx(e, [
      { label: 'rename…', run: async () => { const name = (await askText('rename folder', { value: f.name }))?.trim(); if (name) { await saveSettings({ folders: folders().map(x => x.id === f.id ? { ...x, name: name.slice(0, 40) } : x) }); drawChats() } } },
      { label: 'delete folder (keeps its chats)', danger: true, run: async () => {
        for (const c of S.chats.filter(c => c.folder === f.id)) await moveChat(c.id, '')
        await saveSettings({ folders: folders().filter(x => x.id !== f.id) }); drawChats()
      } },
    ])
  }
})
$('#chatList').addEventListener('click', async e => {
  const del = e.target.closest('[data-del]')
  if (del) {
    e.stopPropagation()
    if (!confirm('delete this chat?')) return
    await getJ(`/api/chats/${del.dataset.del}`, { method: 'DELETE' })
    if (chat?.id === del.dataset.del) newChat()
    return refreshChats()
  }
  const b = e.target.closest('.chatItem')
  if (b) openChat(b.dataset.id)
})
$('#chatSearch').addEventListener('input', drawChats)
async function openChat(id) {
  if (gen) stop()
  try { chat = await getJ(`/api/chats/${id}`) } catch (e) { return toast(e.message, true) }
  chat.messages ||= []
  if (chat.model && S.models.some(m => m.name === chat.model)) setModel(chat.model, false)
  renderLog({ jump: true }); drawChats(); drawStatus(); $('#input').focus()
}
function newChat() {
  if (gen) stop()
  chat = blankChat(); pending = []; drawChips(); renderLog({ jump: true }); drawChats(); drawStatus(); $('#input').focus()
}
$('#newChat').onclick = newChat

// ---------------------------------------------------------------- models
const capBadges = caps => `<span class="caps">${caps.includes('vision') ? '<span class="cap v" title="sees images">eyes</span>' : ''}${caps.includes('tools') ? '<span class="cap t" title="can search the web">web</span>' : ''}${caps.includes('thinking') ? '<span class="cap k" title="thinks first">think</span>' : ''}</span>`
const modelOf = n => S.models.find(m => m.name === n)
function drawModel() {
  const m = modelOf(S.settings.model)
  $('#modelName').textContent = shortModel(S.settings.model) || 'no model'
  $('#modelCaps').innerHTML = m ? capBadges(m.caps) : ''
  document.body.classList.toggle('claude', m?.kind === 'claude')
}
function setModel(name, persist = true) {
  S.settings.model = name
  if (chat) chat.model = name
  drawModel()
  if (persist) saveSettings({ model: name })
}
$('#modelBtn').onclick = e => {
  e.stopPropagation()
  const menu = $('#modelMenu')
  if (!menu.hidden) return (menu.hidden = true)
  const groups = [['ollama', 'ollama · local'], ['llama', 'llama.cpp · local'], ['claude', 'claude · your claude code login']]
  menu.innerHTML = groups.map(([k, t]) => {
    const ms = S.models.filter(m => m.kind === k)
    return ms.length ? `<h4>${t}</h4>` + ms.map(m => `<button data-m="${esc(m.name)}" class="${m.name === S.settings.model ? 'cur' : ''}"><span class="n">${esc(shortModel(m.name))}</span>${capBadges(m.caps)}<span class="p">${esc([m.params, m.quant].filter(Boolean).join(' '))}</span></button>`).join('') : ''
  }).join('') + (S.ollama ? '' : '<h4 style="color:var(--blood)">ollama isn\'t answering. starting it… reopen this list in a bit</h4>')
  menu.hidden = false
}
$('#modelMenu').onclick = e => {
  const b = e.target.closest('[data-m]')
  if (!b) return
  setModel(b.dataset.m)
  $('#modelMenu').hidden = true
  const m = modelOf(b.dataset.m)
  say(m?.caps.includes('vision') ? `${shortModel(b.dataset.m)} now. it can see your snips ✂` : `${shortModel(b.dataset.m)} now. heads up: it can't see images`)
}
document.addEventListener('click', e => { if (!e.target.closest('#modelMenu')) $('#modelMenu').hidden = true })

// ---------------------------------------------------------------- settings
async function saveSettings(patch) {
  Object.assign(S.settings, patch)
  try { S.settings = await postJ('/api/settings', patch) } catch (e) { toast(e.message, true) }
  drawTop()
}
const WEB_LABEL = { auto: 'web: auto', always: 'web: always', off: 'web: off' }
function drawTop() {
  const w = S.settings.webcfg || {}, onlyMine = w.siteMode === 'only' && sources.some(e => e.kind === 'site' && e.on)
  const extra = [onlyMine && 'your sites', w.fresh && `past ${w.fresh}`, w.depth && w.depth !== 'normal' && w.depth].filter(Boolean)
  $('#webBtn').innerHTML = icon('globe') + esc(WEB_LABEL[S.settings.web] || WEB_LABEL.auto) + (S.settings.web !== 'off' && extra.length ? `<span class="sub">${esc(extra.join(' · '))}</span>` : '')
  $('#webBtn').classList.toggle('off', S.settings.web === 'off')
  const st = S.settings.study || {}
  $('#studyChip').hidden = !st.topic
  $('#studyChip').innerHTML = `${icon('cap')}${esc(st.topic)} <span class="sub">${esc(st.style || 'tutor')}</span>`
  drawStatus()
}
$('#webBtn').onclick = () => { const order = ['auto', 'always', 'off']; saveSettings({ web: order[(order.indexOf(S.settings.web) + 1) % 3] }) }
$('#studyChip').onclick = () => openDrawer('tutor')
// ---- the sidebar status: how full this chat's context is, GPU and RAM, refreshed every few seconds
let sys = null
const gb = b => (b / 1073741824).toFixed(b >= 10 * 1073741824 ? 0 : 1)
const mbar = (frac, title = '') => { const f = Math.max(0, Math.min(1, frac || 0)); return `<span class="mbar${f > 0.92 ? ' full' : f > 0.75 ? ' warn' : ''}"${title ? ` title="${esc(title)}"` : ''}><i style="width:${Math.round(f * 100)}%"></i></span>` }
// tokens this chat takes up in the model's context: the last reply's prompt plus what it wrote
function ctxUse() {
  const m = modelOf(S.settings.model)
  if (m?.kind === 'claude') { const c = chat?.claude; return c?.window ? { used: c.ctx || 0, max: c.window } : { used: 0, max: 200000 } }
  const last = [...(chat?.messages || [])].reverse().find(x => x.role === 'assistant' && x.stats?.prompt_eval_count)
  const loaded = sys?.models?.find(x => x.name === S.settings.model)
  return { used: last ? last.stats.prompt_eval_count + (last.stats.eval_count || 0) : 0, max: loaded?.ctx || S.settings.ctx || 16384 }
}
function drawStatus() {
  const m = modelOf(S.settings.model), c = chat?.claude, cu = ctxUse()
  const ctxTip = cu.used >= cu.max * 0.92 ? 'nearly full: the oldest messages start falling out of what the model sees. start a new chat, or raise the context window in settings' : 'how much of the model\'s context window this chat fills'
  const g = sys?.gpu, r = sys?.ram
  $('#status').innerHTML = `<div><span class="dot ${S.ollama ? 'ok' : 'bad'}"></span>ollama ${S.ollama ? 'up' : 'down'} · <span title="search engine">${esc(S.engine || '…')}</span></div>
    ${m ? `<div class="st"><b>context</b>${mbar(cu.used / cu.max, ctxTip)}<span>${kfmt(cu.used)}/${kfmt(cu.max)}${m.kind === 'claude' && c?.cost ? ` · $${c.cost.toFixed(2)}` : ''}</span></div>` : ''}
    ${g ? `<div class="st" title="${esc(g.name)}"><b>gpu</b>${mbar(g.util / 100)}<span>${g.util}%</span></div>
      <div class="st" title="video memory${sys.models?.length ? ': ' + sys.models.map(x => `${x.name} ${gb(x.vram)} GB`).join(', ') : ''}"><b>vram</b>${mbar(g.used / g.total)}<span>${gb(g.used)}/${gb(g.total)} GB</span></div>` : ''}
    ${r ? `<div class="st"><b>ram</b>${mbar(r.used / r.total)}<span>${gb(r.used)}/${gb(r.total)} GB</span></div>` : ''}
    ${streakLine()}`
}
// started once the app has its state (see the start-up at the bottom); never stops, even if one round fails
async function pollSys() {
  setTimeout(pollSys, 3000)
  if (document.hidden) return
  try { sys = await getJ('/api/sys') } catch { sys = null }
  try { drawStatus() } catch {}
}
$('#settingsBtn').onclick = () => {
  const s = S.settings
  $('#sSass').checked = !!s.sass; $('#sLength').value = s.length || 'detailed'; $('#sWeb').value = s.web || 'auto'
  $('#sThink').value = s.think === true ? 'on' : s.think === false ? 'off' : 'auto'
  $('#sShowThink').checked = !!s.showThinking; $('#sCtx').value = String(s.ctx || 16384)
  $('#sTemp').value = s.temperature ?? ''; $('#sSystem').value = s.system || ''
  $('#sWork').value = s.pomodoro?.work || 25; $('#sRest').value = s.pomodoro?.rest || 5
  const w = s.webcfg || {}
  $('#sDepth').value = w.depth || 'normal'; $('#sFresh').value = w.fresh || ''; $('#sSiteMode').value = w.siteMode || 'prefer'
  $('#sBlocked').value = (w.blocked || []).join(', '); $('#sLibrary').checked = w.library !== false; $('#sEmbed').checked = w.embed !== 'off'
  $('#sEmbedHint').textContent = ''
  fillVoices(s.voice || 'af_nicole')
  $('#sVoiceSpeed').value = s.voiceSpeed || 1; showSpeed()
  getJ('/api/sources').then(r => { $('#sEmbedHint').textContent = r.embedModel ? `using ${r.embedModel}` : 'needs an embedding model: ollama pull nomic-embed-text' }).catch(() => {})
  $('#settings').showModal()
}
$('#sSources').onclick = () => openSources()
$('#settings').addEventListener('close', () => {
  if ($('#settings').returnValue !== 'ok') return
  const t = $('#sThink').value
  saveSettings({
    sass: $('#sSass').checked, length: $('#sLength').value, voice: $('#sVoice').value, voiceSpeed: +$('#sVoiceSpeed').value || 1, web: $('#sWeb').value, think: t === 'on' ? true : t === 'off' ? false : null, showThinking: $('#sShowThink').checked,
    ctx: +$('#sCtx').value || S.settings.ctx, temperature: $('#sTemp').value === '' ? null : +$('#sTemp').value, system: $('#sSystem').value.trim(),
    pomodoro: { work: Math.max(1, +$('#sWork').value || 25), rest: Math.max(1, +$('#sRest').value || 5) },
    webcfg: { ...(S.settings.webcfg || {}), depth: $('#sDepth').value, fresh: $('#sFresh').value, siteMode: $('#sSiteMode').value,
      blocked: $('#sBlocked').value, library: $('#sLibrary').checked, embed: $('#sEmbed').checked ? 'auto' : 'off' },
  })
  if (!pomo.running) pomoReset()
})

// ---------------------------------------------------------------- your sources: sites and saved pages
const busySrc = e => e.status === 'reading' || e.status === 'crawling'
function srcInfo(e) {
  if (e.status === 'reading') return { cls: 'busy', text: 'reading the page…' }
  if (e.status === 'crawling') return { cls: 'busy', text: `crawling… ${e.progress?.done || 0}/${e.progress?.max || '?'} pages` }
  if (e.status === 'error' && !e.pages) return { cls: 'err', text: e.error || "couldn't read it" }
  const saved = e.pages ? `${e.pages} page${e.pages === 1 ? '' : 's'} saved · ${kfmt(e.chars)} chars${e.vectors ? ' · indexed by meaning' : ''}` : ''
  if (e.kind === 'site') return { cls: '', text: [S.settings.webcfg?.siteMode === 'only' ? 'searches stick to this site' : S.settings.webcfg?.siteMode === 'off' ? 'not used in searches' : 'searches rank this site first', saved, e.error && e.error !== 'stopped' ? `last crawl: ${e.error}` : ''].filter(Boolean).join(' · ') }
  return { cls: '', text: saved || 'not read yet' }
}
function drawSources() {
  $('#srcList').innerHTML = sources.map(e => {
    const inf = srcInfo(e)
    const acts = e.kind === 'site'
      ? (e.status === 'crawling' ? `<button type="button" data-act="stop">stop</button>`
        : `<select data-max title="how many pages to read"><option>10</option><option selected>25</option><option>50</option><option>100</option></select><button type="button" data-act="crawl" title="read this site's pages into your library">${e.pages ? 'recrawl' : 'crawl'}</button>`)
      : `<button type="button" data-act="refresh" title="read it again"${busySrc(e) ? ' disabled' : ''}>refresh</button>`
    return `<div class="src${e.on ? '' : ' off'}" data-id="${e.id}">
      <button type="button" class="kind ${e.kind}" data-act="kind" title="click to switch: a site is searched, a page is read and saved">${e.kind}</button>
      <div class="what"><b>${esc(e.title || e.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</b><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.url)}</a></div>
      <div class="acts">${acts}<input type="checkbox" data-act="on" title="use this source"${e.on ? ' checked' : ''}><button type="button" class="del" data-act="del" title="remove">${icon('x')}</button></div>
      <div class="info ${inf.cls}">${esc(inf.text)}</div></div>`
  }).join('')
  drawSrcBtn()
  clearTimeout(srcPoll)
  if (sources.some(busySrc)) srcPoll = setTimeout(loadSources, 1500) // reading or crawling: keep the list live
}
function drawSrcBtn() {
  const sites = sources.filter(e => e.kind === 'site' && e.on).length, pages = sources.reduce((a, e) => a + (e.on ? e.pages : 0), 0)
  $('#srcCount').innerHTML = sources.length ? `sources <span class="n">${[sites && `${sites} site${sites === 1 ? '' : 's'}`, pages && `${pages} page${pages === 1 ? '' : 's'}`].filter(Boolean).join(' · ') || sources.length}</span>` : 'sources'
}
async function loadSources() {
  try {
    const r = await getJ('/api/sources')
    sources = r.entries
    $('#srcEmbed').textContent = r.embedModel ? `ranking by meaning with ${r.embedModel}` : 'tip: ollama pull nomic-embed-text and it ranks by meaning too'
    drawSources(); drawTop()
  } catch (e) { toast(e.message, true) }
}
function openSources() {
  if ($('#settings').open) $('#settings').close('cancel')
  $('#srcMsg').textContent = ''
  $('#sources').showModal(); loadSources()
  setTimeout(() => $('#srcPaste').focus(), 30)
}
$('#srcBtn').onclick = openSources
$('#sources').addEventListener('close', () => clearTimeout(srcPoll))
async function addSources() {
  const text = $('#srcPaste').value.trim()
  if (!text) return $('#srcPaste').focus()
  try {
    const r = await postJ('/api/sources', { text })
    sources = r.entries; drawSources()
    $('#srcMsg').textContent = !r.found ? "no links in there. try harder." : [r.added.length && `added ${r.added.length}`, r.dupes.length && `${r.dupes.length} already saved`].filter(Boolean).join(' · ')
    if (r.added.length) { $('#srcPaste').value = ''; say(r.added.length > 1 ? `${r.added.length} new sources. look at you, doing research ♱` : 'saved. i\'ll actually read it, unlike you'); setMood('happy', 4000) }
  } catch (e) { toast(e.message, true) }
}
$('#srcAdd').onclick = addSources
$('#srcPaste').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); addSources() } })
$('#srcList').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'), row = e.target.closest('.src')
  if (!b || !row || b.tagName === 'SELECT' || b.type === 'checkbox') return
  const id = row.dataset.id, src = sources.find(x => x.id === id), act = b.dataset.act
  try {
    let r
    if (act === 'del') r = await getJ(`/api/sources/${id}`, { method: 'DELETE' })
    else if (act === 'kind') r = await getJ(`/api/sources/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: src.kind === 'site' ? 'page' : 'site' }) })
    else if (act === 'crawl') r = await postJ(`/api/sources/${id}/crawl`, { max: +row.querySelector('[data-max]').value })
    else r = await postJ(`/api/sources/${id}/${act}`, {})
    sources = r.entries; drawSources()
  } catch (err) { toast(err.message, true) }
})
$('#srcList').addEventListener('change', async e => {
  if (e.target.dataset.act !== 'on') return
  const id = e.target.closest('.src').dataset.id
  try { sources = (await getJ(`/api/sources/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ on: e.target.checked }) })).entries; drawSources() } catch (err) { toast(err.message, true) }
})
$('#srcClear').onclick = async () => {
  if (!sources.length || !confirm(`remove all ${sources.length} sources and everything saved from them?`)) return
  try { sources = (await getJ('/api/sources', { method: 'DELETE' })).entries; drawSources() } catch (e) { toast(e.message, true) }
}
async function trySources() {
  const query = $('#srcTry').value.trim()
  if (!query) return $('#srcTry').focus()
  $('#srcTryOut').textContent = 'looking…'
  try {
    const r = await postJ('/api/sources/search', { query })
    $('#srcTryOut').innerHTML = r.hits.length ? r.text.split(/\n(?=### )/).map(block => {
      const [head, url, ...rest] = block.replace(/^### /, '').split('\n')
      return `<h4>${esc(head)}</h4><a href="${esc(url)}" target="_blank" rel="noopener" class="hint">${esc(url)}</a>\n${esc(rest.join('\n').slice(0, 1200))}`
    }).join('') : 'nothing in your sources matches that.'
  } catch (e) { $('#srcTryOut').textContent = e.message }
}
$('#srcTryGo').onclick = trySources
$('#srcTry').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); trySources() } })

// ---------------------------------------------------------------- attachments: paste, drop, pick, snip, PDFs
const input = $('#input')
function drawChips() {
  $('#chips').innerHTML = pending.map((a, i) => a.kind === 'image'
    ? `<div class="chip${a.loading ? ' loading' : ''}"><img src="${esc(a.url)}" alt=""><span class="lbl">${a.note ? esc(a.note) : 'image'}</span><button type="button" class="rm" data-rm="${i}" aria-label="remove">${icon('x')}</button></div>`
    : `<div class="chip${a.loading ? ' loading' : ''}"><div class="fn"><b>${icon('file')}${esc(a.name)}</b>${a.loading ? 'reading…' : a.pdf ? `${a.pdf.pages} pages · ${kfmt(a.text.length)} chars` : `${kfmt(a.text.length)} chars${a.cut ? ' (cut)' : ''}`}</div>${a.pdf ? `<button type="button" class="pg" data-pages="${i}" title="send pages as pictures, so the model can see diagrams and snip them">${icon('image')}pages</button>` : ''}<button type="button" class="rm" data-rm="${i}" aria-label="remove">${icon('x')}</button></div>`).join('')
}
$('#chips').addEventListener('click', e => {
  const rm = e.target.closest('[data-rm]')
  if (rm) { pending.splice(+rm.dataset.rm, 1); drawChips() }
  const pg = e.target.closest('[data-pages]')
  if (pg) pdfPages(pending[+pg.dataset.pages])
})
const imgSize = url => new Promise((res, rej) => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = rej; i.src = url })
async function addImageBlob(blob, note = '') {
  const a = { kind: 'image', url: URL.createObjectURL(blob), loading: true, note }
  pending.push(a); drawChips()
  try {
    let type = blob.type
    if (!/^image\/(png|jpeg|webp|gif)$/.test(type)) { blob = await toPng(blob); type = 'image/png' } // bmp etc.
    const [{ id }, size] = await Promise.all([getJ('/api/images', { method: 'POST', headers: { 'content-type': type }, body: blob }), imgSize(a.url)])
    Object.assign(a, { id, ...size, loading: false })
  } catch (e) { pending.splice(pending.indexOf(a), 1); toast(`couldn't add the image: ${e.message}`, true) }
  drawChips()
}
async function toPng(blob) {
  const bmp = await createImageBitmap(blob), c = document.createElement('canvas')
  c.width = bmp.width; c.height = bmp.height; c.getContext('2d').drawImage(bmp, 0, 0)
  return new Promise(r => c.toBlob(r, 'image/png'))
}
const TEXT_MAX = () => Math.max(8000, Math.min(150000, (S.settings.ctx || 16384) * 4 * 0.5))
async function addFile(file) {
  if (file.type.startsWith('image/')) return addImageBlob(file)
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return addPdf(file)
  let text = await file.text()
  if (text.slice(0, 4000).includes('\0')) return toast(`${file.name} is a binary file. I can read text, PDFs and images.`, true)
  const cut = text.length > TEXT_MAX()
  if (cut) text = text.slice(0, TEXT_MAX())
  pending.push({ kind: 'file', name: file.name, text, cut }); drawChips()
}
let pdfjs = null
async function loadPdfjs() {
  if (!pdfjs) { pdfjs = await import('/vendor/pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.mjs' }
  return pdfjs
}
async function addPdf(file) {
  const a = { kind: 'file', name: file.name, text: '', loading: true }
  pending.push(a); drawChips()
  try {
    const lib = await loadPdfjs()
    const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise
    let text = ''
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent()
      text += `\n[page ${p}]\n` + tc.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim() + '\n'
      if (text.length > TEXT_MAX()) { a.cut = true; break }
    }
    Object.assign(a, { text: text.slice(0, TEXT_MAX()).trim(), pdf: { pages: doc.numPages, doc }, loading: false })
    if (text.replace(/\[page \d+\]|\s/g, '').length < 50 * doc.numPages) {
      toast(`${file.name} is mostly pictures (scanned?). Sending its first pages as images instead.`)
      await pdfPages(a, `1-${Math.min(doc.numPages, 4)}`)
    }
  } catch (e) { pending.splice(pending.indexOf(a), 1); toast(`couldn't read ${file.name}: ${e.message}`, true) }
  drawChips()
}
async function pdfPages(a, range) {
  const n = a.pdf.pages
  range ??= await askText('pages as pictures', { help: `Which pages of ${a.name} should go as pictures? (1-${n}, e.g. "3" or "2-5")`, value: n <= 3 ? `1-${n}` : '1-3' })
  if (!range) return
  const want = new Set()
  for (const part of range.split(/[,\s]+/)) {
    const [x, y] = part.split('-').map(Number)
    if (x) for (let p = x; p <= Math.min(n, y || x); p++) want.add(p)
  }
  const pages = [...want].filter(p => p >= 1 && p <= n).slice(0, 12)
  for (const p of pages) {
    const page = await a.pdf.doc.getPage(p)
    const vp = page.getViewport({ scale: Math.min(2, 1600 / page.getViewport({ scale: 1 }).width) })
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise
    await addImageBlob(await new Promise(r => c.toBlob(r, 'image/png')), `page ${p} of ${a.name}`)
  }
}
document.addEventListener('paste', e => {
  const files = [...(e.clipboardData?.items || [])].filter(i => i.kind === 'file').map(i => i.getAsFile()).filter(Boolean)
  if (!files.length) return
  e.preventDefault()
  files.forEach(addFile)
  say(pick(HER.snipped))
})
const composer = $('#composer')
addEventListener('dragover', e => { e.preventDefault(); composer.classList.add('drag') })
addEventListener('dragleave', e => { if (!e.relatedTarget) composer.classList.remove('drag') })
addEventListener('drop', e => { e.preventDefault(); composer.classList.remove('drag'); [...(e.dataTransfer?.files || [])].forEach(addFile) })
$('#attachBtn').onclick = () => $('#fileInput').click()
$('#fileInput').onchange = e => { [...e.target.files].forEach(addFile); e.target.value = '' }
let snipCtrl = null
async function doSnip() {
  if (snipCtrl) { snipCtrl.abort(); return }
  snipCtrl = new AbortController()
  $('#snipBtn').classList.add('busy')
  say('drag a box around it. esc cancels ✂')
  try {
    const r = await postJ('/api/snip', {}, snipCtrl.signal)
    pending.push({ kind: 'image', id: r.id, w: r.w, h: r.h, url: `/img/${r.id}` }); drawChips()
    say(pick(HER.snipped)); setMood('happy')
  } catch (e) { if (e.name !== 'AbortError') toast(e.message === 'no snip taken' ? 'no snip taken' : `snip failed: ${e.message}`, e.message !== 'no snip taken') }
  finally { snipCtrl = null; $('#snipBtn').classList.remove('busy'); focus(); input.focus() }
}
$('#snipBtn').onclick = doSnip

// ---------------------------------------------------------------- sending
function autosize() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, innerHeight * 0.4) + 'px' }
input.addEventListener('input', autosize)
input.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit() }
})
composer.addEventListener('submit', e => { e.preventDefault(); gen ? stop() : submit() })
function submit() {
  const text = input.value.trim()
  if (pending.some(a => a.loading)) return toast('hang on, still adding your files')
  if (!text && !pending.length) return
  if (gen) return toast('still answering. esc stops it')
  input.value = ''; autosize()
  send(text)
}
async function send(text, { extraSystem = '' } = {}) {
  if (!chat) chat = blankChat()
  if (!S.settings.model) return toast('pick a model first', true)
  const images = [], files = []
  for (const a of pending) {
    if (a.kind === 'image') { chat.imgCount = (chat.imgCount || 0) + 1; images.push({ id: a.id, w: a.w, h: a.h, label: `img${chat.imgCount}`, ...(a.note ? { note: a.note } : {}) }) }
    else files.push({ name: a.name, text: a.text, ...(a.cut ? { cut: true } : {}), ...(a.pdf ? { pages: a.pdf.pages } : {}) })
  }
  pending = []; drawChips()
  const m = modelOf(S.settings.model)
  if (images.length && m && !m.caps.includes('vision')) toast(`${shortModel(m.name)} can't see images. Pick one with the "eyes" badge, or Claude.`, true)
  bump({ msgs: 1 })
  chat.messages.push({ role: 'user', content: text, time: Date.now(), ...(images.length ? { images } : {}), ...(files.length ? { files } : {}) })
  if (!chat.title) chat.title = (text || files[0]?.name || 'snip').replace(/\s+/g, ' ').slice(0, 60)
  await reply({ extraSystem })
}
async function reply({ extraSystem = '' } = {}) {
  const msg = { role: 'assistant', model: S.settings.model, content: '', thinking: '', steps: [], time: Date.now(), thinkOpen: !!S.settings.showThinking }
  const history = chat.messages.filter(m => m.role !== 'note').map(({ thinkOpen, thinking, ...m }) => m)
  chat.messages.push(msg)
  renderLog({ jump: true })
  gen = { ctrl: new AbortController(), msg, phase: 'wait', start: Date.now() }
  setSending(true)
  say(pick(HER.wait))
  let thinkStart = 0
  const isC = modelOf(msg.model)?.kind === 'claude'
  try {
    const res = await fetch('/api/chat', {
      method: 'POST', headers: { 'content-type': 'application/json' }, signal: gen.ctrl.signal,
      body: JSON.stringify({ model: msg.model, messages: history, web: S.settings.web, study: S.settings.study, extraSystem, claudeSid: isC ? chat.claude?.sid : null }),
    })
    if (!res.ok) throw new Error(await res.text())
    const reader = res.body.getReader(), dec = new TextDecoder()
    let buf = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let k
      while ((k = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, k); buf = buf.slice(k + 2)
        const ev = /^event: (.+)$/m.exec(block)?.[1], data = /^data: (.*)$/m.exec(block)?.[1]
        if (!ev || data == null) continue
        onEvent(ev, JSON.parse(data))
      }
    }
    function onEvent(ev, d) {
      if (ev === 'think') {
        if (!thinkStart) thinkStart = Date.now()
        if (gen.phase !== 'think') say(pick(HER.thinking))
        gen.phase = 'think'; msg.thinking += d.text; lastTok = Date.now()
      } else if (ev === 'delta') {
        if (thinkStart && !msg.thinkMs) msg.thinkMs = Date.now() - thinkStart
        if (gen.phase !== 'answer') { say(pick(HER.answer)); msg.thinkOpen = false }
        gen.phase = 'answer'; msg.content += d.text; lastTok = Date.now()
      } else if (ev === 'trim') msg.content = msg.content.slice(0, -d.n)
      else if (ev === 'replace') msg.content = msg.content.slice(0, msg.content.length - d.from) + d.text
      else if (ev === 'step') {
        msg.steps[d.i] = d.step; gen.phase = 'tool'
        if (d.step.status === 'running') say(d.step.name === 'image_search' ? pick(HER.pics) : d.step.name === 'web_search' ? pick(HER.search) : d.step.name === 'search_sources' ? 'checking your sources…' : `reading ${d.step.arg || 'a page'}…`)
      } else if (ev === 'note') chat.messages.splice(chat.messages.indexOf(msg), 0, { role: 'note', content: d.text, error: true })
      else if (ev === 'claude') chat.claude = { ...chat.claude, sid: d.sid, ctx: d.ctx, window: d.window || chat.claude?.window, cost: (chat.claude?.cost || 0) + (d.cost || 0) }
      else if (ev === 'done') { msg.stats = d.stats; msg.ms = d.ms; if (d.trail?.length) msg.trail = d.trail }
      else if (ev === 'error') msg.error = d.text
      if (ev === 'note') renderLog(); else renderLive()
    }
    if (msg.error) { say(pick(HER.error)); setMood('worried', 6000) }
    else { say(pick(HER.done)); setMood('happy') }
  } catch (e) {
    if (e.name === 'AbortError') { msg.stopped = true; say(pick(HER.stop)) }
    else { msg.error = String(e.message || e); say(pick(HER.error)); setMood('worried', 6000) }
  } finally {
    if (thinkStart && !msg.thinkMs) msg.thinkMs = Date.now() - thinkStart
    msg.ms ||= Date.now() - msg.time
    gen = null
    setSending(false)
    renderLog()
    saveChat(true)
    drawStatus()
    if (document.hidden && msg.ms > 12000) ding()
  }
}
function stop() { gen?.ctrl.abort() }
function setSending(on) { const b = $('#sendBtn'); b.classList.toggle('stop', on); b.title = on ? 'stop (Esc)' : 'send (Enter)' }
function retry(i) {
  if (gen) return
  chat.messages = chat.messages.slice(0, i).filter((m, k, a) => !(m.role === 'note' && k === a.length - 1))
  if (modelOf(S.settings.model)?.kind === 'claude') chat.claude = { ...chat.claude, sid: null } // its session already holds that answer
  reply()
}
function editFrom(i) {
  if (gen) return
  const m = chat.messages[i]
  input.value = m.content; autosize(); input.focus()
  pending = (m.images || []).map(im => ({ kind: 'image', id: im.id, w: im.w, h: im.h, url: `/img/${im.id}`, note: im.note }))
    .concat((m.files || []).map(f => ({ kind: 'file', name: f.name, text: f.text, cut: f.cut })))
  chat.imgCount = Math.max(0, (chat.imgCount || 0) - (m.images?.length || 0))
  chat.messages = chat.messages.slice(0, i)
  if (chat.claude) chat.claude.sid = null
  drawChips(); renderLog({ jump: true }); saveChat()
}
function ding() {
  try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(0.08, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.6); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + 0.6) } catch {}
}

// ---------------------------------------------------------------- select text in an answer -> quick follow-ups
const selMenu = $('#selMenu')
let selText = ''
document.addEventListener('mouseup', e => {
  if (e.target.closest('#selMenu')) return
  setTimeout(() => {
    const s = getSelection(), t = s.toString().trim()
    const inAnswer = s.anchorNode && s.anchorNode.parentElement?.closest('.msg.assistant .body')
    if (!t || !inAnswer || t.length < 2) { selMenu.hidden = true; return }
    selText = t.slice(0, 1500)
    const r = s.getRangeAt(0).getBoundingClientRect()
    selMenu.hidden = false
    selMenu.style.left = Math.max(8, Math.min(innerWidth - selMenu.offsetWidth - 8, r.left + r.width / 2 - selMenu.offsetWidth / 2)) + 'px'
    selMenu.style.top = Math.max(8, r.top - selMenu.offsetHeight - 8) + 'px'
  })
})
selMenu.onclick = e => {
  const k = e.target.closest('[data-sel]')?.dataset.sel
  if (!k) return
  selMenu.hidden = true; getSelection().removeAllRanges()
  const q = `"${selText}"`
  if (k === 'card') return addCardFromSelection(selText)
  if (k === 'search') return browserSearch(selText)
  if (gen) return toast('still answering. esc stops it')
  send({
    simpler: `Explain this part more simply, like I've never seen it before:\n\n> ${selText}`,
    example: `Give me a concrete worked example of this:\n\n> ${selText}`,
    deeper: `Go deeper on this: why is it true, and how does it connect to the rest?\n\n> ${selText}`,
    quiz: `Ask me one question that checks I really understand this, then wait for my answer:\n\n> ${selText}`,
  }[k] || q)
}

// ---------------------------------------------------------------- study drawer
function openDrawer(tab) {
  $('#drawer').hidden = false; $('#drawerBtn').classList.add('on')
  if (tab) for (const b of $$('.tabs button')) { b.classList.toggle('on', b.dataset.tab === tab) }
  const on = $('.tabs button.on').dataset.tab
  for (const p of $$('#drawer section')) p.hidden = p.dataset.pane !== on
  if (on === 'cards') drawDecks()
  if (on === 'notes') drawNotes()
  if (on === 'map') drawMaps()
}
$('#drawerBtn').onclick = () => { if ($('#drawer').hidden) openDrawer(); else { $('#drawer').hidden = true; $('#drawerBtn').classList.remove('on') } }
$('.tabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) openDrawer(b.dataset.tab) }

// tutor
const STYLE_HELP = {
  tutor: 'one idea at a time with examples, hints instead of answers, a check question at the end.',
  socratic: "i only ask questions and make you work it out. annoying, but it sticks.",
  eli5: 'dumbest-possible words and an analogy for everything. no shame. ok, some shame.',
  cram: 'exam in two days? high-yield facts, traps, mnemonics, practice questions. no fluff.',
  feynman: "you explain it to me, i rip your explanation apart. the fastest way to find your gaps.",
}
let pickStyle = 'tutor'
function drawStudy() {
  const st = S.settings.study || {}
  pickStyle = st.style || pickStyle
  $('#studyTopic').value = st.topic || $('#studyTopic').value
  for (const b of $$('#styles button')) b.classList.toggle('on', b.dataset.style === pickStyle)
  $('#styleHelp').textContent = STYLE_HELP[pickStyle]
}
$('#styles').onclick = e => {
  const b = e.target.closest('[data-style]'); if (!b) return
  pickStyle = b.dataset.style
  if (S.settings.study?.topic) saveSettings({ study: { ...S.settings.study, style: pickStyle } })
  $('#styleHelp').textContent = STYLE_HELP[pickStyle]
  for (const x of $$('#styles button')) x.classList.toggle('on', x.dataset.style === pickStyle)
}
$('#studyOn').onclick = () => {
  const topic = $('#studyTopic').value.trim()
  if (!topic) return $('#studyTopic').focus()
  saveSettings({ study: { topic, style: pickStyle } })
  say(pick(HER.study(topic))); setMood('happy')
}
$('#studyOff').onclick = () => { saveSettings({ study: { topic: '', style: pickStyle } }); $('#studyTopic').value = ''; say(pick(HER.studyOff)) }
$('.quick').onclick = e => {
  const k = e.target.closest('[data-quick]')?.dataset.quick
  if (!k) return
  if (gen) return toast('still answering. esc stops it')
  const topic = S.settings.study?.topic || $('#studyTopic').value.trim()
  const has = chat?.messages.some(m => m.role === 'assistant' && m.content)
  const about = topic || (has ? 'what we have been talking about' : '')
  if (!about && k !== 'summary') { $('#studyTopic').focus(); return toast('type a topic first (or chat about something)') }
  if (k === 'summary' && !has) return toast('nothing to summarize yet')
  send({
    teach: `Teach me ${about} from zero. Start with the single most important idea, explain it simply with an example, then stop and ask me one question to check I understood before moving on.`,
    practice: `Give me 3 practice problems on ${about}, easy to hard. Don't give the answers yet: wait for my attempts, then mark them and show the worked solutions.`,
    summary: `Summarize this conversation as a short study recap: the key ideas, the bits I struggled with, and what to review next.`,
    cheat: `Make me a one-page cheat sheet for ${about}: the key definitions, formulas (in LaTeX), rules of thumb, and a tiny worked example. Dense but readable.`,
    mistakes: `What are the most common mistakes and misconceptions students have with ${about}? For each: the mistake, why it's tempting, and how to avoid it.`,
    visual: `Explain ${about} visually: use pictures from the internet ([[pic …]]) for the key structures or diagrams and walk me through what each part shows.${chat?.messages.some(m => m.images?.length) ? ' Point at parts of my images with [[snip …]] or [[mark …]] too.' : ''}`,
  }[k])
}

// study material: the open chat as plain text
function chatSource() {
  if (!chat) return ''
  return chat.messages.filter(m => (m.role === 'user' || m.role === 'assistant') && m.content && !m.error)
    .map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content.replace(/\[\[(snip|mark|pic|side|gallery)[^\]]*\]\]/g, '')}${(m.files || []).map(f => `\n[file ${f.name}]\n${f.text.slice(0, 20000)}`).join('')}`).join('\n\n')
}
async function task(kind, { topic = '', source = '', count = 10, ...extra }, busyEl, name = kind) {
  if (!S.settings.model) throw new Error('pick a model first')
  if (!topic && !source) throw new Error('give it a topic, or chat about something first')
  busyEl.innerHTML = `<div class="busy-note">${esc(shortModel(S.settings.model))} is writing your ${kind}…</div>`
  setMood('thinking', 60000)
  try { return await postJ('/api/task', { task: name, model: S.settings.model, topic, source, count, ...extra }) }
  finally { busyEl.innerHTML = ''; setMood('calm', 0) }
}

// ---- flashcards, with spaced repetition (SM-2, simplified)
async function loadDecks() { try { decks = await getJ('/api/decks') } catch { decks = [] } }
const saveDecks = () => putJ('/api/decks', decks).catch(e => toast(e.message, true))
const dueCards = d => d.cards.filter(c => (c.due || 0) <= Date.now())
function drawDecks() {
  const el = $('#decks')
  if (!decks.length) { el.innerHTML = '<div class="empty-note">no decks yet. make one from this chat, a topic, or select text in an answer → + flashcard</div>'; return }
  el.innerHTML = decks.map((d, i) => `<div class="deck"><div class="dt">${esc(d.title)}</div><div class="ds">${d.cards.length} cards · <span class="due">${dueCards(d).length} due</span>${d.topic ? ` · ${esc(d.topic)}` : ''}</div>
    <div class="row"><button data-study="${i}" class="primary"${dueCards(d).length ? '' : ' disabled'}>review</button><button data-cram="${i}">all cards</button><button data-del="${i}" class="del">delete</button></div></div>`).join('')
}
$('#decks').onclick = e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.study) startReview(decks[+b.dataset.study], false)
  if (b.dataset.cram) startReview(decks[+b.dataset.cram], true)
  if (b.dataset.del && confirm(`delete "${decks[+b.dataset.del].title}"?`)) { decks.splice(+b.dataset.del, 1); saveDecks(); drawDecks() }
}
async function makeCards({ topic = '', source = '' } = {}) {
  openDrawer('cards')
  topic ||= $('#cardsTopic').value.trim()
  source ||= topic ? '' : chatSource()
  try {
    const r = await task('flashcards', { topic, source, count: +$('#cardsCount').value }, $('#review'))
    $('#review').hidden = true
    const cards = (r.cards || []).filter(c => c.q && c.a).map(c => ({ q: String(c.q), a: String(c.a), due: 0, ivl: 0, ease: 2.5, reps: 0 }))
    if (!cards.length) throw new Error('no cards came back')
    const d = { id: newId(), title: r.title || topic || chat?.title || 'deck', topic, cards, created: Date.now(), chat: chat?.messages.length ? chat.id : null }
    decks.unshift(d); saveDecks(); drawDecks(); startReview(d, false)
    say(pick(HER.cards(cards.length)))
  } catch (e) { $('#review').hidden = true; toast(e.message, true) }
}
$('#cardsMake').onclick = () => makeCards()
async function addCardFromSelection(text) {
  let d = decks.find(x => x.id === 'picked')
  if (!d) { d = { id: 'picked', title: 'picked from answers', cards: [], created: Date.now() }; decks.push(d) }
  const q = await askText('new flashcard', { help: 'Front of the card (the question). The back is the text you picked.', value: `What is: ${text.split(/[.:\n]/)[0].slice(0, 80)}?` })
  if (!q) return
  d.cards.push({ q, a: text, due: 0, ivl: 0, ease: 2.5, reps: 0 }); saveDecks()
  toast('card added to "picked from answers"'); if (!$('#drawer').hidden) drawDecks()
}
let rv = null
function startReview(deck, all) {
  const queue = (all ? [...deck.cards] : dueCards(deck)).sort(() => Math.random() - 0.5)
  if (!queue.length) return toast('nothing due. come back later')
  rv = { deck, queue, all, done: 0, flipped: false }
  $('#review').hidden = false
  drawCard()
}
function drawCard() {
  const el = $('#review')
  if (!rv) { el.hidden = true; return }
  const c = rv.queue[0]
  if (!c) { el.innerHTML = `<div class="score"><div class="big">✓</div><div>${rv.done} cards reviewed</div></div><div class="actions"><button id="rvClose">done</button></div>`; $('#rvClose').onclick = () => { rv = null; drawCard(); drawDecks() }; say(pick(HER.cardsDone)); setMood('happy'); return }
  const next = g => { const i = { 1: 0, 2: 1, 3: 2, 4: 3 }[g]; return ['1m', fmtIvl(sm2(c, 2, true)), fmtIvl(sm2(c, 3, true)), fmtIvl(sm2(c, 4, true))][i] }
  el.innerHTML = `<div class="review-head"><span>${esc(rv.deck.title)} · ${rv.queue.length} left</span><button id="rvQuit">stop</button></div>
    <div class="flash${rv.flipped ? ' flipped' : ''}" id="flash"><div class="inner"><div class="face front"><div class="md">${renderMd(c.q, {})}</div></div><div class="face back"><div class="md">${renderMd(c.a, {})}</div></div></div></div>
    ${rv.flipped ? `<div class="card-actions">${[['again', 1], ['hard', 2], ['good', 3], ['easy', 4]].map(([t, g]) => `<button class="a${g}" data-g="${g}">${t}<small>${next(g)}</small></button>`).join('')}</div>` : '<div class="flip-hint">click or space to flip · 1–4 to grade</div>'}`
  $('#flash').onclick = () => { rv.flipped = !rv.flipped; drawCard() }
  $('#rvQuit').onclick = () => { rv = null; drawCard(); drawDecks() }
  for (const b of $$('[data-g]', el)) b.onclick = () => grade(+b.dataset.g)
}
function sm2(c, g, dry = false) { // returns the next interval in days; g: 1 again, 2 hard, 3 good, 4 easy
  let { ivl = 0, ease = 2.5, reps = 0 } = c
  if (g === 1) { reps = 0; ivl = 0; ease = Math.max(1.3, ease - 0.2) }
  else {
    ivl = reps === 0 ? (g === 4 ? 3 : 1) : reps === 1 ? (g === 2 ? 2 : g === 4 ? 6 : 4) : Math.round(ivl * (g === 2 ? 1.2 : g === 4 ? ease * 1.3 : ease))
    ease = Math.max(1.3, ease + (g === 2 ? -0.15 : g === 4 ? 0.15 : 0)); reps++
  }
  if (!dry) Object.assign(c, { ivl, ease, reps, due: g === 1 ? Date.now() + 60000 : Date.now() + ivl * 864e5 })
  return ivl
}
const fmtIvl = d => d >= 30 ? `${Math.round(d / 30)}mo` : `${d}d`
function grade(g) {
  const c = rv.queue.shift()
  sm2(c, g)
  if (g === 1) rv.queue.push(c) // again: see it again this session
  rv.done++; rv.flipped = false
  bump({ cards: 1 })
  saveDecks(); drawCard()
}

// ---- quiz
let qz = null
$('#quizMake').onclick = async () => {
  const topic = $('#quizTopic').value.trim()
  try {
    const r = await task('quiz', { topic, source: topic ? '' : chatSource(), count: +$('#quizCount').value }, $('#quizBox'))
    const qs = (r.questions || []).filter(q => q.q && Array.isArray(q.options) && q.options.length >= 2)
    if (!qs.length) throw new Error('no questions came back')
    qz = { title: r.title || topic || 'quiz', qs, i: 0, picks: [] }
    drawQuiz()
  } catch (e) { toast(e.message, true) }
}
function drawQuiz() {
  const el = $('#quizBox')
  if (!qz) { el.innerHTML = '<div class="empty-note">multiple choice, made from this chat or any topic. you get explanations as you go.</div>'; return }
  if (qz.i >= qz.qs.length) {
    const right = qz.picks.filter((p, i) => p === +qz.qs[i].answer).length, n = qz.qs.length
    if (!qz.saved) {
      qz.saved = true
      bump({ quizzes: 1, qright: right, qtotal: n })
      if (chat?.messages.length) {
        chat.quizzes = [...(chat.quizzes || []), { title: qz.title, right, n, time: Date.now(),
          wrong: qz.qs.map((q, i) => ({ q: q.q, mine: q.options[qz.picks[i]], correct: q.options[+q.answer], why: q.why })).filter((x, i) => qz.picks[i] !== +qz.qs[i].answer) }]
        saveChat()
      }
    }
    const s = `${right}/${n}`
    say(pick(right / n >= 0.8 ? HER.quizGood(s) : HER.quizBad(s))); setMood(right / n >= 0.8 ? 'happy' : 'worried', 3000)
    el.innerHTML = `<div class="score"><div class="big">${s}</div><div>${esc(qz.title)}</div></div><div class="qnav">${right < n ? '<button id="qzExplain" class="primary">go over my mistakes</button>' : ''}<button id="qzAgain">new quiz</button></div>`
    $('#qzAgain').onclick = () => { qz = null; drawQuiz() }
    const ex = $('#qzExplain')
    if (ex) ex.onclick = () => {
      const wrong = qz.qs.map((q, i) => ({ q, p: qz.picks[i] })).filter(x => x.p !== +x.q.answer)
      send(`I just took a quiz on ${qz.title} and got these wrong. For each, explain why the right answer is right and why mine was wrong, then give me one similar question to try:\n\n` +
        wrong.map((x, k) => `${k + 1}. ${x.q.q}\n   my answer: ${x.q.options[x.p]}\n   correct: ${x.q.options[+x.q.answer]}`).join('\n\n'))
    }
    return
  }
  const q = qz.qs[qz.i], p = qz.picks[qz.i], answered = p !== undefined
  el.innerHTML = `<div class="q"><div class="qn"><span>${esc(qz.title)}</span><span>${qz.i + 1}/${qz.qs.length}</span></div><div class="qt md">${renderMd(q.q, {})}</div>
    <div class="q-opts">${q.options.map((o, k) => `<button data-o="${k}"${answered ? ' disabled' : ''} class="${answered && k === +q.answer ? 'right' : answered && k === p ? 'wrong' : ''}">${'ABCD'[k] || k + 1}. ${renderMd(String(o), {}).replace(/^<p>|<\/p>\s*$/g, '')}</button>`).join('')}</div>
    ${answered ? `<div class="why md">${p === +q.answer ? '<b style="color:var(--teal)">right.</b> ' : '<b style="color:var(--blood)">nope.</b> '}${renderMd(q.why || '', {}).replace(/^<p>|<\/p>\s*$/g, '')}</div><div class="qnav"><button id="qzNext" class="primary">${qz.i + 1 < qz.qs.length ? 'next' : 'see score'}</button></div>` : ''}</div>`
  for (const b of $$('[data-o]', el)) b.onclick = () => { qz.picks[qz.i] = +b.dataset.o; drawQuiz() }
  if (answered) $('#qzNext').onclick = () => { qz.i++; drawQuiz() }
}

// ---- notes
async function loadNotes() { try { notes = await getJ('/api/notes') } catch { notes = [] } }
const saveNotes = () => putJ('/api/notes', notes).catch(e => toast(e.message, true))
function saveNote(n) { notes.unshift({ id: newId(), created: Date.now(), ...n }); saveNotes(); toast('saved to notes') ; viewNote(notes[0]) }
function drawNotes() {
  $('#notesList').innerHTML = notes.length ? notes.map((n, i) => `<div class="note-row" data-n="${i}"><span class="t">${esc(n.title)}</span><span class="d">${new Date(n.created).toLocaleDateString()}</span></div>`).join('')
    : '<div class="empty-note">no notes yet. make them from a chat, or "save as note" under any answer</div>'
}
$('#notesList').onclick = e => { const r = e.target.closest('[data-n]'); if (r) viewNote(notes[+r.dataset.n]) }
function viewNote(n) {
  openDrawer('notes')
  const v = $('#noteView')
  v.hidden = false
  v.innerHTML = `<div class="bar"><button id="nvClose" aria-label="close">${icon('x')}</button><button id="nvCopy">copy</button><button id="nvSave">export .md</button><button id="nvCards">flashcards</button><button id="nvDel" style="margin-left:auto;color:var(--blood)">delete</button></div><div class="md">${renderMd(n.markdown, {})}</div>`
  hydrate(v)
  $('#nvClose').onclick = () => { v.hidden = true }
  $('#nvCopy').onclick = () => { navigator.clipboard.writeText(n.markdown); toast('copied') }
  $('#nvSave').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`# ${n.title}\n\n${n.markdown}`], { type: 'text/markdown' })); a.download = n.title.replace(/[^\w -]+/g, '').slice(0, 60) + '.md'; a.click() }
  $('#nvCards').onclick = () => makeCards({ source: n.markdown })
  $('#nvDel').onclick = () => { if (!confirm('delete this note?')) return; notes.splice(notes.indexOf(n), 1); saveNotes(); v.hidden = true; drawNotes() }
  drawNotes()
}
$('#notesMake').onclick = async () => {
  const src = chatSource()
  if (!src) return toast('chat about something first')
  const focus = $('#notesTopic').value.trim()
  try {
    const r = await task('notes', { topic: focus ? `${focus}, as covered in the study material below` : '', source: src }, $('#noteView'))
    $('#noteView').hidden = false
    saveNote({ title: r.title || chat.title || 'notes', markdown: String(r.markdown || ''), chat: chat.id })
    say(pick(HER.notes))
  } catch (e) { toast(e.message, true) }
}

// ---------------------------------------------------------------- pomodoro
const pomo = { running: false, rest: false, left: 0, t: 0 }
function pomoReset() { pomo.running = false; pomo.left = (pomo.rest ? S.settings.pomodoro?.rest || 5 : S.settings.pomodoro?.work || 25) * 60; drawPomo() }
function drawPomo() {
  const m = Math.floor(pomo.left / 60), s = Math.floor(pomo.left % 60)
  $('#pomoTime').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  $('#pomoIcon').innerHTML = `<use href="#i-${pomo.rest ? 'cup' : 'timer'}"/>`
  $('#pomo').className = 'pill' + (pomo.running ? ' run' : '') + (pomo.rest ? ' rest' : '')
  document.title = pomo.running ? `${$('#pomoTime').textContent} ${pomo.rest ? 'break' : 'focus'} · lilith` : 'lilith'
}
$('#pomo').onclick = () => {
  pomo.running = !pomo.running; pomo.t = Date.now()
  if (pomo.running && !pomo.rest) say(pick(HER.focus))
  drawPomo()
}
$('#pomo').oncontextmenu = e => { e.preventDefault(); pomo.rest = false; pomoReset() }
setInterval(() => {
  if (!pomo.running) return
  const now = Date.now(); pomo.left -= (now - pomo.t) / 1000; pomo.t = now
  if (pomo.left <= 0) {
    ding(); setTimeout(ding, 350)
    say(pick(pomo.rest ? HER.restDone : HER.focusDone)); setMood('happy', 5000)
    if (!pomo.rest) { bump({ pomos: 1, minutes: S.settings.pomodoro?.work || 25 }); toast(`pomodoro #${today().pomos} today ✓`) }
    pomo.rest = !pomo.rest; pomoReset(); pomo.running = true; pomo.t = Date.now()
  }
  drawPomo()
}, 500)

// ---------------------------------------------------------------- empty-screen starters, keys
$('#empty').onclick = e => {
  const b = e.target.closest('[data-start]'); if (!b) return
  const v = b.dataset.start
  if (v === 'snip') return doSnip()
  if (v === 'tutor') { openDrawer('tutor'); return $('#studyTopic').focus() }
  send(v)
}
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (document.querySelector('dialog[open]')) return
    if (!$('#lightbox').hidden) return ($('#lightbox').hidden = true)
    if (!$('#jxView').hidden) return closeJargon()
    if (!$('#searchView').hidden) { if (!$('#svReader').hidden) { $('#svReader').hidden = true; $('#svResults').hidden = false; return $('#svInput').focus() } return closeSearch() }
    if (!$('#mapView').hidden) return closeMap()
    if (listenCtrl) return listenCtrl.abort()
    if (speaking()) return stopSpeaking()
    if (snipCtrl) return snipCtrl.abort()
    if (gen) return stop()
    selMenu.hidden = true; $('#modelMenu').hidden = true
  }
  if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); return $('#searchView').hidden ? openSearch(getSelection().toString().trim().slice(0, 200)) : closeSearch() }
  if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'j') { e.preventDefault(); return $('#jxView').hidden ? openJargon() : closeJargon() }
  if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === 'n') { e.preventDefault(); newChat() }
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); doSnip() }
  if (e.ctrlKey && e.key.toLowerCase() === 'b') { e.preventDefault(); $('#drawerBtn').click() }
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'm') { e.preventDefault(); return makeMap() }
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'e') { e.preventDefault(); return openDone() }
  if (e.ctrlKey && e.key.toLowerCase() === 'm') { e.preventDefault(); $('#modelBtn').click() }
  if (e.ctrlKey && e.key === '.') { e.preventDefault(); toggleFocus() }
  if (e.ctrlKey && e.key === '/') { e.preventDefault(); $('#helpDlg').showModal() }
  if (rv && !$('#review').hidden && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
    if (e.key === ' ') { e.preventDefault(); rv.flipped = !rv.flipped; drawCard() }
    if (rv.flipped && /^[1-4]$/.test(e.key)) grade(+e.key)
  }
})

// ---------------------------------------------------------------- study stats: streak and today's counts
let stats = {} // { 'YYYY-MM-DD': { msgs, cards, quizzes, qright, qtotal, pomos, minutes } }
const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA')
const today = () => (stats[dayKey()] ||= {})
async function loadStats() { try { stats = await getJ('/api/stats') } catch { stats = {} } }
let statsT = 0
function bump(o) {
  const t = today()
  for (const k in o) t[k] = (t[k] || 0) + o[k]
  clearTimeout(statsT); statsT = setTimeout(() => putJ('/api/stats', stats).catch(() => {}), 800)
  drawStatus()
}
function streak() {
  let n = 0
  const d = new Date()
  if (!Object.keys(stats[dayKey(d)] || {}).length) d.setDate(d.getDate() - 1) // today doesn't break it until it's over
  while (Object.keys(stats[dayKey(d)] || {}).length) { n++; d.setDate(d.getDate() - 1) }
  return n
}
function streakLine() {
  const t = stats[dayKey()] || {}, n = streak()
  const bits = [t.msgs ? `${t.msgs} asked` : '', t.cards ? `${t.cards} cards` : '', t.pomos ? `${t.pomos}◷` : '', t.quizzes ? `${t.qright}/${t.qtotal} quiz` : ''].filter(Boolean)
  return `<div><b>streak</b> <span id="streak">${n ? `${n} day${n === 1 ? '' : 's'} ♱` : 'none yet'}</span></div>${bits.length ? `<div><b>today</b> ${bits.join(' · ')}</div>` : ''}`
}

// ---------------------------------------------------------------- read aloud, talk instead of typing, focus mode
function plainSpeech(md) {
  return String(md)
    .replace(/```[\s\S]*?```/g, ' (code block) ')
    .replace(/\[\[\s*(?:snip|mark|pic|side|gallery)\s+[^\]|]*\|\s*([^\]]*)\]\]/g, ' ($1) ').replace(/\[\[[^\]]*\]\]/g, ' ')
    .replace(/\$\$[\s\S]+?\$\$/g, ' (formula) ')
    .replace(/\$([^$\n]+)\$/g, (_, t) => t.replace(/\\(frac|cdot|times|pi|sqrt)/g, ' $1 ').replace(/[\\{}^_]/g, ' '))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#+\s*/gm, '').replace(/[*_`>|#]/g, '').replace(/\s+/g, ' ').trim()
}
// read aloud: Kokoro (a human-sounding voice that runs offline in the server) one sentence-sized clip at a time,
// making the next clip while the current one plays. The browser's own voice is the fallback if Kokoro fails.
let reading = null // { ctrl, audio, btn }
const speaking = () => !!reading || speechSynthesis.speaking
function stopSpeaking() {
  if (reading) { reading.ctrl.abort(); reading.audio?.pause(); if (reading.btn) reading.btn.textContent = 'read aloud'; reading = null }
  speechSynthesis.cancel()
}
// sentences, packed into clips of up to ~240 characters (short enough to start fast, long enough to sound natural)
function speechChunks(text) {
  const parts = text.match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)\s*/g) || [text], out = []
  for (let s of parts) {
    s = s.trim(); if (!s) continue
    while (s.length > 240) { const cut = s.lastIndexOf(' ', 240) > 80 ? s.lastIndexOf(' ', 240) : 240; out.push(s.slice(0, cut)); s = s.slice(cut).trim() }
    if (out.length && out[out.length - 1].length + s.length < 240 && out.length > 1) out[out.length - 1] += ' ' + s
    else out.push(s)
  }
  return out
}
function systemSpeak(text, btn, speed = S.settings.voiceSpeed || 1) {
  const u = new SpeechSynthesisUtterance(text)
  const voices = speechSynthesis.getVoices()
  u.voice = voices.find(v => /Ava|Aria|Jenny|Emma/i.test(v.name) && /en/i.test(v.lang) && /Natural|Online/i.test(v.name)) || voices.find(v => /^en/i.test(v.lang)) || null
  u.rate = 1.05 * speed
  if (btn) { btn.textContent = 'stop reading'; u.onend = u.onerror = () => { btn.textContent = 'read aloud' } }
  speechSynthesis.speak(u)
}
async function kokoroSpeak(text, voice, btn, speed = S.settings.voiceSpeed || 1) {
  const ctrl = new AbortController(), me = { ctrl, audio: null, btn }
  reading = me
  if (btn) btn.textContent = 'stop reading'
  const clip = t => fetch('/api/tts', { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t, voice, speed }) })
    .then(async r => { if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`); return URL.createObjectURL(await r.blob()) })
  const chunks = speechChunks(text)
  let next = clip(chunks[0]), played = 0
  try {
    for (let i = 0; i < chunks.length; i++) {
      const src = await next
      if (reading !== me) return URL.revokeObjectURL(src)
      next = i + 1 < chunks.length ? clip(chunks[i + 1]) : null
      next?.catch(() => {})
      const a = me.audio = new Audio(src)
      await new Promise((done, fail) => { a.onended = done; a.onerror = () => fail(new Error('could not play the clip')); ctrl.signal.addEventListener('abort', done); a.play().catch(fail) })
      URL.revokeObjectURL(src); played++
      if (reading !== me) return
    }
  } catch (e) {
    if (ctrl.signal.aborted || reading !== me) return
    reading = null
    if (!played) { toast('the nice voice choked (' + e.message + '). using the robot one'); return systemSpeak(text, btn, speed) }
    toast('read aloud stopped: ' + e.message, true)
  }
  if (reading === me) { reading = null; if (btn) btn.textContent = 'read aloud' }
}
function speak(md, btn) {
  if (speaking()) { stopSpeaking(); return }
  const text = plainSpeech(md), voice = S.settings.voice || 'af_nicole'
  if (!text) return
  if (voice === 'system') systemSpeak(text, btn)
  else kokoroSpeak(text, voice, btn)
  say('fine, i\'ll read it to you. like a bedtime story ☾')
}
speechSynthesis.getVoices() // loads the list early

// the voice picker in settings
async function fillVoices(current) {
  const sel = $('#sVoice'), hint = $('#sVoiceHint')
  try {
    const r = await getJ('/api/tts?warm=1')
    const groups = [...new Set(r.voices.map(v => v.group))]
    sel.innerHTML = groups.map(g => `<optgroup label="${esc(g)}">` + r.voices.filter(v => v.group === g).map(v => `<option value="${esc(v.id)}">${esc(v.label)}</option>`).join('') + '</optgroup>').join('')
      + '<optgroup label="other"><option value="system">system voice (robotic, instant)</option></optgroup>'
    hint.textContent = r.error ? `voice model failed to load: ${r.error}` : r.ready ? '' : 'the voice model is loading (first time: downloads ~160 MB)'
  } catch { hint.textContent = 'could not reach the voice model' }
  sel.value = current
  if (sel.value !== current) sel.value = 'af_nicole'
}
const showSpeed = () => { $('#sVoiceSpeedOut').textContent = (+$('#sVoiceSpeed').value).toFixed(2).replace(/0$/, '') + '×' }
$('#sVoiceSpeed').oninput = showSpeed
$('#sVoiceTest').onclick = () => {
  stopSpeaking()
  const line = "Oh, you want to hear me? Fine. Pay attention, darling, I'm only saying this once."
  const v = $('#sVoice').value
  const sp = +$('#sVoiceSpeed').value || 1
  if (v === 'system') systemSpeak(line, null, sp); else kokoroSpeak(line, v, null, sp)
}
let rec = null
function setupMic() {
  if (window.lilithApp?.standalone) return setupDictation()
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SR) return
  $('#micBtn').hidden = false
  $('#micBtn').onclick = () => {
    if (rec) { rec.stop(); return }
    rec = new SR()
    rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true
    const base = input.value ? input.value.replace(/\s*$/, ' ') : ''
    rec.onresult = e => { input.value = base + [...e.results].map(r => r[0].transcript).join(''); autosize() }
    rec.onerror = e => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast(`mic: ${e.error}`, true) }
    rec.onend = () => { rec = null; $('#micBtn').classList.remove('on'); input.focus() }
    rec.start(); $('#micBtn').classList.add('on'); say("i'm listening. mumble clearly ♱")
  }
}
let listenCtrl = null
function setupDictation() {
  $('#micBtn').hidden = false
  $('#micBtn').title = 'talk instead of typing (Windows speech recognition; click again to stop)'
  $('#micBtn').onclick = async () => {
    if (listenCtrl) { listenCtrl.abort(); return }
    const ctrl = listenCtrl = new AbortController()
    const base = input.value ? input.value.replace(/\s*$/, ' ') : ''
    $('#micBtn').classList.add('on'); say("i'm listening. mumble clearly ♱")
    try {
      const res = await fetch('/api/listen', { method: 'POST', signal: ctrl.signal })
      const rd = res.body.getReader(), dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await rd.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let k
        while ((k = buf.indexOf('\n')) >= 0) {
          const j = JSON.parse(buf.slice(0, k)); buf = buf.slice(k + 1)
          if (j.part) { input.value = base + j.part; autosize() }
          if (j.error) toast(`mic: ${j.error}`, true)
          if (j.text === '' && !input.value.trim()) toast("didn't catch anything. closer to the mic?")
        }
      }
    } catch (e) { if (e.name !== 'AbortError') toast(`mic: ${e.message}`, true) }
    finally { listenCtrl = null; $('#micBtn').classList.remove('on'); input.focus() }
  }
}
// focus mode: the sidebar goes and the study drawer closes; a study tool you open on purpose still shows up
function toggleFocus(force) {
  const on = typeof force === 'boolean' ? force : !$('#app').classList.contains('focus')
  $('#app').classList.toggle('focus', on)
  $('#focusBtn').classList.toggle('on', on)
  localStorage.setItem('lilith.focus', on ? '1' : '')
  if (on && typeof force !== 'boolean') {
    $('#drawer').hidden = true; $('#drawerBtn').classList.remove('on')
    toast('focus mode · Ctrl . to come back')
  }
  if (typeof force !== 'boolean') input.focus()
}
$('#focusBtn').onclick = () => toggleFocus()
if (localStorage.getItem('lilith.focus')) toggleFocus(true)
$('#helpBtn').onclick = () => $('#helpDlg').showModal()

// ---------------------------------------------------------------- mind maps
// A map is { id, title, root, links, detail, web, chat, created }; a node is { label, note?, detail?, kind?, children? }.
let maps = []
async function loadMaps() { try { maps = await getJ('/api/maps') } catch { maps = [] } }
const saveMaps = () => putJ('/api/maps', maps).catch(e => toast(e.message, true))
const countNodes = n => n ? 1 + (n.children || []).reduce((a, c) => a + countNodes(c), 0) : 0
function drawMaps() {
  $('#mapsList').innerHTML = maps.length ? maps.map((m, i) => `<div class="map-row" data-map="${i}"><span class="t">${icon('tree')}${esc(m.title)}</span><span class="d">${countNodes(m.root)} nodes · ${new Date(m.created).toLocaleDateString()}</span><span class="x" data-delmap="${i}" title="delete" aria-label="delete map">${icon('x')}</span></div>`).join('')
    : '<div class="empty-note">no mind maps yet. make one from this chat or any topic (Ctrl Shift M)</div>'
}
$('#mapsList').onclick = e => {
  const d = e.target.closest('[data-delmap]')
  if (d) { e.stopPropagation(); if (confirm(`delete "${maps[+d.dataset.delmap].title}"?`)) { maps.splice(+d.dataset.delmap, 1); saveMaps(); drawMaps() } return }
  const r = e.target.closest('[data-map]')
  if (r) openMap(maps[+r.dataset.map])
}
const KINDS = { concept: '◆', process: '⟳', example: '✎', formula: '∑', fact: '•', person: '☺', date: '◷', cause: '↣', effect: '⇒', warning: '⚠' }
// what the model sent, made safe: labels are text, unknown kinds dropped, empty nodes gone
function cleanNode(n, depth = 0) {
  if (!n || typeof n !== 'object') return null
  const label = String(n.label ?? '').replace(/\s+/g, ' ').trim()
  if (!label) return null
  const out = { label: label.slice(0, 90) }
  const note = String(n.note ?? '').trim(), detail = String(n.detail ?? '').trim()
  if (note) out.note = note
  if (detail && detail !== note) out.detail = detail
  if (KINDS[n.kind]) out.kind = n.kind
  const kids = Array.isArray(n.children) && depth < 10 ? n.children.map(c => cleanNode(c, depth + 1)).filter(Boolean) : []
  if (kids.length) out.children = kids
  return out
}
const cleanLinks = ls => (Array.isArray(ls) ? ls : []).filter(l => l && l.from && l.to && String(l.from).trim().toLowerCase() !== String(l.to).trim().toLowerCase())
  .map(l => ({ from: String(l.from).trim(), to: String(l.to).trim(), ...(l.label ? { label: String(l.label).trim().slice(0, 40) } : {}) })).slice(0, 16)
// any model builds the map in small steps on the server (outline, each branch, links, details); it streams in,
// so the map opens as soon as the outline exists and grows while you look at it
let mapBuilding = null
async function makeMap({ topic = $('#mapTopic').value.trim(), open = true, web = $('#mapWeb').checked, detail = $('#mapDetail').value, source = '' } = {}) {
  openDrawer('map')
  if (!S.settings.model) return toast('pick a model first', true)
  if (mapBuilding) return toast('already drawing a map. patience')
  const passed = !!source
  source ||= topic ? '' : chatSource()
  if (!topic && !source) return toast('give it a topic, or chat about something first')
  const query = web ? (topic || chat?.title || '') : ''
  const busy = $('#mapBusy'), ctrl = new AbortController()
  let m = null
  const status = text => {
    busy.innerHTML = `<div class="busy-note">${esc(shortModel(S.settings.model))}: ${esc(text)} <button class="mb-stop">stop</button></div>`
    busy.querySelector('.mb-stop').onclick = () => ctrl.abort()
    if (m) { mv.deepening = { map: m, text }; if (mv.map === m) mapCount() }
  }
  mapBuilding = ctrl
  setMood('thinking', 600000); say('drawing your map. one branch at a time ✺')
  status('starting…')
  try {
    const res = await fetch('/api/mapbuild', { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: S.settings.model, topic, source, detail, web: !!query, query }) })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`)
    const rd = res.body.getReader(), dec = new TextDecoder()
    let buf = '', final = null
    const take = j => {
      if (j.error) throw new Error(j.error)
      const got = j.map || j.done
      if (got) {
        const root = cleanNode(got.root)
        if (root) {
          if (!m) {
            m = { id: newId(), title: String(got.title || root.label), root, links: cleanLinks(got.links), detail, web: !!query,
              chat: chat?.messages.length && !topic && !passed ? chat.id : null, created: Date.now() }
            maps.unshift(m); drawMaps()
            if (open) openMap(m)
          } else {
            m.root = root; m.links = cleanLinks(got.links)
            if (mv.map === m && !$('#mapView').hidden) { drawMap(); mapCount(); if (!mv.touched) fitMap(); if (mv.sel && nodeAt(mv.sel)) showNodePanel() }
          }
          saveMaps(); drawMaps()
        }
      }
      if (j.text) status(j.text)
      if (j.done) final = j.done
    }
    for (;;) {
      const { value, done } = await rd.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let k
      while ((k = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, k); buf = buf.slice(k + 1); if (line.trim()) take(JSON.parse(line)) }
    }
    if (!final && !m) throw new Error('no map came back. Try again, or a bigger model.')
    say(`mind map done. ${countNodes(m.root)} nodes of pure knowledge ✺`); setMood('happy')
    return m
  } catch (e) {
    if (e.name === 'AbortError') toast(m ? `stopped. kept what was drawn (${countNodes(m.root)} nodes)` : 'stopped')
    else toast(m ? `${e.message} (kept ${countNodes(m.root)} nodes)` : e.message, true)
    setMood('calm', 0)
    return m
  } finally {
    mapBuilding = null; busy.innerHTML = ''
    if (m) { mv.deepening = null; if (mv.map === m) mapCount() }
  }
}
$('#mapMake').onclick = () => makeMap()
$('#mapTopic').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); makeMap() } }

const BRANCH = ['#e8336f', '#a58bdc', '#7fd6e8', '#c9a865', '#ff8fb8', '#7fe8a8', '#c9b6ff', '#ff9a5c']
let measure
function textW(t, font) { measure ||= document.createElement('canvas').getContext('2d'); measure.font = font; return measure.measureText(t).width }
function wrapText(t, max, font) {
  const words = String(t).split(/\s+/), lines = []
  let cur = ''
  for (const w of words) { const next = cur ? cur + ' ' + w : w; if (cur && textW(next, font) > max) { lines.push(cur); cur = w } else cur = next }
  if (cur) lines.push(cur)
  return lines.slice(0, 3)
}
// labels as they're shown: the model often writes LaTeX ($\mu$, \Delta T, x^2), which is noise in a box, so it
// becomes plain symbols. The stored label is untouched (find, links and exports to chat still see the original).
const TEX = { alpha: 'α', beta: 'β', gamma: 'γ', Gamma: 'Γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ',
  kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ', varphi: 'φ', Phi: 'Φ',
  chi: 'χ', psi: 'ψ', Psi: 'Ψ', omega: 'ω', Omega: 'Ω', times: '×', cdot: '·', div: '÷', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  approx: '≈', sim: '∼', propto: '∝', infty: '∞', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', partial: '∂', nabla: '∇', sum: 'Σ', int: '∫',
  sqrt: '√', degree: '°', circ: '°', in: '∈', ldots: '…', dots: '…' }
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺', n: 'ⁿ' }
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '-': '₋', '+': '₊' }
function plainLabel(s) {
  s = String(s ?? '')
  if (!/[\\$^_]/.test(s)) return s
  return s.replace(/\$/g, '')
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\([A-Za-z]+)/g, (m, w) => TEX[w] ?? w)
    .replace(/\^\{([^}]*)\}|\^(\w)/g, (m, a, b) => [...(a ?? b)].map(c => SUP[c] ?? c).join(''))
    .replace(/_\{([^}]*)\}|_(\d)/g, (m, a, b) => [...(a ?? b)].map(c => SUB[c] ?? c).join(''))
    .replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}
// lay the map out on both sides of the centre, like a hand-drawn mind map: main branches split between right and
// left so both halves are about as tall, leaves stacked, parents centred on their children. Each node gets side
// 1 (right), -1 (left) or 0 (the centre); coordinates are shifted so the whole thing starts at 0,0.
function layoutMap(root, collapsed) {
  const all = []
  const walk = (n, depth, path, branch, side) => {
    const font = depth === 0 ? '600 18px Segoe UI' : depth === 1 ? '600 14.5px Segoe UI' : '13.5px Segoe UI'
    const lh = depth === 0 ? 23 : depth === 1 ? 19 : 18
    const glyph = depth > 0 && KINDS[n.kind] ? 17 : 0
    const lines = wrapText(plainLabel(n.label) || '?', depth === 0 ? 190 : 170, font)
    const w = Math.ceil(Math.max(...lines.map(l => textW(l, font)))) + (depth === 0 ? 40 : 28) + glyph, h = lines.length * lh + (depth === 0 ? 24 : 14)
    const kids = n.children || []
    const node = { n, depth, path, branch, side, lines, font, lh, w, h, glyph, kids: [], hasKids: kids.length > 0, open: depth === 0 || !collapsed.has(path) }
    all.push(node)
    if (node.open) node.kids = kids.map((c, i) => walk(c, depth + 1, `${path}.${i}`, depth === 0 ? i : branch, side))
    return node
  }
  const top = walk(root, 0, '0', -1, 0)
  // how tall each main branch will be, then the split that evens out the two sides (keeping their order)
  const tall = nd => nd.kids.length ? nd.kids.reduce((a, k) => a + tall(k), 0) + (nd.depth === 1 ? 14 : 0) : nd.h + 12
  const hs = top.kids.map(tall), total = hs.reduce((a, b) => a + b, 0)
  let cut = top.kids.length, best = Infinity
  if (top.kids.length > 1) for (let i = 1, acc = 0; i < top.kids.length; i++) { acc += hs[i - 1]; const d = Math.abs(total - 2 * acc); if (d < best) { best = d; cut = i } }
  const setSide = (nd, s) => { nd.side = s; nd.kids.forEach(k => setSide(k, s)) }
  top.kids.forEach((k, i) => setSide(k, i < cut ? 1 : -1))
  for (const side of [1, -1]) {
    const mine = top.kids.filter(k => k.side === side)
    if (!mine.length) continue
    // vertical: stack the leaves, centre the parents, then centre the whole side on the root
    let y = 0
    const place = nd => {
      if (!nd.kids.length) { nd.y = y + nd.h / 2; y += nd.h + 12; return }
      nd.kids.forEach(place)
      nd.y = (nd.kids[0].y + nd.kids.at(-1).y) / 2
      if (nd.depth === 1) y += 14 // a little air between main branches
    }
    mine.forEach(place)
    const shift = -(y - 12) / 2, nodes = all.filter(n => n.side === side)
    for (const nd of nodes) nd.y += shift
    // horizontal: columns by depth, growing away from the centre; on the left, boxes hug their parent's side
    const colW = []
    for (const nd of nodes) colW[nd.depth] = Math.max(colW[nd.depth] || 0, nd.w)
    const edge = [top.w / 2 + 70]
    for (let d = 2; d < colW.length; d++) edge[d - 1] = edge[d - 2] + colW[d - 1] + 70
    for (const nd of nodes) nd.x = side === 1 ? edge[nd.depth - 1] : -edge[nd.depth - 1] - nd.w
  }
  top.x = -top.w / 2; top.y = 0
  const x0 = Math.min(...all.map(n => n.x)), y0 = Math.min(...all.map(n => n.y - n.h / 2))
  const x1 = Math.max(...all.map(n => n.x + n.w)), y1 = Math.max(...all.map(n => n.y + n.h / 2))
  for (const nd of all) { nd.x -= x0; nd.y -= y0 }
  return { nodes: all, top, width: x1 - x0, height: y1 - y0 }
}
const hexA = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0')
// dashed curves between related nodes in different branches, with what relates them
function linkSvg(layout, links, light, bg, sel = '') {
  if (!links?.length) return { paths: '', labels: '' }
  const selNode = sel && layout.nodes.find(n => n.path === sel)
  const by = new Map()
  for (const nd of layout.nodes) { const k = nd.n.label.toLowerCase(); if (!by.has(k)) by.set(k, nd) }
  let paths = '', labels = ''
  const col = light ? '#7a5cc8' : '#c9b6ff'
  for (const l of links) {
    const a = by.get(l.from.toLowerCase()), b = by.get(l.to.toLowerCase())
    if (!a || !b || a === b) continue
    const ax = a.x + a.w / 2, ay = a.y, bx = b.x + b.w / 2, by2 = b.y
    const dx = bx - ax, dy = by2 - ay, len = Math.hypot(dx, dy) || 1, bend = Math.min(170, len * 0.32)
    const cx = (ax + bx) / 2 - dy / len * bend, cy = (ay + by2) / 2 + dx / len * bend
    // on screen, only the links of the selected node are labelled and bright; exports (no selection given) label them all
    const lit = selNode ? a === selNode || b === selNode : light
    paths += `<path class="xlink" d="M${ax},${ay} Q${cx},${cy} ${bx},${by2}" fill="none" stroke="${col}" stroke-width="${lit ? 2 : 1.4}" stroke-dasharray="5 5" stroke-opacity="${lit ? 0.9 : light ? 0.6 : 0.28}"/>`
    if (l.label && lit) labels += `<text x="${(ax + 2 * cx + bx) / 4}" y="${(ay + 2 * cy + by2) / 4 + 4}" text-anchor="middle" fill="${col}" stroke="${bg}" stroke-width="4" paint-order="stroke" style="font:italic 12px Segoe UI">${esc(l.label)}</text>`
  }
  return { paths, labels }
}
function mapSvg(layout, { theme = 'dark', sel = '', links = null, hits = null, busy = '', interactive = false } = {}) {
  const light = theme === 'light'
  const ink = light ? '#1d1424' : '#e9e1ee', bg = light ? '#ffffff' : '#0e0a13'
  let tree = '', nodes = ''
  const walk = nd => {
    for (const k of nd.kids) {
      const c = BRANCH[k.branch % BRANCH.length]
      // from the parent's outer side to the child's inner side (mirrored on the left)
      const x1 = k.side === 1 ? nd.x + nd.w : nd.x, y1 = nd.y, x2 = k.side === 1 ? k.x : k.x + k.w, y2 = k.y, mx = (x1 + x2) / 2
      tree += `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="${k.depth === 1 ? 3 : 2}" stroke-opacity="${light ? 0.8 : 0.7}"/>`
      walk(k)
    }
  }
  walk(layout.top)
  const hitSet = new Set(hits || [])
  for (const nd of layout.nodes) {
    const c = nd.depth === 0 ? '#e8336f' : BRANCH[nd.branch % BRANCH.length]
    const fill = nd.depth === 0 ? c : nd.depth === 1 ? hexA(c, light ? 0.2 : 0.22) : light ? hexA(c, 0.08) : '#17111f'
    const stroke = nd.depth === 0 ? c : hexA(c, nd.depth === 1 ? 1 : 0.6)
    const tc = nd.depth === 0 ? '#fff' : ink
    const ty = nd.y - (nd.lines.length * nd.lh) / 2 + nd.lh * 0.75
    const cx = nd.x + nd.glyph + (nd.w - nd.glyph) / 2
    const text = nd.lines.map((l, i) => `<text x="${cx}" y="${ty + i * nd.lh}" text-anchor="middle" fill="${tc}" style="font:${nd.font}">${esc(l)}</text>`).join('')
    const glyph = nd.glyph ? `<text x="${nd.x + 13}" y="${nd.y + 5}" text-anchor="middle" fill="${c}" style="font:600 13px Segoe UI Symbol, Segoe UI"><title>${nd.n.kind}</title>${KINDS[nd.n.kind]}</text>` : ''
    const dot = nd.n.detail && nd.depth > 0 ? `<circle cx="${nd.x + nd.w - 6}" cy="${nd.y - nd.h / 2 + 6}" r="2.4" fill="${c}"/>` : ''
    // the fold control sits just outside the box, on the side the branches grow: folded, a "+N" pill saying how
    // much is hidden (always shown); open, a small "−" that only appears on hover or when the node is selected
    let knob = ''
    if (nd.hasKids && nd.depth > 0) {
      const out = nd.side === 1 ? nd.x + nd.w : nd.x
      if (nd.open) knob = !interactive ? '' : `<g class="knob open" data-toggle="${nd.path}"><title>fold</title><circle cx="${out + nd.side * 9}" cy="${nd.y}" r="8" fill="${bg}" stroke="${c}" stroke-width="1.5"/><text x="${out + nd.side * 9}" y="${nd.y + 4}" text-anchor="middle" fill="${c}" style="font:700 12px Segoe UI">−</text></g>`
      else {
        const hidden = countNodes(nd.n) - 1, label = `+${hidden}`, pw = textW(label, '700 11.5px Segoe UI') + 14, px = nd.side === 1 ? out + 6 : out - 6 - pw
        knob = `<g class="knob shut" data-toggle="${nd.path}"><title>${hidden} hidden: click to unfold</title><rect x="${px}" y="${nd.y - 9}" width="${pw}" height="18" rx="9" fill="${hexA(c, light ? 0.18 : 0.25)}" stroke="${c}" stroke-width="1.2"/><text x="${px + pw / 2}" y="${nd.y + 4}" text-anchor="middle" fill="${light ? ink : c}" style="font:700 11.5px Segoe UI">${label}</text></g>`
      }
    }
    const cls = ['node', nd.path === sel && 'sel', hitSet.has(nd.path) && 'hit', nd.path === busy && 'busy'].filter(Boolean).join(' ')
    nodes += `<g class="${cls}" data-path="${nd.path}"><title>${esc(plainLabel(nd.n.note || nd.n.label))}</title><rect class="box" x="${nd.x}" y="${nd.y - nd.h / 2}" width="${nd.w}" height="${nd.h}" rx="${nd.depth === 0 ? 16 : 10}" fill="${fill}" stroke="${stroke}" stroke-width="${nd.depth === 0 ? 0 : 1.5}"/>${glyph}${dot}${text}${knob}</g>`
  }
  const x = linkSvg(layout, links, light, bg, sel)
  return tree + x.paths + nodes + x.labels
}
// the map as markdown: main branches as headings, the rest as nested bullets with their details
function mapOutline(m, { h1 = true } = {}) {
  const r = m.root, out = []
  if (h1) out.push(`# ${m.title}`, '')
  if (r.note) out.push(r.note, '')
  if (r.detail) out.push(r.detail, '')
  const bullets = (n, d) => {
    out.push(`${'  '.repeat(d)}- **${n.label}**${n.kind ? ` _(${n.kind})_` : ''}${n.note ? `: ${n.note}` : ''}${n.detail ? `  \n${'  '.repeat(d + 1)}${n.detail.replace(/\n+/g, ' ')}` : ''}`)
    for (const k of n.children || []) bullets(k, d + 1)
  }
  for (const b of r.children || []) {
    out.push(`## ${b.label}`, '')
    if (b.note) out.push(b.note, '')
    if (b.detail) out.push(b.detail, '')
    for (const k of b.children || []) bullets(k, 0)
    out.push('')
  }
  if (m.links?.length) out.push('## Connections', '', ...m.links.map(l => `- **${l.from}** ↔ **${l.to}**${l.label ? `: ${l.label}` : ''}`), '')
  return out.join('\n')
}

const mv = { map: null, collapsed: new Set(), x: 0, y: 0, k: 1, sel: '', layout: null, hits: [], hitI: -1, links: true, busy: '', busyMap: null, deepening: null }
function nodeAt(path, root = mv.map.root) { let n = root; for (const i of path.split('.').slice(1)) n = n?.children?.[+i]; return n }
function pathLabels(path, root = mv.map.root) { const out = []; let n = root; out.push(n.label); for (const i of path.split('.').slice(1)) { n = n.children[+i]; out.push(n.label) } return out }
const parentPath = p => p.split('.').slice(0, -1).join('.')
function unfoldTo(path) { const parts = path.split('.'); for (let i = 1; i < parts.length; i++) mv.collapsed.delete(parts.slice(0, i).join('.')) }
function foldFrom(depth) {
  mv.collapsed = new Set()
  const walk = (n, path, d) => { if (d >= depth && n.children?.length) mv.collapsed.add(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`, d + 1)) }
  walk(mv.map.root, '0', 0)
}
// ---- editing helpers: undo/redo, folds that survive moves, paths of nodes
// undo / redo for the open map: snapshots of its tree, links and title before each edit
const mapHist = { id: null, undo: [], redo: [] }
const snapMap = m => JSON.stringify({ root: m.root, links: m.links || [], title: m.title })
function pushUndo(m = mv.map) {
  if (!m) return
  if (mapHist.id !== m.id) { mapHist.id = m.id; mapHist.undo = []; mapHist.redo = [] }
  mapHist.undo.push(snapMap(m))
  if (mapHist.undo.length > 60) mapHist.undo.shift()
  mapHist.redo = []
}
function undoMap(redo = false) {
  const m = mv.map, from = redo ? mapHist.redo : mapHist.undo, to = redo ? mapHist.undo : mapHist.redo
  if (!m || mapHist.id !== m.id || !from.length) return toast(redo ? 'nothing to redo' : 'nothing to undo')
  to.push(snapMap(m))
  const s = JSON.parse(from.pop())
  m.root = s.root; m.links = s.links; m.title = s.title
  $('#mvTitle').textContent = m.title
  saveMaps(); drawMaps(); mapCount()
  if (mv.sel && !nodeAt(mv.sel)) mv.sel = ''
  drawMap()
  if (mv.sel) showNodePanel(); else $('#mvNote').hidden = true
  toast(redo ? 'redone' : 'undone')
}
function pathOf(target, n = mv.map.root, path = '0') {
  if (n === target) return path
  for (const [i, c] of (n.children || []).entries()) { const p = pathOf(target, c, `${path}.${i}`); if (p) return p }
  return ''
}
// folds are stored by path, and an edit that removes or moves nodes shifts paths: remember the folded nodes
// themselves around the edit, then find their new paths
function keepFolds(edit) {
  const folded = new Set([...mv.collapsed].map(p => nodeAt(p)).filter(Boolean))
  const r = edit()
  mv.collapsed = new Set()
  const walk = (n, path) => { if (folded.has(n)) mv.collapsed.add(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`)) }
  walk(mv.map.root, '0')
  return r
}
function renameNode(path, label) {
  const n = nodeAt(path)
  if (!n || !label || label === n.label) return
  pushUndo()
  if (path === '0' && mv.map.title === n.label) { mv.map.title = label; $('#mvTitle').textContent = label }
  for (const l of mv.map.links || []) { if (l.from === n.label) l.from = label; if (l.to === n.label) l.to = label }
  n.label = label
  saveMaps(); drawMaps(); drawMap(); if (mv.sel) showNodePanel()
}
// a new branch under a node, named right there in the map (Tab, or "+ child")
function addChild(path) {
  const n = nodeAt(path)
  if (!n) return
  pushUndo()
  ;(n.children ||= []).push({ label: 'new idea' })
  mv.collapsed.delete(path)
  saveMaps(); mapCount()
  const np = `${path}.${n.children.length - 1}`
  selectNode(np)
  editInline(np, { fresh: true })
}
function deleteNode(path) {
  if (!path || path === '0') return
  const n = nodeAt(path), kids = countNodes(n) - 1
  pushUndo()
  keepFolds(() => {
    const p = nodeAt(parentPath(path))
    p.children.splice(+path.split('.').at(-1), 1)
    if (!p.children.length) delete p.children
  })
  saveMaps(); mapCount(); drawMaps()
  selectNode(parentPath(path))
  toast(`deleted "${plainLabel(n.label)}"${kids ? ` and ${kids} under it` : ''} · Ctrl+Z to undo`)
}
// drag a node onto another: it (and everything under it) becomes that node's last branch
function moveNode(from, to) {
  const n = nodeAt(from), target = nodeAt(to)
  if (!n || !target || from === '0' || to === parentPath(from) || to === from || to.startsWith(from + '.')) return
  pushUndo()
  keepFolds(() => {
    const par = nodeAt(parentPath(from))
    par.children.splice(+from.split('.').at(-1), 1)
    if (!par.children.length) delete par.children
    ;(target.children ||= []).push(n)
  })
  saveMaps(); drawMaps()
  selectNode(pathOf(n))
  toast(`moved "${plainLabel(n.label)}" under "${plainLabel(target.label)}" · Ctrl+Z to undo`)
}
// rename in place: a text box over the node. Enter or clicking away keeps it, Esc cancels.
// A fresh node (just added) is removed again if it's cancelled or left empty.
function editInline(path, { fresh = false } = {}) {
  const nd = mv.layout?.nodes.find(n => n.path === path)
  if (!nd) return
  $('.mv-edit')?.remove()
  const sr = $('#mvSvgEl').getBoundingClientRect(), vr = $('#mapView').getBoundingClientRect()
  const inp = document.createElement('input')
  inp.className = 'mv-edit'; inp.value = nd.n.label; inp.spellcheck = true; inp.setAttribute('aria-label', 'branch name')
  const w = Math.max(nd.w * mv.k, 180)
  Object.assign(inp.style, {
    left: `${sr.left - vr.left + mv.x + (nd.x + nd.w / 2) * mv.k - w / 2}px`, top: `${sr.top - vr.top + mv.y + nd.y * mv.k}px`,
    width: `${w}px`, fontSize: `${Math.min(18, Math.max(13, 14.5 * mv.k))}px`,
  })
  $('#mapView').append(inp)
  inp.focus(); inp.select()
  let over = false
  const finish = keep => {
    if (over) return
    over = true; inp.remove()
    const label = inp.value.replace(/\s+/g, ' ').trim().slice(0, 90)
    if (fresh) {
      if (keep && label) { nodeAt(path).label = label; saveMaps(); drawMap(); showNodePanel() }
      else { // nothing named: take the empty branch back out, and its undo step with it
        const par = nodeAt(parentPath(path)); par.children.pop(); if (!par.children.length) delete par.children
        mapHist.undo.pop(); saveMaps(); mapCount(); selectNode(parentPath(path))
      }
    } else if (keep) renameNode(path, label)
    $('#mvSvgEl').focus({ preventScroll: true })
  }
  inp.addEventListener('keydown', e => {
    e.stopPropagation() // keep Esc, Delete and the arrows away from the map and the app
    if (e.key === 'Enter') { e.preventDefault(); finish(true) }
    if (e.key === 'Escape') { e.preventDefault(); finish(false) }
    if (e.key === 'Tab') { e.preventDefault(); finish(true); if (nodeAt(path)) addChild(path) } // keep going: a branch under this one
  })
  inp.addEventListener('blur', () => finish(true))
}
function mapCount() {
  const m = mv.map
  const d = mv.deepening?.map === m ? ` · ${mv.deepening.text}` : ''
  $('#mvCount').textContent = `${countNodes(m.root)} nodes${m.links?.length ? ` · ${m.links.length} links` : ''}${m.web ? ' · researched' : ''}${d}`
}
function openMap(m, { select = '' } = {}) {
  if (!m) return toast('that map is gone', true)
  mv.map = m; mv.sel = ''; mv.hits = []; mv.hitI = -1; mv.touched = false
  $('#mvFind').value = ''; $('#mvFindN').textContent = ''
  if (countNodes(m.root) > 60) foldFrom(3); else mv.collapsed = new Set() // big maps open three levels deep: branches, their parts, and the specifics
  $('#mvTitle').textContent = m.title
  mapCount()
  $('#mapView').hidden = false
  $('#mvNote').hidden = true
  drawMap(); fitMap()
  if (select) selectNode(select, { center: true })
  $('#mvSvgEl').focus({ preventScroll: true })
}
function closeMap() { $('#mapView').hidden = true }
function drawMap() {
  mv.layout = layoutMap(mv.map.root, mv.collapsed)
  $('#mvSvgEl').innerHTML = `<g id="mvG" transform="translate(${mv.x},${mv.y}) scale(${mv.k})">${mapSvg(mv.layout, { sel: mv.sel, links: mv.links ? mv.map.links : null, hits: mv.hits, busy: mv.busyMap === mv.map ? mv.busy : '', interactive: true })}</g>`
}
const applyView = () => $('#mvG')?.setAttribute('transform', `translate(${mv.x},${mv.y}) scale(${mv.k})`)
function fitMap() {
  const r = $('#mvSvgEl').getBoundingClientRect(), L = mv.layout
  mv.k = Math.max(0.15, Math.min(1.3, (r.width - 80) / L.width, (r.height - 80) / L.height))
  mv.x = (r.width - L.width * mv.k) / 2; mv.y = (r.height - L.height * mv.k) / 2
  applyView()
}
function centerOn(path) {
  const nd = mv.layout?.nodes.find(n => n.path === path)
  if (!nd) return
  const r = $('#mvSvgEl').getBoundingClientRect()
  mv.k = Math.max(mv.k, 0.75)
  mv.x = r.width * 0.6 - (nd.x + nd.w / 2) * mv.k; mv.y = r.height * 0.42 - nd.y * mv.k
  applyView()
}
function selectNode(path, { center = false } = {}) {
  mv.sel = path
  if (!path) { $('#mvNote').hidden = true; return drawMap() }
  unfoldTo(path)
  drawMap(); showNodePanel()
  if (center) centerOn(path)
}
function showNodePanel() {
  const n = nodeAt(mv.sel), el = $('#mvNote')
  if (!n) { el.hidden = true; return }
  const trail = pathLabels(mv.sel)
  el.hidden = false
  el.innerHTML = `${trail.length > 1 ? `<div class="mvn-trail">${trail.slice(0, -1).map(t => esc(plainLabel(t))).join(' <i>›</i> ')}</div>` : ''}
    <div class="mvn-head"><b>${esc(plainLabel(n.label))}</b>${n.kind ? `<span class="mvn-kind">${KINDS[n.kind]} ${n.kind}</span>` : ''}</div>
    ${n.note ? `<div class="mvn-n md">${renderMd(n.note, {})}</div>` : ''}
    ${n.detail ? `<div class="mvn-d md">${renderMd(n.detail, {})}</div>` : ''}
    ${n.children?.length ? `<div class="mvn-kids">${n.children.length} branch${n.children.length === 1 ? '' : 'es'}: ${n.children.map(c => esc(plainLabel(c.label))).join(' · ')}</div>` : ''}
    <div class="mvn-acts">
      <button data-mv="explain" class="primary" title="Enter">explain</button>
      <button data-mv="quiz">quiz me</button>
      <button data-mv="expand" title="E: more branches under this one, written by the model">${mv.busyMap === mv.map && mv.busy === mv.sel ? 'growing…' : '✺ expand'}</button>
      <button data-mv="search" title="search your web browser for exactly this">${icon('search')} look up</button>
      <button data-mv="add" title="Tab: add a branch under this one">+ branch</button>
      <button data-mv="rename" title="F2 or double-click">rename</button>
      ${mv.sel !== '0' ? '<button data-mv="del" class="danger" title="Delete">delete</button>' : ''}
    </div>`
  hydrate(el)
}
async function nodeAction(act, path = mv.sel) {
  if (!mv.map || !path) return
  const n = nodeAt(path), trail = pathLabels(path)
  if (act === 'explain' || act === 'quiz') {
    if (gen) return toast('still answering. esc stops it')
    closeMap()
    if (act === 'explain') return send(`From my mind map of ${trail[0]}: explain "${trail.at(-1)}"${trail.length > 2 ? ` (under ${trail.slice(1, -1).join(' → ')})` : ''}. What is it, why does it matter, and how does it connect to the rest? Use an example, and a picture if one helps.`)
    return send(`Ask me one question that checks I understand "${trail.at(-1)}" (part of ${trail[0]}). Wait for my answer, then tell me how I did.`)
  }
  if (act === 'expand') return expandNode(path)
  if (act === 'search') return browserSearch(plainLabel(n.label)) // exactly what's written on the node, nothing added
  if (act === 'add') return addChild(path)
  if (act === 'rename') return editInline(path)
  if (act === 'del') return deleteNode(path)
}
$('#mvNote').onclick = e => { const b = e.target.closest('[data-mv]'); if (b) nodeAction(b.dataset.mv) }
// more branches under a node, written by the model (and researched on the web if the map was)
async function expandNode(path, { map = mv.map, center = true, quiet = false } = {}) {
  if (mv.busy) { if (!quiet) toast('already growing a branch. patience'); return false }
  if (!S.settings.model) { toast('pick a model first', true); return false }
  const m = map, n = nodeAt(path, m.root), trail = pathLabels(path, m.root)
  if (!n) return false
  const shown = () => mv.map === m && !$('#mapView').hidden
  mv.busy = path; mv.busyMap = m
  if (shown()) { drawMap(); if (mv.sel === path) showNodePanel() }
  if (!quiet) { say(`growing "${n.label}"… ✺`); setMood('thinking', 90000) }
  let added = 0
  try {
    const r = await postJ('/api/task', { task: 'mapexpand', model: S.settings.model, topic: m.root.label, trail, existing: (n.children || []).map(c => c.label),
      detail: m.detail || 'normal', web: !!m.web })
    const have = new Set((n.children || []).map(c => c.label.toLowerCase()))
    const kids = (r.children || []).map(c => cleanNode(c)).filter(k => k && !have.has(k.label.toLowerCase()))
    if (!kids.length) throw new Error('nothing new came back. Try again, or a bigger model.')
    if (m === mv.map) pushUndo(m)
    n.children = [...(n.children || []), ...kids]
    added = kids.length
    saveMaps(); drawMaps()
    if (!quiet) { say(`+${kids.length} branches under "${n.label}". you're welcome ✺`); setMood('happy') }
    if (mv.map === m) mv.collapsed.delete(path)
  } catch (e) { if (!quiet) { toast(e.message, true); setMood('calm', 0) } }
  finally {
    mv.busy = ''; mv.busyMap = null
    if (shown()) { mapCount(); drawMap(); if (mv.sel) showNodePanel(); if (center) centerOn(path) }
  }
  return added
}
// find in map: every node whose label, note or detail matches; Enter steps through them
function findInMap() {
  const q = $('#mvFind').value.trim().toLowerCase()
  mv.hits = []; mv.hitI = -1
  if (q) {
    const walk = (n, path) => { if ([n.label, n.note, n.detail].some(t => t && t.toLowerCase().includes(q))) mv.hits.push(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`)) }
    walk(mv.map.root, '0')
    for (const p of mv.hits) unfoldTo(p)
  }
  $('#mvFindN').textContent = q ? (mv.hits.length ? `${mv.hits.length}` : 'none') : ''
  drawMap()
}
$('#mvFind').oninput = findInMap
$('#mvFind').onkeydown = e => {
  if (e.key === 'Escape') { e.stopPropagation(); if (e.target.value) { e.target.value = ''; findInMap() } else $('#mvSvgEl').focus(); return }
  if (e.key !== 'Enter' || !mv.hits.length) return
  e.preventDefault()
  mv.hitI = (mv.hitI + (e.shiftKey ? mv.hits.length - 1 : 1)) % mv.hits.length
  $('#mvFindN').textContent = `${mv.hitI + 1}/${mv.hits.length}`
  selectNode(mv.hits[mv.hitI], { center: true })
}
// ask about this map: goes to the chat with the whole map as context
$('#mvAsk').onkeydown = e => {
  if (e.key === 'Escape') { e.stopPropagation(); e.target.blur(); return }
  if (e.key !== 'Enter' || !e.target.value.trim()) return
  e.preventDefault()
  if (gen) return toast('still answering. esc stops it')
  const q = e.target.value.trim(), m = mv.map
  e.target.value = ''
  closeMap()
  send(q, { extraSystem: `The student is looking at their mind map "${m.title}" while asking this. The map, as an outline:\n\n${mapOutline(m)}\n\nAnswer with the map in mind and name the branches you draw on. If the map is missing something important or gets something wrong, say so.` })
}
{
  const svg = $('#mvSvgEl')
  let drag = null
  // press on a node and drag: move it onto another node. Press on empty space and drag: pan.
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    mv.touched = true
    const g = e.target.closest('.node')
    if (g && g.dataset.path !== '0' && !e.target.closest('[data-toggle]')) drag = { node: g.dataset.path, g, x: e.clientX, y: e.clientY, moved: false, target: '', over: null }
    else drag = { x: e.clientX, y: e.clientY, ox: mv.x, oy: mv.y, moved: false }
  })
  addEventListener('pointermove', e => {
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 5) {
      drag.moved = true
      if (drag.node) { drag.g.classList.add('dragging'); svg.classList.add('moving') } else svg.classList.add('drag')
    }
    if (!drag.moved) return
    if (!drag.node) { mv.x = drag.ox + dx; mv.y = drag.oy + dy; return applyView() }
    drag.g.setAttribute('transform', `translate(${dx / mv.k},${dy / mv.k})`)
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#mvSvgEl .node')
    const t = over && over !== drag.g ? over.dataset.path : ''
    const ok = t && t !== parentPath(drag.node) && !t.startsWith(drag.node + '.')
    drag.over?.classList.remove('drop')
    drag.over = ok ? over : null; drag.target = ok ? t : ''
    drag.over?.classList.add('drop')
  })
  addEventListener('pointerup', () => {
    svg.classList.remove('drag', 'moving')
    if (drag?.node && drag.moved) { if (drag.target) moveNode(drag.node, drag.target); else drawMap() }
    setTimeout(() => { drag = null })
  })
  svg.addEventListener('wheel', e => {
    e.preventDefault(); mv.touched = true
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
    const k = Math.max(0.15, Math.min(3, mv.k * Math.exp(-e.deltaY * 0.0015)))
    mv.x = px - (px - mv.x) * (k / mv.k); mv.y = py - (py - mv.y) * (k / mv.k); mv.k = k
    applyView()
  }, { passive: false })
  svg.addEventListener('click', e => {
    if (drag?.moved) return
    const t = e.target.closest('[data-toggle]')
    if (t) { const p = t.dataset.toggle; mv.collapsed.has(p) ? mv.collapsed.delete(p) : mv.collapsed.add(p); return drawMap() }
    const g = e.target.closest('.node')
    selectNode(g ? g.dataset.path : '')
  })
  // double-click a node to rename it in place
  svg.addEventListener('dblclick', e => {
    if (e.target.closest('[data-toggle]')) return
    const g = e.target.closest('.node'); if (!g) return
    e.preventDefault()
    editInline(g.dataset.path)
  })
}
// keys inside the map
addEventListener('keydown', e => {
  if ($('#mapView').hidden || !mv.map || !$('#searchView').hidden || !$('#jxView').hidden || document.querySelector('dialog[open]')) return
  if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#mvFind').focus(); $('#mvFind').select(); return }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
  if (e.ctrlKey && !e.altKey && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) { e.preventDefault(); return undoMap(e.key.toLowerCase() === 'y' || e.shiftKey) }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const sel = mv.sel
  if (!sel) { if (/^Arrow/.test(e.key)) { e.preventDefault(); selectNode('0', { center: true }) } return }
  const go = p => { e.preventDefault(); if (p) selectNode(p, { center: true }) }
  const me = mv.layout.nodes.find(n => n.path === sel)
  // left and right follow the picture: on the right half, → goes out to the branches and ← back towards the centre;
  // on the left half it's mirrored. From the centre, ← and → pick the first branch on that side.
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const dir = e.key === 'ArrowRight' ? 1 : -1
    if (sel === '0') return go(mv.layout.top.kids.find(k => k.side === dir)?.path)
    if (me.side !== dir) return go(parentPath(sel))
    const n = nodeAt(sel)
    if (!n.children?.length) return e.preventDefault()
    mv.collapsed.delete(sel)
    return go(`${sel}.0`)
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { // the next node up or down in the same column, same side
    if (!me || sel === '0') return e.preventDefault()
    const col = mv.layout.nodes.filter(n => n.depth === me.depth && n.side === me.side).sort((a, b) => a.y - b.y)
    return go(col[col.indexOf(me) + (e.key === 'ArrowUp' ? -1 : 1)]?.path)
  }
  if (e.key === ' ') { e.preventDefault(); if (sel !== '0' && nodeAt(sel).children?.length) { mv.collapsed.has(sel) ? mv.collapsed.delete(sel) : mv.collapsed.add(sel); drawMap() } return }
  if (e.key === 'Tab') { e.preventDefault(); return addChild(sel) }
  if (e.key === 'e' || e.key === 'E') { e.preventDefault(); return expandNode(sel) }
  if (e.key === 'f' || e.key === 'F') { e.preventDefault(); return fitMap() }
  if (e.key === 'Enter') { e.preventDefault(); return nodeAction('explain') }
  if (e.key === 'F2') { e.preventDefault(); return editInline(sel) }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return deleteNode(sel) }
})
// export: one menu instead of four buttons
$('#mvExport').onclick = e => { e.stopPropagation(); const p = $('#mvExportPop'); p.hidden = !p.hidden; $('#mvExport').setAttribute('aria-expanded', String(!p.hidden)) }
$('#mvExportPop').addEventListener('click', () => { $('#mvExportPop').hidden = true; $('#mvExport').setAttribute('aria-expanded', 'false') })
addEventListener('pointerdown', e => { if (!$('#mvExportPop').hidden && !e.target.closest('.mv-menu')) { $('#mvExportPop').hidden = true; $('#mvExport').setAttribute('aria-expanded', 'false') } })
$('#mvClose').onclick = closeMap
$('#mvFit').onclick = fitMap
$('#mvExpand').onclick = () => { mv.collapsed.clear(); drawMap(); fitMap() }
$('#mvFold').onclick = () => { foldFrom(1); drawMap(); fitMap() }
$('#mvLinks').onclick = () => { mv.links = !mv.links; $('#mvLinks').classList.toggle('on', mv.links); drawMap() }
function svgDoc(theme) {
  const L = layoutMap(mv.map.root, mv.collapsed), pad = 40
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width + pad * 2}" height="${L.height + pad * 2}" viewBox="${-pad} ${-pad} ${L.width + pad * 2} ${L.height + pad * 2}"><rect x="${-pad}" y="${-pad}" width="100%" height="100%" fill="${theme === 'light' ? '#fff' : '#0e0a13'}"/>${mapSvg(L, { theme, links: mv.links ? mv.map.links : null })}</svg>`
}
const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
const fileName = s => String(s || 'lilith').replace(/[^\w \-().,]+/g, '').trim().slice(0, 70) || 'lilith'
$('#mvSvg').onclick = () => { download(new Blob([svgDoc('dark')], { type: 'image/svg+xml' }), fileName(mv.map.title) + '.svg'); toast('SVG saved to your Downloads') }
$('#mvPng').onclick = async () => {
  const src = svgDoc('dark'), img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  await img.decode()
  const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2
  const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0)
  c.toBlob(b => { download(b, fileName(mv.map.title) + '.png'); toast('PNG saved to your Downloads') }, 'image/png')
}
$('#mvMd').onclick = () => { download(new Blob([mapOutline(mv.map)], { type: 'text/markdown' }), fileName(mv.map.title) + '.md'); toast('outline saved to your Downloads') }
$('#mvNoteBtn').onclick = () => { const m = mv.map; closeMap(); saveNote({ title: `${m.title} (mind map)`, markdown: mapOutline(m, { h1: false }), chat: m.chat }) }

// ---------------------------------------------------------------- a text box in a dialog (the standalone app has no prompt())
function askText(title, { help = '', value = '' } = {}) {
  const d = $('#askDlg'), inp = $('#askInput')
  $('#askTitle').textContent = title
  $('#askHelp').textContent = help; $('#askHelp').hidden = !help
  inp.value = value
  d.returnValue = ''
  d.showModal(); inp.focus(); inp.select()
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? inp.value.trim() || null : null), { once: true }))
}
$('#askInput').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#askDlg').close('ok') } }

// ---------------------------------------------------------------- direct search: the web, pictures, and your own stuff
const sv = { kind: 'web', results: [], i: -1, ctrl: null, page: null, ran: '', engine: '' }
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }
const hostPathOf = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, '') + x.pathname).replace(/\/$/, '') } catch { return u } }
const svQ = () => $('#svInput').value.trim()
function openSearch(q = '', kind = '') {
  if (kind) sv.kind = kind
  $('#searchView').hidden = false
  $('#svReader').hidden = true; $('#svResults').hidden = false
  if (q) $('#svInput').value = q
  drawKinds(); drawActs()
  $('#svInput').focus(); $('#svInput').select()
  if (q) runSearch()
  else if (!sv.results.length) drawResults()
}
function closeSearch() { sv.ctrl?.abort(); $('#searchView').hidden = true }
function drawKinds() {
  for (const b of $$('#svKinds button')) b.classList.toggle('on', b.dataset.k === sv.kind)
  $('#svInput').placeholder = { web: 'search the web…', images: 'search for pictures and diagrams…', local: 'search your chats, notes, flashcards and mind maps…' }[sv.kind]
}
function drawActs() {
  const q = svQ()
  $('#svActs').innerHTML = q ? `<button data-x="ask" class="primary" title="Ctrl Enter">${icon('send')} ask lilith</button><button data-x="map">${icon('tree')} researched mind map</button><button data-x="cards">${icon('quiz')} flashcards</button><button data-x="notes">${icon('file')} notes</button><span class="sv-q-echo">“${esc(q.slice(0, 80))}”</span>` : ''
}
$('#svKinds').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; sv.kind = b.dataset.k; drawKinds(); $('#svInput').focus(); if (svQ()) runSearch(); else drawResults() }
let svT = 0
$('#svInput').addEventListener('input', () => { drawActs(); if (sv.kind === 'local') { clearTimeout(svT); svT = setTimeout(runSearch, 160) } })
$('#svInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); return svAct('ask') }
  if (e.key === 'Enter') { e.preventDefault(); if (sv.ran === sv.kind + '\n' + svQ() && sv.results.length) return openResult(Math.max(0, sv.i)); return runSearch() }
  if (e.key === 'Tab') {
    e.preventDefault()
    const ks = ['web', 'images', 'local']
    sv.kind = ks[(ks.indexOf(sv.kind) + (e.shiftKey ? 2 : 1)) % 3]; drawKinds()
    if (svQ()) runSearch(); else drawResults()
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (!sv.results.length) return
    const step = sv.kind === 'images' ? 4 : 1
    sv.i = Math.max(0, Math.min(sv.results.length - 1, sv.i + (e.key === 'ArrowDown' ? step : -step)))
    for (const el of $$('#svResults [data-r]')) el.classList.toggle('cur', +el.dataset.r === sv.i)
    $(`#svResults [data-r="${sv.i}"]`)?.scrollIntoView({ block: 'nearest' })
  }
})
$('#svClose').onclick = closeSearch
$('#searchView').addEventListener('mousedown', e => { if (e.target.id === 'searchView') closeSearch() })
$('#searchBtn').onclick = () => openSearch(getSelection().toString().trim().slice(0, 200))
async function runSearch() {
  const q = svQ(), kind = sv.kind
  if (!q) return drawResults()
  sv.ctrl?.abort()
  const ctrl = sv.ctrl = new AbortController()
  $('#svReader').hidden = true; $('#svResults').hidden = false
  if (kind !== 'local') $('#svResults').innerHTML = `<div class="busy-note">${kind === 'images' ? 'finding pictures of' : 'searching the web for'} “${esc(q)}”…</div>`
  try {
    const j = await getJ(`/api/search?kind=${kind}&q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
    if (ctrl !== sv.ctrl) return
    sv.results = j.results || []; sv.i = -1; sv.ran = kind + '\n' + q; sv.engine = j.engine || ''
    drawResults()
  } catch (e) {
    if (e.name === 'AbortError' || ctrl !== sv.ctrl) return
    sv.results = []; sv.ran = ''
    $('#svResults').innerHTML = `<div class="empty-note err">${esc(e.message)}</div>`
  }
}
function markTerms(html, q) {
  const ws = (q.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'+#.-]*/gu) || []).filter(w => w.length > 1).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return ws.length ? html.replace(new RegExp(`<[^>]*>|&#?\\w+;|(${ws.join('|')})`, 'gi'), (m, term) => term ? `<mark>${term}</mark>` : m) : html
}
const LOCAL_KIND = { chat: 'chat', note: 'note', card: 'flashcard', map: 'mind map' }
function drawResults() {
  const el = $('#svResults'), q = svQ(), rs = sv.results
  if (!q || sv.ran !== sv.kind + '\n' + q) {
    el.innerHTML = `<div class="sv-empty">${{
      web: 'type, then <kbd>Enter</kbd>. results come straight from the search engine: read a page right here, or hand it to lilith.',
      images: 'diagrams, figures, photos. click one to see it big, or add it to your message so the model can look at it.',
      local: 'everything you\'ve made in here: chats, notes, flashcards and mind map nodes. results show up as you type.' }[sv.kind]}</div>`
    return
  }
  if (!rs.length) { el.innerHTML = `<div class="empty-note">nothing for “${esc(q)}”${sv.kind === 'local' ? ' in your stuff. try the web (Tab)' : ''}</div>`; return }
  if (sv.kind === 'web') {
    el.innerHTML = `<div class="sv-meta">${rs.length} results · ${esc(sv.engine)}</div>` + rs.map((r, i) => !r.url
      ? `<div class="sv-r sv-answer" data-r="${i}"><div class="sv-t">${esc(r.title)}</div><div class="sv-s">${esc(r.snippet)}</div></div>`
      : `<div class="sv-r" data-r="${i}"><div class="sv-u"><img src="https://icons.duckduckgo.com/ip3/${esc(hostOf(r.url))}.ico" alt="" loading="lazy" referrerpolicy="no-referrer">${esc(hostPathOf(r.url).slice(0, 90))}${r.date ? ` · ${esc(r.date)}` : ''}</div>
        <div class="sv-t">${markTerms(esc(r.title), q)}</div><div class="sv-s">${markTerms(esc(r.snippet.slice(0, 320)), q)}</div>
        <div class="sv-ra"><button data-a="read">read here</button><button data-a="ask">ask about it</button><button data-a="map">map it</button><button data-a="open">open ${icon('link')}</button></div></div>`).join('')
  } else if (sv.kind === 'images') {
    el.innerHTML = `<div class="sv-meta">${rs.length} pictures · ${esc(sv.engine)}</div><div class="sv-grid">` + rs.map((r, i) => `<figure class="sv-img" data-r="${i}"><div class="sv-imgf"><img src="${proxied(r.image)}" alt="${esc(r.title)}" loading="lazy"></div><figcaption>${esc(r.title || hostOf(r.page))}</figcaption>
      <div class="sv-ra"><button data-a="ask">ask about it</button><button data-a="add">add to message</button>${r.page ? `<button data-a="open">source ${icon('link')}</button>` : ''}</div></figure>`).join('') + '</div>'
  } else {
    el.innerHTML = rs.map((r, i) => `<div class="sv-r sv-local" data-r="${i}"><div class="sv-u"><span class="sv-kind k-${r.kind}">${LOCAL_KIND[r.kind]}</span>${esc(r.kind === 'card' ? r.deck : r.kind === 'map' ? r.map : r.date ? new Date(r.date).toLocaleDateString() : '')}</div>
      <div class="sv-t">${markTerms(esc(r.title), q)}</div>${r.snippet ? `<div class="sv-s">${markTerms(esc(r.snippet), q)}</div>` : ''}</div>`).join('')
  }
  for (const x of $$('[data-r]', el)) x.classList.toggle('cur', +x.dataset.r === sv.i)
}
$('#svResults').addEventListener('error', e => { if (e.target.tagName === 'IMG') { if (e.target.closest('.sv-img')) e.target.closest('.sv-img').remove(); else e.target.remove() } }, true)
$('#svResults').onclick = e => {
  const r = e.target.closest('[data-r]'); if (!r) return
  sv.i = +r.dataset.r
  openResult(sv.i, e.target.closest('[data-a]')?.dataset.a)
}
async function openResult(i, act) {
  const r = sv.results[i]; if (!r) return
  if (sv.kind === 'web') {
    if (!r.url) return
    act ||= 'read'
    if (act === 'open') return window.open(r.url, '_blank', 'noopener')
    if (act === 'read') return readPage(r)
    if (act === 'ask') {
      const q = await askText('ask about this page', { help: r.title, value: svQ() }); if (!q) return
      const p = await pageFor(r); if (!p) return
      return askAboutPage(p, q)
    }
    const p = await pageFor(r); if (!p) return
    if (act === 'map') return pageTo('map', p)
  }
  if (sv.kind === 'images') {
    if (act === 'open') return window.open(r.page, '_blank', 'noopener')
    if (act === 'add' || act === 'ask') {
      const q = act === 'ask' ? await askText('ask about this picture', { help: r.title || hostOf(r.page) }) : ''
      if (act === 'ask' && !q) return
      if (act === 'ask' && gen) return toast('still answering. esc stops it')
      try { const b = await (await fetch(proxied(r.image))).blob(); await addImageBlob(b, r.title.slice(0, 60)) } catch (e) { return toast(`couldn't add it: ${e.message}`, true) }
      if (act === 'add') return toast('added to your message. ask away')
      closeSearch(); closeMap()
      return send(`${q}${r.page ? `\n\n(the picture is from ${r.page})` : ''}`)
    }
    return lightbox(proxied(r.image), r.title || hostOf(r.page))
  }
  if (sv.kind === 'local') {
    closeSearch()
    if (r.kind === 'chat') {
      closeMap(); await openChat(r.id)
      if (r.at != null) { const m = $(`#log .msg[data-i="${r.at}"]`); if (m) { m.scrollIntoView({ block: 'center' }); m.classList.add('flash'); setTimeout(() => m.classList.remove('flash'), 1800) } }
      return
    }
    if (r.kind === 'note') { closeMap(); const n = notes.find(x => x.id === r.id); return n ? viewNote(n) : toast('that note is gone', true) }
    if (r.kind === 'map') return openMap(maps.find(m => m.id === r.id), { select: r.path })
    if (r.kind === 'card') {
      closeMap(); openDrawer('cards')
      const d = decks.find(x => (x.id || x.title) === r.id)
      toast(d ? `in "${d.title}": ${r.title}` : 'that deck is gone', !d)
    }
  }
}
// the reader: a page's text inside the app, and what to do with it
async function pageFor(r) {
  if (sv.page?.src === r.url) return sv.page
  try { toast(`reading ${hostOf(r.url)}…`); const p = await getJ('/api/read?url=' + encodeURIComponent(r.url)); return (sv.page = { ...p, title: p.title || r.title, src: r.url }) }
  catch (e) { toast(`couldn't read it: ${e.message}`, true); return null }
}
async function readPage(r) {
  sv.sel = ''
  const el = $('#svReader')
  el.hidden = false; $('#svResults').hidden = true
  el.innerHTML = `<div class="sv-rbar"><button data-p="back">‹ results</button></div><div class="busy-note">reading ${esc(hostOf(r.url))}…</div>`
  let p
  try { p = sv.page?.src === r.url ? sv.page : (sv.page = { ...(await getJ('/api/read?url=' + encodeURIComponent(r.url))), src: r.url }); p.title ||= r.title }
  catch (e) { el.innerHTML = `<div class="sv-rbar"><button data-p="back">‹ results</button><span class="grow"></span><button data-p="open">open in browser ${icon('link')}</button></div><div class="empty-note err">couldn't read it here: ${esc(e.message)}</div>`; sv.page = { src: r.url, url: r.url, failed: true }; return }
  const paras = p.text.split(/\n+/).map(s => s.trim()).filter(s => /[\p{L}\p{N}]{2}/u.test(s))
  el.innerHTML = `<div class="sv-rbar"><button data-p="back">‹ results</button><span class="grow"></span><button data-p="map">mind map</button><button data-p="cards">flashcards</button><button data-p="notes">notes</button><button data-p="open">open ${icon('link')}</button></div>
    <div class="sv-askbar"><input id="svPageQ" placeholder="ask about this page… (select text first to ask about just that part)" spellcheck="true" aria-label="ask about this page"><button data-p="ask" class="primary">ask</button></div>
    <h3 class="sv-rt">${esc(p.title)}</h3><div class="sv-ru">${esc(p.url)} · ${kfmt(p.length)} chars${p.length > p.text.length ? ' (showing the start)' : ''}</div>
    <article class="sv-text">${paras.map(s => `<p>${markTerms(esc(s), svQ())}</p>`).join('')}</article>`
  el.scrollTop = 0
  const q = $('#svPageQ')
  q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); askAboutPage(sv.page, q.value.trim(), readerSelection()) } }
}
// text selected inside the page being read. Clicking into the ask box clears the page's selection, so it's
// remembered as you select, and only forgotten when you click back into the page (or open another one)
document.addEventListener('selectionchange', () => {
  const text = $('#svReader .sv-text'), q = $('#svPageQ'), sel = getSelection()
  if (!text || !q || !sel?.anchorNode || !text.contains(sel.anchorNode)) return
  sv.sel = sel.isCollapsed ? '' : sel.toString().trim().slice(0, 4000)
  q.placeholder = sv.sel ? `ask about the selected passage (${sv.sel.length} characters)…` : 'ask about this page… (select text first to ask about just that part)'
  q.classList.toggle('passage', !!sv.sel)
})
const readerSelection = () => sv.sel || ''
$('#svReader').onclick = e => {
  const b = e.target.closest('[data-p]'); if (!b) return
  const a = b.dataset.p, p = sv.page
  if (a === 'back') { $('#svReader').hidden = true; $('#svResults').hidden = false; return $('#svInput').focus() }
  if (a === 'open') return window.open(p.url, '_blank', 'noopener')
  if (a === 'ask') return askAboutPage(p, $('#svPageQ')?.value.trim() || '', readerSelection())
  pageTo(a, p)
}
const pageText = p => `${p.title}\n${p.url}\n\n${p.text}`
// hand a page to the chat with your question; a passage you selected is quoted so the answer is about that part
function askAboutPage(p, question = '', passage = '') {
  if (gen) return toast('still answering. esc stops it')
  const text = p.text.slice(0, TEXT_MAX())
  pending.push({ kind: 'file', name: hostPathOf(p.url).slice(0, 60), text, cut: p.text.length > text.length }); drawChips()
  closeSearch(); closeMap()
  const quote = passage ? `This passage from the attached page ("${p.title}"):\n\n> ${passage.replace(/\n+/g, '\n> ')}\n\n` : ''
  if (quote) return send(quote + (question || 'Explain it: what does it mean, and why does it matter?'))
  send(question ? `Using the attached page ("${p.title}"): ${question}` : `Go through the attached page ("${p.title}"): what are its key points, and what should I take away from it?`)
}
async function pageTo(what, p) {
  closeSearch()
  if (what === 'map') { closeMap(); return makeMap({ topic: '', source: pageText(p), web: false }) }
  if (what === 'cards') return makeCards({ source: pageText(p) })
  if (what === 'notes') {
    openDrawer('notes')
    try { const r = await task('notes', { source: pageText(p) }, $('#noteView')); saveNote({ title: r.title || p.title, markdown: `${String(r.markdown || '')}\n\n*source: [${p.title}](${p.url})*` }); say(pick(HER.notes)) }
    catch (e) { toast(e.message, true) }
  }
}
// the buttons over the results: send the query on to lilith or the study tools
function svAct(x) {
  const q = svQ(); if (!q) return
  if (x === 'ask') { if (gen) return toast('still answering. esc stops it'); closeSearch(); closeMap(); return send(q) }
  closeSearch(); closeMap()
  if (x === 'map') return makeMap({ topic: q, web: true })
  if (x === 'cards') return makeCards({ topic: q })
  if (x === 'notes') {
    openDrawer('notes')
    task('notes', { topic: q }, $('#noteView')).then(r => { saveNote({ title: r.title || q, markdown: String(r.markdown || '') }); say(pick(HER.notes)) }).catch(e => toast(e.message, true))
  }
}
$('#svActs').onclick = e => { const b = e.target.closest('[data-x]'); if (b) svAct(b.dataset.x) }

// ---------------------------------------------------------------- done studying: recap + study pack PDF
const linked = () => ({
  notes: notes.filter(n => n.chat && n.chat === chat?.id),
  decks: decks.filter(d => d.chat && d.chat === chat?.id),
  map: maps.find(m => m.chat && m.chat === chat?.id),
  quizzes: chat?.quizzes || [],
})
function sessionStats() {
  const ms = chat.messages.filter(m => m.time)
  const mins = ms.length > 1 ? Math.max(1, Math.round((ms.at(-1).time + (ms.at(-1).ms || 0) - ms[0].time) / 60000)) : 0
  const L = linked()
  return {
    mins, asked: chat.messages.filter(m => m.role === 'user').length,
    snips: chat.messages.reduce((a, m) => a + (m.images?.length || 0), 0),
    cards: L.decks.reduce((a, d) => a + d.cards.length, 0),
    quiz: L.quizzes.length ? `${L.quizzes.reduce((a, q) => a + q.right, 0)}/${L.quizzes.reduce((a, q) => a + q.n, 0)}` : '–',
  }
}
function openDone() {
  if (!chat?.messages.some(m => m.role === 'assistant' && m.content)) return toast('nothing to wrap up yet. study something first')
  const st = sessionStats(), L = linked()
  $('#doneStats').innerHTML = [[st.mins ? `${st.mins}m` : '–', 'studied'], [st.asked, 'questions'], [st.snips, 'snips'], [st.quiz, 'quiz score']]
    .map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('')
  $('#xMapInfo').textContent = L.map ? `(${L.map.title})` : "(none yet: i'll make one)"
  $('#xNotesInfo').textContent = L.notes.length ? `(${L.notes.length})` : "(none yet: i'll write them)"
  $('#xCardsInfo').textContent = L.decks.length ? `(${st.cards} cards)` : '(none from this chat)'
  $('#xCards').disabled = !L.decks.length; $('#xCards').checked = !!L.decks.length
  $('#xQuizInfo').textContent = L.quizzes.length ? `(${L.quizzes.length} taken)` : '(none taken)'
  $('#xQuiz').disabled = !L.quizzes.length; $('#xQuiz').checked = !!L.quizzes.length
  $('#doneBusy').innerHTML = ''; $('#doneGo').disabled = false
  $('#doneDlg').showModal()
  say("done already? fine. let's pack up what you learned ✓")
}
$('#doneBtn').onclick = openDone
$('#doneGo').onclick = e => { e.preventDefault(); exportPack() }

const PRINT_CSS = `
@page { size: A4; }
@font-face { font-family: "Cormorant"; src: url(/vendor/fonts/cormorant-600-italic.woff2) format("woff2"); font-weight: 600; font-style: italic; }
@font-face { font-family: "Cormorant"; src: url(/vendor/fonts/cormorant-700-normal.woff2) format("woff2"); font-weight: 700; font-style: normal; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font: 11pt/1.55 "Segoe UI", system-ui, sans-serif; color: #1d1424; margin: 0; }
h1, h2, h3 { font-family: Cormorant, Georgia, serif; color: #12091a; line-height: 1.15; break-after: avoid; text-wrap: balance; }
.cover { border-bottom: 3px solid #e8336f; padding-bottom: 14px; margin-bottom: 18px; }
.cover h1 { font-size: 34pt; font-style: italic; font-weight: 600; margin: 0 0 6px; letter-spacing: -0.01em; }
.cover .sub { color: #6b5d75; font-size: 10pt; }
.statrow { display: flex; gap: 10px; margin-top: 14px; }
.statrow div { flex: 1; border: 1px solid #e6dcea; border-radius: 8px; padding: 6px 10px; }
.statrow b { display: block; font: 700 18pt Cormorant, Georgia, serif; font-variant-numeric: lining-nums tabular-nums; }
.statrow span { font-size: 8pt; color: #6b5d75; font-variant: all-small-caps; letter-spacing: .04em; }
section { margin-bottom: 18px; }
section.page { break-before: page; }
header.cover + section.page { break-before: auto; }
section > h2 { font-size: 21pt; border-bottom: 1px solid #eadfee; padding-bottom: 4px; margin: 0 0 10px; }
section > h2::before { content: "† "; color: #e8336f; font-weight: normal; }
.md p { margin: 0 0 .7em; } .md ul, .md ol { margin: 0 0 .7em; padding-left: 1.3em; } .md li::marker { color: #e8336f; }
.md h1 { font-size: 15pt; } .md h2 { font-size: 13pt; } .md h3 { font-size: 11.5pt; }
.md code { font: 9pt Consolas, monospace; background: #f4eef7; padding: 1px 4px; border-radius: 4px; color: #5b2a86; }
.md pre { background: #f8f4fa; border: 1px solid #eadfee; border-radius: 8px; padding: 8px 10px; white-space: pre-wrap; break-inside: avoid; }
.md pre code { background: none; padding: 0; color: #2a2030; }
.md pre .head { display: none; }
.md blockquote { margin: 0 0 .7em; padding: 6px 12px; color: #4f4258; background: #faf6fb; border-radius: 6px; font-style: italic; }
.md table, table.grid { border-collapse: collapse; margin: 0 0 .8em; font-size: 10pt; width: 100%; }
.md th, .md td, table.grid th, table.grid td { border: 1px solid #e3d8e8; padding: 4px 8px; text-align: left; vertical-align: top; }
.md th, table.grid th { background: #f6f0f8; }
table.grid tr { break-inside: avoid; }
.md a { color: #0e7490; text-decoration: none; }
.md img { max-width: 100%; }
.hljs-keyword, .hljs-built_in { color: #c0265b; } .hljs-string { color: #08795a; } .hljs-number, .hljs-literal { color: #a15c00; } .hljs-comment { color: #8a7b96; font-style: italic; } .hljs-title, .hljs-function { color: #5b2a86; }
figure { margin: .4em 0 .9em; break-inside: avoid; }
figcaption { font-size: 9pt; color: #6b5d75; margin-top: 3px; }
figcaption .lb { font-family: monospace; color: #e8336f; margin-right: 5px; }
figcaption a { display: none; }
.snip .crop { background-repeat: no-repeat; border-radius: 6px; border: 1.5px solid #e8336f; max-width: 100%; background-color: #fff; }
.mark .wrap { position: relative; display: inline-block; max-width: 100%; line-height: 0; overflow: hidden; border-radius: 6px; }
.mark img { max-width: 100%; max-height: 330px; }
.box { position: absolute; border: 2.5px solid #e8336f; border-radius: 8px; box-shadow: 0 0 0 9999px rgba(0,0,0,.35); }
.pic .frame img { max-width: 100%; max-height: 320px; display: block; }
.pic .nav, .bad-ref { display: none; }
.md { display: flow-root; }
.md h1, .md h2, .md h3, .md hr, .md pre, .md table, .gallery, .pic:not(.side) { clear: both; }
.pic.side { float: right; width: 40%; margin: .2em 0 .6em 1em; }
.pic.side .frame img { width: 100%; max-height: 200px; object-fit: cover; }
.gallery .tiles { display: grid; grid-template-columns: repeat(var(--n, 3), 1fr); gap: 4px; height: 150px; border-radius: 6px; overflow: hidden; }
.gallery .tiles img { width: 100%; height: 100%; object-fit: cover; display: block; }
.turn { margin-bottom: 12px; break-inside: auto; }
.turn .who { font-size: 8.5pt; font-weight: 600; color: #c0265b; font-variant: all-small-caps; letter-spacing: .05em; margin-bottom: 2px; }
.turn.user .who { color: #7c5cc4; }
.turn.user .q { background: #f6f0f8; border-radius: 8px; padding: 6px 10px; white-space: pre-wrap; }
.thumbs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
.thumbs figure { margin: 0; } .thumbs img { max-height: 170px; max-width: 300px; border: 1px solid #e3d8e8; border-radius: 6px; display: block; }
.ftag { font: 8.5pt monospace; color: #6b5d75; }
.mapbox { border: 1px solid #eadfee; border-radius: 10px; padding: 6px; break-inside: avoid; }
.mapbox svg { width: 100%; height: auto; max-height: 245mm; display: block; }
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 0; }
.card { border: 1px dashed #cdbfd4; padding: 8px 10px; min-height: 26mm; break-inside: avoid; }
.card .side { font-size: 7.5pt; color: #8a7b96; font-variant: all-small-caps; letter-spacing: .06em; }
.quiz { margin-bottom: 10px; break-inside: avoid; }
.quiz .score { font: 700 15pt Cormorant, Georgia, serif; }
.wrong { border: 1px solid #f6d3dc; border-radius: 8px; padding: 6px 12px; margin: 6px 0; background: #fff7f9; break-inside: avoid; }
.wrong .ok { color: #08795a; } .wrong .no { color: #c0265b; }
.muted { color: #8a7b96; font-size: 9.5pt; }
`
async function exportPack() {
  const busy = $('#doneBusy'), go = $('#doneGo')
  const step = t => { busy.innerHTML = `<div class="busy-note">${esc(t)}</div>` }
  go.disabled = true
  const want = id => $('#' + id).checked && !$('#' + id).disabled
  const L = linked(), st = sessionStats()
  const src = chatSource()
  const parts = []
  try {
    if (want('xRecap')) {
      step(`${shortModel(S.settings.model)} is writing your recap…`)
      const r = await postJ('/api/task', { task: 'recap', model: S.settings.model, source: src })
      parts.push(`<section><h2>Recap</h2><div class="md">${renderMd(String(r.markdown || ''), {})}</div></section>`)
    }
    if (want('xMap')) {
      let m = L.map
      if (!m) { step('drawing a mind map…'); const r = await postJ('/api/task', { task: 'mindmap', model: S.settings.model, source: src }); m = { id: newId(), title: r.title || r.root?.label, root: r.root, chat: chat.id, created: Date.now() }; if (m.root?.label) { maps.unshift(m); saveMaps() } else m = null }
      if (m) {
        const lay = layoutMap(m.root, new Set()), pad = 20
        parts.push(`<section class="page"><h2>Mind map · ${esc(m.title)}</h2><div class="mapbox"><svg viewBox="${-pad} ${-pad} ${lay.width + pad * 2} ${lay.height + pad * 2}" xmlns="http://www.w3.org/2000/svg">${mapSvg(lay, { theme: 'light', links: m.links })}</svg></div></section>`)
        parts.push(`<section class="page"><h2>Mind map, in detail</h2>${renderMd(mapOutline(m, { h1: false }), {})}</section>`)
      }
    }
    if (want('xNotes')) {
      let ns = L.notes
      if (!ns.length) { step('writing your notes…'); const r = await postJ('/api/task', { task: 'notes', model: S.settings.model, source: src }); const n = { id: newId(), created: Date.now(), title: r.title || chat.title, markdown: String(r.markdown || ''), chat: chat.id }; notes.unshift(n); saveNotes(); ns = [n] }
      parts.push(`<section class="page"><h2>Notes</h2>${ns.map(n => `<h3>${esc(n.title)}</h3><div class="md">${renderMd(n.markdown, {})}</div>`).join('')}</section>`)
    }
    if (want('xGloss')) {
      step('collecting key terms…')
      const r = await postJ('/api/task', { task: 'glossary', model: S.settings.model, source: src, count: 25 })
      parts.push(`<section><h2>Glossary</h2><table class="grid"><tr><th>term</th><th>meaning</th></tr>${(r.terms || []).sort((a, b) => String(a.term).localeCompare(b.term)).map(t => `<tr><td><b>${esc(t.term)}</b></td><td>${renderMd(String(t.def), {}).replace(/^<p>|<\/p>\s*$/g, '')}</td></tr>`).join('')}</table></section>`)
    }
    if (want('xCards')) {
      parts.push(`<section class="page"><h2>Flashcards</h2><p class="muted">cut along the dashes, fold down the middle: question on the front, answer on the back.</p>${L.decks.map(d => `<h3>${esc(d.title)}</h3><div class="cards">${d.cards.map(c => `<div class="card"><div class="side">q</div>${renderMd(c.q, {})}</div><div class="card"><div class="side">a</div>${renderMd(c.a, {})}</div>`).join('')}</div>`).join('')}</section>`)
    }
    if (want('xQuiz')) {
      parts.push(`<section><h2>Quiz results</h2>${L.quizzes.map(q => `<div class="quiz"><div class="score">${esc(q.title)} · ${q.right}/${q.n}</div>${q.wrong.map(w => `<div class="wrong"><div>${esc(w.q)}</div><div class="no">you said: ${esc(w.mine ?? '–')}</div><div class="ok">answer: ${esc(w.correct)}</div><div class="muted">${esc(w.why || '')}</div></div>`).join('') || '<div class="muted">all right. show-off.</div>'}</div>`).join('')}</section>`)
    }
    if (want('xChat')) {
      step('laying out the conversation…')
      const labels = labelMap()
      // web pictures: settle each [[pic]] on the image that's showing (or the first result)
      const qs = new Set()
      for (const m of chat.messages) if (m.role === 'assistant') for (const x of String(m.content).matchAll(/\[\[\s*(?:pic|side|gallery)\s+([^\]|]+?)\s*(?:\|[^\]]*)?\]\]/gi)) qs.add(x[1].trim())
      await Promise.all([...qs].filter(q => !picCache.get(q)?.images).map(q => getJ('/api/imagesearch?q=' + encodeURIComponent(q)).then(j => j.images?.length && picCache.set(q, { images: j.images, i: 0 })).catch(() => {})))
      const dead = []
      const turns = chat.messages.filter(m => (m.role === 'user' || m.role === 'assistant') && !m.error && (m.content || m.images?.length)).map(m => {
        if (m.role === 'user') return `<div class="turn user"><div class="who">you</div>${m.images?.length ? `<div class="thumbs">${m.images.map(im => `<figure><img src="/img/${esc(im.id)}"><figcaption><span class="lb">${esc(im.label)}</span>${esc(im.note || '')}</figcaption></figure>`).join('')}</div>` : ''}${(m.files || []).map(f => `<div class="ftag">▤ ${esc(f.name)}</div>`).join('')}${m.content ? `<div class="q">${esc(m.content)}</div>` : ''}</div>`
        const div = document.createElement('div')
        div.className = 'md'; div.innerHTML = renderMd(m.content, labels)
        for (const code of $$('pre code', div)) { try { hljs.highlightElement(code) } catch {} }
        for (const f of $$('figure.pic', div)) {
          if (f.dataset.src) continue
          const c = picCache.get(f.dataset.q)
          if (c?.images) f.querySelector('.frame').innerHTML = `<img src="/api/proxy?u=${encodeURIComponent(c.images[c.i].image)}">`
          else f.remove()
        }
        for (const img of $$('img', div)) {
          const s = img.getAttribute('src') || ''
          if (!/^https?:/.test(s)) continue
          img.src = '/api/proxy?u=' + encodeURIComponent(s)
          dead.push(img)
        }
        return { m, div }
      })
      // snips and marks of web pictures: measure them; any that died become a picture search
      for (const t of turns) {
        if (!t.div) continue
        await settleWeb(t.div)
        for (const f of $$('figure.gallery', t.div)) {
          const q = f.dataset.q
          const j = picCache.get(q)?.images ? { images: picCache.get(q).images } : await getJ('/api/imagesearch?q=' + encodeURIComponent(q)).catch(() => ({}))
          const ims = (j.images || []).slice(0, 3)
          if (!ims.length) { f.replaceWith(document.createTextNode('')); continue }
          const tiles = f.querySelector('.tiles')
          tiles.style.setProperty('--n', ims.length)
          tiles.innerHTML = ims.map(im => `<img src="${proxied(im.image)}">`).join('')
          dead.push(...$$('img', tiles))
        }
        for (const f of $$('figure.pic', t.div)) {
          if (f.dataset.src || f.querySelector('.frame img')) continue
          const q = f.dataset.q
          const j = picCache.get(q)?.images ? { images: picCache.get(q).images } : await getJ('/api/imagesearch?q=' + encodeURIComponent(q)).catch(() => ({}))
          if (j.images?.length) f.querySelector('.frame').innerHTML = `<img src="${proxied(j.images[0].image)}">`
          else f.replaceWith(document.createTextNode(''))
        }
      }
      // links the model made up: swap in a picture search for the description, or leave them out
      await Promise.all(dead.map(async img => {
        if ((await fetch(img.src).catch(() => null))?.ok) return
        const q = img.alt.trim()
        const j = q ? await getJ('/api/imagesearch?q=' + encodeURIComponent(q)).catch(() => ({})) : {}
        if (j.images?.length) { const f = picFigure(q); f.querySelector('.frame').innerHTML = `<img src="/api/proxy?u=${encodeURIComponent(j.images[0].image)}">`; img.replaceWith(f) }
        else img.replaceWith(document.createTextNode(''))
      }))
      const html = turns.map(t => typeof t === 'string' ? t : `<div class="turn"><div class="who">✦ ${esc(shortModel(t.m.model))}</div>${t.div.outerHTML}</div>`)
      parts.push(`<section class="page"><h2>The conversation</h2>${html.join('')}</section>`)
    }
    step('printing the PDF…')
    const title = chat.title || 'study session'
    const date = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    const topic = S.settings.study?.topic
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="/vendor/katex.min.css"><style>${PRINT_CSS}</style></head><body>
      <header class="cover"><h1>${esc(title)}</h1><div class="sub">study pack · ${esc(date)}${topic ? ` · ${esc(topic)}` : ''} · with ${esc(shortModel(S.settings.model))}</div>
      <div class="statrow">${[[st.mins ? `${st.mins} min` : '–', 'studied'], [st.asked, 'questions'], [st.snips, 'snips'], [st.cards || '–', 'flashcards'], [st.quiz, 'quiz score']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div></header>
      ${parts.join('\n')}</body></html>`
    const res = await fetch('/api/pdf', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ html }) })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`)
    download(await res.blob(), `${fileName(title)} - study pack.pdf`)
    $('#doneDlg').close()
    say('study pack exported. now actually read it ✓'); setMood('happy', 5000)
    toast('PDF saved to your Downloads')
    drawMaps(); drawNotes()
  } catch (e) { console.error(e); toast(`export failed: ${e.message}`, true); busy.innerHTML = "" }
  finally { go.disabled = false }
}

// ---------------------------------------------------------------- start
// ---------------------------------------------------------------- jargon translator: plain words in, a precise prompt out
// The server does the work (desktop/jargon). This view sends the text, answers its one question at a time, and shows
// which glossary terms it used and why. Terms come only from the glossary; nothing here invents one.
const jx = { mode: 'translate', field: 'auto', answers: {}, picked: null, last: null, ctrl: null, status: null, text: '' }
const JX_FIELDS = [['auto', 'auto'], ['game_design', 'game design'], ['code', 'code'], ['ui_ux', 'UI / UX'], ['engineering', 'engineering']]
const jxFresh = () => { jx.answers = { terms: {}, gaps: {}, swap: {}, remove: [] }; jx.picked = null }
jxFresh()

async function openJargon() {
  $('#jxView').hidden = false
  drawJxHead()
  const sel = getSelection().toString().trim()
  if (sel && !$('#jxInput').value) $('#jxInput').value = sel.slice(0, 4000)
  $('#jxInput').focus()
  if (!jx.last) drawJxOut()
  try { jx.status = await getJ('/api/jargon/status'); drawJxStatus() } catch (e) { $('#jxStatus').textContent = e.message }
}
function closeJargon() { jx.ctrl?.abort(); $('#jxView').hidden = true }

function drawJxHead() {
  for (const b of $$('#jxMode button')) b.classList.toggle('on', b.dataset.m === jx.mode)
  $('#jxFields').innerHTML = JX_FIELDS.map(([v, t]) => `<button data-f="${v}" class="${jx.field === v ? 'on' : ''}">${esc(t)}</button>`).join('')
  $('#jxGo').textContent = jx.mode === 'translate' ? 'translate' : 'explain'
  $('#jxProfileBtn').hidden = jx.mode !== 'translate'
  $('#jxInput').placeholder = jx.mode === 'translate'
    ? "say it how you'd say it to a friend, e.g. when the hit lands everything should freeze for a split second so it feels heavy"
    : 'paste technical text (a doc, a reply, a spec) and get the glossary terms in it explained in plain words'
  const sel = $('#jxModel'), cur = S.settings.jargon?.model || ''
  const local = S.models.filter(m => m.kind === 'ollama').map(m => m.name)
  sel.innerHTML = `<option value="">auto (qwen3.5:4b if installed)</option>` + local.map(n => `<option value="${esc(n)}"${n === cur ? ' selected' : ''}>${esc(shortModel(n))}</option>`).join('')
  if (cur && !local.includes(cur)) sel.insertAdjacentHTML('beforeend', `<option value="${esc(cur)}" selected>${esc(cur)} (not installed)</option>`)
}
function drawJxStatus() {
  const s = jx.status
  if (!s) return
  const bits = []
  if (!s.ollama) bits.push('<span class="bad">ollama is off: word matching only</span>')
  else {
    bits.push(s.model ? `writes with ${esc(shortModel(s.model))}` : '<span class="bad">no model: ollama pull qwen3.5:4b</span>')
    if (!s.embedModel) bits.push('<span class="warn">no meaning search: ollama pull nomic-embed-text</span>')
  }
  if (s.unverified) bits.push(`<span class="warn" title="open an entry's source and check it, then set verified to true in desktop/jargon/glossary">${s.unverified}/${s.entries} glossary entries unchecked</span>`)
  if (s.errors?.length) bits.push(`<span class="bad" title="${esc(s.errors.slice(0, 5).join('\n'))}">${s.errors.length} glossary problems</span>`)
  $('#jxStatus').innerHTML = bits.join(' · ')
}

$('#jxMode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; jx.mode = b.dataset.m; jx.last = null; jxFresh(); drawJxHead(); drawJxOut(); $('#jxAsk').hidden = true; $('#jxInput').focus() }
$('#jxFields').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; jx.field = b.dataset.f; jxFresh(); drawJxHead(); $('#jxInput').focus() }
$('#jxModel').onchange = e => saveSettings({ jargon: { ...(S.settings.jargon || {}), model: e.target.value } }).then(() => getJ('/api/jargon/status').then(s => { jx.status = s; drawJxStatus() }).catch(() => {}))
$('#jxClose').onclick = closeJargon
$('#jxView').addEventListener('mousedown', e => { if (e.target.id === 'jxView') closeJargon() })
$('#jxBtn').onclick = openJargon
$('#jxGo').onclick = () => jxRun(true)
$('#jxInput').addEventListener('input', () => { if ($('#jxInput').value.trim() !== jx.text) { jxFresh(); $('#jxAsk').hidden = true } })
$('#jxInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); return jxRun(true) }
  if (e.key === 'Tab' && !e.shiftKey && !$('#jxInput').value) { e.preventDefault(); $('#jxMode').querySelector(`[data-m="${jx.mode === 'translate' ? 'reverse' : 'translate'}"]`).click() }
})

async function jxRun(fresh = false) {
  const text = $('#jxInput').value.trim()
  if (!text) return $('#jxInput').focus()
  if (fresh) jxFresh()
  jx.text = text
  jx.ctrl?.abort(); const ctrl = jx.ctrl = new AbortController()
  $('#jxAsk').hidden = true; $('#jxProfile').hidden = true; $('#jxHist').hidden = true
  $('#jxOut').innerHTML = `<div class="empty-note">${icon('spin', 'spin')} ${jx.mode === 'translate' ? 'finding the right terms…' : 'reading…'}</div>`
  $('#jxGo').disabled = true
  try {
    const field = jx.field === 'auto' ? undefined : jx.field
    if (jx.mode === 'reverse') { jx.last = { reverse: await postJ('/api/jargon/reverse', { text, field }, ctrl.signal) }; return drawJxOut() }
    const r = await postJ('/api/jargon/translate', { text, field, answers: jx.answers, picked: jx.picked || undefined }, ctrl.signal)
    if (r.picked) jx.picked = r.picked
    jx.last = r
    if (r.stage === 'question') { drawJxAsk(r.question); drawJxOut(true) } else drawJxOut()
  } catch (e) {
    if (ctrl.signal.aborted) return
    $('#jxOut').innerHTML = `<div class="empty-note err">${esc(e.message)}</div>`
  } finally { if (jx.ctrl === ctrl) { jx.ctrl = null; $('#jxGo').disabled = false } }
}

// one question at a time: which field, which of two close terms, or one missing detail
function drawJxAsk(q) {
  const box = $('#jxAsk')
  box.hidden = false
  box.innerHTML = `<div class="jx-q">${icon('help')}<b>${esc(q.text)}</b></div>${q.detail ? `<p class="jx-qd">${esc(q.detail)}</p>` : ''}
    <div class="jx-opts">${q.options.map((o, i) => `<button data-v="${esc(o.value)}" class="${o.value === '__skip__' ? 'ghost' : ''}" title="${esc(o.detail || '')}"><kbd>${i + 1}</kbd> ${esc(o.label)}${o.detail ? `<small>${esc(o.detail)}</small>` : ''}</button>`).join('')}</div>
    ${q.allowText ? `<label class="jx-own">or type it <input id="jxOwn" maxlength="120" spellcheck="true" autocomplete="off"></label>` : ''}`
  const answer = v => {
    if (q.kind === 'field') { jx.answers.field = v; if (jx.field === 'auto') { jx.field = v; drawJxHead() } }
    else if (q.kind === 'term') jx.answers.terms[q.key] = v
    else jx.answers.gaps[q.key] = v
    jxRun()
  }
  box.onclick = e => { const b = e.target.closest('[data-v]'); if (b) answer(b.dataset.v) }
  box.onkeydown = e => {
    if (e.target.id === 'jxOwn' && e.key === 'Enter' && e.target.value.trim()) { e.preventDefault(); return answer(e.target.value.trim()) }
    if (e.target.id !== 'jxOwn' && /^[1-9]$/.test(e.key) && q.options[+e.key - 1]) answer(q.options[+e.key - 1].value)
  }
  box.querySelector('button')?.focus()
}

// the prompt, with any word the model added that isn't in your request, your answers or the glossary marked
function markFlags(text, flags) {
  let h = esc(text)
  for (const f of flags || []) {
    const w = esc(f.text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    h = h.replace(new RegExp(`(^|[^\\w])(${w})(?![\\w])`, 'g'), `$1<mark class="jx-flag" title="${esc(f.why)}">$2</mark>`)
  }
  return h
}
const jxTerm = (t, done) => `<div class="jx-term" data-id="${esc(t.id)}">
  <div class="jx-th"><b>${esc(t.term)}</b>${t.verified ? '' : '<span class="jx-unv" title="nobody has checked this entry against its source yet">unchecked</span>'}<div class="grow"></div>
    ${t.source_url ? `<a href="${esc(t.source_url)}" target="_blank" rel="noopener" title="${esc(t.source_title || t.source_url)}">${icon('link')} source</a>` : ''}
    ${done ? `<button data-rm="${esc(t.id)}" class="ghost" title="leave this term out">${icon('x')}</button>` : ''}</div>
  <p>${esc(t.plain)}</p>
  ${t.matched_text ? `<p class="jx-why">from your words “${esc(t.matched_text)}”${t.why ? ` · ${esc(t.why)}` : ''}</p>` : t.why ? `<p class="jx-why">${esc(t.why)}</p>` : ''}
  ${done && t.twins?.length ? `<div class="jx-twins">${t.twins.map(w => `<button data-swap="${esc(t.id)}" data-to="${esc(w.id)}" title="${esc(w.difference)}">swap to ${esc(w.term)}</button>`).join('')}</div>` : ''}
</div>`

function drawJxOut(partial = false) {
  const out = $('#jxOut'), r = jx.last
  if (!r) {
    out.innerHTML = `<div class="empty-note">${jx.mode === 'translate'
      ? 'describe what you want in your own words. you get a prompt that uses the right technical terms, a plain meaning for each, and a question when two terms are too close to call.'
      : 'paste technical text. every glossary term in it gets a plain-words meaning, and words the glossary doesn\'t know are listed so you can look them up.'}</div>`
    return
  }
  if (r.reverse) {
    const { terms, unknown } = r.reverse
    out.innerHTML = (terms.length ? `<h4>terms in it</h4>` + terms.map(t => jxTerm({ ...t, matched_text: t.matched }, false)).join('') : '<div class="empty-note">no glossary terms in this text.</div>') +
      (unknown.length ? `<h4>not in the glossary</h4><p class="jx-unknown">${unknown.map(esc).join(' · ')}</p>` : '')
    return
  }
  const fixes = (r.fixes || []).map(f => `${esc(f.from)} → ${esc(f.to)}`).join(', ')
  const notes = [...(r.notes || []), ...(fixes ? [`fixed spelling: ${fixes}`] : [])]
  const head = notes.length ? `<div class="jx-notes">${notes.map(n => `<p>${esc(n)}</p>`).join('')}</div>` : ''
  const terms = r.terms?.length ? `<h4>terms${r.field_name ? ` · ${esc(r.field_name)}` : ''}</h4>` + r.terms.map(t => jxTerm(t, !partial)).join('') : ''
  if (partial) { out.innerHTML = head + (terms || '<div class="empty-note">answer the question to go on.</div>'); return }
  const flags = r.flags?.length ? `<p class="jx-flagnote">${icon('eye')} ${r.flags.length === 1 ? 'one word' : r.flags.length + ' words'} in the task came from the model, not from you or the glossary. check ${r.flags.length === 1 ? 'it' : 'them'} before using this.</p>` : ''
  out.innerHTML = head + `<div class="jx-prompt-bar"><h4>prompt</h4><div class="grow"></div>
      <button id="jxCopy">${icon('copy')} copy</button><button id="jxUse" class="primary">${icon('send')} use in chat</button></div>
    ${flags}<pre class="jx-prompt">${markFlags(r.prompt, r.flags)}</pre>` + terms +
    (r.terms?.length === 0 && !r.noMatch ? '<div class="empty-note">no terms matched strongly enough, so the prompt keeps your words.</div>' : '')
}

$('#jxOut').addEventListener('click', async e => {
  const r = jx.last
  if (e.target.closest('#jxCopy')) { await navigator.clipboard.writeText(r.prompt); return toast('prompt copied') }
  if (e.target.closest('#jxUse')) { closeJargon(); input.value = r.prompt; autosize(); return input.focus() }
  const sw = e.target.closest('[data-swap]')
  if (sw) { jx.answers.swap[sw.dataset.swap] = sw.dataset.to; return jxRun() }
  const rm = e.target.closest('[data-rm]')
  if (rm) { jx.answers.remove.push(rm.dataset.rm); return jxRun() }
})

// my defaults: things that are always true for a field (engine, stack, material…), so it stops asking
$('#jxProfileBtn').onclick = async () => {
  const box = $('#jxProfile')
  if (!box.hidden) return (box.hidden = true)
  $('#jxHist').hidden = true
  const field = jx.field === 'auto' ? jx.last?.field || 'game_design' : jx.field
  const [all, st] = await Promise.all([getJ('/api/jargon/profile'), jx.status ? jx.status : getJ('/api/jargon/status')]).catch(e => (toast(e.message, true), []))
  if (!st) return
  const cur = all[field] || {}
  box.hidden = false
  box.innerHTML = `<h4>my defaults · ${esc(JX_FIELDS.find(f => f[0] === field)[1])}</h4>` + st.defaults[field].map(i => `<label>${esc(i.label)}
      <input data-k="${esc(i.key)}" list="jxl-${esc(i.key)}" value="${esc(cur[i.key] || '')}" placeholder="leave empty to be asked" maxlength="120">
      <datalist id="jxl-${esc(i.key)}">${i.options.map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>`).join('') +
    `<div class="jx-row"><button id="jxProfSave" class="primary">save</button><span class="hint">used in every prompt for this field</span></div>`
  $('#jxProfSave').onclick = async () => {
    const values = Object.fromEntries($$('#jxProfile [data-k]').map(el => [el.dataset.k, el.value.trim()]).filter(([, v]) => v))
    try { await postJ('/api/jargon/profile', { field, values }); box.hidden = true; toast('saved') } catch (e) { toast(e.message, true) }
  }
}

// history: earlier translations, searchable
$('#jxHistBtn').onclick = async () => {
  const box = $('#jxHist')
  if (!box.hidden) return (box.hidden = true)
  $('#jxProfile').hidden = true
  box.hidden = false
  box.innerHTML = `<div class="jx-row"><input id="jxHq" placeholder="search earlier prompts…" autocomplete="off"><button id="jxHclear" class="ghost">clear all</button></div><div id="jxHl"></div>`
  const draw = async () => {
    const list = await getJ('/api/jargon/history?q=' + encodeURIComponent($('#jxHq').value)).catch(() => [])
    jx.hist = list
    $('#jxHl').innerHTML = list.length ? list.map((h, i) => `<button class="jx-h" data-h="${i}"><b>${esc(h.input.slice(0, 90))}</b><small>${esc((h.terms || []).join(', ') || 'no terms')} · ${new Date(h.at).toLocaleDateString()}</small></button>`).join('') : '<div class="empty-note">nothing yet.</div>'
  }
  $('#jxHq').oninput = draw
  $('#jxHclear').onclick = async () => { await postJ('/api/jargon/history/clear', {}); draw() }
  $('#jxHl').onclick = e => {
    const b = e.target.closest('[data-h]'); if (!b) return
    const h = jx.hist[+b.dataset.h]
    $('#jxInput').value = h.input; jx.text = h.input; jxFresh()
    jx.last = { stage: 'done', prompt: h.prompt, terms: [], noMatch: true, notes: ['from your history. press translate to run it again with the current glossary.'], flags: [] }
    box.hidden = true; drawJxOut()
  }
  draw()
}

async function boot() {
  try { Object.assign(S, await getJ('/api/state')) } catch (e) { toast(`can't reach the lilith server: ${e.message}`, true); return }
  drawModel(); drawTop(); drawStudy(); pomoReset(); drawQuiz(); loadSources()
  await Promise.all([loadDecks(), loadNotes(), loadMaps(), loadStats()])
  drawStatus(); setupMic(); pollSys()
  const due = decks.reduce((a, d) => a + dueCards(d).length, 0)
  chat = blankChat(); renderLog({ jump: true }); drawChats()
  const open = /^#chat=([\w-]+)/.exec(location.hash)?.[1] // #chat=<id> opens a chat (#drawer=cards opens a study tab)
  if (open) await openChat(open)
  if (/drawer=(\w+)/.test(location.hash)) openDrawer(/drawer=(\w+)/.exec(location.hash)[1])
  say(due ? `${due} flashcards are due. don't make me nag ✧` : pick(HER.hello))
  // don't steal focus from something opened while we were loading (search, a map, a dialog)
  if ($('#searchView').hidden && $('#jxView').hidden && $('#mapView').hidden && !document.querySelector('dialog[open]')) input.focus()
  // the window keeps this open: the server quits shortly after the last window closes
  new EventSource('/api/alive')
  // ollama may still be waking up: refresh the model list a few times
  for (let k = 0; k < 6 && !S.ollama; k++) { await sleep(5000); try { const st = await getJ('/api/state'); S.models = st.models; S.ollama = st.ollama; S.engine = st.engine; drawModel(); drawStatus() } catch {} }
}
boot()
