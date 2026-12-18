// glossary.mjs: the checked glossary the translator is allowed to use. One JSON file per field in ./glossary/,
// kept in git so every change is reviewable. Nothing outside these files can become a "term".
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { norm } from './text.mjs'

export const FIELDS = ['game_design', 'code', 'ui_ux', 'engineering']
export const FIELD_NAMES = { game_design: 'Game design', code: 'Code', ui_ux: 'UI/UX', engineering: 'Engineering' }
export const GLOSSARY_DIR = join(dirname(fileURLToPath(import.meta.url)), 'glossary')

const str = v => typeof v === 'string' && v.trim().length > 0
const ID = /^[a-z]+\.[a-z0-9]+(-[a-z0-9]+)*$/
const PREFIX = { game_design: 'game', code: 'code', ui_ux: 'ui', engineering: 'eng' }

// one entry's own shape. Returns a list of problems ("" fields, wrong types); empty means fine.
export function validateEntry(e) {
  const bad = []
  if (!e || typeof e !== 'object') return ['not an object']
  const where = e.id || '(no id)'
  if (!str(e.id) || !ID.test(e.id)) bad.push(`${where}: id must look like "ui.progressive-disclosure"`)
  if (!FIELDS.includes(e.field)) bad.push(`${where}: field must be one of ${FIELDS.join(', ')}`)
  else if (str(e.id) && !e.id.startsWith(PREFIX[e.field] + '.')) bad.push(`${where}: id must start with "${PREFIX[e.field]}." for field ${e.field}`)
  for (const k of ['term', 'subfield', 'plain', 'technical', 'use_when', 'not_when', 'example', 'applies_to', 'source_title', 'source_url']) if (!str(e[k])) bad.push(`${where}: ${k} is missing`)
  if (str(e.source_url) && !/^https:\/\/[^\s/]+\.[^\s]+$/.test(e.source_url)) bad.push(`${where}: source_url must be an https link`)
  if (!Array.isArray(e.aliases) || e.aliases.filter(str).length < 3) bad.push(`${where}: needs at least 3 aliases`)
  if (!Array.isArray(e.related) || !e.related.every(str)) bad.push(`${where}: related must be a list of ids`)
  if (!Array.isArray(e.not_to_confuse_with) || !e.not_to_confuse_with.every(x => x && str(x.id) && str(x.difference))) bad.push(`${where}: not_to_confuse_with must be a list of { id, difference }`)
  if (typeof e.verified !== 'boolean') bad.push(`${where}: verified must be true or false`)
  if (e.verified && !/^\d{4}-\d{2}-\d{2}$/.test(e.verified_on || '')) bad.push(`${where}: a verified entry needs verified_on (YYYY-MM-DD)`)
  if (e.verified_on != null && !/^\d{4}-\d{2}-\d{2}$/.test(e.verified_on)) bad.push(`${where}: verified_on must be YYYY-MM-DD or null`)
  return bad
}

// the whole glossary: shapes, duplicate ids, the same alias on two entries, links to ids that don't exist
export function lint(entries) {
  const bad = entries.flatMap(validateEntry)
  const ids = new Map()
  for (const e of entries) { if (ids.has(e.id)) bad.push(`${e.id}: duplicate id`); ids.set(e.id, e) }
  const owner = new Map() // normalised alias or term -> entry id, per field
  for (const e of entries) {
    for (const a of [e.term, ...(e.aliases || [])]) {
      const k = e.field + ':' + norm(a)
      if (!norm(a)) continue
      const o = owner.get(k)
      if (o && o !== e.id) bad.push(`${e.id}: alias "${a}" is already used by ${o}`)
      else owner.set(k, e.id)
    }
    for (const r of e.related || []) if (!ids.has(r)) bad.push(`${e.id}: related id ${r} doesn't exist`)
    for (const c of e.not_to_confuse_with || []) {
      if (!ids.has(c?.id)) bad.push(`${e.id}: not_to_confuse_with id ${c?.id} doesn't exist`)
      if (c?.id === e.id) bad.push(`${e.id}: can't be confused with itself`)
    }
  }
  return bad
}

export function loadGlossary(dir = GLOSSARY_DIR) {
  const entries = []
  if (existsSync(dir)) for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const list = JSON.parse(readFileSync(join(dir, f), 'utf8'))
    if (!Array.isArray(list)) throw new Error(`${f}: must be a JSON list of entries`)
    entries.push(...list)
  }
  return indexGlossary(entries)
}
export function indexGlossary(entries) {
  const errors = lint(entries)
  const byId = new Map(entries.map(e => [e.id, e]))
  const byField = Object.fromEntries(FIELDS.map(f => [f, entries.filter(e => e.field === f)]))
  return { entries, byId, byField, errors }
}
// what the person sees for an entry (source view)
export const publicEntry = e => e && ({ ...e, field_name: FIELD_NAMES[e.field] })
