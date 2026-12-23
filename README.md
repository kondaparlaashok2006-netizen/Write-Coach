# WriteCoach

**Don't just fix mistakes, learn from them.**

WriteCoach is an English grammar checker and writing improver built for students who want to understand *why* a sentence is wrong, not just get a corrected copy. Paste or upload a piece of writing, see every suggested change highlighted, accept or reject each one, read the explanation in English, Telugu, Hindi or Tamil, and then practise your own mistakes in the Learn section.

---

## What's inside

| Page | What you can do there |
| --- | --- |
| **Editor** (`/`) | Type, paste, use voice input (Chrome/Edge), or upload a `.pdf`, `.docx`, `.txt` / `.md` file. Get grammar, spelling, punctuation, word-choice, clarity, tone and Indian English suggestions. Accept or reject each change (each card shows the original sentence with the flagged words marked); switch between the corrected text and a before/after view; listen to the text read aloud; add names to a personal dictionary; download a PDF report. Shows a single **writing score** (the average of grammar, clarity and vocabulary) with the three sub-scores, tone, readability, vocabulary suggestions and Indian English notes. Four writing modes: formal, casual, academic, email. Explanations in English, Telugu, Hindi or Tamil. |
| **Learn** (`/learn`) | Four tabs: **Try it yourself** hints built from mistakes in your own writing (think first, then reveal); **Quiz from my mistakes** (multiple choice, needs at least 2 different mistakes in your history); **Daily challenge** (5 questions every day, points and a streak); **Confusing word pairs** trainer. |
| **Tools** (`/tools?tool=…`) | **Eight helpers**: email & letter builder, resume line improver, interview answer polisher, Telugu → English (with notes explaining how key phrases were translated), **exam practice with a countdown timer** (feedback is **estimated, not an actual score**), **vocabulary booster** (five new words with meanings, examples and tips — save any of them to your personal dictionary), paraphrasing with citation reminders, and a conversation practice chat. Each tool has its own link, such as `/tools?tool=exam` or `/tools?tool=vocab`. |
| **Dashboard** (`/dashboard`) | Score progress over your last checks, including the writing score (Recharts line chart), your most common mistake types (bar chart), a **mistake tracker** that groups the mistakes you repeat (“He go → He goes · 3 times”), a **weekly summary** that says what improved and suggests what to practise next with a link to the matching exercise, and recent checks. |
| **Class** (`/class`) | An opt-in class leaderboard. Every other entry is clearly labelled sample data ("Sample student A" … "Sample student H", with a **Sample data** badge). Joining stores only your nickname and points in this browser. |
| **Teacher** (`/teacher`) | A **teacher dashboard preview**: one sample class's average writing score over six weeks, the mistake types the class makes most, the most repeated mistakes with student and time counts, and three “where to focus next class” activities. Every number is clearly labelled sample data — WriteCoach does not collect student writing. |
| **Installable app (PWA)** | Served from the production build, WriteCoach can be installed as an app (“Install app” appears in the sidebar when the browser offers it) and its pages still open when the network is down. Checking text still needs the server. |
| **Browser extension** | In `extension/`: a Chrome/Edge extension. Select text on any page, open the popup, press **Use selected text**, then **Check my writing** to get the corrected text, the changes and the scores from your own server. Setup: [extension/README.md](extension/README.md). |

The layout uses a violet, marigold, raspberry and lilac palette — deep violet `#3D2B7A` for headings and the sidebar, marigold `#DD8F16` for accents, raspberry `#B23A55` for flags and errors, a lilac `#F5F2FB` background and charcoal `#241F35` text — with a speech-bubble-and-tick logo (`client/src/components/Logo.jsx`, `client/public/favicon.svg`), serif headings, a sans-serif body, a violet sidebar on desktop and a slide-in menu on mobile.

## Tech stack

