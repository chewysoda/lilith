// retrieve.mjs: find the glossary entries a request is about, inside one field only.
// Three signals, each ranks the field's entries: alias match (fuzzy, word-aligned), BM25 over the entry's words,
// and meaning (embedding cosine) when an embedding model is installed. Ranks merge with reciprocal rank fusion.
// An entry is only a candidate if at least one signal has real evidence for it; with none, the result is "no match".
import { terms, words, stem, phraseMatch, partialRatio, levenshtein, bm25, cosine } from './text.mjs'
import { FIELDS } from './glossary.mjs'

export const LIMITS = {
  k: 20,          // most candidates passed on to the selection step
  alias: 86,      // partial-ratio (0..100) an alias needs to count as mentioned
  bm25: 2.8,      // BM25 score that counts as evidence
  vec: 0.64,      // cosine that counts as evidence (nomic-embed-text scale)
  rrf: 60,        // the usual RRF constant
}

const entryText = e => [e.term, ...e.aliases, e.plain, e.technical, e.use_when].join(' ')
const vecText = e => `${e.term}: ${e.plain} Use when: ${e.use_when}`

// per-field search index, built once per glossary
export function buildIndex(glossary) {
  const fields = {}
  for (const f of FIELDS) {
    const list = glossary.byField[f] || []
    fields[f] = { entries: list, docs: list.map(e => terms(entryText(e))), names: list.map(e => [e.term, ...e.aliases]) }
  }
  // vocabulary for spelling fixes: words of terms and aliases, all fields
  const vocab = new Set()
  for (const e of glossary.entries) for (const a of [e.term, ...e.aliases]) for (const w of words(a)) if (w.length >= 4) vocab.add(w)
  const stems = new Set([...vocab].map(stem))
  return { glossary, fields, vocab, stems, vectors: new Map() }
}

// "hitstpo" -> "hitstop", "debounse" -> "debounce": only words that aren't already known and are close to one known word
export function cleanSpelling(text, index) {
  const fixes = []
  const out = String(text ?? '').replace(/[\p{L}][\p{L}'-]*/gu, w => {
    const lw = w.toLowerCase()
    if (lw.length < 5 || index.vocab.has(lw) || index.stems.has(stem(lw)) || COMMON.has(lw)) return w // "fires" is fine: same stem as "fire"
    const max = lw.length >= 8 ? 2 : 1
    let best = null, bestD = max + 1, tie = false
    for (const v of index.vocab) {
      if (Math.abs(v.length - lw.length) > max || v[0] !== lw[0]) continue
      const d = levenshtein(lw, v, max)
      if (d < bestD) { best = v; bestD = d; tie = false } else if (d === bestD) tie = true
    }
    if (!best || bestD > max || tie || bestD === 0) return w
    fixes.push({ from: w, to: best })
    return best
  })
  return { text: out, fixes }
}
// everyday words that sit one letter away from a glossary word and must never be "fixed" ("caches" is fine, "catch" is not)
const COMMON = new Set('catch match batch cache latch shake stake snake brake break frame flame blame plain plane train modal model nodal total loads roads modes nodes there their where those these which while whole while every after again about above below would could should might still start stare state stack stuck truck trick thick think thing things being doing going stuff click clock block black blank bland brand grand stand hands sound round found bound lower power tower fewer never fever seven level lever cover cares cards carry blurry thread threat treat great heavy happy party parts sorts ports posts hosts holes poles roles rules tools pools fools feels fills falls calls balls walls hello world words works forks folks looks books hooks cooks rooks floaty floor flour float flout slower slowly'.split(' '))

// words that point at a field even when no glossary term is mentioned
const CUES = {
  game_design: 'game games player players enemy enemies boss level levels combat jump platformer gameplay unity godot unreal fps controller npc',
  code: 'code function api bug script javascript python typescript node react server database request query app frontend backend endpoint',
  ui_ux: 'screen button buttons layout user users page menu ux ui design form forms dashboard onboarding settings figma',
  engineering: 'stress load loads material part bracket beam shaft ansys mesh fea simulation steel aluminium aluminum vibration frequency structure',
}
const CUE = Object.fromEntries(Object.entries(CUES).map(([f, w]) => [f, new Set(w.split(' '))]))

