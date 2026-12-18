// validate.mjs: check the model's Task paragraph against what it was given. It flags, it never rewrites:
// - technical-looking words that are neither in the request, the facts, nor the glossary entries in use
// - numbers that are not in the request, the profile or the answers
import { words, numbers, norm } from './text.mjs'

const techy = w => /\d/.test(w) || /[+#]/.test(w) || /^[A-Z]{2,}s?$/.test(w) || /[a-z][A-Z]/.test(w) || (w.includes('-') && w.length > 4) || /\.[a-z]/i.test(w)

export function validateTask(task, { request, facts = [], entries = [], fieldEntries = [] }) {
  const flags = []
  const source = [request, ...facts].join(' ')
  const known = new Set(words(source))
  for (const e of [...entries, ...fieldEntries]) for (const a of [e.term, ...e.aliases]) for (const w of words(a)) known.add(w)
  const knownNorm = norm(source)
  const seen = new Set()
  // capitalised words mid-sentence are names (Unity, ANSYS) or invented terms; check them too
  const raw = String(task).match(/[\p{L}\p{N}][\p{L}\p{N}.+#-]*/gu) || []
  raw.forEach((w0, i) => {
    const w = w0.replace(/[.-]+$/, '')
    const lw = w.toLowerCase()
    if (seen.has(lw) || known.has(lw) || /^\d+([.,]\d+)?$/.test(w)) return
    const prev = raw[i - 1] || ''
    const sentenceStart = i === 0 || /[.!?]$/.test(String(task).slice(0, String(task).indexOf(w0)).trim())
    const capital = /^[A-Z][a-z]+/.test(w) && !sentenceStart && prev
    if (techy(w) || capital) { seen.add(lw); flags.push({ text: w, kind: 'unknown-term', why: 'Not in your request, your answers or the glossary.' }) }
  })
  const okNums = new Set(numbers(source))
  for (const n of new Set(numbers(task))) if (!okNums.has(n)) flags.push({ text: n, kind: 'new-number', why: 'This number is not in your request or answers.' })
  return flags
}

// for reverse mode: words in a technical text that look technical but are not in the glossary
export function unknownTechWords(text, allEntries) {
  const known = new Set()
  for (const e of allEntries) for (const a of [e.term, ...e.aliases]) for (const w of words(a)) known.add(w)
  const out = []
  for (const w0 of new Set(String(text).match(/[\p{L}\p{N}][\p{L}\p{N}.+#-]*/gu) || [])) {
    const w = w0.replace(/[.-]+$/, '')
    if (!known.has(w.toLowerCase()) && !/^\d+([.,]\d+)*$/.test(w) && techy(w)) out.push(w)
  }
  return [...new Set(out)].slice(0, 30)
}
