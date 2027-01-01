# lilith

A terminal chat app for your local Ollama models. Your Claude Code mascot lives in the window, a neofetch-style panel shows live system and model stats, and the models can search and read the internet.

```
╭─ ✧ lilith ─────────────╮╭─ ✦ qwen3.5:9b ─────────────────────── 9.0B Q4_K_M ╮
│      (animated mascot)      ││ ❯ you                                              │
│                             ││   what's the latest stable Node.js? check online   │
│ hi~ i'm running qwen3.5:9b  ││                                                    │
│                             ││ ✦ qwen3.5:9b  50.0 tok/s · 317 tok · 14.7s         │
│ you@YOUR-PC                 ││   ⌕ searched "latest stable version of Node.js"    │
│ ──────────────────────      ││   ↗ read nodejs.org/en/blog/release/… · 5.9k chars │
│ OS      Windows 11 Home     ││   As of November 24, 2026, the latest …            │
│ CPU     i9-13980HX 12%      ││                                                    │
│ GPU     RTX 4080 Laptop 34% ││                                                    │
│ VRAM    ━━━━━━━━━━ 6.1/12   │├────────────────────────────────────────────────────┤
│ Model   qwen3.5:9b          ││ ❯ message qwen3.5:9b…                              │
│ Web     on · bing           ││ enter send · alt+enter newline · /models · /help   │
╰─────────────────────────────╯╰────────────────────────────────────────────────────╯
```

---

## Contents

