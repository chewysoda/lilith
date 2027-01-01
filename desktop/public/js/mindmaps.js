// mind maps
import {
  vars, $, S, browserSearch, chatSource, esc, getJ, hydrate, icon, newId, openDrawer, postJ, putJ, renderMd, saveNote, say, send, setMood,
  shortModel, toast,
} from './index.js'

// A map is { id, title, root, links, detail, web, chat, created }; a node is { label, note?, detail?, kind?, children? }.
export let maps = []
export async function loadMaps() { try { maps = await getJ('/api/maps') } catch { maps = [] } }
export const saveMaps = () => putJ('/api/maps', maps).catch(e => toast(e.message, true))
const countNodes = n => n ? 1 + (n.children || []).reduce((a, c) => a + countNodes(c), 0) : 0
export function drawMaps() {
  $('#mapsList').innerHTML = maps.length ? maps.map((m, i) => `<div class="map-row" data-map="${i}"><span class="t">${icon('tree')}${esc(m.title)}</span><span class="d">${countNodes(m.root)} nodes · ${new Date(m.created).toLocaleDateString()}</span><span class="x" data-delmap="${i}" title="delete" aria-label="delete map">${icon('x')}</span></div>`).join('')
    : '<div class="empty-note">no mind maps yet. make one from this chat or any topic (Ctrl Shift M)</div>'
}
$('#mapsList').onclick = e => {
  const d = e.target.closest('[data-delmap]')
  if (d) { e.stopPropagation(); if (confirm(`delete "${maps[+d.dataset.delmap].title}"?`)) { maps.splice(+d.dataset.delmap, 1); saveMaps(); drawMaps() } return }
  const r = e.target.closest('[data-map]')
  if (r) openMap(maps[+r.dataset.map])
}
const KINDS = { concept: '◆', process: '⟳', example: '✎', formula: '∑', fact: '•', person: '☺', date: '◷', cause: '↣', effect: '⇒', warning: '⚠' }
// what the model sent, made safe: labels are text, unknown kinds dropped, empty nodes gone
function cleanNode(n, depth = 0) {
  if (!n || typeof n !== 'object') return null
  const label = String(n.label ?? '').replace(/\s+/g, ' ').trim()
  if (!label) return null
  const out = { label: label.slice(0, 90) }
  const note = String(n.note ?? '').trim(), detail = String(n.detail ?? '').trim()
  if (note) out.note = note
  if (detail && detail !== note) out.detail = detail
  if (KINDS[n.kind]) out.kind = n.kind
  const kids = Array.isArray(n.children) && depth < 10 ? n.children.map(c => cleanNode(c, depth + 1)).filter(Boolean) : []
  if (kids.length) out.children = kids
  return out
}
const cleanLinks = ls => (Array.isArray(ls) ? ls : []).filter(l => l && l.from && l.to && String(l.from).trim().toLowerCase() !== String(l.to).trim().toLowerCase())
  .map(l => ({ from: String(l.from).trim(), to: String(l.to).trim(), ...(l.label ? { label: String(l.label).trim().slice(0, 40) } : {}) })).slice(0, 16)
