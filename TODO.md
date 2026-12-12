# lilith to-do

Made 2026-11-25. Most important first.

## Done (2026-11-25)

- [x] Put the folder in git (`.gitignore` keeps out chats/, config.json, searxng/settings.yml and the old `app.before-*.mjs` backups)
- [x] Background replies: switch tabs while one is answering. Spinner `◐` while working, `●` when it finished unseen
- [x] Claude speed counts only the time tokens were streaming (was tool time too: 5–20 tok/s → ~140 tok/s)
- [x] Show when Claude Code compacts (`⇣ context compacted · 34.4k → 11.9k`), for both /compact and auto
- [x] `/perm bypass|edits|plan|ask` permission modes for the Claude tab, with refused actions listed
- [x] Local tabs' context: 128k → 32k in config.json
- [x] The `chats` row no longer gets cut off (the Claude panel shows `perms` there)
- [x] A tab whose model was removed from Ollama falls back to one that exists
- [x] Claude tab: live status line and thinking timer by default, syntax-coloured code, red/green edit diffs, aligned tables
- [x] Claude tab: every Claude Code slash command works (`//name` forces Claude Code's version)
- [x] Colour swatches after `#hex`, `0xhex`, `rgb()`, `hsl()` in messages, code, diffs and the input box
- [x] Claude Code-style input: `!` shell mode, queued messages, `@path` tab completion, Shift+Tab permission modes, Ctrl+K, Ctrl+Z undo, history and drafts kept across restarts

## Standalone app (2026-11-28)

- [x] Electron shell (`desktop/electron/`): the server runs in-process, its own window, PDFs printed by its own Chromium, downloads straight to Downloads, links open in the browser
- [x] No `prompt()` (Electron has none): the PDF page picker and "+ flashcard" use a dialog
- [x] Mic: Windows speech recognition in the app (Chromium's cloud speech isn't there)
- [x] Direct search (Ctrl+K): web, images, my stuff (chats, notes, cards, map nodes), a page reader
- [x] Search: drop results that don't mention the query, mix in Wikipedia (Bing and SearXNG's Bing were serving unrelated pages)
- [x] Mind maps: detail levels, web research, kinds, details, cross-links, AI expand, auto-deepen, find, edit, keys, md export, ask about the map
- [x] LaTeX in study-tool JSON: `\text` no longer turns into a tab
- [ ] **Try the mic for real** with a microphone plugged in (the endpoint is tested; it ends quietly with no speech)
- [ ] **Map links by label** break if two nodes share a label; give nodes ids if that bites
- [ ] **An installer** (electron-builder) if lilith ever leaves this PC; today the app points at this folder

## Desktop app (added 2026-11-27)

- [ ] **Try ✂ snip for real.** The snipping overlay and clipboard pickup can't be tested headless. The PowerShell parses; everything else is tested.
- [ ] **Quizzes on slow models:** with thinking on, a 5-question quiz on the 27B IQ2 Qwen takes 2+ minutes. qwen3.5:9b is much faster.
- [ ] **One copy of the web code:** `desktop/web.mjs` is a copy of app.mjs's internet tools (plus image search). Point app.mjs at it.
- [ ] **Mermaid diagrams** (```` ```mermaid ```` blocks) aren't drawn yet.

## Fix

- [ ] **Test it in a real terminal.** Clicking tabs, middle-click, `+`, and Alt+1–9 / N / W / U are only checked in snapshot renders, which can't press keys.
- [ ] **The first Claude message of a fresh install** doesn't know Claude Code's command list yet, so an unknown `/thing` gets passed to Claude instead of being rejected. It fixes itself after one reply. A startup call to fetch the list would close the gap.
- [ ] **The mascot reacts to background tabs.** She says "thinking…" for a reply in a tab you're not looking at. She should only react to the open tab, plus the "tab N is done" line.
- [ ] **Interactive Claude Code commands** (`/doctor` and some skills) ask questions with numbered choices. Answering works by typing the number, but there's no picker.

## Add

- [ ] **Usage across all chats:** a daily or weekly total in `/usage`, not just per chat.
- [ ] **Refresh limits without a message:** `/usage refresh` makes a tiny Haiku call for fresh numbers.
- [ ] **A tab menu:** right-click a tab to rename it, change its model, or duplicate it.
- [ ] **Line numbers in edit diffs,** read from the tool result like Claude Code shows them.
- [ ] **Document the test hooks** in the README: `TABS`, `TAB`, `BG`, `BACK`, `PROMPT2`, `FG`.

## Outside the app (Claude Code setup)

- [ ] **GitHub MCP:** restart Claude Code so it picks up `GITHUB_PERSONAL_ACCESS_TOKEN`.
- [ ] **TouchDesigner MCP:** open TouchDesigner with its MCP webserver component loaded first.
- [ ] **Slack, Notion, Linear and the others:** authorize them with `/mcp` if you use them.
