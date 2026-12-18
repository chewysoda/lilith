// index.mjs: the jargon translator. Plain words in, a structured prompt with checked terms out (and the reverse).
// Pipeline: spelling -> field -> candidates (field only) -> model picks terms (ids from the list only) ->
// close calls and missing details become one question each -> code assembles the prompt -> the model's one
// paragraph is checked for new terms and numbers.
// The host gives it the model calls:
//   llm({ model, prompt, schema, signal }) -> JSON     embed(texts, kind) -> vectors | null
//   models() -> installed model names | null (Ollama down)
import { join } from 'node:path'
import { loadGlossary, FIELDS, FIELD_NAMES, publicEntry } from './glossary.mjs'
import { buildIndex, cleanSpelling, guessField, retrieve } from './retrieve.mjs'
import { selectionSchema, selectionPrompt, checkSelection, fallbackSelection, closeCalls } from './select.mjs'
import { findGaps, gapQuestion } from './gaps.mjs'
import { taskSchema, taskPrompt, fallbackTask, assemble } from './assemble.mjs'
import { validateTask } from './validate.mjs'
import { reverseExplain } from './reverse.mjs'
import { TEMPLATES } from './templates.mjs'
import { createStore } from './store.mjs'

export const PREFERRED = ['qwen3.5:4b', 'qwen3.5:9b'] // 4b first: it leaves room on an 8 GB card for the embedding model
export const MAX_INPUT = 4000

export function pickModel(installed, wanted, fallback) {
  const has = n => installed?.some(m => m === n || m === n + ':latest')
  if (wanted && has(wanted)) return wanted
  for (const p of PREFERRED) if (has(p)) return p
  return fallback && has(fallback) ? fallback : null
}

