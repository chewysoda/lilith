// starting and stopping the server, and what gets loaded ahead of time
import { detectEngine } from '../web.mjs'
import { warmTts } from '../tts.mjs'
import { vars, HOST, OPEN, ORIGIN, PORT, api, clients, ensureLlama, listModels, openWindow, server, settings, stopLlama } from './index.mjs'

// everything lilith uses, started together when the server comes up rather than one by one on first use:
// Ollama, SearXNG (via detectEngine, which starts Docker and the container), the chosen chat model, and the voice
async function warmUp() {
  let models = await listModels() // starts Ollama if it isn't answering
  if (!vars.ollamaUp) {
    for (let i = 0; i < 40 && !vars.ollamaUp; i++) { await new Promise(r => setTimeout(r, 1500)); try { await api('/api/tags'); vars.ollamaUp = true } catch {} }
    if (vars.ollamaUp) models = await listModels() // now with Ollama's models in it
  }
  // the model the window will pick (the same rule as /api/state)
  const pick = models.find(m => m.name === settings.model) || models.find(m => m.kind === 'ollama')
  const name = pick?.name || '', kind = pick?.kind || ''
  if (kind === 'ollama' && vars.ollamaUp) await api('/api/generate', { model: name, prompt: '' }).catch(() => {}) // loads it into memory
  else if (kind === 'llama') await ensureLlama(name).catch(() => {})
  if (settings.voice !== 'system') warmTts()
}

// start the server. Resolves with its address; if lilith is already running there, resolves with that one instead.
export function start({ open = OPEN, quitWhenClosed = OPEN } = {}) {
  return new Promise((done, fail) => {
    server.once('error', async e => {
      if (e.code !== 'EADDRINUSE') return fail(e)
      try { if ((await (await fetch(ORIGIN + '/api/ping')).json()).lilith) { if (open) openWindow(); return done({ origin: ORIGIN, existing: true }) } } catch {}
      fail(new Error(`port ${PORT} is taken by something else. Set LILITH_PORT to use another.`))
    })
    server.listen(PORT, HOST, () => {
      if (!process.env.LILITH_OFFLINE) { // LILITH_OFFLINE=1 (tests): don't probe search engines, start Docker or load models
        detectEngine().catch(() => {})
        setInterval(() => detectEngine().catch(() => {}), 60000).unref()
      }
      if (!process.env.LILITH_NO_WARM && !process.env.LILITH_OFFLINE) warmUp().catch(() => {}) // LILITH_NO_WARM=1: tests, or to keep memory free
      if (open) openWindow()
      if (quitWhenClosed) {
        // quit 20 s after the last window closes (a reload reconnects well inside that)
        setInterval(() => { if (clients <= 0 && Date.now() - vars.lastSeen > 20000) { stopLlama(); process.exit(0) } }, 5000)
        vars.lastSeen = Date.now() + 40000 // time for the window to open
      }
      done({ origin: ORIGIN, existing: false })
    })
  })
}
export function stop() { stopLlama(); try { server.close() } catch {} }