- **Frontend:** React 18 + Vite, React Router, plain CSS (`client/src/styles/global.css`), Recharts
- **Backend:** Python 3 + Flask — the whole server (`server/`) is Python: Flask routes, and the standard library for the Gemini/Groq calls, JSON handling and `.env` loading (no database)
- **AI:** Google Gemini **or** Groq, called only from the server; the API key lives in `server/.env` and never reaches the browser
- **Storage:** browser `localStorage` for drafts, history, scores, streaks, personal dictionary and class nickname
- **Installable app:** web app manifest (`client/public/manifest.webmanifest`), icons and a service worker (`client/public/sw.js`) so the production build installs as an app and its pages open offline
- **Browser extension:** a Manifest V3 popup in `extension/` (plain HTML, CSS and JavaScript; no build step, no API key inside)

## Project structure

```
writecoach/
├─ api/                     Vercel serverless entry point: index.py re-exports the Flask app
│  └─ requirements.txt      Flask for the Vercel function (same pin as server/requirements.txt)
├─ vercel.json              Vercel build settings, API route and SPA fallback
├─ requirements.txt         Flask for the project root on Vercel
├─ .vercelignore            keeps node_modules, dist and .env out of Vercel uploads
├─ server/                  Python + Flask API
│  ├─ app.py                routes, static hosting of client/dist, error handling, startup
│  ├─ llm.py                Gemini / Groq calls, JSON parsing, validate + retry once
│  ├─ analyze.py            grammar-check prompt, normalisation, error locating
│  ├─ tools.py              prompts + validators for the seven AI tools (email, resume, interview, telugu, exam, vocab, paraphrase)
│  ├─ chat.py               conversation practice
│  ├─ normalize.py          shared validation helpers
│  ├─ mock.py               sample answers used only in demo mode (LLM_MOCK=1)
│  ├─ env.py                reads server/.env
│  ├─ requirements.txt      the only package needed: Flask
│  └─ .env.example          copy to .env and add ONE provider key
├─ client/                  React + Vite app
│  ├─ public/               favicon.svg / logo.svg, PWA manifest, service worker (sw.js), app icons
│  ├─ src/
│  │  ├─ pages/             Editor, Learn, Tools, Dashboard, ClassPage, TeacherPage
│  │  ├─ components/        Layout, Logo, Icon, Ui, learn/ tabs
│  │  ├─ lib/               store (localStorage), api, extract (PDF/Word), report (PDF), speech, content, teacherData, textTools, utils
│  │  └─ styles/global.css
│  ├─ index.html, vite.config.js, package.json
│  └─ dist/                 production build (created by `npm run build`)
└─ extension/               Chrome/Edge extension: manifest.json, popup.html, popup.css, popup.js, icons/, README.md
```

## Requirements

- **Python 3.9 or newer** with pip — runs the server (`server/`)
- **Node.js 18 or newer** and npm — only for the React client (`client/`), including `npm run build`
- A free API key from **Google AI Studio** (Gemini) or **Groq** — or use demo mode with no key
- A Chromium-based browser (Chrome or Edge) for voice input; everything else works in any modern browser

---

## Setup — step by step

### 1. Start the Python server (once)

```bash
cd writecoach/server
python -m pip install -r requirements.txt
```

This installs Flask, the only package the server needs. On some systems the command is `python3` or `py` instead of `python`.

Create the environment file. On Windows:

```bat
copy .env.example .env
```

On macOS / Linux:

```bash
cp .env.example .env
```

Open `server/.env` in a text editor and add **one** key:

```env
# Option A — Gemini (free key at https://aistudio.google.com/apikey)
GEMINI_API_KEY=your_key_here

# Option B — Groq (free key at https://console.groq.com/keys)
# GROQ_API_KEY=your_key_here
```

