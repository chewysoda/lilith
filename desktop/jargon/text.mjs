// text.mjs: the small text tools the translator runs on. No model, no packages: tokens, a light stemmer,
// edit distance, a fuzzy "partial ratio" (like rapidfuzz's) and BM25.

export const STOP = new Set(('a an and are as at be by for from has have how i in is it its of on or that the this to was what when where which who why will with you your me my do does did can could should would about into than then them they there these those our we us not no yes if but so just also any all some more most very get got make one two it\'s im i\'m dont don\'t want need like kind sort thing things stuff really bit lot way every each other only').split(' '))

// lower-case words, keeping in-word hyphens, dots, apostrophes, + and # (c++, c#, node.js, i-frames)
export const words = s => (String(s ?? '').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}.'+#-]*/gu) || []).map(w => w.replace(/[.'-]+$/, ''))

// consistent on both sides, so it only has to be the same, not linguistically right ("fires", "fire" and "firing" all give "fir")
export function stem(w) {
  if (w.length <= 3 || /\d/.test(w)) return w
  let r = w
  if (r.endsWith('ies') && r.length > 4) r = r.slice(0, -3) + 'y'
  else for (const suf of ['ingly', 'edly', 'ing', 'ed', 'ly', 'es', 's']) {
    if (!r.endsWith(suf) || r.length - suf.length < 3) continue
    if (suf === 'es' && !/(s|x|z|ch|sh)es$/.test(r)) continue
    if (suf === 's' && /(ss|us|is)$/.test(r)) continue
    r = r.slice(0, -suf.length)
    if (/(.)\1$/.test(r) && !/(ll|ss|ff|zz)$/.test(r)) r = r.slice(0, -1)
    break
  }
  if (r.length > 3 && r.endsWith('e')) r = r.slice(0, -1)
  return r
}
// search terms: words minus stop words, stemmed. Hyphenated words also give their parts ("i-frames" -> i-frame, frame)
export function terms(s) {
  const out = []
  for (const w of words(s)) {
    if (w.length < 2 || STOP.has(w)) continue
    out.push(stem(w))
    if (w.includes('-')) for (const p of w.split('-')) if (p.length > 2 && !STOP.has(p)) out.push(stem(p))
  }
  return out
}
export const norm = s => words(s).join(' ')

// edit distance where swapping two neighbouring letters counts as one edit ("hitstpo" -> "hitstop" is 1)
export function levenshtein(a, b, max = Infinity) {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  let pp = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let low = i
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1)
      if (cur[j] < low) low = cur[j]
    }
    if (low > max) return max + 1
    pp = prev; prev = cur
  }
  return prev[b.length]
}
// 0..100, like rapidfuzz's ratio
export const ratio = (a, b) => { const n = a.length + b.length; return n ? 100 * (1 - levenshtein(a, b) / Math.max(a.length, b.length)) : 100 }

// 0..100: how well the short string appears somewhere inside the long one, word-aligned. "hide the rest until needed"
// scores ~100 against "…and hide the rest till it's needed…". Compares against windows of the long text's words.
export function partialRatio(short, long) {
  const s = norm(short), sw = s.split(' ').filter(Boolean)
  const lw = norm(long).split(' ').filter(Boolean)
  if (!sw.length || !lw.length) return 0
  if ((' ' + lw.join(' ') + ' ').includes(' ' + s + ' ')) return 100
  let best = 0
  const n = sw.length
  for (const len of [n - 1, n, n + 1, n + 2]) {
    if (len < 1 || len > lw.length) continue
    for (let i = 0; i + len <= lw.length; i++) {
      const win = lw.slice(i, i + len).join(' ')
      const r = ratio(s, win)
      if (r > best) best = r
      if (best === 100) return 100
    }
  }
  return best
}

// how strongly an alias phrase is present in a text, 0..100: the best of a fuzzy word-window match and how many of
// the alias's content words (stemmed) the text has. "dont fire on every keystroke" vs "fires on every keystroke" -> 95
export function phraseMatch(alias, text, textTerms = null) {
  const pr = partialRatio(alias, text)
  const ct = [...new Set(terms(alias))]
  if (ct.length < 2) return pr
  const Q = new Set(textTerms || terms(text))
  const c = ct.filter(t => Q.has(t)).length / ct.length
  const cov = c === 1 ? 95 : ct.length >= 4 && c >= 0.75 ? 87 : c * 80
  return Math.max(pr, cov)
}

// BM25 over token lists. Returns one score per doc.
export function bm25(docs, queryTerms) {
  const q = [...new Set(queryTerms)]
  if (!q.length || !docs.length) return docs.map(() => 0)
  const N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N || 1
  const df = new Map(q.map(w => [w, 0]))
  for (const d of docs) for (const w of new Set(d)) if (df.has(w)) df.set(w, df.get(w) + 1)
  return docs.map(d => {
    const tf = new Map()
    for (const w of d) tf.set(w, (tf.get(w) || 0) + 1)
    let s = 0
    for (const w of q) {
      const f = tf.get(w)
      if (!f) continue
      const idf = Math.log(1 + (N - df.get(w) + 0.5) / (df.get(w) + 0.5))
      s += idf * (f * 2.2) / (f + 1.2 * (0.25 + 0.75 * d.length / avg))
    }
    return s
  })
}

export const cosine = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i] } return d / (Math.sqrt(x * y) || 1) }

// numbers as written: "5,000", "6061-T6" gives 6061, "0.2", "60fps" gives 60
export const numbers = s => (String(s ?? '').match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/,(?=\d{3}\b)/g, ''))
