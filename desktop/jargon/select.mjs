// select.mjs: the model picks which candidate terms the request is really about. It can only answer with ids from
// the candidate list (the JSON schema makes the id an enum), and everything it returns is checked again in code.
import { phraseMatch, partialRatio } from './text.mjs'

export const MAX_TERMS = 8

export function selectionSchema(ids) {
  return {
    type: 'object',
    properties: {
      terms: {
        type: 'array', maxItems: MAX_TERMS,
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', enum: ids },
            matched_text: { type: 'string' },
            why: { type: 'string' },
            unsure_between: { type: 'string', enum: [...ids, ''] },
          },
          required: ['id', 'matched_text', 'why', 'unsure_between'],
        },
      },
    },
    required: ['terms'],
  }
}

export function selectionPrompt(request, candidates) {
  const lines = candidates.map(({ entry: e }) => [
    `- id: ${e.id}`,
    `  term: ${e.term}`,
    `  means: ${e.plain}`,
    `  use when: ${e.use_when}`,
    `  not when: ${e.not_when}`,
    ...e.not_to_confuse_with.map(c => `  not to confuse with ${c.id}: ${c.difference}`),
  ].join('\n')).join('\n')
  return `You match a request to glossary terms. Pick only the terms whose meaning the request actually describes.
Read "use when" and "not when" to choose between near-identical terms. Most requests need 1 to 3 terms; pick none if none fit.

Rules:
- id must be one of the ids listed below.
- matched_text: the words from the request that this term covers, copied exactly from the request.
- why: one short line saying why this term fits the request better than the near-identical ones.
- unsure_between: if the request could honestly mean this term or one other listed term, put that other id here. Otherwise "".

Request:
"""${request}"""

Terms:
${lines}

Reply with JSON only.`
}

// check and clean what the model returned. Never trust it: unknown ids drop out, quotes must be in the request.
export function checkSelection(raw, request, candidates) {
  const byId = new Map(candidates.map(c => [c.id, c]))
  const out = [], seen = new Set(), dropped = []
  for (const t of Array.isArray(raw?.terms) ? raw.terms : []) {
    if (!t || !byId.has(t.id)) { dropped.push({ id: t?.id ?? null, reason: 'not a candidate' }); continue }
    if (seen.has(t.id)) continue
    seen.add(t.id)
    const quote = String(t.matched_text || '').trim().slice(0, 200)
    const quoted = quote && phraseMatch(quote, request) >= 80
    const alt = t.unsure_between && t.unsure_between !== t.id && byId.has(t.unsure_between) ? t.unsure_between : null
    out.push({ id: t.id, matched_text: quoted ? quote : '', why: String(t.why || '').trim().slice(0, 240), alt, weakQuote: !quoted })
    if (out.length >= MAX_TERMS) break
  }
  return { terms: out, dropped }
}

// no model available: only terms the request names outright (by term or alias) are used
export function fallbackSelection(candidates, request = '') {
  return {
    terms: candidates.filter(c => c.signals.alias >= 92).slice(0, 4)
      .map(c => {
        const literal = partialRatio(c.signals.aliasHit, request) >= 90
        return { id: c.id, matched_text: literal ? c.signals.aliasHit : '', why: literal ? 'You used this word.' : `Your words match "${c.signals.aliasHit}".`, alt: null, weakQuote: !literal }
      }),
    dropped: [],
  }
}

// close calls: the model said it was torn, or it picked a term whose listed near-twin is almost as strong a match
// and wasn't picked. Each close call becomes a question to the person, never a silent guess.
export function closeCalls(selection, candidates) {
  const byId = new Map(candidates.map(c => [c.id, c]))
  const picked = new Set(selection.terms.map(t => t.id))
  const calls = []
  for (const t of selection.terms) {
    let other = t.alt && !picked.has(t.alt) ? t.alt : null
    let reason = other ? 'model' : null
    if (!other) {
      const me = byId.get(t.id)
      for (const c of me.entry.not_to_confuse_with) {
        const o = byId.get(c.id)
        if (o && !picked.has(o.id) && o.rrf >= 0.9 * me.rrf && o.evidence.length >= me.evidence.length) { other = o.id; reason = 'close match'; break }
      }
    }
    if (other) calls.push({ id: t.id, other, reason })
  }
  return calls
}