Leave `LLM_PROVIDER=` blank and the server picks Gemini if `GEMINI_API_KEY` is set, otherwise Groq. You can also force it with `LLM_PROVIDER=gemini` or `LLM_PROVIDER=groq`. To use a different model, change `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) or `GROQ_MODEL` (default `openai/gpt-oss-120b`). Both defaults were checked against the live APIs; older names such as `gemini-2.0-flash` and `llama-3.3-70b-versatile` are no longer served to new keys.

Start it:

```bash
python app.py
```

You should see:

```
WriteCoach server running on http://localhost:5000
AI provider: gemini (gemini-3.5-flash-lite)
```

Check it at <http://localhost:5000/api/health> — it returns `{"ok":true,"provider":"gemini","model":"gemini-3.5-flash-lite","configured":true}`.

### 2. Start the React app (development)

In a second terminal:

```bash
cd writecoach/client
npm install
npm run dev
```

Open <http://localhost:5173>. Vite forwards every `/api` request to `http://localhost:5000`, so the two terminals work together. (If you change `PORT` in `server/.env`, update the proxy target in `client/vite.config.js` to match.)

### 3. Or run everything on one port (production build)

```bash
cd writecoach/client
npm run build        # writes client/dist
cd ../server
python app.py        # serves the API and client/dist together
```

Open <http://localhost:5000>. The server looks for `client/dist` when it starts, so rebuild and restart it after client changes. Stop the server with `Ctrl+C` and run `python app.py` again after changing `server/.env` or any `.py` file.

### Deploy to Vercel (optional)

The repository root is the Vercel project root. `vercel.json` builds the client (`cd client && npm install && npm run build`, output `client/dist`), serves those files from Vercel's CDN, routes `/api/*` to the Python function `api/index.py` (which re-exports the Flask app from `server/app.py`, bundled via `includeFiles: "server/**"`) and falls back to `/index.html` for the single-page routes (`routes` with `handle: "filesystem"` so static files win). `api/requirements.txt` lists Flask for the function. `"framework": null` is important: without it Vercel auto-detects the project as a Flask app and packs the whole site into one function instead of serving the built client.

1. Import the GitHub repository in Vercel (or run `vercel --prod` from this folder).
2. Add the environment variables in **Project → Settings → Environment Variables** (never commit them): `GEMINI_API_KEY` and/or `GROQ_API_KEY`; optionally `GEMINI_MODEL`, `GROQ_MODEL` and `LLM_PROVIDER`. `server/.env` is gitignored and is not uploaded (`.vercelignore` also excludes it).
3. Deploy, then check `https://<your-project>.vercel.app/api/health` — it should report `"configured": true` with the provider and model in use, and the app itself is at `https://<your-project>.vercel.app/`.

The deployed site is <https://write-coach.vercel.app>. The serverless function is given up to 60 seconds (`maxDuration` in `vercel.json`); the server already times out provider calls after 45 seconds.

### No API key? Use demo mode

Put `LLM_MOCK=1` in `server/.env` and restart the server (or on macOS/Linux run `LLM_MOCK=1 python app.py`; in Windows PowerShell: `$env:LLM_MOCK="1"; python app.py`). Every feature works with **canned sample answers** — no internet or key needed — which is handy for a quick UI walk-through. The app shows a yellow **"Demo mode"** banner and every response carries `mock: true`, so sample output is never presented as real AI feedback. Set `LLM_MOCK=0` and add a key for real checks.

### Install it as an app (optional)

After the production build (`npm run build`) is being served at <http://localhost:5000> (or any HTTPS address), Chrome and Edge can install WriteCoach as an app: use the install icon in the address bar, or the **Install app** button that appears in the sidebar when the browser offers it. It then opens in its own window and its pages still load without a network; checking text still needs the server. In development (`npm run dev`) the service worker is not registered, so install prompts do not appear.

### Add the browser extension (optional)

1. Start the server (default address `http://localhost:5000`).
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `writecoach/extension` folder.
4. Select text on any page, open the WriteCoach popup and press **Use selected text**, then **Check my writing**. If your server runs on another address or port, set it under **Server settings** in the popup.

Details and permissions: [extension/README.md](extension/README.md).

---

## API reference

