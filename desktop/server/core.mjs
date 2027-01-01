import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WEB_DEFAULTS } from '../web.mjs'

const HERE = dirname(dirname(fileURLToPath(import.meta.url)))
export const ROOT = dirname(HERE) // the terminal app's folder: her.mjs, her.json, config.json, llama.json, lilith.ico
export const PUB = join(HERE, 'public')
export const DATA = process.env.LILITH_DATA || join(HERE, 'data') // LILITH_DATA: another folder, e.g. for tests
export const CHATS = join(DATA, 'chats'), IMAGES = join(DATA, 'images')
for (const d of [DATA, CHATS, IMAGES]) mkdirSync(d, { recursive: true })
export const PORT = +(process.env.LILITH_PORT || 7477)
export const HOST = '127.0.0.1'
export const ORIGIN = `http://${HOST}:${PORT}`
export const OPEN = process.argv.includes('--open')

// ---- settings
export const readJson = (f, d) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return d } }
export const term = readJson(join(ROOT, 'config.json'), {}) // the terminal app's settings: first-run defaults
const SET_FILE = join(DATA, 'settings.json')
export const settings = {
  model: term.chatModel || (term.model && !term.model.startsWith('claude:') ? term.model : '') || '',
  web: term.web === 'always' ? 'auto' : term.web === false ? 'off' : 'auto', // off | auto | always
  think: null, showThinking: false, sass: term.sass ?? true, system: '', ctx: term.ctx || 16384, temperature: null,
  study: { topic: term.study || '', style: 'tutor' }, pomodoro: { work: 25, rest: 5 },
  folders: [], // chat folders: [{ id, name, open }]
  length: 'detailed', // answer length: brief, normal, detailed or exhaustive
  voice: 'af_nicole', voiceSpeed: 1, // read aloud: a Kokoro voice id (or 'system' for the browser's own voices) and how fast
  jargon: { model: '', selectModel: '' }, // the jargon translator's Ollama models; empty picks qwen3.5:4b, then qwen3.5:9b, then the chat model
  ...readJson(SET_FILE, {}),
}
settings.webcfg = { ...WEB_DEFAULTS, ...(settings.webcfg || {}) } // search depth, freshness, your sites, blocked sites, library, embeddings
export const saveSettings = () => writeFileSync(SET_FILE, JSON.stringify(settings, null, 2))
