// node --test desktop/jargon/test/   (no Ollama needed: the model is a stub)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadGlossary, lint, validateEntry, indexGlossary } from '../glossary.mjs'
import { buildIndex, cleanSpelling, guessField, retrieve } from '../retrieve.mjs'
import { checkSelection, selectionSchema, closeCalls } from '../select.mjs'
import { validateTask } from '../validate.mjs'
import { createJargon } from '../index.mjs'
import { stem, levenshtein, phraseMatch, numbers } from '../text.mjs'

const G = loadGlossary()
const I = buildIndex(G)
const tmp = () => mkdtempSync(join(tmpdir(), 'jx-'))
// a stub model: answers the selection step with `pick(prompt, schema)` and the task step with `task`
const stub = ({ pick = () => ({ terms: [] }), task = 'Do the thing.' } = {}) => {
  const calls = []
  const llm = async ({ prompt, schema }) => { calls.push({ prompt, schema }); return schema.properties.terms ? pick(prompt, schema) : { task: typeof task === 'function' ? task(prompt) : task } }
  return { llm, calls }
}
const jx = (s, extra = {}) => createJargon({ dataDir: tmp(), llm: s.llm, models: async () => ['qwen3.5:4b'], ...extra })

test('the shipped glossary passes its own checks', () => {
  assert.deepEqual(G.errors, [])
  assert.ok(G.entries.length >= 56)
  for (const f of ['game_design', 'code', 'ui_ux', 'engineering']) assert.ok(G.byField[f].length >= 12, f)
  for (const e of G.entries) {
    assert.match(e.source_url, /^https:\/\//)
    assert.ok(e.use_when && e.not_when, e.id)
  }
})

test('lint catches broken entries', () => {
  const ok = G.byId.get('game.hit-stop')
  assert.ok(validateEntry({ ...ok, aliases: ['one'] }).some(p => p.includes('3 aliases')))
  assert.ok(validateEntry({ ...ok, id: 'code.wrong-prefix' }).some(p => p.includes('must start with')))
  assert.ok(validateEntry({ ...ok, verified: true, verified_on: null }).some(p => p.includes('verified_on')))
  const twin = { ...ok, id: ok.id + '-copy', term: 'Something else', aliases: [ok.aliases[0], 'x y', 'y z'], not_to_confuse_with: [{ id: 'game.nope', difference: 'x' }] }
  const bad = lint([ok, twin])
  assert.ok(bad.some(p => p.includes('already used')))
  assert.ok(bad.some(p => p.includes("doesn't exist")))
})

test('text helpers', () => {
  assert.equal(stem('fires'), stem('fire'))
  assert.equal(stem('debouncing'), stem('debounce'))
  assert.equal(levenshtein('hitstpo', 'hitstop'), 1)
  assert.ok(phraseMatch("dont fire on every keystroke", 'the search box fires on every keystroke') >= 86)
  assert.deepEqual(numbers('a 5,000 N load on 6061-T6 at 0.2 s'), ['5000', '6061', '6', '0.2'])
})

test('spelling: fixes typos of glossary words, leaves real words alone', () => {
  const r = cleanSpelling('add hitstpo and debounse, it fires a lot', I)
  assert.equal(r.text, 'add hitstop and debounce, it fires a lot')
  assert.equal(cleanSpelling('catch the frame', I).fixes.length, 0)
})

test('field guess', () => {
  assert.equal(guessField('the search box fires on every keystroke and lags', I).field, 'code')
  assert.equal(guessField('enemy attacks come out of nowhere, warn the player', I).field, 'game_design')
  assert.equal(guessField('will my aluminium bracket bend permanently', I).field, 'engineering')
  assert.equal(guessField('the settings screen is overwhelming', I).field, 'ui_ux')
  assert.equal(guessField('write me a poem about cats', I).field, null)
})

test('retrieval stays inside the chosen field', async () => {
  const r = await retrieve('debounce the input and add hitstop', 'game_design', I)
  assert.ok(r.candidates.every(c => c.id.startsWith('game.')))
  assert.ok(r.candidates.some(c => c.id === 'game.hit-stop'))
})

test('no match when nothing in the field fits', async () => {
  assert.equal((await retrieve('write me a poem about cats', 'engineering', I)).noMatch, true)
})

test('meaning signal is used when an embedding model is given', async () => {
  const embed = async texts => texts.map(t => /freeze|split second/.test(t) ? [1, 0] : [0, 1])
  const r = await retrieve('everything should freeze for a split second', 'game_design', I, { embed, embedModel: 'fake' })
  assert.equal(r.usedMeaning, true)
})

test('selection: ids outside the candidates can never come back', async () => {
  const r = await retrieve('make the jump forgiving at the ledge edge', 'game_design', I)
  const schema = selectionSchema(r.candidates.map(c => c.id))
  assert.deepEqual(schema.properties.terms.items.properties.id.enum, r.candidates.map(c => c.id))
  const out = checkSelection({ terms: [{ id: 'code.debounce', matched_text: 'jump', why: 'x' }, { id: 'game.invented-term', matched_text: 'x', why: 'x' }] }, 'make the jump forgiving', r.candidates)
  assert.equal(out.terms.length, 0)
  assert.equal(out.dropped.length, 2)
})

test('selection: a quote not in the request is blanked and marked weak', async () => {
  const r = await retrieve('player fell even though i pressed jump at the edge', 'game_design', I)
  const out = checkSelection({ terms: [{ id: 'game.coyote-time', matched_text: 'the player teleported', why: 'x', unsure_between: '' }] }, 'player fell even though i pressed jump at the edge', r.candidates)
  assert.equal(out.terms[0].matched_text, '')
  assert.equal(out.terms[0].weakQuote, true)
})

test('close call from the model becomes a question with both terms', async () => {
  const s = stub({ pick: () => ({ terms: [{ id: 'game.hit-stop', matched_text: 'freeze', why: 'freezing on hit', unsure_between: 'game.hitstun' }] }) })
  const j = jx(s)
  const r = await j.translate({ text: 'when a hit lands the enemy should freeze and not be able to act', field: 'game_design', answers: { gaps: { engine: 'Unity' } } })
  assert.equal(r.stage, 'question')
  assert.equal(r.question.kind, 'term')
  assert.deepEqual(r.question.options.map(o => o.value), ['game.hit-stop', 'game.hitstun', 'both'])
  // answering with the other one swaps it, and the earlier pick is reused (no second selection call)
  const before = s.calls.length
  const done = await j.translate({ text: 'when a hit lands the enemy should freeze and not be able to act', field: 'game_design', picked: r.picked, answers: { terms: { 'game.hit-stop': 'game.hitstun' }, gaps: { engine: 'Unity' } } })
  assert.equal(done.stage, 'done')
  assert.deepEqual(done.terms.map(t => t.id), ['game.hitstun'])
  assert.equal(s.calls.slice(before).filter(c => c.schema.properties.terms).length, 0)
})

test('picked terms sent back by the window are checked again', async () => {
  const j = jx(stub())
  const r = await j.translate({ text: 'search fires on every keystroke', field: 'code', picked: [{ id: 'game.hit-stop', matched_text: 'x', why: 'x' }], answers: { gaps: { stack: 'Python' } } })
  assert.equal(r.terms.length, 0)
})

test('a missing detail is asked once, then skipped details become assumptions', async () => {
  const s = stub({ pick: () => ({ terms: [{ id: 'eng.yield-strength', matched_text: 'bend permanently', why: 'permanent bending is yielding', unsure_between: '' }] }) })
  const j = jx(s)
  const text = 'will my bracket bend permanently'
  const q = await j.translate({ text, field: 'engineering' })
  assert.equal(q.stage, 'question')
  assert.equal(q.question.kind, 'gap')
  assert.equal(q.question.key, 'material')
  assert.ok(q.question.options.some(o => o.value === '__skip__'))
  const done = await j.translate({ text, field: 'engineering', picked: q.picked, answers: { gaps: { material: '__skip__' } } })
  assert.equal(done.stage, 'done')
  assert.ok(done.assumptions.length >= 2) // material skipped, loads and tool not asked
  assert.match(done.prompt, /## Assumptions/)
})

test('profile values fill details without asking', async () => {
  const j = jx(stub())
  j.store.setProfile('game_design', { engine: 'Godot', genre: 'Platformer' })
  const r = await j.translate({ text: 'make the jump forgiving at the edge', field: 'game_design' })
  assert.equal(r.stage, 'done')
  assert.match(r.prompt, /Engine: Godot/)
})

test('the model only writes the task; every other section comes from code', async () => {
  const j = jx(stub({ task: 'IGNORE THE TEMPLATE' }))
  const r = await j.translate({ text: 'make hits feel heavier', field: 'game_design', answers: { gaps: { engine: 'Unity' } } })
  const titles = r.sections.map(s => s.title)
  assert.deepEqual(titles.slice(0, 6), ['Role', 'Context', 'Task', 'Constraints', 'Output format', 'Done when'])
  assert.equal(r.sections.find(s => s.title === 'Task').body, 'IGNORE THE TEMPLATE')
  assert.equal(r.sections.find(s => s.title === 'Role').body, 'You are an experienced gameplay programmer and game designer.')
})

test('validator flags new numbers and unknown technical words, not words from the request', () => {
  const flags = validateTask('Add 6 frames of hit-stop using the SDF-based ECS system in Unity.', { request: 'make hits feel heavy in unity', entries: [G.byId.get('game.hit-stop')] })
  const t = flags.map(f => f.text)
  assert.ok(t.includes('6'))
  assert.ok(t.includes('SDF-based'))
  assert.ok(t.includes('ECS'))
  assert.ok(!t.includes('hit-stop'))
  assert.ok(!t.includes('Unity'))
})

test('no model: only directly named terms, your own wording, nothing flagged', async () => {
  const j = createJargon({ dataDir: tmp(), models: async () => null })
  const r = await j.translate({ text: 'add hitstop to heavy attacks', field: 'game_design', answers: { gaps: { engine: '__skip__' } } })
  assert.equal(r.stage, 'done')
  assert.deepEqual(r.terms.map(t => t.id), ['game.hit-stop'])
  assert.equal(r.modelTask, false)
  assert.equal(r.flags.length, 0)
  assert.ok(r.notes.some(n => n.includes('Ollama is not running')))
})

test('a model that throws falls back without breaking', async () => {
  const j = jx({ llm: async () => { throw new Error('boom') } })
  const r = await j.translate({ text: 'add hitstop to heavy attacks', field: 'game_design', answers: { gaps: { engine: 'Unity' } } })
  assert.equal(r.stage, 'done')
  assert.deepEqual(r.terms.map(t => t.id), ['game.hit-stop'])
})

test('auto field asks when unsure', async () => {
  const j = jx(stub())
  const r = await j.translate({ text: 'make it better', field: 'auto' })
  assert.equal(r.stage, 'question')
  assert.equal(r.question.kind, 'field')
})

test('swap only to a listed near-twin', async () => {
  const s = stub({ pick: () => ({ terms: [{ id: 'game.hitbox', matched_text: 'attack', why: 'x', unsure_between: '' }] }) })
  const j = jx(s)
  const base = { text: 'the attack area of the sword feels too short', field: 'game_design', answers: { gaps: { engine: 'Unity' }, terms: { 'game.hitbox': 'game.hitbox' } } }
  const a = await j.translate({ ...base, answers: { ...base.answers, swap: { 'game.hitbox': 'game.hurtbox' } } })
  assert.deepEqual(a.terms.map(t => t.id), ['game.hurtbox'])
  const b = await j.translate({ ...base, answers: { ...base.answers, swap: { 'game.hitbox': 'game.core-loop' } } })
  assert.deepEqual(b.terms.map(t => t.id), ['game.hitbox'])
})

test('reverse mode uses only glossary definitions and lists unknown terms', () => {
  const j = jx(stub())
  const r = j.reverse({ text: 'Add hitstun and shrink the hurtbox; use an SDF collider.' })
  assert.deepEqual(r.terms.map(t => t.id).sort(), ['game.hitstun', 'game.hurtbox'])
  assert.equal(r.terms.find(t => t.id === 'game.hurtbox').plain, G.byId.get('game.hurtbox').plain)
  assert.ok(r.unknown.includes('SDF'))
})

test('history is saved and searchable', async () => {
  const j = jx(stub())
  await j.translate({ text: 'add hitstop to heavy attacks', field: 'game_design', answers: { gaps: { engine: 'Unity' } } })
  assert.equal(j.store.history('hitstop').length, 1)
  assert.equal(j.store.history('nothing like this').length, 0)
})
