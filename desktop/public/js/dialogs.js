// a text box in a dialog (the standalone app has no prompt())
import { $ } from './index.js'

export function askText(title, { help = '', value = '' } = {}) {
  const d = $('#askDlg'), inp = $('#askInput')
  $('#askTitle').textContent = title
  $('#askHelp').textContent = help; $('#askHelp').hidden = !help
  inp.value = value
  d.returnValue = ''
  d.showModal(); inp.focus(); inp.select()
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? inp.value.trim() || null : null), { once: true }))
}
$('#askInput').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('#askDlg').close('ok') } }