// any model builds the map in small steps on the server (outline, each branch, links, details); it streams in,
// so the map opens as soon as the outline exists and grows while you look at it
let mapBuilding = null
export async function makeMap({ topic = $('#mapTopic').value.trim(), open = true, web = $('#mapWeb').checked, detail = $('#mapDetail').value, source = '' } = {}) {
  openDrawer('map')
  if (!S.settings.model) return toast('pick a model first', true)
  if (mapBuilding) return toast('already drawing a map. patience')
  const passed = !!source
  source ||= topic ? '' : chatSource()
  if (!topic && !source) return toast('give it a topic, or chat about something first')
  const query = web ? (topic || vars.chat?.title || '') : ''
  const busy = $('#mapBusy'), ctrl = new AbortController()
  let m = null
  const status = text => {
    busy.innerHTML = `<div class="busy-note">${esc(shortModel(S.settings.model))}: ${esc(text)} <button class="mb-stop">stop</button></div>`
    busy.querySelector('.mb-stop').onclick = () => ctrl.abort()
    if (m) { mv.deepening = { map: m, text }; if (mv.map === m) mapCount() }
  }
  mapBuilding = ctrl
  setMood('thinking', 600000); say('drawing your map. one branch at a time ✺')
  status('starting…')
  try {
    const res = await fetch('/api/mapbuild', { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: S.settings.model, topic, source, detail, web: !!query, query }) })
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`)
    const rd = res.body.getReader(), dec = new TextDecoder()
    let buf = '', final = null
    const take = j => {
      if (j.error) throw new Error(j.error)
      const got = j.map || j.done
      if (got) {
        const root = cleanNode(got.root)
        if (root) {
          if (!m) {
            m = { id: newId(), title: String(got.title || root.label), root, links: cleanLinks(got.links), detail, web: !!query,
              chat: vars.chat?.messages.length && !topic && !passed ? vars.chat.id : null, created: Date.now() }
            maps.unshift(m); drawMaps()
            if (open) openMap(m)
          } else {
            m.root = root; m.links = cleanLinks(got.links)
            if (mv.map === m && !$('#mapView').hidden) { drawMap(); mapCount(); if (!mv.touched) fitMap(); if (mv.sel && nodeAt(mv.sel)) showNodePanel() }
          }
          saveMaps(); drawMaps()
        }
      }
      if (j.text) status(j.text)
      if (j.done) final = j.done
    }
    for (;;) {
      const { value, done } = await rd.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let k
      while ((k = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, k); buf = buf.slice(k + 1); if (line.trim()) take(JSON.parse(line)) }
    }
    if (!final && !m) throw new Error('no map came back. Try again, or a bigger model.')
    say(`mind map done. ${countNodes(m.root)} nodes of pure knowledge ✺`); setMood('happy')
    return m
  } catch (e) {
    if (e.name === 'AbortError') toast(m ? `stopped. kept what was drawn (${countNodes(m.root)} nodes)` : 'stopped')
    else toast(m ? `${e.message} (kept ${countNodes(m.root)} nodes)` : e.message, true)
    setMood('calm', 0)
    return m
  } finally {
    mapBuilding = null; busy.innerHTML = ''
    if (m) { mv.deepening = null; if (mv.map === m) mapCount() }
  }
}
$('#mapMake').onclick = () => makeMap()
$('#mapTopic').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); makeMap() } }

const BRANCH = ['#e8336f', '#a58bdc', '#7fd6e8', '#c9a865', '#ff8fb8', '#7fe8a8', '#c9b6ff', '#ff9a5c']
let measure
function textW(t, font) { measure ||= document.createElement('canvas').getContext('2d'); measure.font = font; return measure.measureText(t).width }
function wrapText(t, max, font) {
  const words = String(t).split(/\s+/), lines = []
  let cur = ''
  for (const w of words) { const next = cur ? cur + ' ' + w : w; if (cur && textW(next, font) > max) { lines.push(cur); cur = w } else cur = next }
  if (cur) lines.push(cur)
  return lines.slice(0, 3)
}
// labels as they're shown: the model often writes LaTeX ($\mu$, \Delta T, x^2), which is noise in a box, so it
// becomes plain symbols. The stored label is untouched (find, links and exports to chat still see the original).
const TEX = { alpha: 'α', beta: 'β', gamma: 'γ', Gamma: 'Γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', Theta: 'Θ',
  kappa: 'κ', lambda: 'λ', Lambda: 'Λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', Pi: 'Π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ', varphi: 'φ', Phi: 'Φ',
  chi: 'χ', psi: 'ψ', Psi: 'Ψ', omega: 'ω', Omega: 'Ω', times: '×', cdot: '·', div: '÷', pm: '±', leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠',
  approx: '≈', sim: '∼', propto: '∝', infty: '∞', to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', partial: '∂', nabla: '∇', sum: 'Σ', int: '∫',
  sqrt: '√', degree: '°', circ: '°', in: '∈', ldots: '…', dots: '…' }
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺', n: 'ⁿ' }
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '-': '₋', '+': '₊' }
function plainLabel(s) {
  s = String(s ?? '')
  if (!/[\\$^_]/.test(s)) return s
  return s.replace(/\$/g, '')
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2')
    .replace(/\\([A-Za-z]+)/g, (m, w) => TEX[w] ?? w)
    .replace(/\^\{([^}]*)\}|\^(\w)/g, (m, a, b) => [...(a ?? b)].map(c => SUP[c] ?? c).join(''))
    .replace(/_\{([^}]*)\}|_(\d)/g, (m, a, b) => [...(a ?? b)].map(c => SUB[c] ?? c).join(''))
    .replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()
}
// lay the map out on both sides of the centre, like a hand-drawn mind map: main branches split between right and
// left so both halves are about as tall, leaves stacked, parents centred on their children. Each node gets side
// 1 (right), -1 (left) or 0 (the centre); coordinates are shifted so the whole thing starts at 0,0.
export function layoutMap(root, collapsed) {
  const all = []
  const walk = (n, depth, path, branch, side) => {
    const font = depth === 0 ? '600 18px Segoe UI' : depth === 1 ? '600 14.5px Segoe UI' : '13.5px Segoe UI'
    const lh = depth === 0 ? 23 : depth === 1 ? 19 : 18
    const glyph = depth > 0 && KINDS[n.kind] ? 17 : 0
    const lines = wrapText(plainLabel(n.label) || '?', depth === 0 ? 190 : 170, font)
    const w = Math.ceil(Math.max(...lines.map(l => textW(l, font)))) + (depth === 0 ? 40 : 28) + glyph, h = lines.length * lh + (depth === 0 ? 24 : 14)
    const kids = n.children || []
    const node = { n, depth, path, branch, side, lines, font, lh, w, h, glyph, kids: [], hasKids: kids.length > 0, open: depth === 0 || !collapsed.has(path) }
    all.push(node)
    if (node.open) node.kids = kids.map((c, i) => walk(c, depth + 1, `${path}.${i}`, depth === 0 ? i : branch, side))
    return node
  }
  const top = walk(root, 0, '0', -1, 0)
  // how tall each main branch will be, then the split that evens out the two sides (keeping their order)
  const tall = nd => nd.kids.length ? nd.kids.reduce((a, k) => a + tall(k), 0) + (nd.depth === 1 ? 14 : 0) : nd.h + 12
  const hs = top.kids.map(tall), total = hs.reduce((a, b) => a + b, 0)
  let cut = top.kids.length, best = Infinity
  if (top.kids.length > 1) for (let i = 1, acc = 0; i < top.kids.length; i++) { acc += hs[i - 1]; const d = Math.abs(total - 2 * acc); if (d < best) { best = d; cut = i } }
  const setSide = (nd, s) => { nd.side = s; nd.kids.forEach(k => setSide(k, s)) }
  top.kids.forEach((k, i) => setSide(k, i < cut ? 1 : -1))
  for (const side of [1, -1]) {
    const mine = top.kids.filter(k => k.side === side)
    if (!mine.length) continue
    // vertical: stack the leaves, centre the parents, then centre the whole side on the root
    let y = 0
    const place = nd => {
      if (!nd.kids.length) { nd.y = y + nd.h / 2; y += nd.h + 12; return }
      nd.kids.forEach(place)
      nd.y = (nd.kids[0].y + nd.kids.at(-1).y) / 2
      if (nd.depth === 1) y += 14 // a little air between main branches
    }
    mine.forEach(place)
    const shift = -(y - 12) / 2, nodes = all.filter(n => n.side === side)
    for (const nd of nodes) nd.y += shift
    // horizontal: columns by depth, growing away from the centre; on the left, boxes hug their parent's side
    const colW = []
    for (const nd of nodes) colW[nd.depth] = Math.max(colW[nd.depth] || 0, nd.w)
    const edge = [top.w / 2 + 70]
    for (let d = 2; d < colW.length; d++) edge[d - 1] = edge[d - 2] + colW[d - 1] + 70
    for (const nd of nodes) nd.x = side === 1 ? edge[nd.depth - 1] : -edge[nd.depth - 1] - nd.w
  }
  top.x = -top.w / 2; top.y = 0
  const x0 = Math.min(...all.map(n => n.x)), y0 = Math.min(...all.map(n => n.y - n.h / 2))
  const x1 = Math.max(...all.map(n => n.x + n.w)), y1 = Math.max(...all.map(n => n.y + n.h / 2))
  for (const nd of all) { nd.x -= x0; nd.y -= y0 }
  return { nodes: all, top, width: x1 - x0, height: y1 - y0 }
}
const hexA = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0')
// dashed curves between related nodes in different branches, with what relates them
function linkSvg(layout, links, light, bg, sel = '') {
  if (!links?.length) return { paths: '', labels: '' }
  const selNode = sel && layout.nodes.find(n => n.path === sel)
  const by = new Map()
  for (const nd of layout.nodes) { const k = nd.n.label.toLowerCase(); if (!by.has(k)) by.set(k, nd) }
  let paths = '', labels = ''
  const col = light ? '#7a5cc8' : '#c9b6ff'
  for (const l of links) {
    const a = by.get(l.from.toLowerCase()), b = by.get(l.to.toLowerCase())
    if (!a || !b || a === b) continue
    const ax = a.x + a.w / 2, ay = a.y, bx = b.x + b.w / 2, by2 = b.y
    const dx = bx - ax, dy = by2 - ay, len = Math.hypot(dx, dy) || 1, bend = Math.min(170, len * 0.32)
    const cx = (ax + bx) / 2 - dy / len * bend, cy = (ay + by2) / 2 + dx / len * bend
    // on screen, only the links of the selected node are labelled and bright; exports (no selection given) label them all
    const lit = selNode ? a === selNode || b === selNode : light
    paths += `<path class="xlink" d="M${ax},${ay} Q${cx},${cy} ${bx},${by2}" fill="none" stroke="${col}" stroke-width="${lit ? 2 : 1.4}" stroke-dasharray="5 5" stroke-opacity="${lit ? 0.9 : light ? 0.6 : 0.28}"/>`
    if (l.label && lit) labels += `<text x="${(ax + 2 * cx + bx) / 4}" y="${(ay + 2 * cy + by2) / 4 + 4}" text-anchor="middle" fill="${col}" stroke="${bg}" stroke-width="4" paint-order="stroke" style="font:italic 12px Segoe UI">${esc(l.label)}</text>`
  }
  return { paths, labels }
}
export function mapSvg(layout, { theme = 'dark', sel = '', links = null, hits = null, busy = '', interactive = false } = {}) {
  const light = theme === 'light'
  const ink = light ? '#1d1424' : '#e9e1ee', bg = light ? '#ffffff' : '#0e0a13'
  let tree = '', nodes = ''
  const walk = nd => {
    for (const k of nd.kids) {
      const c = BRANCH[k.branch % BRANCH.length]
      // from the parent's outer side to the child's inner side (mirrored on the left)
      const x1 = k.side === 1 ? nd.x + nd.w : nd.x, y1 = nd.y, x2 = k.side === 1 ? k.x : k.x + k.w, y2 = k.y, mx = (x1 + x2) / 2
      tree += `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="${k.depth === 1 ? 3 : 2}" stroke-opacity="${light ? 0.8 : 0.7}"/>`
      walk(k)
    }
  }
  walk(layout.top)
  const hitSet = new Set(hits || [])
  for (const nd of layout.nodes) {
    const c = nd.depth === 0 ? '#e8336f' : BRANCH[nd.branch % BRANCH.length]
    const fill = nd.depth === 0 ? c : nd.depth === 1 ? hexA(c, light ? 0.2 : 0.22) : light ? hexA(c, 0.08) : '#17111f'
    const stroke = nd.depth === 0 ? c : hexA(c, nd.depth === 1 ? 1 : 0.6)
    const tc = nd.depth === 0 ? '#fff' : ink
    const ty = nd.y - (nd.lines.length * nd.lh) / 2 + nd.lh * 0.75
    const cx = nd.x + nd.glyph + (nd.w - nd.glyph) / 2
    const text = nd.lines.map((l, i) => `<text x="${cx}" y="${ty + i * nd.lh}" text-anchor="middle" fill="${tc}" style="font:${nd.font}">${esc(l)}</text>`).join('')
    const glyph = nd.glyph ? `<text x="${nd.x + 13}" y="${nd.y + 5}" text-anchor="middle" fill="${c}" style="font:600 13px Segoe UI Symbol, Segoe UI"><title>${nd.n.kind}</title>${KINDS[nd.n.kind]}</text>` : ''
    const dot = nd.n.detail && nd.depth > 0 ? `<circle cx="${nd.x + nd.w - 6}" cy="${nd.y - nd.h / 2 + 6}" r="2.4" fill="${c}"/>` : ''
    // the fold control sits just outside the box, on the side the branches grow: folded, a "+N" pill saying how
    // much is hidden (always shown); open, a small "−" that only appears on hover or when the node is selected
    let knob = ''
    if (nd.hasKids && nd.depth > 0) {
      const out = nd.side === 1 ? nd.x + nd.w : nd.x
      if (nd.open) knob = !interactive ? '' : `<g class="knob open" data-toggle="${nd.path}"><title>fold</title><circle cx="${out + nd.side * 9}" cy="${nd.y}" r="8" fill="${bg}" stroke="${c}" stroke-width="1.5"/><text x="${out + nd.side * 9}" y="${nd.y + 4}" text-anchor="middle" fill="${c}" style="font:700 12px Segoe UI">−</text></g>`
      else {
        const hidden = countNodes(nd.n) - 1, label = `+${hidden}`, pw = textW(label, '700 11.5px Segoe UI') + 14, px = nd.side === 1 ? out + 6 : out - 6 - pw
        knob = `<g class="knob shut" data-toggle="${nd.path}"><title>${hidden} hidden: click to unfold</title><rect x="${px}" y="${nd.y - 9}" width="${pw}" height="18" rx="9" fill="${hexA(c, light ? 0.18 : 0.25)}" stroke="${c}" stroke-width="1.2"/><text x="${px + pw / 2}" y="${nd.y + 4}" text-anchor="middle" fill="${light ? ink : c}" style="font:700 11.5px Segoe UI">${label}</text></g>`
      }
    }
    const cls = ['node', nd.path === sel && 'sel', hitSet.has(nd.path) && 'hit', nd.path === busy && 'busy'].filter(Boolean).join(' ')
    nodes += `<g class="${cls}" data-path="${nd.path}"><title>${esc(plainLabel(nd.n.note || nd.n.label))}</title><rect class="box" x="${nd.x}" y="${nd.y - nd.h / 2}" width="${nd.w}" height="${nd.h}" rx="${nd.depth === 0 ? 16 : 10}" fill="${fill}" stroke="${stroke}" stroke-width="${nd.depth === 0 ? 0 : 1.5}"/>${glyph}${dot}${text}${knob}</g>`
  }
  const x = linkSvg(layout, links, light, bg, sel)
  return tree + x.paths + nodes + x.labels
}
// the map as markdown: main branches as headings, the rest as nested bullets with their details
export function mapOutline(m, { h1 = true } = {}) {
  const r = m.root, out = []
  if (h1) out.push(`# ${m.title}`, '')
  if (r.note) out.push(r.note, '')
  if (r.detail) out.push(r.detail, '')
  const bullets = (n, d) => {
    out.push(`${'  '.repeat(d)}- **${n.label}**${n.kind ? ` _(${n.kind})_` : ''}${n.note ? `: ${n.note}` : ''}${n.detail ? `  \n${'  '.repeat(d + 1)}${n.detail.replace(/\n+/g, ' ')}` : ''}`)
    for (const k of n.children || []) bullets(k, d + 1)
  }
  for (const b of r.children || []) {
    out.push(`## ${b.label}`, '')
    if (b.note) out.push(b.note, '')
    if (b.detail) out.push(b.detail, '')
    for (const k of b.children || []) bullets(k, 0)
    out.push('')
  }
  if (m.links?.length) out.push('## Connections', '', ...m.links.map(l => `- **${l.from}** ↔ **${l.to}**${l.label ? `: ${l.label}` : ''}`), '')
  return out.join('\n')
}

