// machine stats for the sidebar: RAM, GPU, loaded models
import { spawn } from 'node:child_process'
import os from 'node:os'
import { vars, api } from './index.mjs'

let gpuCache = { at: 0, v: null }
function gpuStats() {
  if (Date.now() - gpuCache.at < 1500) return Promise.resolve(gpuCache.v)
  return new Promise(done => {
    const child = spawn('nvidia-smi', ['--query-gpu=name,utilization.gpu,memory.used,memory.total', '--format=csv,noheader,nounits'], { windowsHide: true })
    let out = ''
    const t = setTimeout(() => { try { child.kill() } catch {} }, 2500)
    child.stdout.on('data', d => { out += d })
    child.on('error', () => { clearTimeout(t); gpuCache = { at: Date.now(), v: null }; done(null) })
    child.on('close', () => {
      clearTimeout(t)
      const v = out.trim().split(/\r?\n/).filter(Boolean).map(l => { const [name, util, used, total] = l.split(',').map(x => x.trim()); return { name, util: +util, used: +used * 1048576, total: +total * 1048576 } })
      gpuCache = { at: Date.now(), v: v.length ? v : null }; done(gpuCache.v)
    })
  })
}
export async function sysStats() {
  const [gpu, ps] = await Promise.all([gpuStats(), vars.ollamaUp ? api('/api/ps').catch(() => null) : null])
  return {
    ram: { used: os.totalmem() - os.freemem(), total: os.totalmem() },
    gpu: gpu?.[0] || null,
    models: (ps?.models || []).map(m => ({ name: m.name, size: m.size, vram: m.size_vram, ctx: m.context_length || null })),
  }
}
