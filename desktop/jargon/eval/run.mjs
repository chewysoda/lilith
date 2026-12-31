#!/usr/bin/env node
// the test set: how well the translator does, as numbers you can compare after every glossary or model change.
//   node desktop/jargon/eval/run.mjs                 retrieval only (no model needed): recall, field guess, no-match
//   node desktop/jargon/eval/run.mjs --model qwen3.5:4b   the full pipeline through Ollama: also selection
//                                                         precision and recall, near-twin mistakes, flag rate
// Each run is saved in <data>/jargon/eval-runs/ and compared with the previous one. With --model it also writes
// faithfulness.csv: read each task paragraph and score it 1 to 3 yourself (3 = says exactly what you asked).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadGlossary } from '../glossary.mjs'
import { buildIndex, guessField, retrieve } from '../retrieve.mjs'
import { createJargon } from '../index.mjs'
import { ollamaClient } from '../ollama.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const opt = n => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null }
const model = opt('--model'), only = opt('--field')
const DATA = process.env.LILITH_DATA || join(HERE, '..', '..', 'data')
const RUNS = join(DATA, 'jargon', 'eval-runs')
mkdirSync(RUNS, { recursive: true })

const cases = JSON.parse(readFileSync(join(HERE, 'cases.json'), 'utf8')).filter(c => !only || c.field === only)
const G = loadGlossary(), I = buildIndex(G)
const unknown = cases.flatMap(c => [...c.expect, ...c.must_not].filter(id => !G.byId.has(id)).map(id => `${c.id}: ${id}`))
if (unknown.length) { console.error('cases name ids that are not in the glossary:\n  ' + unknown.join('\n  ')); process.exit(1) }

// share and its 95% Wilson interval
const rate = (k, n) => {
  if (!n) return { k, n, p: null, lo: null, hi: null }
  const z = 1.96, p = k / n, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
  return { k, n, p: +p.toFixed(3), lo: +Math.max(0, m - h).toFixed(3), hi: +Math.min(1, m + h).toFixed(3) }
}
const pct = r => r.p == null ? 'n/a' : `${(100 * r.p).toFixed(1)}%  (${r.k}/${r.n}, 95% ${(100 * r.lo).toFixed(0)} to ${(100 * r.hi).toFixed(0)})`

const o = model ? ollamaClient() : null
let embedName = null
if (o) embedName = (await o.models())?.find(n => n.startsWith('nomic-embed-text')) || null
const embed = embedName ? (t, k) => o.embedWith(embedName, t, k) : null

let recallHit = 0, recallAll = 0, fieldOk = 0, fieldN = 0, nmOk = 0, nmN = 0, falseNm = 0, posN = 0
let tp = 0, fp = 0, fn = 0, twinWrong = 0, twinN = 0, flagged = 0, done = 0, asked = 0
const misses = [], rows = [['id', 'field', 'input', 'terms', 'task', 'score_1_to_3']]
const j = model ? createJargon({ dataDir: join(DATA, 'jargon', 'eval-scratch'), llm: o.llm, models: o.models, embedModel: async () => embedName, embed, settings: () => ({ model, selectModel: model }) }) : null

for (const c of cases) {
  const g = guessField(c.text, I)
  const noMatchCase = c.tags.includes('no-match')
  if (!noMatchCase) { fieldN++; if (g.field === c.field) fieldOk++; else misses.push(`${c.id} field: guessed ${g.field}, expected ${c.field}`) }
  const r = await retrieve(c.text, c.field, I, { embed, embedModel: embedName || 'none' })
  const got = new Set(r.candidates.map(x => x.id))
  if (noMatchCase) { nmN++; if (r.noMatch) nmOk++; else misses.push(`${c.id} no-match: got ${[...got].slice(0, 3).join(', ')}`) }
  else {
    posN++; if (r.noMatch) falseNm++
    for (const id of c.expect) { recallAll++; if (got.has(id)) recallHit++; else misses.push(`${c.id} recall: ${id} not in candidates`) }
  }
  if (!j) continue
  // full pipeline: answer every question with the first option (or Skip for details), like a person in a hurry
  const answers = { terms: {}, gaps: {} }
  let body = { text: c.text, field: c.field, answers, noHistory: true }, res
  for (let i = 0; i < 5; i++) {
    res = await j.translate(body)
    if (res.stage !== 'question') break
    const q = res.question
    if (q.kind === 'term') { asked++; answers.terms[q.key] = 'both' } else if (q.kind === 'gap') answers.gaps[q.key] = '__skip__'
    body = { ...body, picked: res.picked, answers }
  }
  if (res.stage !== 'done') continue
  done++
  const picked = new Set(res.terms.map(t => t.id)), want = new Set(c.expect)
  for (const id of picked) want.has(id) ? tp++ : (fp++, misses.push(`${c.id} extra term: ${id}`))
  for (const id of want) if (!picked.has(id)) { fn++; misses.push(`${c.id} missed term: ${id}`) }
  if (c.tags.includes('near-twin')) { twinN++; if (c.must_not.some(id => picked.has(id) && !want.has(id))) { twinWrong++; misses.push(`${c.id} near-twin: picked ${c.must_not.filter(id => picked.has(id)).join(', ')}`) } }
  if (res.flags.length) flagged++
  rows.push([c.id, c.field, c.text, res.terms.map(t => t.term).join('; '), res.task, ''])
}

const scores = {
  recall_at_20: rate(recallHit, recallAll),
  field_accuracy_auto: rate(fieldOk, fieldN),
  no_match_correct: rate(nmOk, nmN),
  false_no_match: rate(falseNm, posN),
  ...(j ? {
    selection_precision: rate(tp, tp + fp), selection_recall: rate(tp, tp + fn),
    near_twin_wrong: rate(twinWrong, twinN), prompts_with_flags: rate(flagged, done), close_call_questions: asked,
  } : {}),
}
const run = { at: new Date().toISOString(), model: model || null, embed: embedName, cases: cases.length, glossary: G.entries.length, scores, misses }
const prev = readdirSync(RUNS).filter(f => f.endsWith('.json') && (JSON.parse(readFileSync(join(RUNS, f), 'utf8')).model || null) === run.model).sort().pop()
const file = join(RUNS, run.at.replace(/[:.]/g, '-') + '.json')
writeFileSync(file, JSON.stringify(run, null, 2))
console.log(`${cases.length} cases, ${G.entries.length} glossary entries${model ? `, model ${model}` : ', retrieval only'}${embedName ? `, embeddings ${embedName}` : ', no embeddings'}\n`)
const last = prev ? JSON.parse(readFileSync(join(RUNS, prev), 'utf8')).scores : {}
for (const [k, v] of Object.entries(scores)) {
  const line = typeof v === 'number' ? String(v) : pct(v)
  const before = last[k] && typeof v !== 'number' && last[k].p != null && v.p != null ? `   was ${(100 * last[k].p).toFixed(1)}%` : ''
  console.log(`${k.padEnd(22)} ${line}${before}`)
}
if (misses.length) console.log(`\nmisses (${misses.length}):\n  ` + misses.join('\n  '))
if (j) {
  const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')
  writeFileSync(join(RUNS, 'faithfulness.csv'), csv)
  console.log(`\nscore the task paragraphs 1 to 3 in ${join(RUNS, 'faithfulness.csv')}`)
}
console.log(`\nsaved ${file}${prev ? ` (compared with ${prev})` : ''}`)
console.log('Small numbers: with about 60 cases one case moves a score by 1 to 2 points, so a small change can be chance.')