All endpoints accept and return JSON. Every error has the shape `{ "error": "friendly message", "code": "..." }`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ ok, provider, model, configured }` |
| `POST` | `/api/analyze` | `{ text, mode, language, dictionary? }` | `{ corrected, errors[], scores, readability, tone, vocabularySuggestions[], indianEnglish[], mock, language, mode }` |
| `POST` | `/api/tools/email` | `{ kind: "email" \| "letter", purpose, recipient?, points?, tone?: "formal" \| "neutral" \| "warm" }` | `{ subject, body, tips[], mock }` |
| `POST` | `/api/tools/resume` | `{ line, role? }` | `{ improved: [{ text, why }], note, mock }` |
| `POST` | `/api/tools/interview` | `{ question, answer }` | `{ polished, tips[], mock }` |
| `POST` | `/api/tools/telugu` | `{ text }` | `{ english, notes[], mock }` — `notes` explain how key Telugu phrases were translated |
| `POST` | `/api/tools/exam` | `{ question, answer, examType?, timeLimit?, timeUsed? }` | `{ feedback, strengths[], improvements[], estimate: { band, note }, mock }` — `timeLimit` and `timeUsed` are optional minutes from the timer |
| `POST` | `/api/tools/vocab` | `{ topic, context?, level?: "simple" \| "college" \| "advanced" }` | `{ words: [{ word, meaning, example, tip }], note, mock }` — five words |
| `POST` | `/api/tools/paraphrase` | `{ text }` | `{ paraphrased, reminders[], mock }` |
| `POST` | `/api/chat` | `{ messages: [{ role: "user" \| "assistant", content }] }` | `{ reply, tip, mock }` |

- `mode` is one of `formal`, `casual`, `academic`, `email`.
- `language` is the explanation language: `en`, `te`, `hi` or `ta` (the corrected text always stays in English).
- `dictionary` is an optional array of names/terms the checker must not flag.
- Each error in `errors[]` is `{ id, index, original, fix, type, sentence, explanation }`. `type` is one of Grammar, Spelling, Punctuation, Word choice, Clarity, Tone, Indian English.

### How the AI reply is kept trustworthy

1. The model (Gemini with `responseMimeType: application/json`, or Groq with `response_format: json_object`) is asked for a single JSON object in a fixed shape.
2. The server parses it tolerantly (strips code fences, finds the outermost object) and **validates** every field: scores are clamped to 0–100, lists are cleaned, types are mapped to the fixed set above.
3. If the reply is not valid JSON or fails validation, the server **retries once** with a short correction note. If the second attempt also fails, it returns a friendly `502 invalid_response` message instead of showing broken output.
4. For `/api/analyze`, each suggested error must match an **exact substring** of the original text (overlapping or missing matches are dropped), and the corrected text is rebuilt from those located matches. The UI uses these positions to highlight and accept/reject changes, so correct sentences are left unchanged and accepted fixes always correspond to real text.
5. Prompts tell the model to preserve the writer's meaning, to change only what is wrong or clearly improvable, and — for resume lines — to use only the facts the student supplied and never invent achievements, numbers or tools.
6. Exam feedback is always labelled **"Estimated: …"** with a note that it is practice feedback, not an official score. When the timer was used, the actual time is passed only as context for a pacing remark — the model is told not to invent a speed grade.
7. Vocabulary booster entries must have a word and a plain-English meaning; duplicate words are dropped and at least three usable entries are required (otherwise the reply is retried). The prompt asks only for real, standard English words and forbids returning the student's own input as one of the five.

### Error statuses

| Status | When |
| --- | --- |
| `400` | Missing/empty text, text over 6,000 characters, unsupported mode/language, malformed JSON body |
| `404` | Unknown `/api/...` route or unknown tool |
| `413` | Request body larger than 256 kB |
| `429` | The AI provider is rate-limiting — the app asks you to wait a few seconds |
| `502` | Provider rejected the key/model, or the reply failed validation twice |
| `503` | No API key configured, or the AI service could not be reached |
| `504` | The AI provider took longer than 45 seconds |

## Privacy and your data

- **What leaves your device:** only the text (or tool input) you submit is sent to this app's own server and on to the AI provider (Google Gemini or Groq) to generate feedback. Nothing else is transmitted.
- **What stays in the browser:** your draft, check history (last 60 checks, first 1,500 characters each), scores, points, streak, personal dictionary, practice chat and class nickname are stored in `localStorage` in this browser only. There is no database and no account.
- **Files:** PDF and Word files are read **on your device** in the browser (pdf.js for PDF, mammoth for `.docx`); the original file is never uploaded — only the extracted text is sent when you press "Check my writing".
- **PDF report:** generated in the browser with jsPDF and saved straight to your downloads.
- **Class leaderboard:** every other row is sample data; no other student's real score is shown or collected.
- **Teacher dashboard:** fixed sample data for a fictional class. No student writing, scores or names are collected for it.
- **Service worker:** the production build registers a service worker that caches the app's own pages, scripts, styles and icons in the browser so the app opens offline. It never caches `/api` responses, so the text you check is not stored there.
- **Browser extension:** only the text you select or type in the popup is sent, to the server address you set. The extension stores that address in `chrome.storage.local` and holds no API key.
- **Delete my data:** the button at the bottom of the sidebar (with a confirmation step) removes every `wc.*` key from `localStorage`, so you return to a clean app. Clearing your browser's site data does the same.

`localStorage` keys used: `wc.draft`, `wc.settings`, `wc.history`, `wc.dictionary`, `wc.progress`, `wc.class`, `wc.chat`.

## Limits

- One check can analyse up to **6,000 characters** (about 900–1,000 words); longer texts should be checked in parts.
- Uploads: `.pdf`, `.docx`, `.txt`, `.md` up to **5 MB**; only the first 20 PDF pages are read.
- Missing personal dictionary terms: up to 80, each up to 60 characters.
- Conversation practice sends the last 12 messages to the model; the server accepts up to 30 per request.
- Daily challenge: 5 questions per local calendar day, drawn from a bank of 22. Finishing awards 10 points plus 2 for every correct answer; the streak increases the first time you finish on a given day. Practising again the same day gives no extra points.
- Exam practice timer: choose 10, 15, 20, 30, 45 minutes or no timer (default 15). It counts down in the browser tab, the answer locks when time runs out, and **Reset timer** (or choosing "No timer") unlocks it. It is a study aid, not an invigilator — the time is only sent with the answer as a pacing hint for the feedback.
- Vocabulary booster: returns five words per request for a topic or a word you want to replace; each word can be saved to your personal dictionary, which stores up to 80 entries.
- **PDF report language:** the PDF uses built-in English fonts. When explanations are set to Telugu, Hindi or Tamil, the report still includes the scores, both versions of the text, and the list of changes, but leaves the explanations out and prints a short note saying where to find them in the app.
- Voice input uses the browser's Speech Recognition API (Chrome/Edge; needs microphone permission). Read aloud uses Speech Synthesis and may be silent if your system has no English voice installed.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Red banner: "The AI service is not configured yet…" | No key found. Create `server/.env` from `.env.example`, add `GEMINI_API_KEY` or `GROQ_API_KEY`, and restart the server. |
| "The AI service rejected the request…" | The key is wrong/expired or the model name is not available to your account. Check `GEMINI_API_KEY` / `GEMINI_MODEL` or `GROQ_API_KEY` / `GROQ_MODEL`. |
| "The AI model was not found…" | The model name in `.env` does not exist for that provider — restore the default. |
| "rate-limited / too many requests" | Free tiers have per-minute limits. Wait a few seconds and retry. |
| "Could not reach the AI service…" | No internet, or a firewall blocks the provider. |
| Port 5000 already in use | Change `PORT` in `server/.env` (or set `HOST` to listen on one network address only) and the `/api` proxy target in `client/vite.config.js`. |
| The app loads but every check fails in dev | Make sure the Python server terminal is still running on port 5000 (`python app.py`). |
| `ModuleNotFoundError: No module named 'flask'` | Install the server's one dependency: `python -m pip install -r requirements.txt` from `writecoach/server`. |
| `'python' is not recognized` (Windows) | Install Python 3 from <https://www.python.org/downloads/> and tick **Add python.exe to PATH**, or use `py app.py` instead of `python app.py`. |
| Voice input button does nothing | Use Chrome or Edge, allow microphone access, and check that the page is on `localhost` or HTTPS. |
| No "Install app" button appears | It only shows for a production build served on `localhost` or HTTPS, after the browser decides the app is installable; in Chrome/Edge you can also use the install icon in the address bar. |
| Installed app opens offline but checks fail | Expected — checking text needs the server. The offline cache only holds the app's pages and files. |
| Extension says "Could not reach WriteCoach at …" | Start the server, then open **Server settings** in the popup and set the address it runs on (default `http://localhost:5000`). |
| Extension cannot read "Use selected text" on a page | Browser pages (`chrome://`, `edge://`, the extension gallery) and some PDF viewers do not allow it. Copy the text and paste it into the popup's box instead. |
| Extension asks for permission when you save a server | The built-in addresses (`localhost`, `127.0.0.1`) need no permission. Any other server address needs your approval once before the extension may contact it. |

