// jargon translator: plain words in, a precise prompt out
import { $, $$, S, autosize, esc, getJ, icon, input, postJ, saveSettings, shortModel, toast } from './index.js'

// The server does the work (desktop/jargon). This view sends the text, answers its one question at a time, and shows
// which glossary terms it used and why. Terms come only from the glossary; nothing here invents one.
const jx = { mode: 'translate', field: 'auto', answers: {}, picked: null, last: null, ctrl: null, status: null, text: '' }
const JX_FIELDS = [['auto', 'auto'], ['game_design', 'game design'], ['code', 'code'], ['ui_ux', 'UI / UX'], ['engineering', 'engineering']]
const jxFresh = () => { jx.answers = { terms: {}, gaps: {}, swap: {}, remove: [] }; jx.picked = null }
jxFresh()

export async function openJargon() {
  $('#jxView').hidden = false
  drawJxHead()
  const sel = getSelection().toString().trim()
  if (sel && !$('#jxInput').value) $('#jxInput').value = sel.slice(0, 4000)
  $('#jxInput').focus()
  if (!jx.last) drawJxOut()
  try { jx.status = await getJ('/api/jargon/status'); drawJxStatus() } catch (e) { $('#jxStatus').textContent = e.message }
}
export function closeJargon() { jx.ctrl?.abort(); $('#jxView').hidden = true }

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
