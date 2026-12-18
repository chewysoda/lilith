// reverse.mjs: technical text in, plain words out. Only the glossary's own plain definitions are used, so nothing
// is made up; terms the glossary doesn't know are listed, not explained.
import { phraseMatch, terms } from './text.mjs'
import { unknownTechWords } from './validate.mjs'

export function reverseExplain(text, glossary, field = null) {
  const pool = field ? glossary.byField[field] || [] : glossary.entries
  const qt = terms(text)
  const found = []
  for (const e of pool) {
    let best = 0, hit = ''
    for (const a of [e.term, ...e.aliases]) {
      // only short, term-like aliases count here: a technical text names terms, it doesn't describe them
      if (a.split(/\s+/).length > 3) continue
      const r = phraseMatch(a, text, qt)
      if (r > best) { best = r; hit = a }
    }
    if (best >= 92) found.push({ id: e.id, term: e.term, field: e.field, matched: hit, plain: e.plain, source_title: e.source_title, source_url: e.source_url, verified: e.verified })
  }
  const unknown = unknownTechWords(text, glossary.entries)
  return { terms: found, unknown }
}
