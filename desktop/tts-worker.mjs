// runs Kokoro off the server's main thread: a model run takes ~1 s per sentence and would otherwise freeze every
// other request (streaming chat replies included) while it works. Started and fed by tts.mjs.
import { parentPort, workerData } from 'node:worker_threads'
import { KokoroTTS } from 'kokoro-js'

let tts = null
try {
  tts = await KokoroTTS.from_pretrained(workerData.model, { dtype: workerData.dtype, device: 'cpu' })
  parentPort.postMessage({ ready: true })
} catch (e) {
  parentPort.postMessage({ fatal: e.message })
}

parentPort.on('message', async ({ id, text, voice, speed }) => {
  try {
    if (!tts) throw new Error('the voice model did not load')
    const audio = await tts.generate(text, { voice, speed })
    const wav = new Uint8Array(audio.toWav())
    parentPort.postMessage({ id, wav }, [wav.buffer])
  } catch (e) {
    parentPort.postMessage({ id, error: e.message })
  }
})
