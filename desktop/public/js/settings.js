// settings
import {
  vars, $, S, esc, fillVoices, getJ, icon, kfmt, modelOf, openDrawer, openSources, pomo, pomoReset, postJ, showSpeed, streakLine, toast,
} from './index.js'

export async function saveSettings(patch) {
  Object.assign(S.settings, patch)
  try { S.settings = await postJ('/api/settings', patch) } catch (e) { toast(e.message, true) }
  drawTop()
}
const WEB_LABEL = { auto: 'web: auto', always: 'web: always', off: 'web: off' }
export function drawTop() {
  const w = S.settings.webcfg || {}, onlyMine = w.siteMode === 'only' && vars.sources.some(e => e.kind === 'site' && e.on)
  const extra = [onlyMine && 'your sites', w.fresh && `past ${w.fresh}`, w.depth && w.depth !== 'normal' && w.depth].filter(Boolean)
  $('#webBtn').innerHTML = icon('globe') + esc(WEB_LABEL[S.settings.web] || WEB_LABEL.auto) + (S.settings.web !== 'off' && extra.length ? `<span class="sub">${esc(extra.join(' · '))}</span>` : '')
  $('#webBtn').classList.toggle('off', S.settings.web === 'off')
  const st = S.settings.study || {}
  $('#studyChip').hidden = !st.topic
  $('#studyChip').innerHTML = `${icon('cap')}${esc(st.topic)} <span class="sub">${esc(st.style || 'tutor')}</span>`
  drawStatus()
}
$('#webBtn').onclick = () => { const order = ['auto', 'always', 'off']; saveSettings({ web: order[(order.indexOf(S.settings.web) + 1) % 3] }) }
$('#studyChip').onclick = () => openDrawer('tutor')
// ---- the sidebar status: how full this chat's context is, GPU and RAM, refreshed every few seconds
let sys = null
const gb = b => (b / 1073741824).toFixed(b >= 10 * 1073741824 ? 0 : 1)
const mbar = (frac, title = '') => { const f = Math.max(0, Math.min(1, frac || 0)); return `<span class="mbar${f > 0.92 ? ' full' : f > 0.75 ? ' warn' : ''}"${title ? ` title="${esc(title)}"` : ''}><i style="width:${Math.round(f * 100)}%"></i></span>` }
// tokens this chat takes up in the model's context: the last reply's prompt plus what it wrote
function ctxUse() {
  const m = modelOf(S.settings.model)
  if (m?.kind === 'claude') { const c = vars.chat?.claude; return c?.window ? { used: c.ctx || 0, max: c.window } : { used: 0, max: 200000 } }
  const last = [...(vars.chat?.messages || [])].reverse().find(x => x.role === 'assistant' && x.stats?.prompt_eval_count)
  const loaded = sys?.models?.find(x => x.name === S.settings.model)
  return { used: last ? last.stats.prompt_eval_count + (last.stats.eval_count || 0) : 0, max: loaded?.ctx || S.settings.ctx || 16384 }
}
export function drawStatus() {
  const m = modelOf(S.settings.model), c = vars.chat?.claude, cu = ctxUse()
  const ctxTip = cu.used >= cu.max * 0.92 ? 'nearly full: the oldest messages start falling out of what the model sees. start a new chat, or raise the context window in settings' : 'how much of the model\'s context window this chat fills'
  const g = sys?.gpu, r = sys?.ram
  $('#status').innerHTML = `<div><span class="dot ${S.ollama ? 'ok' : 'bad'}"></span>ollama ${S.ollama ? 'up' : 'down'} · <span title="search engine">${esc(S.engine || '…')}</span></div>
    ${m ? `<div class="st"><b>context</b>${mbar(cu.used / cu.max, ctxTip)}<span>${kfmt(cu.used)}/${kfmt(cu.max)}${m.kind === 'claude' && c?.cost ? ` · $${c.cost.toFixed(2)}` : ''}</span></div>` : ''}
    ${g ? `<div class="st" title="${esc(g.name)}"><b>gpu</b>${mbar(g.util / 100)}<span>${g.util}%</span></div>
      <div class="st" title="video memory${sys.models?.length ? ': ' + sys.models.map(x => `${x.name} ${gb(x.vram)} GB`).join(', ') : ''}"><b>vram</b>${mbar(g.used / g.total)}<span>${gb(g.used)}/${gb(g.total)} GB</span></div>` : ''}
    ${r ? `<div class="st"><b>ram</b>${mbar(r.used / r.total)}<span>${gb(r.used)}/${gb(r.total)} GB</span></div>` : ''}
    ${streakLine()}`
}
// started once the app has its state (see the start-up at the bottom); never stops, even if one round fails
export async function pollSys() {
  setTimeout(pollSys, 3000)
  if (document.hidden) return
  try { sys = await getJ('/api/sys') } catch { sys = null }
  try { drawStatus() } catch {}
}
$('#settingsBtn').onclick = () => {
  const s = S.settings
  $('#sSass').checked = !!s.sass; $('#sLength').value = s.length || 'detailed'; $('#sWeb').value = s.web || 'auto'
  $('#sThink').value = s.think === true ? 'on' : s.think === false ? 'off' : 'auto'
  $('#sShowThink').checked = !!s.showThinking; $('#sCtx').value = String(s.ctx || 16384)
  $('#sTemp').value = s.temperature ?? ''; $('#sSystem').value = s.system || ''
  $('#sWork').value = s.pomodoro?.work || 25; $('#sRest').value = s.pomodoro?.rest || 5
  const w = s.webcfg || {}
  $('#sDepth').value = w.depth || 'normal'; $('#sFresh').value = w.fresh || ''; $('#sSiteMode').value = w.siteMode || 'prefer'
  $('#sBlocked').value = (w.blocked || []).join(', '); $('#sLibrary').checked = w.library !== false; $('#sEmbed').checked = w.embed !== 'off'
  $('#sEmbedHint').textContent = ''
  fillVoices(s.voice || 'af_nicole')
  $('#sVoiceSpeed').value = s.voiceSpeed || 1; showSpeed()
  getJ('/api/sources').then(r => { $('#sEmbedHint').textContent = r.embedModel ? `using ${r.embedModel}` : 'needs an embedding model: ollama pull nomic-embed-text' }).catch(() => {})
  $('#settings').showModal()
}
$('#sSources').onclick = () => openSources()
$('#settings').addEventListener('close', () => {
  if ($('#settings').returnValue !== 'ok') return
  const t = $('#sThink').value
  saveSettings({
    sass: $('#sSass').checked, length: $('#sLength').value, voice: $('#sVoice').value, voiceSpeed: +$('#sVoiceSpeed').value || 1, web: $('#sWeb').value, think: t === 'on' ? true : t === 'off' ? false : null, showThinking: $('#sShowThink').checked,
    ctx: +$('#sCtx').value || S.settings.ctx, temperature: $('#sTemp').value === '' ? null : +$('#sTemp').value, system: $('#sSystem').value.trim(),
    pomodoro: { work: Math.max(1, +$('#sWork').value || 25), rest: Math.max(1, +$('#sRest').value || 5) },
    webcfg: { ...(S.settings.webcfg || {}), depth: $('#sDepth').value, fresh: $('#sFresh').value, siteMode: $('#sSiteMode').value,
      blocked: $('#sBlocked').value, library: $('#sLibrary').checked, embed: $('#sEmbed').checked ? 'auto' : 'off' },
  })
  if (!pomo.running) pomoReset()
})
