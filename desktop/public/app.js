// lilith desktop: the window. Chats, her, snips, and the study tools.
import {
  vars, $, HER, S, blankChat, drawChats, drawModel, drawQuiz, drawStatus, drawStudy, drawTop, dueCards, getJ, input, loadDecks, loadMaps, loadNotes,
  loadSources, loadStats, openChat, openDrawer, pick, pollSys, pomoReset, renderLog, say, setupMic, sleep, toast,
} from './js/index.js'

async function boot() {
  try { Object.assign(S, await getJ('/api/state')) } catch (e) { toast(`can't reach the lilith server: ${e.message}`, true); return }
  drawModel(); drawTop(); drawStudy(); pomoReset(); drawQuiz(); loadSources()
  await Promise.all([loadDecks(), loadNotes(), loadMaps(), loadStats()])
  drawStatus(); setupMic(); pollSys()
  const due = vars.decks.reduce((a, d) => a + dueCards(d).length, 0)
  vars.chat = blankChat(); renderLog({ jump: true }); drawChats()
  const open = /^#chat=([\w-]+)/.exec(location.hash)?.[1] // #chat=<id> opens a chat (#drawer=cards opens a study tab)
  if (open) await openChat(open)
  if (/drawer=(\w+)/.test(location.hash)) openDrawer(/drawer=(\w+)/.exec(location.hash)[1])
  say(due ? `${due} flashcards are due. don't make me nag ✧` : pick(HER.hello))
  // don't steal focus from something opened while we were loading (search, a map, a dialog)
  if ($('#searchView').hidden && $('#jxView').hidden && $('#mapView').hidden && !document.querySelector('dialog[open]')) input.focus()
  // the window keeps this open: the server quits shortly after the last window closes
  new EventSource('/api/alive')
  // ollama may still be waking up: refresh the model list a few times
  for (let k = 0; k < 6 && !S.ollama; k++) { await sleep(5000); try { const st = await getJ('/api/state'); S.models = st.models; S.ollama = st.ollama; S.engine = st.engine; drawModel(); drawStatus() } catch {} }
}
boot()
