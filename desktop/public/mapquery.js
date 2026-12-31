// mapquery.js: web search queries for mind map nodes and study topics. Used by the page (look up) and the server
// (researching a map or a new branch), so both search for the same thing.
//
// A node's label alone makes a bad query: "Examples", "Key steps" or "How it works" say what kind of node it is,
// not what it's about, and search engines then match those common words. So: the node's own meaningful words,
// then its parents' until there's real context, then the map's topic; a kind-of-node word only rides along at the end.

// words that describe the node's role rather than its subject
const FILLER = new Set(('overview introduction intro summary recap basics basic fundamentals fundamental key main core important ' +
  'general other misc miscellaneous more examples example types type kinds kind categories category features feature ' +
  'characteristics properties property uses use applications application definition definitions meaning concept concepts ' +
  'idea ideas process processes steps step stages stage phases phase how what why when where who which it its works work ' +
  'working role roles function functions purpose importance significance factors factor causes cause effects effect ' +
  'advantages disadvantages pros cons benefits limitations common mistakes mistake notes note facts fact related ' +
  'misconceptions history background part parts components component structure aspects aspect details detail list ' +
  'things thing stuff explained explain explanation guide tips inputs outputs input output ' +
  'make mind map maps me my please tell about simple simply quick exam the a an of and or in on for to with vs versus ' +
  'by from at as is are be into this that these those').split(' '))
const words = s => String(s || '').split(/[\s,;:()[\]{}"“”'‘’/|]+|\s[-–—]\s/).map(w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '')).filter(Boolean)
const keep = w => w.length > 1 || /\d/.test(w) // "World War 1" keeps its 1
const meaningful = s => words(s).filter(w => keep(w) && !FILLER.has(w.toLowerCase()))
// a typed topic only loses the asking ("make me a mind map of") and glue words; "causes" is the subject there
const ASKING = new Set('make create build give draw show explain tell teach me my mind map maps notes flashcards quiz please detailed simple simply quick about on of for the a an and or to in with i want need help understand exam exams test revision'.split(' '))
// "Photosynthesis: how plants make food" -> "Photosynthesis"
const shortTopic = s => String(s || '').split(/\s*[:—–(]\s*|\s+-\s+/)[0].trim()

// trail: labels from the root to the node, e.g. ["Photosynthesis", "Light reactions", "Examples"]
export function nodeQuery(trail) {
  trail = (trail || []).map(String).filter(Boolean)
  if (!trail.length) return ''
  const out = [], seen = new Set()
  // whole phrases, skipped only when every word is already in: "Supervised learning" then "Machine learning" keeps both
  const add = list => { if (!list.length || list.every(w => seen.has(w.toLowerCase()))) return; for (const w of list) { seen.add(w.toLowerCase()); out.push(w) } }
  const own = trail.slice(1) // the root is added last, as context
  for (let i = own.length - 1; i >= 0 && out.length < 2; i--) add(meaningful(own[i])) // the node, then its parents
  add(meaningful(shortTopic(trail[0])).slice(0, 5))
  // nodes that are all role words ("Causes" > "Overview", "How it works"): they carry the intent, so they go at the
  // end, nearest meaningful ancestor's side first, as written
  const roles = []
  for (let i = own.length - 1; i >= 0 && !meaningful(own[i]).length; i--) roles.unshift(own[i].toLowerCase())
  const q = out.length ? out.join(' ') : words(trail.at(-1)).join(' ')
  return [q, ...roles].join(' ').split(/\s+/).slice(0, 10).join(' ')
}

// a typed topic or request -> its subject: "make me a mind map of the causes of world war 1" -> "world war 1"
export function topicQuery(topic) {
  const all = words(topic), m = all.filter(w => keep(w) && !ASKING.has(w.toLowerCase()))
  return (m.length ? m : all).slice(0, 9).join(' ')
}
