// ollama.mjs: the two model calls the translator makes, for the command line and for tests. The desktop server
// passes its own versions (they share its GPU handling), with the same shape:
//   llm({ model, prompt, schema, signal }) -> parsed JSON      embed(texts, 'doc' | 'query') -> vectors or null
export const OPTIONS = { temperature: 0.1, num_ctx: 4096, num_predict: 700 }

export function ollamaClient(base = process.env.OLLAMA_HOST ? (/^https?:/.test(process.env.OLLAMA_HOST) ? process.env.OLLAMA_HOST : 'http://' + process.env.OLLAMA_HOST) : 'http://127.0.0.1:11434') {
  base = base.replace(/\/+$/, '').replace('0.0.0.0', '127.0.0.1')
  const call = async (path, body, signal) => {
    const r = await fetch(base + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal } : { signal })
    if (!r.ok) throw new Error(`${path}: ${(await r.text().catch(() => '')).slice(0, 200) || r.status}`)
    return r.json()
  }
  const caps = new Map()
  const capsOf = async m => { if (!caps.has(m)) caps.set(m, (await call('/api/show', { model: m }).catch(() => ({}))).capabilities || []); return caps.get(m) }
  async function llm({ model, prompt, schema, signal }) {
    const thinking = (await capsOf(model)).includes('thinking')
    let last
    for (let i = 0; i < 2; i++) { // one retry if the reply isn't valid JSON
      const j = await call('/api/chat', { model, stream: false, messages: [{ role: 'user', content: prompt }], format: schema, options: OPTIONS, ...(thinking ? { think: false } : {}) }, signal)
      try { return JSON.parse(j.message?.content || '') } catch (e) { last = e }
    }
    throw new Error('the model did not return valid JSON: ' + last?.message)
  }
  async function models() { try { return ((await call('/api/tags')).models || []).map(m => m.name) } catch { return null } }
  async function embedWith(model, texts, kind) {
    const pre = /nomic/.test(model) ? (kind === 'query' ? 'search_query: ' : 'search_document: ') : ''
    try { return (await call('/api/embed', { model, input: texts.map(t => pre + t), truncate: true })).embeddings || null } catch { return null }
  }
  return { llm, models, embedWith, base }
}
