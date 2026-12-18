// store.mjs: per-field project profiles and translation history, as small JSON files in lilith's data folder.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { FIELDS } from './glossary.mjs'

const PROFILE_KEYS = ['engine', 'genre', 'stack', 'scope', 'platform', 'users', 'material', 'loads', 'tool', 'notes']
const HISTORY_MAX = 300

export function createStore(dir) {
  mkdirSync(dir, { recursive: true })
  const pf = join(dir, 'profiles.json'), hf = join(dir, 'history.json')
  const read = (f, d) => { try { return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : d } catch { return d } }
  return {
    profiles: () => read(pf, {}),
    profile: field => read(pf, {})[field] || {},
    setProfile(field, values) {
      if (!FIELDS.includes(field)) throw new Error('unknown field')
      const all = read(pf, {})
      const clean = {}
      for (const k of PROFILE_KEYS) if (typeof values?.[k] === 'string' && values[k].trim()) clean[k] = values[k].trim().slice(0, k === 'notes' ? 600 : 120)
      all[field] = clean
      writeFileSync(pf, JSON.stringify(all, null, 2))
      return clean
    },
    history(q = '', limit = 50) {
      const list = read(hf, [])
      const s = String(q).toLowerCase().trim()
      return (s ? list.filter(h => (h.input + ' ' + h.prompt + ' ' + (h.terms || []).join(' ')).toLowerCase().includes(s)) : list).slice(0, limit)
    },
    addHistory(item) {
      const list = read(hf, [])
      list.unshift({ at: new Date().toISOString(), ...item })
      writeFileSync(hf, JSON.stringify(list.slice(0, HISTORY_MAX), null, 2))
    },
    clearHistory() { writeFileSync(hf, '[]') },
  }
}
