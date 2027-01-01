// chats
import { vars, $, $$, S, askText, drawChips, drawStatus, esc, getJ, icon, newId, putJ, renderLog, saveSettings, setModel, stop, toast } from './index.js'

export const blankChat = () => ({ id: newId(), title: '', model: S.settings.model, created: Date.now(), messages: [], imgCount: 0, claude: null })
let saveT = 0
export function saveChat(now = false) {
  if (!vars.chat || !vars.chat.messages.length) return
  clearTimeout(saveT)
  const go = () => {
    const c = { ...vars.chat, messages: vars.chat.messages.map(({ thinkOpen, ...m }) => m) }
    putJ(`/api/chats/${vars.chat.id}`, c).then(refreshChats).catch(e => toast(`couldn't save the chat: ${e.message}`, true))
  }
  now ? go() : (saveT = setTimeout(go, 400))
}
async function refreshChats() { S.chats = await getJ('/api/chats'); drawChats() }
// ---- the chat list: your folders first (open or folded), then the rest by day
const folders = () => S.settings.folders || []
const chatBtn = c => `<button class="chatItem${vars.chat?.id === c.id ? ' on' : ''}" data-id="${c.id}" draggable="true"><span class="t">${esc(c.title)}</span><span class="x" data-del="${c.id}" title="delete" aria-label="delete chat">${icon('x')}</span></button>`
export function drawChats() {
  const q = $('#chatSearch').value.trim().toLowerCase()
  const list = S.chats.filter(c => !q || c.title.toLowerCase().includes(q))
  const day = t => { const d = new Date(t), now = new Date(), diff = Math.floor((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5); return diff === 0 ? 'today' : diff === 1 ? 'yesterday' : diff < 7 ? 'this week' : d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) }
  const known = new Set(folders().map(f => f.id))
  let html = ''
  for (const f of folders()) {
    const mine = list.filter(c => c.folder === f.id)
    if (q && !mine.length) continue // searching: only folders with a match
    const open = f.open !== false || !!q
    html += `<div class="folder${open ? ' open' : ''}" data-folder="${esc(f.id)}" title="click to ${open ? 'fold' : 'open'} · right-click to rename or delete">${icon('chev', 'fchev')}${icon('folder')}<span class="t">${esc(f.name)}</span><span class="n">${mine.length}</span></div>`
    if (open) html += `<div class="folder-body">${mine.map(chatBtn).join('') || '<div class="folder-empty">drag chats here</div>'}</div>`
  }
  let last = ''
  for (const c of list.filter(c => !known.has(c.folder))) {
    const d = day(c.updated)
    if (d !== last) { html += `<div class="day" data-folder="">${d}</div>`; last = d }
    html += chatBtn(c)
  }
  $('#chatList').innerHTML = html || `<div class="empty-note">${q ? 'nothing matches' : 'no chats yet'}</div>`
}
async function moveChat(id, folder) {
  const c = S.chats.find(x => x.id === id)
  if (!c || (c.folder || '') === (folder || '')) return
  try { await fetch(`/api/chats/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ folder: folder || '' }) }) } catch (e) { return toast(e.message, true) }
  if (folder) c.folder = folder; else delete c.folder
  if (vars.chat?.id === id) { if (folder) vars.chat.folder = folder; else delete vars.chat.folder } // the open chat saves its folder with it
  drawChats()
}
async function newFolder(thenMove = '') {
  const name = (await askText('new folder', { help: 'chats you drag onto it, or move there with right-click' }))?.trim()
  if (!name) return
  const f = { id: 'f' + Date.now().toString(36), name: name.slice(0, 40), open: true }
  await saveSettings({ folders: [...folders(), f] })
  if (thenMove) await moveChat(thenMove, f.id)
  drawChats()
}
$('#newFolder').onclick = () => newFolder()
// folders: click folds, right-click renames or deletes; chats: drag onto a folder (or a day heading to take it out)
$('#chatList').addEventListener('click', e => {
  const h = e.target.closest('.folder'); if (!h) return
  e.stopPropagation()
  saveSettings({ folders: folders().map(f => f.id === h.dataset.folder ? { ...f, open: f.open === false } : f) }).then(drawChats)
}, true)
$('#chatList').addEventListener('dragstart', e => { const b = e.target.closest('.chatItem'); if (b) { e.dataTransfer.setData('text/x-chat', b.dataset.id); e.dataTransfer.effectAllowed = 'move' } })
$('#chatList').addEventListener('dragover', e => {
  const t = e.target.closest('[data-folder]'); if (!t || !e.dataTransfer.types.includes('text/x-chat')) return
  e.preventDefault(); $$('#chatList .drop').forEach(x => x !== t && x.classList.remove('drop')); t.classList.add('drop')
})
$('#chatList').addEventListener('dragleave', e => { const t = e.target.closest('[data-folder]'); if (t && !t.contains(e.relatedTarget)) t.classList.remove('drop') })
$('#chatList').addEventListener('drop', e => {
  const t = e.target.closest('[data-folder]'), id = e.dataTransfer.getData('text/x-chat')
  $$('#chatList .drop').forEach(x => x.classList.remove('drop'))
  if (t && id) { e.preventDefault(); moveChat(id, t.dataset.folder) }
})
// right-click menus
function showCtx(e, items) {
  e.preventDefault()
  const m = $('#ctxMenu')
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}"${it.danger ? ' class="danger"' : ''}${it.on ? ' aria-current="true"' : ''}>${it.label}</button>`).join('')
  m.hidden = false
  const r = m.getBoundingClientRect()
  m.style.left = `${Math.min(e.clientX, innerWidth - r.width - 8)}px`; m.style.top = `${Math.min(e.clientY, innerHeight - r.height - 8)}px`
  m.onclick = ev => { const b = ev.target.closest('[data-i]'); if (!b) return; m.hidden = true; items[+b.dataset.i].run() }
}
addEventListener('pointerdown', e => { if (!$('#ctxMenu').hidden && !e.target.closest('#ctxMenu')) $('#ctxMenu').hidden = true })
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#ctxMenu').hidden) { e.stopPropagation(); $('#ctxMenu').hidden = true } }, true)
$('#chatList').addEventListener('contextmenu', e => {
  const b = e.target.closest('.chatItem'), h = e.target.closest('.folder')
  if (b) {
    const c = S.chats.find(x => x.id === b.dataset.id); if (!c) return
    showCtx(e, [
      ...folders().map(f => ({ label: `${icon('folder')} ${esc(f.name)}`, on: c.folder === f.id, run: () => moveChat(c.id, f.id) })),
      ...(folders().length ? ['-'] : []),
      { label: `${icon('plus')} new folder…`, run: () => newFolder(c.id) },
      ...(c.folder ? [{ label: 'take out of folder', run: () => moveChat(c.id, '') }] : []),
    ])
  } else if (h) {
    const f = folders().find(x => x.id === h.dataset.folder); if (!f) return
    showCtx(e, [
      { label: 'rename…', run: async () => { const name = (await askText('rename folder', { value: f.name }))?.trim(); if (name) { await saveSettings({ folders: folders().map(x => x.id === f.id ? { ...x, name: name.slice(0, 40) } : x) }); drawChats() } } },
      { label: 'delete folder (keeps its chats)', danger: true, run: async () => {
        for (const c of S.chats.filter(c => c.folder === f.id)) await moveChat(c.id, '')
        await saveSettings({ folders: folders().filter(x => x.id !== f.id) }); drawChats()
      } },
    ])
  }
})
$('#chatList').addEventListener('click', async e => {
  const del = e.target.closest('[data-del]')
  if (del) {
    e.stopPropagation()
    if (!confirm('delete this chat?')) return
    await getJ(`/api/chats/${del.dataset.del}`, { method: 'DELETE' })
    if (vars.chat?.id === del.dataset.del) newChat()
    return refreshChats()
  }
  const b = e.target.closest('.chatItem')
  if (b) openChat(b.dataset.id)
})
$('#chatSearch').addEventListener('input', drawChats)
export async function openChat(id) {
  if (vars.gen) stop()
  try { vars.chat = await getJ(`/api/chats/${id}`) } catch (e) { return toast(e.message, true) }
  vars.chat.messages ||= []
  if (vars.chat.model && S.models.some(m => m.name === vars.chat.model)) setModel(vars.chat.model, false)
  renderLog({ jump: true }); drawChats(); drawStatus(); $('#input').focus()
}
export function newChat() {
  if (vars.gen) stop()
  vars.chat = blankChat(); vars.pending = []; drawChips(); renderLog({ jump: true }); drawChats(); drawStatus(); $('#input').focus()
}
$('#newChat').onclick = newChat
