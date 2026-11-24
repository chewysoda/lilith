# lilith to-do

Made 2026-11-25, after adding the tabs and the Claude usage and context meters. Most important first.

## Fix

- [ ] **Put this folder in git.** There are 12 `app.before-*.mjs` backups (about 1.7 MB) standing in for version control. Run `git init`, commit, and delete the backups.
- [ ] **Test the tabs in a real terminal.** Clicking a tab, middle-clicking to close, the `+` button, and Alt+1–9 / Alt+N / Alt+W / Alt+U have only been checked by reading the code. The snapshot renders can't press keys.
- [ ] **Background replies.** You can't switch tabs while a reply is running. `send()`, `claudeReply()` and `saveSession()` all write to the open chat's globals (`msgs`, `chat`), so each reply needs to carry its own tab and save into it.
- [ ] **Claude "speed" is misleading.** tok/s is output tokens divided by the whole API time, including tool calls and thinking, so a reply that ran tools looks slow (5–20 tok/s). Time only the text stream, or hide speed in the Claude tab.
- [ ] **Show when Claude Code compacts.** After an auto-compact the context meter suddenly drops with no explanation. Catch the compact event in the stream and add a note such as "context compacted 820k → 60k".
- [ ] **The Claude tab runs with `bypassPermissions`.** Claude edits files and runs commands in lilith's folder without asking. Add a setting for a safer mode (`acceptEdits`, or read-only tools) and show the current mode in the panel.
- [ ] **The `chats` row gets cut off** in the Claude tab when the window is short. Let the portrait shrink a row, or merge `session` and `chats` into one row.
- [ ] **Local tabs default to a 128k context** (`ctx: 131072` in config.json). On a 12 GB laptop GPU that spills to the CPU and crawls. Set it back to 16k–32k.
- [ ] **A tab's model can disappear.** Only the open tab falls back when its Ollama model is removed. Check every tab's model when a tab is opened.

## Add

- [ ] **Usage across all chats.** The cost and reply count are per chat. Add a daily or weekly total to `/usage`.
- [ ] **Refresh limits without sending a message.** Plan limits only update when Claude answers. A `/usage refresh` could make a tiny Haiku call to get fresh numbers (it uses a little of your plan).
- [ ] **A tab bar menu.** Right-click a tab to rename it, change its model, or duplicate it into a new tab.
- [ ] **Remember half-typed messages across restarts.** Each tab keeps its draft only while lilith is running.
- [ ] **Document the test hooks.** Snapshot mode now takes `TABS=n` and `TAB=n`. Add them to the README's testing notes.

## Outside the app (Claude Code setup)

- [ ] **GitHub MCP:** restart Claude Code so it picks up `GITHUB_PERSONAL_ACCESS_TOKEN`. If you log out of `gh` or refresh its login, copy the new token over.
- [ ] **TouchDesigner MCP:** open TouchDesigner with its MCP webserver component loaded before starting Claude Code.
- [ ] **Slack, Notion, Linear and the others:** authorize them with `/mcp` if you actually use them.