export function createJargon({ dataDir, llm = null, embed = null, models = async () => null, embedModel = async () => null, settings = () => ({}), glossaryDir } = {}) {
  const glossary = loadGlossary(glossaryDir)
  const index = buildIndex(glossary)
  const store = createStore(join(dataDir, 'jargon'))

  async function chooseModels() {
    const installed = await models()
    const s = settings() || {}
    const model = installed ? pickModel(installed, s.model, s.fallback) : null
    const selectModel = installed ? pickModel(installed, s.selectModel, null) || model : null
    return { installed, model, selectModel }
  }

  const entryOut = (t, extra = {}) => {
    const e = t.entry || glossary.byId.get(t.id)
    return {
      id: e.id, term: e.term, field: e.field, plain: e.plain, technical: e.technical,
      matched_text: t.matched_text || '', why: t.why || '', verified: e.verified, source_title: e.source_title, source_url: e.source_url,
      twins: e.not_to_confuse_with.map(c => ({ id: c.id, term: glossary.byId.get(c.id)?.term || c.id, difference: c.difference })),
      ...extra,
    }
  }

  async function translate(body = {}, signal) {
    const text = String(body.text ?? '').trim().slice(0, MAX_INPUT)
    if (!text) throw new Error('Type what you want first.')
    const answers = body.answers || {}
    const notes = []
    const clean = cleanSpelling(text, index)
    const { model, selectModel, installed } = await chooseModels()
    if (!installed) notes.push('Ollama is not running, so terms come only from words you used directly, and the task is your own wording.')
    else if (!model) notes.push('No suitable model is installed (ollama pull qwen3.5:4b), so terms come only from words you used directly.')

    // 1. field
    let field = FIELDS.includes(body.field) ? body.field : null
    let guess = null
    if (!field) {
      guess = guessField(clean.text, index)
      field = FIELDS.includes(answers.field) ? answers.field : null
      if (!field) {
        if (!guess.field || !guess.confident) {
          const order = [...FIELDS].sort((a, b) => guess.scores[b] - guess.scores[a])
          return { stage: 'question', fixes: clean.fixes, notes, question: { kind: 'field', key: 'field', text: 'Which field is this about?', options: order.map(f => ({ value: f, label: FIELD_NAMES[f] })) } }
        }
        field = guess.field
      }
    }

    // 2. candidates, from this field only
    let emb = null
    try { emb = (await embedModel()) || null } catch {}
    const found = await retrieve(clean.text, field, index, { embed: emb ? embed : null, embedModel: emb || 'none' })
    if (!found.usedMeaning && installed) notes.push('No embedding model found (ollama pull nomic-embed-text), so matching is by words only.')

    // 3. the model picks. A pick sent back by the window (after a question) is checked again, not trusted.
    let sel
    if (Array.isArray(body.picked)) sel = checkSelection({ terms: body.picked.map(t => ({ ...t, unsure_between: t.alt || '' })) }, clean.text, found.candidates)
    else if (found.noMatch) sel = { terms: [], dropped: [] }
    else if (selectModel && llm) {
      try {
        const raw = await llm({ model: selectModel, prompt: selectionPrompt(clean.text, found.candidates), schema: selectionSchema(found.candidates.map(c => c.id)), signal })
        sel = checkSelection(raw, clean.text, found.candidates)
      } catch (e) {
        if (signal?.aborted) throw e
        notes.push(`The model could not pick terms (${String(e.message).slice(0, 120)}), so only words you used directly were matched.`)
        sel = fallbackSelection(found.candidates, clean.text)
      }
    } else sel = fallbackSelection(found.candidates, clean.text)
    const picked = sel.terms.map(t => ({ id: t.id, matched_text: t.matched_text, why: t.why, alt: t.alt }))

    // 4. close calls: ask, don't guess
    const byCand = new Map(found.candidates.map(c => [c.id, c]))
    let terms = sel.terms.map(t => ({ ...t, entry: glossary.byId.get(t.id) }))
    for (const call of closeCalls(sel, found.candidates)) {
      const a = answers.terms?.[call.id]
      const A = glossary.byId.get(call.id), B = glossary.byId.get(call.other)
      if (a === undefined) {
        const diff = A.not_to_confuse_with.find(c => c.id === B.id)?.difference || B.not_to_confuse_with.find(c => c.id === A.id)?.difference || ''
        return {
          stage: 'question', field, guess, fixes: clean.fixes, notes, picked,
          question: { kind: 'term', key: call.id, text: `Did you mean ${A.term} or ${B.term}?`, detail: diff,
            options: [{ value: A.id, label: A.term, detail: A.plain }, { value: B.id, label: B.term, detail: B.plain }, { value: 'both', label: 'Both' }] },
          terms: terms.map(t => entryOut(t)),
        }
      }
      if (a === B.id) terms = terms.map(t => t.id === A.id ? { ...t, id: B.id, entry: B, why: 'You chose this one.', alt: null } : t)
      else if (a === 'both' && !terms.some(t => t.id === B.id)) terms.push({ id: B.id, entry: B, matched_text: '', why: 'You asked for both.', alt: null })
    }
    // swaps and removals from the result view: only to a listed near-twin, only of terms in use
    for (const [from, to] of Object.entries(answers.swap || {})) {
      const t = terms.find(x => x.id === from)
      if (t && t.entry.not_to_confuse_with.some(c => c.id === to) && glossary.byId.has(to) && !terms.some(x => x.id === to))
        Object.assign(t, { id: to, entry: glossary.byId.get(to), why: 'You swapped to this one.' })
    }
    if (Array.isArray(answers.remove)) terms = terms.filter(t => !answers.remove.includes(t.id))

    // 5. missing details: one question, then assumptions
    const profile = store.profile(field)
    const gapAnswers = answers.gaps || {}
    const gaps = findGaps(field, clean.text, profile, gapAnswers)
    if (gaps.missing.length && !Object.keys(gapAnswers).length && !body.noQuestions)
      return { stage: 'question', field, guess, fixes: clean.fixes, notes, picked, question: gapQuestion(gaps.missing[0]), terms: terms.map(t => entryOut(t)) }
    const assumptions = [...gaps.assumptions, ...gaps.missing.map(m => m.fallback)]

    // 6. the task paragraph
    let task = fallbackTask(clean.text, terms), modelTask = false
    if (model && llm) {
      try {
        const r = await llm({ model, prompt: taskPrompt(clean.text, terms, gaps.known), schema: taskSchema, signal })
        if (typeof r?.task === 'string' && r.task.trim()) { task = r.task.trim().slice(0, 1500); modelTask = true }
        else notes.push('The model returned an empty task, so your own wording is used.')
      } catch (e) {
        if (signal?.aborted) throw e
        notes.push('The model could not write the task, so your own wording is used.')
      }
    }

    // 7. checks, then the prompt
    const facts = [...Object.values(gapAnswers).filter(v => v !== '__skip__'), ...Object.values(profile)].map(String)
    const flags = modelTask ? validateTask(task, { request: clean.text, facts, entries: terms.map(t => t.entry) }) : [] // code-written text has nothing to check
    const out = assemble({ field, task, terms, known: gaps.known, assumptions, profile })
    const result = {
      stage: 'done', field, field_name: FIELD_NAMES[field], guess, fixes: clean.fixes, notes, picked,
      noMatch: found.noMatch, terms: terms.map(t => entryOut(t)), dropped: sel.dropped, flags, assumptions,
      task, modelTask, sections: out.sections, prompt: out.prompt, models: { select: selectModel, write: model },
      candidates: found.candidates.map(c => ({ id: c.id, term: c.entry.term, evidence: c.evidence, signals: c.signals })),
    }
    if (found.noMatch) notes.push('No glossary term matched this, so the prompt uses your words and no technical terms.')
    if (!body.noHistory) store.addHistory({ input: text, field, terms: result.terms.map(t => t.term), prompt: result.prompt, flags: flags.length })
    return result
  }

  function reverse(body = {}) {
    const text = String(body.text ?? '').trim().slice(0, MAX_INPUT)
    if (!text) throw new Error('Paste the technical text first.')
    return reverseExplain(text, glossary, FIELDS.includes(body.field) ? body.field : null)
  }

  async function status() {
    const { installed, model, selectModel } = await chooseModels()
    let emb = null
    try { emb = await embedModel() } catch {}
    return {
      ollama: !!installed, model, selectModel, embedModel: emb,
      fields: FIELDS.map(f => ({ id: f, name: FIELD_NAMES[f], count: glossary.byField[f].length })),
      entries: glossary.entries.length, unverified: glossary.entries.filter(e => !e.verified).length, errors: glossary.errors,
      recommended: ['qwen3.5:4b', 'nomic-embed-text'],
      // what the window's "my defaults" form asks per field
      defaults: Object.fromEntries(FIELDS.map(f => [f, TEMPLATES[f].inputs.map(i => ({ key: i.key, label: i.label, options: i.options || [] }))])),
    }
  }

  return {
    translate, reverse, status, store, glossary,
    entry: id => publicEntry(glossary.byId.get(id)) || null,
    list: field => (FIELDS.includes(field) ? glossary.byField[field] : glossary.entries).map(publicEntry),
  }
}
