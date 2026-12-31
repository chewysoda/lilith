// gaps.mjs: which of the template's inputs are missing from the request, the field's project profile and answers.
import { TEMPLATES } from './templates.mjs'

// answers: { key: value | '__skip__' }. Returns { known, missing, assumptions }
export function findGaps(field, text, profile = {}, answers = {}) {
  const T = TEMPLATES[field]
  const known = {}, missing = [], assumptions = []
  for (const inp of T.inputs) {
    if (answers[inp.key] && answers[inp.key] !== '__skip__') known[inp.key] = { value: String(answers[inp.key]).slice(0, 200), from: 'answer' }
    else if (profile[inp.key]) known[inp.key] = { value: String(profile[inp.key]).slice(0, 200), from: 'profile' }
    else if (inp.found(text)) known[inp.key] = { value: null, from: 'request' }
    else if (answers[inp.key] === '__skip__') assumptions.push(inp.fallback)
    else missing.push(inp)
  }
  return { known, missing, assumptions }
}

// the one question to ask now, if any: the first missing input, with its options plus Skip
export const gapQuestion = inp => inp && ({
  kind: 'gap', key: inp.key, text: inp.question,
  options: [...inp.options.map(o => ({ value: o, label: o })), { value: '__skip__', label: 'Skip' }],
  allowText: true,
})
