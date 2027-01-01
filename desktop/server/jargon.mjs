// jargon translator routes
import { jargon, json, send } from './index.mjs'

export async function jargonRoute(sub, req, res, url) {
  const post = req.method === 'POST'
  try {
    if (sub === 'status') return send(res, 200, await jargon.status())
    if (sub === 'translate' && post) {
      const ctrl = new AbortController(); res.on('close', () => ctrl.abort())
      return send(res, 200, await jargon.translate(await json(req), ctrl.signal))
    }
    if (sub === 'reverse' && post) return send(res, 200, jargon.reverse(await json(req)))
    if (sub === 'entry') { const e = jargon.entry(url.searchParams.get('id') || ''); return e ? send(res, 200, e) : send(res, 404, { error: 'no such entry' }) }
    if (sub === 'glossary') return send(res, 200, jargon.list(url.searchParams.get('field')))
    if (sub === 'profile') {
      if (!post) return send(res, 200, jargon.store.profiles())
      const b = await json(req)
      return send(res, 200, jargon.store.setProfile(b.field, b.values || {}))
    }
    if (sub === 'history') return send(res, 200, jargon.store.history(url.searchParams.get('q') || '', 100))
    if (sub === 'history/clear' && post) { jargon.store.clearHistory(); return send(res, 200, { ok: true }) }
    return send(res, 404, { error: 'not found' })
  } catch (e) { if (!res.headersSent) return send(res, 400, { error: String(e.message || e) }) }
}
