// assemble.mjs: build the final prompt. Every section is written by code from the glossary, the template, the
// profile and the person's answers. The model writes one thing: the Task paragraph, from the request and the
// chosen terms. Without a model, the Task is the cleaned request itself.
import { TEMPLATES } from './templates.mjs'
import { FIELD_NAMES } from './glossary.mjs'

export const taskSchema = { type: 'object', properties: { task: { type: 'string' } }, required: ['task'] }

export function taskPrompt(request, terms, known) {
  const termLines = terms.map(({ entry: e, matched_text }) => `- ${e.term}: ${e.technical}${matched_text ? ` (the request's words: "${matched_text}")` : ''}`).join('\n')
  const facts = Object.entries(known).filter(([, v]) => v.value).map(([k, v]) => `- ${k}: ${v.value}`).join('\n')
  return `Rewrite the request below as one clear task paragraph for an AI assistant, in 2 to 4 sentences.
Use the exact terms listed, where the request describes them. Keep everything the request asks for.
Do not add numbers, features, requirements or tools that are not in the request or the facts.
Write only the task: no role, no headings, no list of terms.

Request:
"""${request}"""
${termLines ? `\nTerms to use:\n${termLines}\n` : ''}${facts ? `\nFacts from the person:\n${facts}\n` : ''}
Reply with JSON only.`
}

export const fallbackTask = (request, terms) =>
  request.trim().replace(/\s+/g, ' ') + (terms.length ? ` (Terms: ${terms.map(t => t.entry.term).join(', ')}.)` : '')

const label = { engine: 'Engine', genre: 'Kind of game', stack: 'Stack', scope: 'Scope', platform: 'Platform', users: 'Users', material: 'Material', loads: 'Loads or motion', tool: 'Tool' }

export function assemble({ field, task, terms, known, assumptions, profile = {} }) {
  const T = TEMPLATES[field]
  const context = [`Field: ${FIELD_NAMES[field]}.`]
  for (const [k, v] of Object.entries(known)) if (v.value) context.push(`${label[k] || k}: ${v.value}.`)
  if (profile.notes) context.push(String(profile.notes).slice(0, 600))
  if (terms.length) {
    context.push('Terms used in this task:')
    for (const t of terms) context.push(`- ${t.entry.term}: ${t.entry.technical}`)
  }
  const sections = [
    ['Role', T.role],
    ['Context', context.join('\n')],
    ['Task', task],
    ['Constraints', T.constraints.map(c => '- ' + c).join('\n')],
    ['Output format', T.output],
    ['Done when', T.done],
  ]
  if (assumptions.length) sections.push(['Assumptions', assumptions.map(a => '- ' + a).join('\n')])
  return { sections: sections.map(([title, body]) => ({ title, body })), prompt: sections.map(([t, b]) => `## ${t}\n${b}`).join('\n\n') }
}
