// Copies the mascot's pixel art out of the Claude Code mascot mod into sprites.json.
// Run again (node sync-sprites.mjs) whenever she changes in the mod.
import { readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const src = process.argv[2] ?? join(homedir(), '.claude/dev-mods/960eec29-c070-48fa-81d4-f17a71c3c8ad/mascot/hooks/frames.ts')
const text = readFileSync(src, 'utf8')
const grab = name => {
  const line = text.split('\n').find(l => l.startsWith(`export const ${name}`))
  if (!line) throw new Error(`${name} not found in ${src}`)
  return JSON.parse(line.slice(line.indexOf('=') + 1).trim().replace(/;$/, ''))
}
const out = { PALETTE: grab('PALETTE'), TONE: grab('TONE'), TONE_DIM: grab('TONE_DIM'), SPRITES: grab('SPRITES') }
writeFileSync(new URL('./sprites.json', import.meta.url), JSON.stringify(out))
console.log(`sprites.json: ${out.SPRITES.map(s => s.w).join(', ')}`)