// which field is this request about? Direct term mentions count most, then the best keyword match, then cue words.
export function guessField(text, index) {
  const q = terms(text), ws = new Set(words(text))
  const scores = {}
  for (const f of FIELDS) {
    const F = index.fields[f]
    let s = 0
    for (const ns of F.names) if (ns.some(a => phraseMatch(a, text, q) >= LIMITS.alias)) s += 3
    const top = Math.max(0, ...bm25(F.docs, q))
    if (top >= LIMITS.bm25) s += Math.min(3, top / LIMITS.bm25)
    s += Math.min(2, [...ws].filter(w => CUE[f].has(w)).length)
    scores[f] = +s.toFixed(2)
  }
  const ranked = FIELDS.slice().sort((a, b) => scores[b] - scores[a])
  const [top, second] = ranked
  return { field: scores[top] > 0 ? top : null, scores, confident: scores[top] > 0 && scores[top] >= 1.5 * scores[second] + 0.5, runnerUp: second }
}

async function vectorsFor(index, entries, embed, model) {
  const missing = entries.filter(e => !index.vectors.has(model + '|' + e.id))
  if (missing.length) {
    const v = await embed(missing.map(vecText), 'doc')
    if (!v || v.length !== missing.length) return null
    missing.forEach((e, i) => index.vectors.set(model + '|' + e.id, v[i]))
  }
  return entries.map(e => index.vectors.get(model + '|' + e.id))
}

// candidates for one field. embed(texts, kind) -> vectors or null (no embedding model: alias + BM25 only)
export async function retrieve(text, field, index, { embed = null, embedModel = 'embed', limits = LIMITS } = {}) {
  const F = index.fields[field]
  if (!F) throw new Error(`unknown field: ${field}`)
  const n = F.entries.length
  const qt = terms(text)
  const alias = F.names.map(ns => {
    let best = 0, hit = ''
    for (const a of ns) { const r = phraseMatch(a, text, qt); if (r > best) { best = r; hit = a } }
    return { score: best, hit }
  })
  const lex = bm25(F.docs, qt)
  let vec = null
  if (embed) {
    const ev = await vectorsFor(index, F.entries, embed, embedModel)
    const qv = ev && (await embed([text], 'query'))?.[0]
    if (ev && qv) vec = ev.map(v => cosine(qv, v))
  }
  const rankOf = scores => {
    const order = scores.map((s, i) => [s, i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0])
    const r = new Array(n).fill(null)
    order.forEach(([, i], k) => { r[i] = k + 1 })
    return r
  }
  const ranks = [rankOf(alias.map(a => a.score >= 60 ? a.score : 0)), rankOf(lex), ...(vec ? [rankOf(vec)] : [])]
  const all = F.entries.map((e, i) => {
    const rrf = ranks.reduce((s, r) => s + (r[i] ? 1 / (limits.rrf + r[i]) : 0), 0)
    const evidence = []
    if (alias[i].score >= limits.alias) evidence.push('words')
    if (lex[i] >= limits.bm25) evidence.push('keywords')
    if (vec && vec[i] >= limits.vec) evidence.push('meaning')
    return { id: e.id, entry: e, rrf, evidence, signals: { alias: Math.round(alias[i].score), aliasHit: alias[i].hit, bm25: +lex[i].toFixed(2), vec: vec ? +vec[i].toFixed(3) : null } }
  }).sort((a, b) => b.rrf - a.rrf)
  const candidates = all.filter(c => c.evidence.length).slice(0, limits.k)
  return { field, candidates, noMatch: candidates.length === 0, usedMeaning: !!vec, ranked: all }
}
