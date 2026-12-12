// read aloud with Kokoro: a small neural voice model that runs offline on the CPU (kokoro-js, ~160 MB, downloaded once).
// The page sends one sentence or so at a time and plays each clip while the next one is made, so speech starts fast.
// The model runs in a worker thread (tts-worker.mjs) so the server stays responsive, starts on first use, and is
// shut down after a while unused, so it only holds memory while you're listening.
import { Worker } from 'node:worker_threads'

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'
const DTYPE = 'fp16' // fp16/fp32 run ~2.5x faster than real time here; q8 and q4 are slower than real time on CPU
const IDLE_MS = 10 * 60 * 1000

// grouped for the picker in settings; the ones that suit her first
const g = (group, items) => items.map(([id, label]) => ({ id, label, group }))
export const VOICES = [
  ...g('female, American', [['af_nicole', 'Nicole: soft, breathy, unimpressed'], ['af_bella', 'Bella: warm, expressive'], ['af_heart', 'Heart: bright, friendly'],
    ['af_sky', 'Sky: light, young'], ['af_sarah', 'Sarah: plain, clear'], ['af_nova', 'Nova'], ['af_river', 'River'], ['af_jessica', 'Jessica'],
    ['af_alloy', 'Alloy'], ['af_aoede', 'Aoede'], ['af_kore', 'Kore']]),
  ...g('female, British', [['bf_isabella', 'Isabella: dry'], ['bf_emma', 'Emma: crisp'], ['bf_alice', 'Alice'], ['bf_lily', 'Lily']]),
  ...g('male, American', [['am_michael', 'Michael'], ['am_adam', 'Adam'], ['am_eric', 'Eric'], ['am_liam', 'Liam'], ['am_onyx', 'Onyx: deep'],
    ['am_fenrir', 'Fenrir'], ['am_echo', 'Echo'], ['am_puck', 'Puck'], ['am_santa', 'Santa (yes, really)']]),
  ...g('male, British', [['bm_george', 'George'], ['bm_lewis', 'Lewis'], ['bm_daniel', 'Daniel'], ['bm_fable', 'Fable']]),
]
const IDS = new Set(VOICES.map(v => v.id))

let worker = null, ready = false, lastError = '', idle = null, seq = 0
const pending = new Map() // id -> { resolve, reject }
let queue = Promise.resolve()

function stopWorker(why = 'the voice model was shut down') {
  if (!worker) return
  worker.terminate().catch(() => {})
  worker = null; ready = false
  for (const p of pending.values()) p.reject(new Error(why))
  pending.clear()
}
function getWorker() {
  clearTimeout(idle)
  idle = setTimeout(stopWorker, IDLE_MS)
  idle.unref?.()
  if (worker) return worker
  const w = worker = new Worker(new URL('./tts-worker.mjs', import.meta.url), { workerData: { model: MODEL, dtype: DTYPE } })
  w.unref()
  w.on('message', m => {
    if (m.ready) { ready = true; lastError = ''; return }
    if (m.fatal) { lastError = m.fatal; if (worker === w) stopWorker(m.fatal); return }
    const p = pending.get(m.id); if (!p) return
    pending.delete(m.id)
    m.error ? p.reject(new Error(m.error)) : p.resolve(Buffer.from(m.wav))
  })
  w.on('error', e => { lastError = e.message; if (worker === w) stopWorker(e.message) })
  w.on('exit', () => { if (worker === w) stopWorker() })
  return w
}

export const ttsStatus = () => ({ ready, loading: !!worker && !ready, error: lastError, voices: VOICES })

// one clip as WAV bytes, one at a time (a second model run in parallel only slows both down).
// gone() says the page stopped listening, so a clip still waiting in line is skipped.
export function speakWav(text, voice, gone = () => false, speed = 1) {
  speed = Math.min(2, Math.max(0.5, +speed || 1))
  text = String(text || '').trim().slice(0, 1000)
  if (!text) return Promise.reject(new Error('nothing to read'))
  if (!IDS.has(voice)) voice = VOICES[0].id
  const run = queue.then(() => {
    if (gone()) throw new Error('stopped')
    const w = getWorker(), id = ++seq
    return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); w.postMessage({ id, text, voice, speed }) })
  })
  queue = run.catch(() => {})
  return run
}

// starts loading the model in the background (when settings open, so the test button is quick)
export const warmTts = () => { getWorker() }