const mv = { map: null, collapsed: new Set(), x: 0, y: 0, k: 1, sel: '', layout: null, hits: [], hitI: -1, links: true, busy: '', busyMap: null, deepening: null }
function nodeAt(path, root = mv.map.root) { let n = root; for (const i of path.split('.').slice(1)) n = n?.children?.[+i]; return n }
function pathLabels(path, root = mv.map.root) { const out = []; let n = root; out.push(n.label); for (const i of path.split('.').slice(1)) { n = n.children[+i]; out.push(n.label) } return out }
const parentPath = p => p.split('.').slice(0, -1).join('.')
function unfoldTo(path) { const parts = path.split('.'); for (let i = 1; i < parts.length; i++) mv.collapsed.delete(parts.slice(0, i).join('.')) }
function foldFrom(depth) {
  mv.collapsed = new Set()
  const walk = (n, path, d) => { if (d >= depth && n.children?.length) mv.collapsed.add(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`, d + 1)) }
  walk(mv.map.root, '0', 0)
}
// ---- editing helpers: undo/redo, folds that survive moves, paths of nodes
// undo / redo for the open map: snapshots of its tree, links and title before each edit
const mapHist = { id: null, undo: [], redo: [] }
const snapMap = m => JSON.stringify({ root: m.root, links: m.links || [], title: m.title })
function pushUndo(m = mv.map) {
  if (!m) return
  if (mapHist.id !== m.id) { mapHist.id = m.id; mapHist.undo = []; mapHist.redo = [] }
  mapHist.undo.push(snapMap(m))
  if (mapHist.undo.length > 60) mapHist.undo.shift()
  mapHist.redo = []
}
function undoMap(redo = false) {
  const m = mv.map, from = redo ? mapHist.redo : mapHist.undo, to = redo ? mapHist.undo : mapHist.redo
  if (!m || mapHist.id !== m.id || !from.length) return toast(redo ? 'nothing to redo' : 'nothing to undo')
  to.push(snapMap(m))
  const s = JSON.parse(from.pop())
  m.root = s.root; m.links = s.links; m.title = s.title
  $('#mvTitle').textContent = m.title
  saveMaps(); drawMaps(); mapCount()
  if (mv.sel && !nodeAt(mv.sel)) mv.sel = ''
  drawMap()
  if (mv.sel) showNodePanel(); else $('#mvNote').hidden = true
  toast(redo ? 'redone' : 'undone')
}
function pathOf(target, n = mv.map.root, path = '0') {
  if (n === target) return path
  for (const [i, c] of (n.children || []).entries()) { const p = pathOf(target, c, `${path}.${i}`); if (p) return p }
  return ''
}
// folds are stored by path, and an edit that removes or moves nodes shifts paths: remember the folded nodes
// themselves around the edit, then find their new paths
function keepFolds(edit) {
  const folded = new Set([...mv.collapsed].map(p => nodeAt(p)).filter(Boolean))
  const r = edit()
  mv.collapsed = new Set()
  const walk = (n, path) => { if (folded.has(n)) mv.collapsed.add(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`)) }
  walk(mv.map.root, '0')
  return r
}
function renameNode(path, label) {
  const n = nodeAt(path)
  if (!n || !label || label === n.label) return
  pushUndo()
  if (path === '0' && mv.map.title === n.label) { mv.map.title = label; $('#mvTitle').textContent = label }
  for (const l of mv.map.links || []) { if (l.from === n.label) l.from = label; if (l.to === n.label) l.to = label }
  n.label = label
  saveMaps(); drawMaps(); drawMap(); if (mv.sel) showNodePanel()
}
// a new branch under a node, named right there in the map (Tab, or "+ child")
function addChild(path) {
  const n = nodeAt(path)
  if (!n) return
  pushUndo()
  ;(n.children ||= []).push({ label: 'new idea' })
  mv.collapsed.delete(path)
  saveMaps(); mapCount()
  const np = `${path}.${n.children.length - 1}`
  selectNode(np)
  editInline(np, { fresh: true })
}
function deleteNode(path) {
  if (!path || path === '0') return
  const n = nodeAt(path), kids = countNodes(n) - 1
  pushUndo()
  keepFolds(() => {
    const p = nodeAt(parentPath(path))
    p.children.splice(+path.split('.').at(-1), 1)
    if (!p.children.length) delete p.children
  })
  saveMaps(); mapCount(); drawMaps()
  selectNode(parentPath(path))
  toast(`deleted "${plainLabel(n.label)}"${kids ? ` and ${kids} under it` : ''} · Ctrl+Z to undo`)
}
// drag a node onto another: it (and everything under it) becomes that node's last branch
function moveNode(from, to) {
  const n = nodeAt(from), target = nodeAt(to)
  if (!n || !target || from === '0' || to === parentPath(from) || to === from || to.startsWith(from + '.')) return
  pushUndo()
  keepFolds(() => {
    const par = nodeAt(parentPath(from))
    par.children.splice(+from.split('.').at(-1), 1)
    if (!par.children.length) delete par.children
    ;(target.children ||= []).push(n)
  })
  saveMaps(); drawMaps()
  selectNode(pathOf(n))
  toast(`moved "${plainLabel(n.label)}" under "${plainLabel(target.label)}" · Ctrl+Z to undo`)
}
// rename in place: a text box over the node. Enter or clicking away keeps it, Esc cancels.
// A fresh node (just added) is removed again if it's cancelled or left empty.
function editInline(path, { fresh = false } = {}) {
  const nd = mv.layout?.nodes.find(n => n.path === path)
  if (!nd) return
  $('.mv-edit')?.remove()
  const sr = $('#mvSvgEl').getBoundingClientRect(), vr = $('#mapView').getBoundingClientRect()
  const inp = document.createElement('input')
  inp.className = 'mv-edit'; inp.value = nd.n.label; inp.spellcheck = true; inp.setAttribute('aria-label', 'branch name')
  const w = Math.max(nd.w * mv.k, 180)
  Object.assign(inp.style, {
    left: `${sr.left - vr.left + mv.x + (nd.x + nd.w / 2) * mv.k - w / 2}px`, top: `${sr.top - vr.top + mv.y + nd.y * mv.k}px`,
    width: `${w}px`, fontSize: `${Math.min(18, Math.max(13, 14.5 * mv.k))}px`,
  })
  $('#mapView').append(inp)
  inp.focus(); inp.select()
  let over = false
  const finish = keep => {
    if (over) return
    over = true; inp.remove()
    const label = inp.value.replace(/\s+/g, ' ').trim().slice(0, 90)
    if (fresh) {
      if (keep && label) { nodeAt(path).label = label; saveMaps(); drawMap(); showNodePanel() }
      else { // nothing named: take the empty branch back out, and its undo step with it
        const par = nodeAt(parentPath(path)); par.children.pop(); if (!par.children.length) delete par.children
        mapHist.undo.pop(); saveMaps(); mapCount(); selectNode(parentPath(path))
      }
    } else if (keep) renameNode(path, label)
    $('#mvSvgEl').focus({ preventScroll: true })
  }
  inp.addEventListener('keydown', e => {
    e.stopPropagation() // keep Esc, Delete and the arrows away from the map and the app
    if (e.key === 'Enter') { e.preventDefault(); finish(true) }
    if (e.key === 'Escape') { e.preventDefault(); finish(false) }
    if (e.key === 'Tab') { e.preventDefault(); finish(true); if (nodeAt(path)) addChild(path) } // keep going: a branch under this one
  })
  inp.addEventListener('blur', () => finish(true))
}
function mapCount() {
  const m = mv.map
  const d = mv.deepening?.map === m ? ` · ${mv.deepening.text}` : ''
  $('#mvCount').textContent = `${countNodes(m.root)} nodes${m.links?.length ? ` · ${m.links.length} links` : ''}${m.web ? ' · researched' : ''}${d}`
}
export function openMap(m, { select = '' } = {}) {
  if (!m) return toast('that map is gone', true)
  mv.map = m; mv.sel = ''; mv.hits = []; mv.hitI = -1; mv.touched = false
  $('#mvFind').value = ''; $('#mvFindN').textContent = ''
  if (countNodes(m.root) > 60) foldFrom(3); else mv.collapsed = new Set() // big maps open three levels deep: branches, their parts, and the specifics
  $('#mvTitle').textContent = m.title
  mapCount()
  $('#mapView').hidden = false
  $('#mvNote').hidden = true
  drawMap(); fitMap()
  if (select) selectNode(select, { center: true })
  $('#mvSvgEl').focus({ preventScroll: true })
}
export function closeMap() { $('#mapView').hidden = true }
function drawMap() {
  mv.layout = layoutMap(mv.map.root, mv.collapsed)
  $('#mvSvgEl').innerHTML = `<g id="mvG" transform="translate(${mv.x},${mv.y}) scale(${mv.k})">${mapSvg(mv.layout, { sel: mv.sel, links: mv.links ? mv.map.links : null, hits: mv.hits, busy: mv.busyMap === mv.map ? mv.busy : '', interactive: true })}</g>`
}
const applyView = () => $('#mvG')?.setAttribute('transform', `translate(${mv.x},${mv.y}) scale(${mv.k})`)
function fitMap() {
  const r = $('#mvSvgEl').getBoundingClientRect(), L = mv.layout
  mv.k = Math.max(0.15, Math.min(1.3, (r.width - 80) / L.width, (r.height - 80) / L.height))
  mv.x = (r.width - L.width * mv.k) / 2; mv.y = (r.height - L.height * mv.k) / 2
  applyView()
}
function centerOn(path) {
  const nd = mv.layout?.nodes.find(n => n.path === path)
  if (!nd) return
  const r = $('#mvSvgEl').getBoundingClientRect()
  mv.k = Math.max(mv.k, 0.75)
  mv.x = r.width * 0.6 - (nd.x + nd.w / 2) * mv.k; mv.y = r.height * 0.42 - nd.y * mv.k
  applyView()
}
function selectNode(path, { center = false } = {}) {
  mv.sel = path
  if (!path) { $('#mvNote').hidden = true; return drawMap() }
  unfoldTo(path)
  drawMap(); showNodePanel()
  if (center) centerOn(path)
}
function showNodePanel() {
  const n = nodeAt(mv.sel), el = $('#mvNote')
  if (!n) { el.hidden = true; return }
  const trail = pathLabels(mv.sel)
  el.hidden = false
  el.innerHTML = `${trail.length > 1 ? `<div class="mvn-trail">${trail.slice(0, -1).map(t => esc(plainLabel(t))).join(' <i>›</i> ')}</div>` : ''}
    <div class="mvn-head"><b>${esc(plainLabel(n.label))}</b>${n.kind ? `<span class="mvn-kind">${KINDS[n.kind]} ${n.kind}</span>` : ''}</div>
    ${n.note ? `<div class="mvn-n md">${renderMd(n.note, {})}</div>` : ''}
    ${n.detail ? `<div class="mvn-d md">${renderMd(n.detail, {})}</div>` : ''}
    ${n.children?.length ? `<div class="mvn-kids">${n.children.length} branch${n.children.length === 1 ? '' : 'es'}: ${n.children.map(c => esc(plainLabel(c.label))).join(' · ')}</div>` : ''}
    <div class="mvn-acts">
      <button data-mv="explain" class="primary" title="Enter">explain</button>
      <button data-mv="quiz">quiz me</button>
      <button data-mv="expand" title="E: more branches under this one, written by the model">${mv.busyMap === mv.map && mv.busy === mv.sel ? 'growing…' : '✺ expand'}</button>
      <button data-mv="search" title="search your web browser for exactly this">${icon('search')} look up</button>
      <button data-mv="add" title="Tab: add a branch under this one">+ branch</button>
      <button data-mv="rename" title="F2 or double-click">rename</button>
      ${mv.sel !== '0' ? '<button data-mv="del" class="danger" title="Delete">delete</button>' : ''}
    </div>`
  hydrate(el)
}
async function nodeAction(act, path = mv.sel) {
  if (!mv.map || !path) return
  const n = nodeAt(path), trail = pathLabels(path)
  if (act === 'explain' || act === 'quiz') {
    if (vars.gen) return toast('still answering. esc stops it')
    closeMap()
    if (act === 'explain') return send(`From my mind map of ${trail[0]}: explain "${trail.at(-1)}"${trail.length > 2 ? ` (under ${trail.slice(1, -1).join(' → ')})` : ''}. What is it, why does it matter, and how does it connect to the rest? Use an example, and a picture if one helps.`)
    return send(`Ask me one question that checks I understand "${trail.at(-1)}" (part of ${trail[0]}). Wait for my answer, then tell me how I did.`)
  }
  if (act === 'expand') return expandNode(path)
  if (act === 'search') return browserSearch(plainLabel(n.label)) // exactly what's written on the node, nothing added
  if (act === 'add') return addChild(path)
  if (act === 'rename') return editInline(path)
  if (act === 'del') return deleteNode(path)
}
$('#mvNote').onclick = e => { const b = e.target.closest('[data-mv]'); if (b) nodeAction(b.dataset.mv) }
// more branches under a node, written by the model (and researched on the web if the map was)
async function expandNode(path, { map = mv.map, center = true, quiet = false } = {}) {
  if (mv.busy) { if (!quiet) toast('already growing a branch. patience'); return false }
  if (!S.settings.model) { toast('pick a model first', true); return false }
  const m = map, n = nodeAt(path, m.root), trail = pathLabels(path, m.root)
  if (!n) return false
  const shown = () => mv.map === m && !$('#mapView').hidden
  mv.busy = path; mv.busyMap = m
  if (shown()) { drawMap(); if (mv.sel === path) showNodePanel() }
  if (!quiet) { say(`growing "${n.label}"… ✺`); setMood('thinking', 90000) }
  let added = 0
  try {
    const r = await postJ('/api/task', { task: 'mapexpand', model: S.settings.model, topic: m.root.label, trail, existing: (n.children || []).map(c => c.label),
      detail: m.detail || 'normal', web: !!m.web })
    const have = new Set((n.children || []).map(c => c.label.toLowerCase()))
    const kids = (r.children || []).map(c => cleanNode(c)).filter(k => k && !have.has(k.label.toLowerCase()))
    if (!kids.length) throw new Error('nothing new came back. Try again, or a bigger model.')
    if (m === mv.map) pushUndo(m)
    n.children = [...(n.children || []), ...kids]
    added = kids.length
    saveMaps(); drawMaps()
    if (!quiet) { say(`+${kids.length} branches under "${n.label}". you're welcome ✺`); setMood('happy') }
    if (mv.map === m) mv.collapsed.delete(path)
  } catch (e) { if (!quiet) { toast(e.message, true); setMood('calm', 0) } }
  finally {
    mv.busy = ''; mv.busyMap = null
    if (shown()) { mapCount(); drawMap(); if (mv.sel) showNodePanel(); if (center) centerOn(path) }
  }
  return added
}
// find in map: every node whose label, note or detail matches; Enter steps through them
function findInMap() {
  const q = $('#mvFind').value.trim().toLowerCase()
  mv.hits = []; mv.hitI = -1
  if (q) {
    const walk = (n, path) => { if ([n.label, n.note, n.detail].some(t => t && t.toLowerCase().includes(q))) mv.hits.push(path); (n.children || []).forEach((c, i) => walk(c, `${path}.${i}`)) }
    walk(mv.map.root, '0')
    for (const p of mv.hits) unfoldTo(p)
  }
  $('#mvFindN').textContent = q ? (mv.hits.length ? `${mv.hits.length}` : 'none') : ''
  drawMap()
}
$('#mvFind').oninput = findInMap
$('#mvFind').onkeydown = e => {
  if (e.key === 'Escape') { e.stopPropagation(); if (e.target.value) { e.target.value = ''; findInMap() } else $('#mvSvgEl').focus(); return }
  if (e.key !== 'Enter' || !mv.hits.length) return
  e.preventDefault()
  mv.hitI = (mv.hitI + (e.shiftKey ? mv.hits.length - 1 : 1)) % mv.hits.length
  $('#mvFindN').textContent = `${mv.hitI + 1}/${mv.hits.length}`
  selectNode(mv.hits[mv.hitI], { center: true })
}
// ask about this map: goes to the chat with the whole map as context
$('#mvAsk').onkeydown = e => {
  if (e.key === 'Escape') { e.stopPropagation(); e.target.blur(); return }
  if (e.key !== 'Enter' || !e.target.value.trim()) return
  e.preventDefault()
  if (vars.gen) return toast('still answering. esc stops it')
  const q = e.target.value.trim(), m = mv.map
  e.target.value = ''
  closeMap()
  send(q, { extraSystem: `The student is looking at their mind map "${m.title}" while asking this. The map, as an outline:\n\n${mapOutline(m)}\n\nAnswer with the map in mind and name the branches you draw on. If the map is missing something important or gets something wrong, say so.` })
}
{
  const svg = $('#mvSvgEl')
  let drag = null
  // press on a node and drag: move it onto another node. Press on empty space and drag: pan.
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    mv.touched = true
    const g = e.target.closest('.node')
    if (g && g.dataset.path !== '0' && !e.target.closest('[data-toggle]')) drag = { node: g.dataset.path, g, x: e.clientX, y: e.clientY, moved: false, target: '', over: null }
    else drag = { x: e.clientX, y: e.clientY, ox: mv.x, oy: mv.y, moved: false }
  })
  addEventListener('pointermove', e => {
    if (!drag) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 5) {
      drag.moved = true
      if (drag.node) { drag.g.classList.add('dragging'); svg.classList.add('moving') } else svg.classList.add('drag')
    }
    if (!drag.moved) return
    if (!drag.node) { mv.x = drag.ox + dx; mv.y = drag.oy + dy; return applyView() }
    drag.g.setAttribute('transform', `translate(${dx / mv.k},${dy / mv.k})`)
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#mvSvgEl .node')
    const t = over && over !== drag.g ? over.dataset.path : ''
    const ok = t && t !== parentPath(drag.node) && !t.startsWith(drag.node + '.')
    drag.over?.classList.remove('drop')
    drag.over = ok ? over : null; drag.target = ok ? t : ''
    drag.over?.classList.add('drop')
  })
  addEventListener('pointerup', () => {
    svg.classList.remove('drag', 'moving')
    if (drag?.node && drag.moved) { if (drag.target) moveNode(drag.node, drag.target); else drawMap() }
    setTimeout(() => { drag = null })
  })
  svg.addEventListener('wheel', e => {
    e.preventDefault(); mv.touched = true
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
    const k = Math.max(0.15, Math.min(3, mv.k * Math.exp(-e.deltaY * 0.0015)))
    mv.x = px - (px - mv.x) * (k / mv.k); mv.y = py - (py - mv.y) * (k / mv.k); mv.k = k
    applyView()
  }, { passive: false })
  svg.addEventListener('click', e => {
    if (drag?.moved) return
    const t = e.target.closest('[data-toggle]')
    if (t) { const p = t.dataset.toggle; mv.collapsed.has(p) ? mv.collapsed.delete(p) : mv.collapsed.add(p); return drawMap() }
    const g = e.target.closest('.node')
    selectNode(g ? g.dataset.path : '')
  })
  // double-click a node to rename it in place
  svg.addEventListener('dblclick', e => {
    if (e.target.closest('[data-toggle]')) return
    const g = e.target.closest('.node'); if (!g) return
    e.preventDefault()
    editInline(g.dataset.path)
  })
}
// keys inside the map
addEventListener('keydown', e => {
  if ($('#mapView').hidden || !mv.map || !$('#searchView').hidden || !$('#jxView').hidden || document.querySelector('dialog[open]')) return
  if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#mvFind').focus(); $('#mvFind').select(); return }
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return
  if (e.ctrlKey && !e.altKey && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) { e.preventDefault(); return undoMap(e.key.toLowerCase() === 'y' || e.shiftKey) }
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const sel = mv.sel
  if (!sel) { if (/^Arrow/.test(e.key)) { e.preventDefault(); selectNode('0', { center: true }) } return }
  const go = p => { e.preventDefault(); if (p) selectNode(p, { center: true }) }
  const me = mv.layout.nodes.find(n => n.path === sel)
  // left and right follow the picture: on the right half, → goes out to the branches and ← back towards the centre;
  // on the left half it's mirrored. From the centre, ← and → pick the first branch on that side.
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const dir = e.key === 'ArrowRight' ? 1 : -1
    if (sel === '0') return go(mv.layout.top.kids.find(k => k.side === dir)?.path)
    if (me.side !== dir) return go(parentPath(sel))
    const n = nodeAt(sel)
    if (!n.children?.length) return e.preventDefault()
    mv.collapsed.delete(sel)
    return go(`${sel}.0`)
  }
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { // the next node up or down in the same column, same side
    if (!me || sel === '0') return e.preventDefault()
    const col = mv.layout.nodes.filter(n => n.depth === me.depth && n.side === me.side).sort((a, b) => a.y - b.y)
    return go(col[col.indexOf(me) + (e.key === 'ArrowUp' ? -1 : 1)]?.path)
  }
  if (e.key === ' ') { e.preventDefault(); if (sel !== '0' && nodeAt(sel).children?.length) { mv.collapsed.has(sel) ? mv.collapsed.delete(sel) : mv.collapsed.add(sel); drawMap() } return }
  if (e.key === 'Tab') { e.preventDefault(); return addChild(sel) }
  if (e.key === 'e' || e.key === 'E') { e.preventDefault(); return expandNode(sel) }
  if (e.key === 'f' || e.key === 'F') { e.preventDefault(); return fitMap() }
  if (e.key === 'Enter') { e.preventDefault(); return nodeAction('explain') }
  if (e.key === 'F2') { e.preventDefault(); return editInline(sel) }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return deleteNode(sel) }
})
// export: one menu instead of four buttons
$('#mvExport').onclick = e => { e.stopPropagation(); const p = $('#mvExportPop'); p.hidden = !p.hidden; $('#mvExport').setAttribute('aria-expanded', String(!p.hidden)) }
$('#mvExportPop').addEventListener('click', () => { $('#mvExportPop').hidden = true; $('#mvExport').setAttribute('aria-expanded', 'false') })
addEventListener('pointerdown', e => { if (!$('#mvExportPop').hidden && !e.target.closest('.mv-menu')) { $('#mvExportPop').hidden = true; $('#mvExport').setAttribute('aria-expanded', 'false') } })
$('#mvClose').onclick = closeMap
$('#mvFit').onclick = fitMap
$('#mvExpand').onclick = () => { mv.collapsed.clear(); drawMap(); fitMap() }
$('#mvFold').onclick = () => { foldFrom(1); drawMap(); fitMap() }
$('#mvLinks').onclick = () => { mv.links = !mv.links; $('#mvLinks').classList.toggle('on', mv.links); drawMap() }
function svgDoc(theme) {
  const L = layoutMap(mv.map.root, mv.collapsed), pad = 40
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width + pad * 2}" height="${L.height + pad * 2}" viewBox="${-pad} ${-pad} ${L.width + pad * 2} ${L.height + pad * 2}"><rect x="${-pad}" y="${-pad}" width="100%" height="100%" fill="${theme === 'light' ? '#fff' : '#0e0a13'}"/>${mapSvg(L, { theme, links: mv.links ? mv.map.links : null })}</svg>`
}
export const download = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
export const fileName = s => String(s || 'lilith').replace(/[^\w \-().,]+/g, '').trim().slice(0, 70) || 'lilith'
$('#mvSvg').onclick = () => { download(new Blob([svgDoc('dark')], { type: 'image/svg+xml' }), fileName(mv.map.title) + '.svg'); toast('SVG saved to your Downloads') }
$('#mvPng').onclick = async () => {
  const src = svgDoc('dark'), img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)
  await img.decode()
  const c = document.createElement('canvas'); c.width = img.width * 2; c.height = img.height * 2
  const g = c.getContext('2d'); g.scale(2, 2); g.drawImage(img, 0, 0)
  c.toBlob(b => { download(b, fileName(mv.map.title) + '.png'); toast('PNG saved to your Downloads') }, 'image/png')
}
$('#mvMd').onclick = () => { download(new Blob([mapOutline(mv.map)], { type: 'text/markdown' }), fileName(mv.map.title) + '.md'); toast('outline saved to your Downloads') }
$('#mvNoteBtn').onclick = () => { const m = mv.map; closeMap(); saveNote({ title: `${m.title} (mind map)`, markdown: mapOutline(m, { h1: false }), chat: m.chat }) }