## What was verified

- **Live API keys:** a real Gemini key and a real Groq key were each checked against the providers' model lists and used end-to-end through `/api/analyze` (server started with the key in `server/.env`): both returned `mock: false` with corrected text, explanations and scores. Gemini answers with `gemini-3.5-flash-lite`; Groq answers with `openai/gpt-oss-120b`. Groq requests send `Accept` and `User-Agent` headers because Cloudflare rejects Python's default user agent.
- **Vercel deployment:** the deployed app was checked for `/api/health` (`configured: true`), a real `POST /api/analyze` (`mock: false`), the built client and its assets, the manifest and service worker, and the single-page fallback on a deep route.
- **Theme and logo:** the re-coloured app was built and walked through in headless Edge at desktop and mobile widths (Editor, Learn, Tools, Dashboard charts, Teacher dashboard, sidebar and mobile menu, extension popup), with the new icons rendered from the logo SVG.

- `npm run build` completes for the client; the Python server (`python app.py`) starts and serves both the API and the built app, including the manifest, service worker and icons, with the single-page fallback for routes such as `/teacher`.
- The Python backend was checked against the old Node server before it was removed: every prompt, validator, demo-mode answer and error message matched the recorded Node output.
- API contract tests (54 checks) passed against the Python server in demo mode (`LLM_MOCK=1`): `/api/health`, `/api/analyze`, all seven tools (including vocabulary booster and timed exam practice), `/api/chat`, validation errors (empty text, missing topic, unknown tool, bad mode, bad JSON, too-large body), CORS headers and preflight, unknown `/api` routes, static file types and path-traversal protection.
- Provider handling was tested with a fake Gemini key (the real Gemini endpoint rejected it → `502 upstream_auth`) and with unit tests for the request shape sent to Gemini and Groq, the JSON parsing, the retry-once logic, and the unconfigured `503` path.
- The UI was walked through in headless Edge at desktop and mobile widths against the Python server: sample check, per-change accept/reject, compare view, dictionary, `.txt` / `.docx` / `.pdf` upload, PDF report download, Learn tabs, daily challenge scoring, all eight Tools (exam timer start, expiry and lock; vocab save to dictionary; Telugu translation notes), Dashboard charts, mistake tracker and weekly summary, Class join/leave, Teacher dashboard, Delete my data, the PWA service worker and an offline page load.
- The extension was loaded unpacked in Edge: its popup was opened from the extension's own URL, checked against the Python server (scores, corrected text, changes), remembered its server address after reopening, showed a friendly error for an unreachable server, and the manifest listed only the intended permissions. **Not tested:** the "Use selected text" button inside a real browser popup, because headless Edge cannot open the toolbar popup.
- **Not verified with real AI output:** no live Gemini/Groq key was used during the build, so prompt quality with a real key has not been observed here — the request shape, JSON mode, parsing, validation and retry-once logic are in place and were tested against the mock provider and a rejected-key call.
- The Teacher dashboard and the other leaderboard rows on the Class page are **sample data**, by design.

## Notes

- Built as a hackathon prototype for SRKIT HackForge 2026.
- AI suggestions can be wrong. Always review a change before you submit your writing.