1. [Opening it](#opening-it)
2. [Requirements](#requirements)
3. [The screen](#the-screen)
4. [Chatting](#chatting)
5. [Commands](#commands)
6. [Keyboard shortcuts](#keyboard-shortcuts)
7. [Internet access](#internet-access)
8. [Thinking models](#thinking-models)
9. [Context window](#context-window)
10. [Your models](#your-models)
11. [The mascot](#the-mascot)
12. [Settings file](#settings-file)
13. [Desktop app](#desktop-app)
14. [Jargon translator](#jargon-translator)
15. [Files in this folder](#files-in-this-folder)
16. [Troubleshooting](#troubleshooting)
17. [Privacy](#privacy)

---

## Opening it

| How | What to do |
|---|---|
| **Double-click** | Open `C:\Users\you\lilith` and double-click `lilith.cmd`. It opens in its own maximized Windows Terminal window. |
| **From PowerShell, new window** | `& "$HOME\lilith\lilith.cmd"` |
| **In the current terminal** | `node "$HOME\lilith\app.mjs"` |

To close it, press **Ctrl+C** (with an empty input box) or type `/quit`. Your model choice and settings are saved, so it picks up where you left off. The conversation itself isn't kept unless you `/save` it.

---

## Requirements

- **Ollama**, installed. If it isn't running, the app starts it for you (the Ollama app, or `ollama serve`) and connects once it's up. The app connects to `http://127.0.0.1:11434`, or to `OLLAMA_HOST` if you set it.
- **Node.js 18 or newer.** You have v22 (it comes with Hermes). The app has no npm packages to install.
- **A truecolor terminal.** Windows Terminal is best, and the launcher uses it. The old `cmd.exe` console window draws the mascot badly.
- **nvidia-smi** (optional). It comes with the NVIDIA driver and enables the live GPU load, temperature and VRAM readings.

---

## The screen

### Left panel: mascot and system info

**Mascot.** Your Claude Code mascot is animated and reacts to what's happening (see [The mascot](#the-mascot)). The line under her is what she's saying.

**System info**, in neofetch style:

| Line | What it shows |
|---|---|
| `user@host` | Your Windows user and computer name |
| OS | Windows edition |
| Kernel | Windows build number |
| Uptime | Time since the last reboot |
| CPU | Processor name and current load |
| GPU | Graphics card, load and temperature (from nvidia-smi) |
| VRAM | Graphics memory in use, as a bar (turns red above 85%) |
| Memory | RAM in use, as a bar |
| Ollama | Ollama version and how many models are installed, or `offline` |
| Model | The model you're chatting with |
| Params | Model size, quantization and file size |
| Loaded | Whether the model is in memory. `100% GPU` is ideal; any CPU share means it's slower. Also shows the loaded context size. |
| Speed | Tokens per second and time to the first token for the last reply |
| Context | Tokens used by the conversation so far / the context window |
| Web | Whether internet access is on, and which search engine it uses |

The color swatches at the bottom are a neofetch tradition, drawn in the mascot's palette.

### Right panel: chat

- **Title bar:** current model, size and quantization.
- **Messages:** your messages are marked `❯ you`, and replies are marked `✦ model-name` with their speed, token count and time.
- **Input box** at the bottom, with a hint line under it. When you type `/`, the hint line lists the matching commands.
- **`↓ N lines`** in gold means you've scrolled up. Scroll back down to follow new messages.

The panels resize with the window. On a bigger window she's drawn bigger: the app picks the largest of her 12 sprite sizes (34 to 224 pixels) that fits.

---

## Chatting

Type a message and press **Enter**. The reply streams in as the model writes it.

- **New lines:** Alt+Enter or Ctrl+J. Pasted multi-line text keeps its line breaks and isn't sent line by line.
- **Stop a reply:** Esc (or Ctrl+C). The partial reply stays, marked `◼ stopped`.
- **Formatting:** replies show headings, bullet lists, **bold**, `inline code` and fenced code blocks on a darker background.
- **Earlier messages:** Up and Down bring back things you've sent before, even from earlier sessions (the last 500 are kept in `history.json`). In a multi-line message they move between its lines.
- **Queue while it answers:** type and press Enter while a reply is still running. The message waits under the reply (`⏵ queued`) and goes out when it's done. Up takes the last queued one back to edit. Esc stops the reply and puts everything queued back in the input box.
- **`!` runs a shell command:** `!git status` runs in PowerShell (your `$SHELL` elsewhere) in lilith's folder, shows the output in the chat, and sends it to the model along with your next message, like Claude Code's bash mode. Esc stops a running command; it times out after 2 minutes.
- **`@` completes paths:** type `@` and the start of a file or folder name. The hint line lists what matches, Tab completes it, and names with spaces become `@"…"`.
- **Colour swatches:** `#e8336f`, `#f39`, `#ff339980`, `0xe8336f`, `rgb(…)`, `rgba(…)`, `hsl(…)` get a block of that colour drawn after them in messages, code, diffs, shell output and the input box, as you type. 3- and 4-digit hex needs a letter in it, so `#123` stays plain.
- **Half-typed messages survive restarts:** each tab's draft is saved a few seconds after you stop typing.
- **Fresh start:** `/new` clears the conversation; the model keeps nothing between chats.

The whole conversation is sent to the model with every message, so long chats get slower and eventually fill the context window. Start a `/new` chat when you change topics.

---

## Commands

Type these in the input box. Tab completes a command name.

| Command | What it does |
|---|---|
| `/models` | Lists installed models with size, quantization and whether they're loaded. ✦ marks the current one. |
| `/model <number>` | Switches model by its number in `/models`, e.g. `/model 3`. |
| `/model <name>` | Switches by name, or by part of a name, e.g. `/model gemma`. |
| | When you switch, **every other loaded model is unloaded** to free your VRAM, and the new one is loaded right away. The chat shows when it's ready, and warns you if it didn't fit fully on the GPU. A reply still being written by the old model is stopped. |
| `/model` | Shows the current model. |
| `/new` (or `/clear`) | Starts a fresh conversation. The old one stays in `/chats`. |
| `/chats` | Opens the chat manager (also Ctrl+O): every chat you've had, newest first. Enter opens one, N starts a new one, R renames, D deletes (press D twice), / searches titles and text, E exports Markdown to `chats\`, C copies it as Markdown. Space marks chats and A marks every chat shown (press again to unmark); D then deletes all the marked ones (press D twice), and Esc unmarks. |
| `/prev` (or `/back`) | Goes back to the previous (older) chat. Also Ctrl+PgUp or Alt+Up. From a new chat it opens your latest one. |
| `/next` | Goes to the next (newer) chat. Also Ctrl+PgDn or Alt+Down. The start screen lists your previous chats too: click one to open it. |
| `/rename <title>` | Renames this chat. Chats are named after your first message until you rename them. |
| `/settings` (or `/set`) | Opens the settings panel (also Ctrl+S). Left/Right change a value, Enter edits text or picks a model, R resets to the default. Covers model, context window, chat memory, system prompt, thinking, temperature, top P, top K, repeat penalty, max reply length, how long the model stays loaded, web access, SearXNG address, mascot, sass, italics, glass, glasses, mouse, and opening the last chat on start. |
| `/system <text>` | Sets a system prompt (standing instructions for the model), e.g. `/system answer briefly, in British English`. It's saved between sessions. |
| `/system` | Shows the current system prompt. |
| `/system off` | Removes it. |
| `/think on` / `off` / `auto` | Controls thinking for models that support it. See [Thinking models](#thinking-models). |
| `@file` in a message | Attaches a file: `explain @app.mjs`, `@"C:\my folder\notes.txt"`, or drag a file into the window (its path is pasted). Text files are added to your message for the model (up to about half the context window). Images go to vision models such as gemma4. A chip under your message shows what was attached, and the counter above the input box shows `+1 file` as you type. |
| `/attach <file>` | Puts a file into your next message. |
| `/find <text>` | Finds text in this chat. Matches glow gold and it jumps to the newest; F3 goes to older ones, Shift+F3 back, Esc clears. |
| `/continue`, `/shorter`, `/simpler`, `/explain [what]`, `/translate <language>`, `/tldr`, `/summarize` | Quick follow-ups on the last reply (or the whole chat for `/summarize`). |
| `/study <topic>` | Study mode: the model acts as a tutor (one idea at a time, hints before answers, a check question at the end). It applies in every tab, shows as `study` in the left panel, and stays on until `/study off`. |
| `/teach [topic]` | A lesson from zero, one step at a time, waiting for your answer after each step. |
| `/quiz [topic]` | Asks 5 questions one by one, grades each answer, then gives a score and what to review. |
| `/flashcards [topic]` | 10 cards as `Q: … \| A: …` lines (`/copy` to take them to Anki or wherever). |
| `/notes [topic]` | Study notes from this chat; `/save` keeps them as markdown. |

The study commands use the topic you give them. With no topic they work from the chat so far, then fall back to the `/study` topic. With `/web always`, they search only the topic, not the instructions.
| `/search <question>` | Searches the web first, then answers. Same as starting a message with `?`. |
| `/web on` / `always` / `off` | Internet tools: model decides / search every message / off. With no argument it toggles. |
| `/ctx <tokens>` | Sets the context window, e.g. `/ctx 8192` or `/ctx 32k`. |
| `/ctx auto` | Uses the model's own default (usually 4096). |
| `/ctx` | Opens the context picker: a small menu above the input with each size and what it's good for. Also Alt+C, or click the `ctx 16k ▾` chip on the line above the input (it also shows how much is used, e.g. `ctx 3.2k/16k`). |
| `/temp <0-2>` | Sets the temperature, e.g. `/temp 0.7`; `/temp auto` goes back to the model's default. |
| `/temp` | Opens the temperature picker, from 0 (exact) to 2 (chaos). Also Alt+T, or click the `temp ▾` chip. |
| `/retry` | Asks your last question again for a new answer (also Ctrl+R). |
| `/edit` | Removes your last message and its reply, and puts the message back in the input box to change. |
| `/undo` | Removes your last message and its reply. |
| `/copy` | Copies the last reply to the clipboard, without the thinking. |
| `/copy code` | Copies only the last code block of the last reply. |
| `/copy all` | Copies the whole chat as Markdown. |
| `/copy pick` | Opens the copy panel (also Ctrl+Y): pick any message, see a preview, then Enter copies it, C copies its code, 1-9 one code block, T its thinking, A the whole chat, E puts a reply in the input box. |
| `/save` | Saves the conversation as a Markdown file in `chats\`. |
| `/resume` | Opens your last chat again. Every chat is saved to `chats\chat-<id>.json` after every reply, so it survives closing the app or a `/new`. |
| `/glass on` / `off` | See-through background (see [Translucent window](#translucent-window)). With no argument it toggles. |
| `/mascot her` / `classic` | Pick the mascot. With no argument it toggles. |
| `/sass on` / `off` | The model answers in her voice too (see [The mascot](#the-mascot)). |
| `/mouse` | Turns mouse-wheel scrolling on or off (see [Troubleshooting](#troubleshooting)). |
| `/help` | Lists the commands and keys in the chat. |
| `/bye` (or `/goodbye`, `/gn`) | Says goodbye: she blushes, sends you off with a line (left printed in the terminal), saves the chat and closes after a moment. |
| `/quit` (or `/exit`, `/q`) | Closes the app right away. |

---

## Keyboard shortcuts

### Tabs

The tabs sit in the top border of the chat box. **Tab 1 is always Claude** (gold, `✦ claude opus`). It only runs Claude models and can't be closed. The other tabs only run your local Ollama models. Each tab has its own chat, scroll position, half-typed message and model.

| Key | Action |
|---|---|
| Alt+1 … Alt+9 | Go to that tab (Alt+1 = Claude) |
| Alt+N, or click `+` | New local-model tab |
| Alt+W, or middle-click a tab | Close the tab (its chat stays in Ctrl+O) |
| `/tab` | List tabs · `/tab 3`, `/tab new`, `/tab close` |

**Usage and context in the Claude tab.** The `ctx` and `temp` chips change into meters: `ctx 36k/1M · 4%` (this chat's context, from Claude Code's own token counts) and `5h 31% · 7d 16%` (your plan's 5-hour and 7-day limits). They turn gold at 70% and red at 90%. The side panel shows the same numbers with bars and reset countdowns, plus the session's reply count and its API-equivalent cost (your plan covers it). Click a meter, press **Alt+U**, or type `/usage` for the full breakdown. Claude Code reports the limits with every reply, so they're as of Claude's last answer. Once a reset time passes they show as fresh. At 80% context you get a single warning, because Claude Code compacts the conversation on its own soon after.

**Replies keep running in the background.** Switch tabs whenever you like. A tab that's still working shows a spinner (`◐`). One that finished while you were somewhere else shows `●` until you open it, and she tells you which tab is done.

**The Claude tab, like Claude Code:**

- **Status line while it works:** `✻ thinking… (12.4s · ↓ 1.2k tokens · esc to interrupt)`. It changes to *running bash*, *writing* and so on as Claude works. It's on by default in the Claude tab.
- **Thinking time on every reply:** `✻ thought for 3.1s · ~405 tokens`, even when Claude doesn't stream the thinking text. Ctrl+T shows the text when there is some.
- **Edits show as diffs:** every Edit, Write and MultiEdit gets red `−` and green `+` rows under its step, up to 14 lines each.
- **Code blocks are syntax-coloured** in every tab: JS/TS, Python, shell, PowerShell, Rust, Go, C-family, CSS, HTML, YAML/TOML, SQL, Lua, Ruby. ` ```diff ` blocks get red and green rows. Markdown tables are lined up in columns.
- **Every Claude Code command works:** `/compact`, `/context`, `/cost`, `/init`, `/review`, your skills and plugin commands. Tab completes them and the hint line lists them. Lilith's own command wins a name clash, and `//name` forces Claude Code's version (`//model`, `//help`, `//usage`). `/clear` is the same as `/new`. The four terminal-only ones (`/doctor`, `/color`, `/focus`, `/reload-plugins`) say so instead of failing.
- **Compaction is shown:** when the context gets compacted, by `/compact` or on its own, the reply says `⇣ context compacted · 34.4k → 11.9k tokens`.
- **`/perm` sets what Claude may do without asking:** `ask` (the default: it can search the web, but edits and commands are refused), `edits`, `plan` or `bypass` (no questions; a web page could trick it into running something). In `edits` and `ask`, anything refused is listed under the reply. The current mode is shown in the side panel. Your tabs are remembered. With "open last chat on start" turned on, each tab reopens its chat too.

### Sending and stopping

| Key | Action |
|---|---|
| Enter | Send |
| Alt+Enter, Ctrl+J | New line |
| Esc | Stop the reply; if nothing's running, clear the input |
| Ctrl+C | Stop the reply, else clear the input, else quit |
| Ctrl+D | Quit (when the input is empty) |

### Editing the input

| Key | Action |
|---|---|
| ← → (or Ctrl+B / Ctrl+F) | Move one character |
| Ctrl+← Ctrl+→ (or Alt+B / Alt+F) | Move one word |
| Home / End (or Ctrl+A / Ctrl+E) | Start / end of the input |
| Backspace / Delete | Delete a character |
| Ctrl+W, Alt+Backspace | Delete the previous word |
| Ctrl+K | Delete to the end of the line |
| Ctrl+U | Clear the input |
| Ctrl+Z, Ctrl+_ | Undo in the input (a burst of typing is one step) |
| ↑ ↓ | Previous / next sent message (or a queued one); lines of a multi-line message |
| Tab | Complete a `/command` or an `@path` |
| Shift+Tab | Claude tab: cycle the permission mode (ask → accept edits → plan → bypass), shown on the hint line |

### Scrolling and display

| Key | Action |
|---|---|
| PgUp / PgDn | Scroll the chat by a page |
| Ctrl+↑ ↓ or Shift+↑ ↓ | Scroll 3 lines |
| Mouse wheel | Scroll 3 lines (when `/mouse` is on) |
| Ctrl+T | Show or hide the model's thinking |
| Ctrl+L | Redraw the screen |
| Ctrl+R | Retry the last question |

### Translucent window

The launcher opens lilith in its own Windows Terminal profile, also called **lilith**, with an acrylic (frosted glass) background at 70% opacity. The app leaves its plain background empty so the glass shows through, and the text stays sharp. Your message bubbles, code blocks and the input box stay solid, like cards on the glass.

- The profile lives in `%LOCALAPPDATA%\Microsoft\Windows Terminal\Fragments\lilith\lilith.json`. Change `opacity` there (0 to 100) to make it more or less see-through. It also shows up in Windows Terminal's new-tab menu.
- `/glass off` gives a solid background again.
- Windows Terminal may show a plainer, less frosted look while the window isn't focused.

### The mascot

| Key | Action |
|---|---|
| Ctrl+P | Pat her |
| Ctrl+G | Toggle her glasses |

---

## Internet access

When `/web` is on (the default), the model gets two tools it can call by itself:

| Tool | What it does |
|---|---|
| `web_search` | Searches the web, gets up to 8 results, **then automatically reads the top 3 pages** and adds the passages most relevant to your question |
| `fetch_url` | Opens a page and returns the parts relevant to what the model is looking for (up to ~6,000 characters) |

The model decides when it needs them. To make sure it goes online:

| You type | What happens |
|---|---|
| `?gold price today in india` | **Always searches** first, then answers. `/search <question>` does the same. |
| A message containing a link | **The link is always read** (up to 3 links per message) before the model answers |
| `/web always` | Every message is searched first |
| `/web on` | The model decides (default) |
| `/web off` | No internet |

You'll see each step in the chat as it happens:

```
⌕ searched "rtx 5080 price india" · 8 results · read 3 pages
↗ read nodejs.org/en/about · kept 5.9k of 21.4k chars
✗ read badsite.com · HTTP 403 from badsite.com
```

A model can make up to 8 rounds of tool calls per message, then it must answer. The app also tells the model today's date, tells it its own knowledge is out of date, and asks it to cite the URLs it used.

### How results are picked

1. **Re-ranked for your question.** Search engines pad long questions with junk (Bing answers "latest node.js version" with news front pages, because of the word "latest"). The app re-scores every result by how many of your question's real words appear in its title, snippet and address. Results several engines agree on, and the topic's own site (nodejs.org for Node.js, formula1.com for F1), move up. Bare homepages move down.
2. **Brave's links are uncloaked.** SearXNG gets Brave's results with hidden links, so the app opens each one to get the real address. Brave is often the best engine here, so this matters.
3. **Duplicates and broken links are dropped.**
4. **The top 4 that actually load are read.** It tries a few extra at once, so a blocked or JavaScript-only page doesn't cost a slot. Each page's relevant passages get about a quarter of the context window between them (about 4,000 characters a page at the default 16k context).
5. **Dates are passed on**, and the model is told to lead with the direct answer, explain why sources disagree (dates, taxes, regions) and say which to trust, and search again rather than guess.

### How pages are cleaned (no ads)

1. **Ads in search results are skipped.** Sponsored results and ad or tracking domains (doubleclick, taboola, outbrain and so on) are thrown away.
2. **Page furniture is stripped** before the model sees anything: scripts, menus, headers, footers, sidebars, cookie and consent banners, newsletter boxes, "related articles", share buttons, comment sections, and anything marked as an ad, sponsor or promo.
3. **The main content is used** (`<main>` or `<article>`) when the page marks it.

### RAG: only the relevant parts

Pages are often much longer than a small model can take in, and the useful part is rarely at the top. So instead of cutting a page off after its first few thousand characters, the app does retrieval-augmented generation over the web:

1. **Split:** each page is cut into passages of about 600 characters, on paragraph and sentence boundaries.
2. **Rank:** the passages are scored against your question and the search query with BM25, the classic search-engine relevance formula. Passages with numbers get a boost for price, date, score or version questions.
3. **Keep:** the page's opening (which says what the page is), plus the best-scoring passages that fit the budget, are kept in their original order. Gaps are marked `[…]`.

This runs locally and instantly. It needs no embedding model and uses no VRAM.

Pages are cached for the session, so reading the same page again is instant.

### Search engines

The app picks the best one available when it starts. It also checks for SearXNG every 30 seconds, so once SearXNG is running the app switches to it without a restart. The **Web** line in the panel shows which engine is in use.

| Engine | Needs | Quality | Ads |
|---|---|---|---|
| **SearXNG** (best) | Docker, running locally | Combines Google, Brave, DuckDuckGo, Wikipedia and others | None |
| Brave Search API | `BRAVE_API_KEY` (free tier) | Good | None |
| Ollama web search | `OLLAMA_API_KEY` (free account) | Good, and returns page text too | None |
| Bing (fallback) | Nothing | OK, sometimes poor | Sponsored results skipped |

DuckDuckGo isn't used directly because it answers automated searches with a CAPTCHA, but SearXNG queries it for you.

### Setting up SearXNG (recommended)

SearXNG is a free, open-source search engine that runs on your own PC. It sends your query to several search engines, merges the results, and has no ads or tracking. Its settings are already written to `searxng\settings.yml` (JSON output on, rate limiter off).

1. Start **Docker Desktop** and wait until it says the engine is running.
2. Run this once in PowerShell:
   ```powershell
   docker run -d --name searxng --restart unless-stopped -p 127.0.0.1:8888:8080 -v "$HOME\lilith\searxng:/etc/searxng" -e SEARXNG_BASE_URL=http://127.0.0.1:8888/ searxng/searxng:latest
   ```
3. Within 30 seconds, the Web line in lilith changes to `on · searxng`.

After that you don't need to do anything: if SearXNG isn't answering when lilith opens, the app starts Docker Desktop for you (once per session), the container comes up with it, and search switches from Bing to SearXNG by itself.

It only listens on `127.0.0.1`, so nothing outside your PC can reach it. `--restart unless-stopped` brings it back whenever Docker Desktop starts. You can also search with it in your browser at http://127.0.0.1:8888.

| To | Run |
|---|---|
| Stop it | `docker stop searxng` |
| Start it again | `docker start searxng` |
| Remove it | `docker rm -f searxng` |
| Update it | Remove it, then run the step-2 command again |

If you run SearXNG somewhere else, put its address in `config.json` as `"searxng": "http://host:port"`.

### Using an API key instead

| Key | Where to get it | How to set it (PowerShell, then reopen the app) |
|---|---|---|
| `BRAVE_API_KEY` | api-dashboard.search.brave.com (free plan) | `[Environment]::SetEnvironmentVariable('BRAVE_API_KEY', 'key', 'User')` |
| `OLLAMA_API_KEY` | ollama.com → account settings → API keys | `[Environment]::SetEnvironmentVariable('OLLAMA_API_KEY', 'key', 'User')` |

SearXNG wins over both if it's running.

### Limits

- **Small models still get things wrong**, even with sources in front of them. Check the cited links when it matters.
- **Some sites block automated readers** or need JavaScript to show their content. Those come back as errors or "almost no text", and the model moves on.
- **Only web pages and text can be read**, not PDFs, images or downloads.
- **Local addresses are blocked**: `localhost`, `127.x`, `192.168.x`, `10.x` and other private networks. This stops a malicious web page from tricking the model into poking at Ollama, your router or other things on your network.
- **Model support:** only models with tool calling can search by themselves. `?question`, `/search` and pasted links still work with other models, because the app pastes the results into the question.

---

## Thinking models

qwen4, qwen3.5, qwen3 and gemma4 can "think" before answering. That gives better answers on hard problems, but it can take a long time: qwen3.5:9b spent 57 seconds thinking about a two-line hello world.

| Setting | Effect |
|---|---|
| `/think auto` (default) | Uses the model's own default, which for these models is usually thinking on |
| `/think off` | No thinking. Much faster, fine for chat and simple questions. |
| `/think on` | Forces thinking on |

While the model thinks, you see the last few lines of its thoughts in grey. Afterwards they fold into one line, `┊ thought for 12.3s · ctrl+t to read it`. **Ctrl+T** shows or hides all thinking.

If a model doesn't support thinking and you've set `/think on` or `off`, you'll get an error. Use `/think auto` for that model.

---

## Context window

The context window is how much text the model can see at once: your conversation, plus any web results. Ollama loads models with only **4,096 tokens** unless asked for more, and one web page can fill that. Past the limit, the model silently forgets the start of the conversation.

lilith asks for **16,384 tokens** by default. That's comfortable for web use, and qwen3.5:9b still fits fully on your 12 GB GPU.

- A bigger window uses more VRAM. If a model stops fitting, part of it runs on the CPU and gets much slower, and the **Loaded** line shows something like `78% GPU / 22% CPU`.
- For qwen4 (28 GB), try `/ctx 8192` if replies crawl; it never fully fits on the GPU.
- The **Context** line shows how much of the window the last reply used.
- Changes apply on the next message. Ollama reloads the model, so that one reply starts a bit slower.

---

## Your models

| Model | Size | Tools (web) | Thinking | Notes |
|---|---|---|---|---|
| `qwen3.5:9b` | 6.6 GB | ✓ | ✓ | Default. Good all-rounder, ~60 tok/s on your GPU, also supports images in Ollama. |
| `qwen3:8b` | 5.2 GB | ✓ | ✓ | Slightly smaller and faster |
| `qwen4:35b-a3b-iq3xxs` | 28 GB | ✓ | ✓ | Smartest here, also reads images. Unsloth's 3-bit Qwen4-35B-A3B; only ~3B parameters work per word, so it runs at 20–27 tok/s even though two thirds of it sits in RAM. The first load takes about 3 minutes and the first few replies are slow. Uses most of your RAM, so close big apps first |
| `gemma4:12b-it-qat` | 7.2 GB | ✓ | ✓ | Fits on the GPU, reads images |
| `qwen2.5:1.5b` | 1 GB | weak | ✗ | Very fast, but too small to use web tools well |

To add a model, run `ollama pull <name>` in any terminal, then `/models` in the app.

### Hugging Face models (hf-server.py)

Some models are only released as safetensors with their own custom code, so neither Ollama nor llama.cpp can load them. For those, `hf-server.py` loads the model with Hugging Face transformers (4-bit by default) and serves it on the same port and API as llama-server. You add it to `llama.json` like a GGUF model, but with a `cmd` that starts the Python server:

```json
{
  "name": "sensenova-loop-9b",
  "path": "C:\\Users\\you\\models\\SenseNova-Loop-9B",
  "params": "9B", "quant": "bnb 4-bit",
  "cmd": ["C:\\Program Files\\Python310\\python.exe", "C:\\Users\\you\\mascot-chat\\hf-server.py"]
}
```

It needs `torch` (CUDA), `transformers`, `accelerate`, `bitsandbytes`, `fastapi` and `uvicorn`. `flash-linear-attention` with `triton-windows` speeds up models that use linear attention. The first reply after a restart is slower while their kernels compile, and they're cached afterwards. Add `"args": ["--bits", "8"]` (or `"16"`) to trade VRAM for quality.

Running on battery is much slower: the CPU throttles, and this server is limited by the CPU more than the GPU.

---

## The mascot

The default mascot is **her**: the pixel-art portrait from `her.json`, 64 × 115 cells in 6 colours (navy, hot pink, pale cyan, sky blue, indigo, violet), read cell by cell from the original image. She's drawn with half-block characters in 24-bit colour. In a big window you see her at full size. In smaller windows she's shrunk (keeping the crisp pixel look) and, if the window is short, cropped around her face.

She's edgy, sassy and funny, and she swears. Her lines show under her portrait, and when you leave her idle for a while she makes remarks about it.

`/mascot classic` brings back the Claude Code mascot (and her sweeter lines); `/mascot her` switches back.

### What she does

| When | Her reaction |
|---|---|
| Idle | The pink sunburst pulses outward from her head, she blinks, her star eyes glow, a sheen slides down her hair, the rays twinkle |
| Now and then | A mascara tear drips down her cheek; she glitches (rows tear sideways, colours swap) |
| The model is thinking or working | Eyes half-close and drift |
| The reply streams in | Mouth moves with the words |
| The reply is done | Smug closed mouth, the rays speed up and twinkle like mad |
| An error, or Ollama is offline | Rays and eyes turn red, she glitches hard, tears run |
| 3 minutes with no typing | Falls asleep: eyes shut, the rays dim and slow to a crawl |
| You wake her | A startled glitch |
| Ctrl+P | Happy squint and a blush |

### Making the model talk like her

`/sass on` puts her personality into the model's system prompt, so the answers come back in her voice (sarcastic, swearing, still actually helpful). `/sass off` goes back to normal answers. It's off by default and is saved in `config.json`. Small models play the part less convincingly.

### Updating the classic mascot's art

If you change the classic mascot in the mascot mod, copy the new art over:

```
cd $HOME\lilith
node sync-sprites.mjs
```

It reads from `~\.claude\dev-mods\960eec29-…\mascot\hooks\frames.ts` and writes `sprites.json`. If the mod lives somewhere else, give its `frames.ts` path as an argument.

---

## Settings file

Settings are saved to `config.json` as you change them. You can also edit it while the app is closed.

```json
{
  "model": "qwen3.5:9b",
  "system": "",
  "think": null,
  "showThinking": false,
  "glasses": true,
  "mouse": true,
  "web": true,
  "ctx": 16384,
  "searxng": "",
  "glass": true
}
```

| Key | Meaning | Changed by |
|---|---|---|
| `model` | Model to use. If it's missing or no longer installed, the app picks the loaded model, then qwen3.5:9b, then qwen3:8b, then the first one. | `/model` |
| `system` | System prompt, `""` for none | `/system` |
| `think` | `null` = model default, `true` / `false` = forced | `/think` |
| `showThinking` | Show thinking in full | Ctrl+T |
| `glasses` | Her glasses | Ctrl+G |
| `mouse` | Mouse-wheel scrolling | `/mouse` |
| `web` | Internet tools: `true`, `"always"` or `false` | `/web` |
| `ctx` | Context window in tokens, `null` = model default | `/ctx` |
| `searxng` | SearXNG address; filled in automatically when found on `127.0.0.1:8888` | edit |
| `glass` | See-through background | `/glass` |
| `mascot` | `her` or `classic` | `/mascot` |
| `sass` | Model answers in her voice | `/sass` |
| `temperature`, `top_p`, `top_k`, `repeat_penalty`, `num_predict` | Sampling options sent to Ollama, `null` = model default | Ctrl+S |
| `keep_alive` | How long the model stays loaded after a reply (`"5m"`, `-1` = forever, `0` = unload), `null` = Ollama default | Ctrl+S |
| `memory` | Only send your last N messages (and their replies), `0` = the whole chat | Ctrl+S |
| `resumeOnStart` | Open the last chat when the app starts | Ctrl+S |
| `lastChat` | Id of the chat you had open last | automatic |

### Environment variables

| Variable | Effect |
|---|---|
| `OLLAMA_HOST` | Where Ollama is, e.g. `127.0.0.1:11434` or `http://192.168.1.20:11434` |
| `OLLAMA_API_KEY` | Use Ollama's web search and fetch (when SearXNG isn't running) |
| `BRAVE_API_KEY` | Use the Brave Search API (when SearXNG isn't running) |

---

## Desktop app

The same lilith in her own window, built for studying. It's a **standalone app**: double-click **`LilithApp.exe`**, or `dist\Lilith-win32-x64\Lilith.exe` itself (`npm run build:app:shortcut` also puts it in the Start menu). No browser is involved: the app runs lilith's server inside its own process (Electron), draws its own window, keeps its own taskbar entry, remembers its size and place, and quits when you close it. Links from answers open in your normal browser. It uses the same models as the terminal: Ollama, llama.cpp (`llama.json`) and Claude through your Claude Code login.

| How | What to do |
|---|---|
| **The app** | `LilithApp.exe`, or `dist\Lilith-win32-x64\Lilith.exe` |
| **From the repo, no build** | `npm run app` (runs Electron from `node_modules`) |
| **Rebuild the app** | `npm run build:app` (only needed when `desktop\electron\main.mjs` or `preload.cjs` change, or the folder moves) |
| **Old browser mode** | `npm run web` (`node desktop\server.mjs --open`: Edge's app mode) |

The packaged `Lilith.exe` is a thin shell: `resources\app\home.json` points back at this folder, so edits to `desktop\` show up on the next start without rebuilding. First-time setup after cloning: `npm install`, then `npm run build:app`. Keys a browser would have still work: **F5** reload, **Ctrl ±/0** zoom, **F11** full screen, **Ctrl+Shift+I** dev tools; right-click gives spelling fixes, cut, copy and paste.

**Jargon translator** (**Ctrl+J**): plain words in, a precise prompt with the right technical terms out. See [Jargon translator](#jargon-translator).

**Search, directly** (**Ctrl+K**, or *search* in the top bar). Results come straight from the search engine with no model in between:

- **web**: results with their snippets. **read here** opens the page's text inside the app; **ask about it** attaches the page to a message and asks your question about it; **map it** turns the page into a mind map; **open** sends it to your browser. The reader has the same moves, plus flashcards and notes from the page.
- **images**: diagrams and pictures. Click one to see it big; **add to message** attaches it so a vision model can look at it.
- **my stuff**: your chats, notes, flashcards and every mind map node, searched as you type. Opening a chat scrolls to the matching message; opening a map node opens the map with that node selected.
- Above the results: **ask lilith** (Ctrl+Enter), **researched mind map**, **flashcards** and **notes** for whatever you typed. **Tab** switches web / images / my stuff, ↑ ↓ and Enter pick a result. Select text in an answer and **look it up** searches it.

Search results that don't mention what you searched for are dropped (search engines that think you're a bot serve unrelated pages), and Wikipedia's own search is mixed in, so there's always something real for study topics.

**Images in, snips out.** Paste a screenshot (Ctrl+V), drop files on the window, attach with ⊕, or press ✂ (**Ctrl+Shift+S**) to snip part of your screen with Windows' snipping overlay. Each image gets a label (`img1`, `img2`…). While explaining, the model can point back at your images, and the app draws what it writes:

| The model writes | You see |
|---|---|
| `[[snip img1 120,340,560,610 \| caption]]` | That part of the image, cut out (box on a 0–1000 scale) |
| `[[mark img1 120,340,560,610 \| caption]]` | The whole image with that part circled |
| `[[pic labelled diagram of a plant cell \| caption]]` | The top web image for those words, with ‹ › to try others |

Local models also get an `image_search` tool. Math in `$…$` and `$$…$$` is typeset (KaTeX), and code is highlighted. Use a model with the **eyes** badge (gemma4, qwen3.5) or Claude. Claude places its boxes most precisely; small local models land roughly in the right area, and the app pads every snip to make up for it. For PDFs, the text goes along, and **▦ pages** sends the pages you choose as pictures, so the model can see diagrams and snip them. Scanned PDFs do that automatically.

**Your sources** (the **sources** pill at the top): paste links, as many at once as you like.

- A bare domain (`docs.python.org`) is a **site**. Web searches rank its pages first, or search only your sites (settings → your sites). **crawl** reads up to 10–100 of its pages into your library, following its own links.
- A link to one page is a **page**. It's read once and saved, so answers can use it even with the internet off. Click the badge to switch between site and page.
- Saved passages that clearly match a question go to the model on every message, shown as a **your sources** step (settings → use my saved pages). Local models also get a `search_sources` tool. **test it** in the sources window shows what a question would find.
- Saved pages live in `desktop/data/library.json`.

**Web settings** (settings → web & sources): **search depth** (quick reads 2 pages, normal 4, deep 7 and also searches your own words), **results from** (any time, past day/week/month/year), **your sites** (prefer, only, or ignore), **never use these sites**, and **rank passages by meaning**. Ranking always uses words (BM25 with stemming and a bonus for phrases). With an Ollama embedding model installed (`ollama pull nomic-embed-text`) it reranks by meaning too. Passages from all the pages a search reads are ranked together, so the page that actually answers gets the room. Claude searches with its own tools, but it's still told about your sites and blocked sites and gets your matching saved pages.

**Study tools** (✎, or **Ctrl+B**):

- **tutor.** Set a topic and a style: tutor, socratic, eli5, exam cram, or feynman (you explain it and she tears it apart). Quick moves: teach from zero, practice problems, summary, cheat sheet, common mistakes, explain with pictures.
- **cards.** Flashcard decks from the chat, a topic, a note or any answer, reviewed with spaced repetition (again / hard / good / easy; space flips, 1–4 grades). Select text in an answer, then **+ flashcard**.
- **quiz.** Multiple choice from the chat or a topic, with an explanation for each answer. **go over my mistakes** sends the ones you missed back to the chat.
- **notes.** Study notes from the chat, or **save as note** under any answer. Export as `.md`.
- **map.** A mind map of the chat or a topic (**Ctrl+Shift+M**), opened full-window. Pick how much detail (**quick overview**, **detailed**, **exam-ready**) and whether to **research it on the web first**. Each node has a short label, a one-line note, a detail (the mechanism, numbers, formulas in LaTeX, an example or the common mistake) and a kind (◆ concept, ⟳ process, ∑ formula, ✎ example, ⚠ warning…). Dashed **cross-links** connect related ideas in different branches; select a node to see its links labelled. Small models write thin maps, so after the map opens lilith **deepens** the thinnest branches one at a time (all of them on exam-ready), and you can watch them grow.
  - Main branches spread out on both sides of the centre. A folded node shows **+N** (how many are hidden): click it to unfold.
  - Click a node for its panel: **explain**, **quiz me**, **✺ expand** (more branches under it, written by the model), **look up** (web search), **+ branch**, **rename**, **delete**.
  - Edit right on the map: **double-click** a node to rename it, **Tab** adds a branch under the selected one (Tab again keeps going), **drag** a node onto another to move it there. **Ctrl+Z** / **Ctrl+Y** undo and redo any edit, so deleting doesn't ask first.
  - LaTeX in labels shows as symbols (`$\mu$` → μ, `x^2` → x²).
  - Keys: ← → ↑ ↓ move between nodes (← and → follow the picture: outwards to the branches, back towards the centre), **Space** folds, **Tab** adds, **E** expands with AI, **Enter** explains, **F2** renames, **Delete** deletes, **F** fits, **Ctrl+F** finds (Enter steps through the matches), **Ctrl+Z** undoes.
  - **ask about this map…** sends your question to the chat with the whole map as context.
  - **export ▾**: **PNG**, **SVG** or a **markdown outline** with every detail, or save it as **notes**. The study pack PDF has the map plus the outline.
- **Pomodoro** in the top bar (click: start or pause, right-click: reset; set the lengths in ⚙).
- **Folders** for chats: the folder button next to "search chats" makes one. Drag a chat onto a folder, or right-click a chat to move it (or take it out). Click a folder to fold it; right-click it to rename or delete it (its chats stay).
- **Live stats** under the chat list, every 3 seconds: how full this chat's **context** is (turns gold, then red, as it fills; once it's full the oldest messages fall out of what the model sees), **GPU** load, **VRAM** (hover for what each loaded model takes) and **RAM**.
- **Search** (Ctrl K) works without a model. In the reader, type your own question in the ask box, or select a passage first to ask about just that part. **ask about it** on a web result asks for your question, and on a picture sends it to the chat with your question.
- **Answer length** in ⚙: **brief**, **normal** (whatever the model does by itself), **detailed** (the default: the why and how, examples, common mistakes) or **exhaustive** (study-guide level, often 1000+ words). Small models write short answers unless they're told to go deep; on gemma4:e4b, detailed runs about 65% longer than normal and exhaustive nearly 3×.
- **Select text in any answer** for *simpler*, *example*, *go deeper* and *quiz me*.

**✓ done** (**Ctrl+Shift+E**) wraps up a study session: minutes studied, questions, snips and quiz score, then a **study pack PDF** saved to Downloads. Pick what goes in: a recap written by the model (what you covered, what you nailed, what to review, next steps), the mind map, notes, a glossary of key terms, printable cut-out flashcards, quiz results with your mistakes, and the whole conversation with its snips and pictures. Missing pieces (mind map, notes) are made on the spot. The app prints it with its own Chromium (browser mode uses headless Edge).

Also: **read aloud** under each answer (a human-sounding Kokoro voice that runs offline, picked in settings; the first use downloads ~160 MB), a 🎙 mic to talk instead of typing (Windows speech recognition in the app, offline; the browser's in browser mode), **focus mode** (**Ctrl+.**) to hide the side panels, a daily **streak** with today's counts under her, and **Ctrl+/** for every shortcut. When a model makes up an image link that doesn't load, the app swaps in a picture search for its description.

Its chats, images, decks, notes and settings live in `desktop\data\` (not in git), separate from the terminal app's `chats\`. Claude runs there with read-only tools plus web search, so it can open your images but can't change your files.

---

## Jargon translator

**Ctrl+J** in the desktop app (or **translate** in the top bar). You describe what you want in plain words, and it gives back a precise prompt that uses the right technical terms for that field, with a plain meaning and a source for every term it used. It's for asking a model (lilith, Claude, anything) for something when you don't know the words experts use. Desktop and laptop only.

> *"when the hit lands everything should freeze for a split second so it feels heavy"* → **Hit-stop** (game design), and a prompt with Role, Context, Task, Constraints, Output format, Done when and Assumptions.

Four fields for now: **game design**, **code**, **UI/UX** and **engineering** (FEA, stress, vibration). **auto** guesses the field and asks when it can't tell.

### Setting it up

```
ollama pull qwen3.5:4b         # picks the terms and writes the task paragraph (about 3.4 GB)
ollama pull nomic-embed-text   # optional: matches by meaning, not only by words (about 0.3 GB)
```

Both together fit in 8 GB of VRAM with room to spare. `qwen3.5:9b` (about 6.6 GB) works too and is picked after the 4b if you have it, but with the embedding model and the chat model also loaded it's tight on 8 GB and Ollama may spill part of it to the CPU, which is slower. Choose the model in the translator's **model** list; **auto** takes `qwen3.5:4b`, then `qwen3.5:9b`, then your chat model. It works with no model at all (Ollama off): terms then come only from words you typed directly, and the task paragraph is your own wording.

### Using it

- Type, then **translate** (**Ctrl+Enter**). It asks **one question at a time** when it needs to: which field, which of two close terms you meant, or one missing detail (your engine, your stack, the material). Answer with a click, a number key or by typing; **Skip** turns it into a stated assumption instead.
- **Terms** lists every term it used: the plain meaning, which of your words it came from, why it picked it, and a link to the source. **swap to …** replaces a term with its near-twin (hit-stop ↔ hitstun, debounce ↔ throttle, von Mises stress ↔ yield strength), **×** drops it.
- **copy** or **use in chat** (puts the prompt in the message box).
- **my defaults**: things that are always true for a field (engine, stack, platform, material, solver), so it stops asking.
- **history**: earlier prompts, searchable. It lives in `desktop\data\jargon\history.json` (last 300).
- **technical text → plain words** does the reverse: paste a doc or a reply and every glossary term in it is explained, and words the glossary doesn't know are listed for you to look up.

### How it works, and why it shouldn't make things up

1. **Spelling** is fixed only towards words the glossary knows (`hitstpo` → `hitstop`), and the fixes are shown.
2. **Search** within the chosen field only: alias matching, BM25 word ranking and (with `nomic-embed-text`) meaning, merged with reciprocal rank fusion. Up to 20 candidates. If none of them is a strong enough match, it says so and keeps your words.
3. **The model picks** from those candidates only. Its answer is forced into a JSON schema whose term ids are a list of the candidates, so it can't name a term that isn't in the glossary. The code then checks it again: unknown ids are dropped, and a quote that isn't in your text is thrown away.
4. **Close calls** (the model says it's unsure, or a listed near-twin scores almost as high) become a question rather than a guess.
5. **The prompt is assembled by code.** The model writes only the Task paragraph; definitions, context, constraints and assumptions come from the glossary, your answers and your defaults.
6. **A last check** marks in red any technical-looking word or number in the Task paragraph that isn't in your request, your answers or the chosen glossary entries.

So the risk that's left is the model writing a vague or slightly off Task paragraph, and step 6 points at it. The definitions themselves can only be as right as the glossary.

### The glossary

`desktop\jargon\glossary\*.json`, one file per field, 60 entries. Each has the term, aliases (how people say it in plain words), a plain and a technical definition, **use when** / **not when** notes, **often confused with** (near-twins with the one-line difference), an example, a source link and a short note of what the source says. Sources are mostly NN/g, W3C WCAG, MDN, Wikipedia, Ansys and Autodesk help, Unity docs and game-design writing such as Game Developer and GDQuest.

**Every entry is marked `"verified": false`**: they were written from those sources but nobody has checked them by hand yet, and the translator shows them as *unchecked*. Open the source, check the entry, then set `"verified": true` and `"verified_on": "YYYY-MM-DD"`. To add a term, copy an entry, then run `node desktop\jargon\cli.mjs --lint` to check the file.

`desktop\jargon\terms\` holds longer term lists, one Markdown file per field (about 540 terms in all), collected from Wikipedia, MDN and UX Design Institute glossaries. They are reference only: the translator doesn't load them, and every entry is unchecked. Promote a term by writing it as a full glossary entry.

### Tests and the test set

```
node --test desktop/jargon/test/*.test.mjs              # 22 unit tests, model mocked
node desktop/jargon/eval/run.mjs                        # 63-case test set, search only (no model needed)
node desktop/jargon/eval/run.mjs --model qwen3.5:4b     # the whole pipeline with your model
node desktop/jargon/cli.mjs "the button should only fire once even if they spam click it" --ask
node desktop/jargon/cli.mjs --reverse "add debounce and lazy loading to the list"
```

The test set (`desktop\jargon\eval\cases.json`) has about 15 cases per field, including near-twin cases (*must pick this, must not pick that*) and requests that shouldn't match anything. Each run is saved in `desktop\data\jargon\eval-runs\` and compared with the last one, with 95% intervals, because with 60-odd cases one case moves a score by 1 to 2 points. With a model it also writes `faithfulness.csv`, for you to mark by hand whether each Task paragraph says what you asked. The thresholds were tuned on this same small set, so treat the numbers as a starting point and add your own real requests as cases.

---

## Files in this folder

| File | What it is |
|---|---|
| `app.mjs`, `tui/` | The terminal app: `app.mjs` starts it, `tui/` has one file per part (tabs, commands, panels, drawing…) |
| `desktop/server.mjs`, `desktop/server/` | The desktop app's local server, one file per part |
| `desktop/public/app.js`, `desktop/public/js/` | The desktop window's page, one file per part |
| `webcore.mjs` | Web helpers and the private-address check, shared by both apps |
| `test/` | Tests: `npm run check` runs them and the linter |
| `lilith.cmd` | Launcher. Opens a maximized Windows Terminal window, or runs in place if Windows Terminal isn't installed. |
| `her.json` | Her pixel art: 64 × 115 cells, 6 colours |
| `her.mjs` | Her animations (sunburst, eyes, mouth, tears, sheen, glitches) |
| `sprites.json` | The classic mascot's pixel art, copied from the mod |
| `sync-sprites.mjs` | Recopies the art from the mod |
| `config.json` | Your settings (created on first run) |
| `chats\` | Every chat as `chat-<id>.json` (the chat manager reads these), plus Markdown exports from `/save` |
| `app.backup.mjs` | The app before the chat restyle, in case you want it back |
| `searxng\settings.yml` | Settings for your local SearXNG search engine |
| `package.json` | Marks the folder as an ES module project |
| `desktop\` | The desktop app (see [Desktop app](#desktop-app)) |
| `LilithApp.exe` | Opens the desktop app with no console window: the standalone build if there is one (built from `launcher\LilithApp.cs`) |
| `desktop\jargon\` | The jargon translator (see [Jargon translator](#jargon-translator)): glossary, search, prompt builder, tests and test set |
| `desktop\electron\` | The standalone app's shell: `main.mjs` (window, PDF printing, downloads), `preload.cjs`, `build.mjs` (packages `dist\Lilith-win32-x64\`) |
| `dist\` | The built app (not in git) |
| `README.md` | This file |

### Testing without a terminal

`--snapshot` renders one frame as plain text to stderr and exits. Give it a prompt to also send a message first. This is handy for checking the layout or a model's tool use.

```
$env:COLS=150; $env:ROWS=44; node app.mjs --snapshot "what's the weather in Delhi? check online"
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| **"can't reach ollama"**, Ollama shows `offline` | Start Ollama (open the Ollama app, or run `ollama serve`). The app retries every 4 seconds and reconnects by itself. |
| **The mouse wheel doesn't scroll** | Your setup may not pass mouse events to the app. Type `/mouse` to turn mouse mode off and use PgUp/PgDn. |
| **Can't select text with the mouse** | While mouse mode is on, hold **Shift** and drag. Or use `/copy`, or `/mouse` to turn mouse mode off. |
| **The mascot looks garbled or blocky** | Use Windows Terminal (the launcher does this). The old console host doesn't support 24-bit color properly. |
| **She's tiny** | Make the window bigger or maximize it. Her size depends on the window height. |
| **First reply is slow** | The model is loading into VRAM (watch the Loaded line). Later replies are fast. Ollama unloads idle models after about 5 minutes. |
| **Replies are slow** | Check the Loaded line. If part of the model is on the CPU, use a smaller model or a smaller `/ctx`. Try `/think off`. |
| **Long wait before any text** | The model is thinking. `/think off`, or Ctrl+T to watch it think. |
| **"does not support thinking"** | `/think auto` |
| **The model doesn't search** | Start the message with `?` to force a search, or use `/web always`. Check that the Web line says `on`. |
| **Search results are poor** | Set up SearXNG (see [Internet access](#internet-access)). |
| **Web line still says bing** | Check that SearXNG runs: open http://127.0.0.1:8888 in a browser. If it does, wait 30 seconds. |
| **"search engine asked for a captcha"** | Bing is rate-limiting you. Wait a few minutes, or set up SearXNG. |
| **It forgets the start of a long chat** | The conversation is past the context window. `/new`, or raise `/ctx`. |
| **Odd leftovers on screen after resizing** | Ctrl+L redraws. |
| **`node` isn't recognized** | The launcher falls back to `%LOCALAPPDATA%\hermes\node\node.exe`. If that's gone too, install Node.js from nodejs.org. |

---

## Privacy

- **Chats stay on your PC.** Models run locally in Ollama, and nothing is saved unless you `/save`.
- **Web searches leave your PC.** With SearXNG, the query goes from your PC to Google, Brave, DuckDuckGo and others without cookies or tracking. Otherwise it goes to Bing, Brave or ollama.com, depending on your setup. Pages the model opens are fetched from your PC like a normal browser visit, so those sites see your IP address. Turn this off with `/web off`.
- **Nothing else is sent anywhere.** The system panel reads your stats locally.
