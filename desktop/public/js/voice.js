// read aloud, talk instead of typing, focus mode
import { $, S, autosize, esc, getJ, input, say, toast } from './index.js'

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
export const speaking = () => !!reading || speechSynthesis.speaking
export function stopSpeaking() {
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
export function speak(md, btn) {
  if (speaking()) { stopSpeaking(); return }
  const text = plainSpeech(md), voice = S.settings.voice || 'af_nicole'
  if (!text) return
  if (voice === 'system') systemSpeak(text, btn)
  else kokoroSpeak(text, voice, btn)
  say('fine, i\'ll read it to you. like a bedtime story ☾')
}
speechSynthesis.getVoices() // loads the list early

// the voice picker in settings
export async function fillVoices(current) {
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
export const showSpeed = () => { $('#sVoiceSpeedOut').textContent = (+$('#sVoiceSpeed').value).toFixed(2).replace(/0$/, '') + '×' }
$('#sVoiceSpeed').oninput = showSpeed
$('#sVoiceTest').onclick = () => {
  stopSpeaking()
  const line = "Oh, you want to hear me? Fine. Pay attention, darling, I'm only saying this once."
  const v = $('#sVoice').value
  const sp = +$('#sVoiceSpeed').value || 1
  if (v === 'system') systemSpeak(line, null, sp); else kokoroSpeak(line, v, null, sp)
}
let rec = null
export function setupMic() {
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
export let listenCtrl = null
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
export function toggleFocus(force) {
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
