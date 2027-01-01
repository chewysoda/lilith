// http
import { readFileSync, existsSync, readdirSync, statSync, createReadStream } from 'node:fs'
import { join, extname } from 'node:path'
import { CHATS, ROOT, readJson } from './index.mjs'

export const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' }
export const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type }); res.end(type === 'application/json' ? JSON.stringify(body) : body) }
export const readBody = (req, limit = 60e6) => new Promise((resolve, reject) => {
  const parts = []; let n = 0
  req.on('data', d => { n += d.length; if (n > limit) { reject(new Error('too big')); req.destroy() } else parts.push(d) })
  req.on('end', () => resolve(Buffer.concat(parts))); req.on('error', reject)
})
export const json = async req => JSON.parse((await readBody(req)).toString('utf8') || '{}')
export function serveFile(res, file) {
  if (!existsSync(file) || !statSync(file).isFile()) return send(res, 404, { error: 'not found' })
  res.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' })
  createReadStream(file).pipe(res)
}
// her.mjs (the mascot's animation) runs in the window as-is, with her.json inlined instead of read from disk
export function herModule() {
  const src = readFileSync(join(ROOT, 'her.mjs'), 'utf8')
  return src.replace(/^import \{ readFileSync \} from 'node:fs'\s*$/m, '')
    .replace(/const DATA = JSON\.parse\(readFileSync\([^\n]*\)\)/, `const DATA = ${readFileSync(join(ROOT, 'her.json'), 'utf8').trim()}`)
}
export const chatList = () => readdirSync(CHATS).filter(f => f.endsWith('.json')).map(f => {
  const c = readJson(join(CHATS, f), null)
  return c && { id: c.id, title: c.title || 'untitled', model: c.model, updated: c.updated || 0, n: (c.messages || []).filter(m => m.role === 'user').length, ...(c.folder ? { folder: c.folder } : {}) }
}).filter(Boolean).sort((a, b) => b.updated - a.updated)
export const safeId = id => { if (!/^[\w-]{4,60}$/.test(id)) throw new Error('bad id'); return id }
export const imgCache = new Map()
