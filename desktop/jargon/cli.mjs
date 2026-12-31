#!/usr/bin/env node
// command line for the jargon translator, using Ollama directly.
//   node desktop/jargon/cli.mjs "make hits feel heavier" --field game_design
//   node desktop/jargon/cli.mjs --reverse "add 6 frames of hitstun"
//   node desktop/jargon/cli.mjs --lint          check the glossary files
// Questions are answered with Skip (defaults go under Assumptions) unless --ask is given.
import { createInterface } from 'node:readline/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createJargon } from './index.mjs'
import { ollamaClient } from './ollama.mjs'
import { loadGlossary } from './glossary.mjs'

const args = process.argv.slice(2)
const flag = n => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, v && !v.startsWith('--') ? 2 : 1); return v && !v.startsWith('--') ? v : true }
const field = flag('--field'), model = flag('--model'), reverse = flag('--reverse'), lint = flag('--lint'), ask = flag('--ask')
if (lint) {
  const g = loadGlossary()
  console.log(`${g.entries.length} entries, ${g.errors.length} problems`)
  for (const e of g.errors) console.log('  ' + e)
  process.exit(g.errors.length ? 1 : 0)
}
const text = (typeof reverse === 'string' ? reverse : '') || args.join(' ')
if (!text) { console.log('usage: node desktop/jargon/cli.mjs "what you want" [--field game_design|code|ui_ux|engineering] [--model name] [--ask]\n       node desktop/jargon/cli.mjs --reverse "technical text"\n       node desktop/jargon/cli.mjs --lint'); process.exit(1) }

const o = ollamaClient()
let embedName
const j = createJargon({
  dataDir: process.env.LILITH_DATA || join(dirname(dirname(fileURLToPath(import.meta.url))), 'data'),
  llm: o.llm, models: o.models,
  embedModel: async () => { if (embedName === undefined) embedName = (await o.models())?.find(n => n.startsWith('nomic-embed-text')) || null; return embedName },
  embed: (t, k) => o.embedWith(embedName, t, k),
  settings: () => ({ model: typeof model === 'string' ? model : '', selectModel: typeof model === 'string' ? model : '' }),
})
if (reverse) {
  const r = j.reverse({ text, field })
  for (const t of r.terms) console.log(`${t.term}: ${t.plain}${t.verified ? '' : '  (unverified)'}`)
  if (r.unknown.length) console.log(`\nNot in the glossary: ${r.unknown.join(', ')}`)
  if (!r.terms.length && !r.unknown.length) console.log('No known terms found.')
  process.exit(0)
}
const rl = ask ? createInterface({ input: process.stdin, output: process.stdout }) : null
const answers = { terms: {}, gaps: {} }
let body = { text, field: field || 'auto', answers }
for (let round = 0; round < 6; round++) {
  const r = await j.translate(body)
  if (r.stage === 'question') {
    const q = r.question
    let v = q.kind === 'field' ? q.options[0].value : q.kind === 'term' ? q.options[0].value : '__skip__'
    if (rl) {
      console.log(`\n${q.text}${q.detail ? `\n  (${q.detail})` : ''}`)
      q.options.forEach((op, i) => console.log(`  ${i + 1}. ${op.label}`))
      const a = (await rl.question('> ')).trim()
      v = q.options[+a - 1]?.value ?? (a || v)
    } else console.log(`(${q.text} -> ${q.options.find(x => x.value === v)?.label || v})`)
    if (q.kind === 'field') answers.field = v
    else if (q.kind === 'term') answers.terms[q.key] = v
    else answers.gaps[q.key] = v
    body = { ...body, picked: r.picked, answers }
    continue
  }
  for (const n of r.notes) console.log('note: ' + n)
  if (r.fixes.length) console.log('spelling: ' + r.fixes.map(f => `${f.from} -> ${f.to}`).join(', '))
  console.log(`field: ${r.field_name}${r.guess ? ' (guessed)' : ''}`)
  for (const t of r.terms) console.log(`term: ${t.term}${t.verified ? '' : ' (unverified)'}  <- "${t.matched_text}"  ${t.why}`)
  console.log('\n' + r.prompt)
  if (r.flags.length) console.log('\ncheck these, they were not in your request: ' + r.flags.map(f => f.text).join(', '))
  break
}
rl?.close()
