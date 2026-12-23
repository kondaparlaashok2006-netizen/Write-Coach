<div align="center">

# 💬✅ WriteCoach

### Don’t just fix mistakes, learn from them.

![Frontend React 18 + Vite](https://img.shields.io/badge/Frontend-React_18_%2B_Vite-3D2B7A?style=for-the-badge)
![Backend FastAPI](https://img.shields.io/badge/Backend-FastAPI-DD8F16?style=for-the-badge)
![Database SQLite](https://img.shields.io/badge/Database-SQLite-B23A55?style=for-the-badge)
![AI Gemini or Groq](https://img.shields.io/badge/AI-Gemini_or_Groq-241F35?style=for-the-badge)

**[🌐 Live demo](https://write-coach.vercel.app)** · Built for **SRKIT HackForge 2026** (GAI-38)

</div>

---

## 📑 Contents

- [About](#-about)
- [Features](#-features)
- [Architecture](#️-architecture)
- [Colour theme](#-colour-theme)
- [Tech stack](#-tech-stack)
- [Project structure](#-project-structure)
- [Setup](#-setup)
- [API reference](#-api-reference)
- [Privacy](#-privacy-and-your-data)
- [Limits](#-limits)
- [Troubleshooting](#-troubleshooting)
- [Testing](#-what-was-verified)

---

## 📖 About

WriteCoach is an English writing coach for students.

- ✍️ Checks grammar and explains **why** a sentence is wrong.
- 🌍 Translates directly between **19 languages**.
- 🧰 Offers a set of writing tools.
- 👩‍🏫 Has a class and teacher view built only from real data that students choose to share.

**How you use it:** paste or upload → see highlighted changes → accept or reject → read the explanation → practise your mistakes.

---

## ✨ Features

> 🔑 **Demo accounts:** `student@writecoach.demo` / `Student@123` and `teacher@writecoach.demo` / `Teacher@123`

### 🔐 Login (`/login`)

- Log in, register a new account, or press **Continue without login**.
- Guests can use the editor, translator, tools and quizzes with everything kept in this browser; logged-in users get saved history, progress, streaks and class features.
- Demo accounts (shown on the page, created on first run): `student@writecoach.demo` / `Student@123` and `teacher@writecoach.demo` / `Teacher@123`.

### 📝 Editor (`/`)

- Type, paste, use voice input (Chrome/Edge), or upload a `.pdf`, `.docx`, `.txt` / `.md` file.
- Get grammar, spelling, punctuation, word-choice, clarity, tone and Indian English suggestions.
- Accept or reject each change (each card shows the original sentence with the flagged words marked); switch between the corrected text and a before/after view; listen to the text read aloud; add names to a personal dictionary; download a PDF report.
- Shows a single **writing score** (the average of grammar, clarity and vocabulary) with the three sub-scores, tone, readability, vocabulary suggestions and Indian English notes.
- Four writing modes: formal, casual, academic, email.
- Explanations in English, Telugu, Hindi or Tamil.

### 🌍 Translator (`/translator`)

- Direct translation between any two of **19 languages** — English, Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Urdu, Assamese, French, German, Spanish, Arabic, Chinese, Japanese.
- Source can be auto-detected; **voice input** lets you dictate the text with the microphone: it listens in the chosen From language, and while From is Auto-detect a **Speak in** selector lets you pick the spoken language.
- Listening keeps going through pauses (it restarts recognition quietly until you press Stop), shows interim words live and keeps them when you stop; if the browser cannot recognise the chosen language it says so and falls back to English, and after repeated silence it stops with a clear message.
- Swap the pair, copy the translation, read it aloud with the target language’s voice where the browser has one, and reuse the result as input.
- A note reminds users that machine translations may contain errors.

### 🎓 Learn (`/learn`)

- Four tabs: **Try it yourself** hints built from mistakes in your own writing (think first, then reveal); **Quiz from my mistakes** (multiple choice, needs at least 2 different mistakes in your history); **Daily challenge** (5 questions every day, points and a streak); **Confusing word pairs** trainer.

### 🧰 Tools (`/tools?tool=…`)

- **Eight helpers**: email & letter builder, resume line improver, interview answer polisher, Telugu → English (with notes explaining how key phrases were translated), **exam practice with a countdown timer** (feedback is **estimated, not an actual score**), **vocabulary booster** (five new words with meanings, examples and tips — save any of them to your personal dictionary), paraphrasing with citation reminders, and a conversation practice chat.
- Each tool has its own link, such as `/tools?tool=exam` or `/tools?tool=vocab`.

### 📊 Dashboard (`/dashboard`)

- Score progress over your last checks, including the writing score (Recharts line chart), your most common mistake types (bar chart), a **mistake tracker** that groups the mistakes you repeat (“He go → He goes · 3 times”), a **weekly summary** that says what improved and suggests what to practise next, and recent checks.
- Guests see a prompt to log in to see their progress.

### 🏫 Class (`/class`)

- Join a teacher's class with the class code.
- Results are **private by default**; you choose whether to share them by switching on **Share my scores** and picking a nickname.
- Sharing sends only your nickname, points, streak, scores and mistake types from saved checks to your teacher and the class leaderboard — never the full text you wrote.
- Stop sharing or leave the class at any time.

### 👩‍🏫 Teacher (`/teacher`)

- For **teacher accounts only** (enforced by the server: students and guests get a 403 / a friendly notice).
- Create classes and get a class code for each.
- Every number comes from real activity of students who joined one of your classes **and** switched on sharing; students who have not shared, or who left, are not counted.
- If nobody has shared yet the page shows **“No student activity yet”**.
- A **connection strip** at the top links the numbers: classes → students joined → sharing scores → checks reviewed, and each class shows its own “students joined → sharing scores” count.
- Shows average writing score per week, mistake types across the class, the most repeated mistakes, “where to focus next class” activities, and recent shared checks (nickname, time, score only — never the text).
- There is no sample, placeholder or randomly generated data anywhere on this page.

### 📲 Installable app (PWA)

- Served from the production build, WriteCoach can be installed as an app (“Install app” appears in the sidebar when the browser offers it) and its pages still open when the network is down.
- Checking text still needs the server.

### 🧩 Browser extension

- In `extension/`: a Chrome/Edge extension.
- Select text on any page, open the popup, press **Use selected text**, then **Check my writing** to get the corrected text, the changes and the scores from your own server.
- Setup: [extension/README.md](extension/README.md).

---

## 🏗️ Architecture

```mermaid
flowchart TD
    U([👤 Student / Teacher / Guest]):::user
    subgraph CLIENT [Browser]
        R[⚛️ React + Vite app]:::front
        X[🧩 Chrome / Edge extension]:::front
        L[(💾 localStorage)]:::store
    end
    subgraph SERVER [Python server]
        F[⚡ FastAPI + Uvicorn]:::back
        A[🔐 JWT + bcrypt]:::back
        V[✅ Pydantic validation]:::back
        E[📄 pypdf + python-docx]:::back
    end
    D[(🗄️ SQLite)]:::store
    AI{{🤖 Gemini or Groq}}:::ai

    U --> R
    U --> X
    R <--> L
    R -->|/api| F
    X -->|/api| F
    F --> A
    F --> E
    F <--> D
    F <--> AI
    AI -->|JSON reply| V
    V -->|checked result| F

    classDef user fill:#F5F2FB,stroke:#3D2B7A,color:#241F35
    classDef front fill:#3D2B7A,stroke:#241F35,color:#FFFFFF
    classDef back fill:#DD8F16,stroke:#241F35,color:#241F35
    classDef store fill:#B23A55,stroke:#241F35,color:#FFFFFF
    classDef ai fill:#241F35,stroke:#DD8F16,color:#FFFFFF
```

### 🔄 How one grammar check works

```mermaid
flowchart LR
    A[📝 Text]:::a --> B[⚡ FastAPI]:::b --> C[🤖 AI model]:::c --> D{Valid JSON?}:::d
    D -->|Yes| E[🖍️ Highlight changes]:::a
    D -->|No, first time| C
    D -->|No, second time| F[⚠️ Friendly error]:::e
    E --> G[👍 Accept or reject]:::b
    G --> H[🎓 Learn and dashboard]:::a

    classDef a fill:#3D2B7A,color:#FFFFFF,stroke:#241F35
    classDef b fill:#DD8F16,color:#241F35,stroke:#241F35
    classDef c fill:#241F35,color:#FFFFFF,stroke:#DD8F16
    classDef d fill:#F5F2FB,color:#241F35,stroke:#3D2B7A
    classDef e fill:#B23A55,color:#FFFFFF,stroke:#241F35
```

## 🎨 Colour theme

| Colour | Code | Used for |
| --- | --- | --- |
| 🟣 Deep violet | `#3D2B7A` | Headings and sidebar |
| 🟠 Marigold | `#DD8F16` | Accents |
| 🔴 Raspberry | `#B23A55` | Flags and errors |
| ⚪ Lilac | `#F5F2FB` | Background |
| ⚫ Charcoal | `#241F35` | Text |

- Speech-bubble-and-tick logo (`client/src/components/Logo.jsx`, `client/public/favicon.svg`).
- Serif headings and a sans-serif body.
- Violet sidebar on desktop, slide-in menu on mobile.

---

## 🛠️ Tech stack

- **Frontend:** React 18 (JavaScript) + Vite, React Router, plain CSS (`client/src/styles/global.css`), Recharts
- **Backend:** Python + **FastAPI** served by **Uvicorn** (`server/app.py`), with **Pydantic** request and AI-reply validation, **bcrypt** password hashing and **JWT** (PyJWT, HS256) login tokens
- **Database:** **SQLite** through **SQLAlchemy 2** (`server/writecoach.db` locally; `/tmp/writecoach.db` on Vercel)
- **Files:** PDF and Word text extraction on the server with **pypdf** and **python-docx** (`server/extract.py`)
- **AI:** Google Gemini **or** Groq, called only from the server; the API keys and JWT secret live in `server/.env` (or Vercel environment variables) and never reach the browser
- **Storage:** SQLite for accounts, saved history, progress and classes when logged in; browser `localStorage` for guests and for drafts/settings/dictionary
- **Installable app:** web app manifest (`client/public/manifest.webmanifest`), icons and a service worker (`client/public/sw.js`)
- **Browser extension:** a Manifest V3 popup in `extension/` (plain HTML, CSS and JavaScript; no build step, no API key inside)

---

## 📁 Project structure

```
writecoach/
├─ api/                     Vercel serverless entry point: index.py re-exports the FastAPI app
│  └─ requirements.txt      Python packages for the Vercel function (same pins as server/requirements.txt)
├─ vercel.json              Vercel build settings, API route and SPA fallback
├─ requirements.txt         Python packages for the project root on Vercel
├─ .vercelignore            keeps node_modules, dist, .env and local .db files out of Vercel uploads
├─ server/                  Python + FastAPI API
│  ├─ app.py                FastAPI app, routes, CORS, error handling, static hosting of client/dist, uvicorn entry
│  ├─ schemas.py            Pydantic models: request bodies and the raw AI reply shapes
│  ├─ db.py                 SQLAlchemy models (User, ClassRoom, Membership, HistoryEntry, Progress), demo seed, SQLite setup
│  ├─ auth.py               bcrypt hashing, JWT create/decode, current-user dependencies, role checks
│  ├─ errors.py             ApiError (status + friendly message + code)
│  ├─ llm.py                Gemini / Groq calls, JSON parsing, validate + retry once
│  ├─ analyze.py            grammar-check prompt, normalisation, error locating
│  ├─ translate.py          19-language translator: prompt, language detection fallback, validation
│  ├─ extract.py            PDF / DOCX / TXT text extraction (pypdf, python-docx)
│  ├─ tools.py              prompts + validators for the AI tools (email, resume, interview, telugu, exam, vocab, paraphrase)
│  ├─ chat.py               conversation practice
│  ├─ normalize.py          shared validation helpers
│  ├─ mock.py               sample answers used only in demo mode (LLM_MOCK=1)
│  ├─ env.py                reads server/.env
│  ├─ requirements.txt      fastapi, uvicorn, sqlalchemy, pydantic, bcrypt, PyJWT, pypdf, python-docx, python-multipart
│  └─ .env.example          copy to .env and add ONE provider key + a JWT secret
├─ client/                  React + Vite app
│  ├─ public/               favicon.svg / logo.svg, PWA manifest, service worker (sw.js), app icons
│  ├─ src/
│  │  ├─ pages/             Login, Editor, Translator, Learn, Tools, Dashboard, ClassPage, TeacherPage
│  │  ├─ components/        Layout, Logo, Icon, Ui, learn/ tabs
│  │  ├─ lib/               store (auth + state), api (fetch client), extract (txt + server PDF/Word), report (PDF), speech, content, textTools, utils
│  │  └─ styles/global.css
│  ├─ index.html, vite.config.js, package.json
│  └─ dist/                 production build (created by `npm run build`)
└─ extension/               Chrome/Edge extension: manifest.json, popup.html, popup.css, popup.js, icons/, README.md
```

---

## 📋 Requirements

- **Python 3.10 or newer** with pip — runs the server (`server/`). (The FastAPI type annotations use `X | None` syntax, which needs Python 3.10+.)
- **Node.js 18 or newer** and npm — only for the React client (`client/`), including `npm run build`
- A free API key from **Google AI Studio** (Gemini) or **Groq** — or use demo mode with no key
- A Chromium-based browser (Chrome or Edge) for voice input; everything else works in any modern browser

---

## 🚀 Setup

### 1. Start the Python server (once)

```bash
cd writecoach/server
python -m pip install -r requirements.txt
```

This installs FastAPI, Uvicorn, SQLAlchemy, Pydantic, bcrypt, PyJWT, pypdf, python-docx and python-multipart. On some systems the command is `python3` or `py` instead of `python`.

Create the environment file. On Windows:

```bat
copy .env.example .env
```

On macOS / Linux:

```bash
cp .env.example .env
```

On Windows PowerShell you can generate a JWT secret with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Open `server/.env` in a text editor and set **one** AI key plus `JWT_SECRET`:

```env
# Option A — Gemini (free key at https://aistudio.google.com/apikey)
GEMINI_API_KEY=your_key_here

# Option B — Groq (free key at https://console.groq.com/keys)
# GROQ_API_KEY=your_key_here

# Signs login tokens — any long random string
JWT_SECRET=paste_a_long_random_string_here
```

Leave `LLM_PROVIDER=` blank and the server picks Gemini if `GEMINI_API_KEY` is set, otherwise Groq. You can force it with `LLM_PROVIDER=gemini` or `LLM_PROVIDER=groq`. To use a different model, change `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) or `GROQ_MODEL` (default `openai/gpt-oss-120b`).

> If `JWT_SECRET` is missing locally the server falls back to a built-in development secret so it still starts; always set a real, private secret in production.

Start it:

```bash
python app.py
```

You should see Uvicorn start on port 5000. On first run the server creates `server/writecoach.db`, adds the demo accounts (`student@writecoach.demo` / `Student@123`, `teacher@writecoach.demo` / `Teacher@123`) and a demo class with code `DEMO24`.

Check it at <http://localhost:5000/api/health> — it returns `{"ok":true,"provider":"gemini","model":"gemini-3.5-flash-lite","configured":true,"database":"sqlite","auth":"jwt"}`.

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

Open <http://localhost:5000>. The server looks for `client/dist`, so rebuild and restart it after client changes. Stop the server with `Ctrl+C` and run `python app.py` again after changing `server/.env` or any `.py` file.

### Deploy to Vercel (optional)

The repository root is the Vercel project root. `vercel.json` builds the client (`cd client && npm install && npm run build`, output `client/dist`), serves those files from Vercel's CDN, routes `/api/*` to the Python function `api/index.py` (which re-exports the FastAPI app from `server/app.py`, bundled via `includeFiles: "server/**"`), and falls back to `/index.html` for the single-page routes (`routes` with `handle: "filesystem"` so static files win). `api/requirements.txt` lists the Python packages for the function. `"framework": null` is important: without it Vercel auto-detects the project as a Flask app and packs the whole site into one function instead of serving the built client.

1. Import the GitHub repository in Vercel (or run `vercel --prod` from this folder).
2. Add the environment variables in **Project → Settings → Environment Variables** (never commit them): `GEMINI_API_KEY` and/or `GROQ_API_KEY`, **`JWT_SECRET`** (required in production so login tokens stay valid and private), and optionally `GEMINI_MODEL`, `GROQ_MODEL` and `LLM_PROVIDER`. `server/.env` is gitignored and is not uploaded (`.vercelignore` also excludes it).
3. Deploy, then check `https://<your-project>.vercel.app/api/health` — it should report `"configured": true` with the provider and model in use, and the app itself is at `https://<your-project>.vercel.app/`.

The deployed site is <https://write-coach.vercel.app>. The serverless function is given up to 60 seconds (`maxDuration` in `vercel.json`); the server already times out provider calls after 45 seconds.

**Database on Vercel:** serverless functions have an ephemeral filesystem, so the SQLite file lives at `/tmp/writecoach.db` there (set by the code when the `VERCEL` environment variable is present; override with `WRITECOACH_DB` if you move to a persistent volume or hosted database). That means accounts, saved history, classes and sharing choices **reset whenever the function instance is recycled** — demo accounts and the `DEMO24` class are re-created on every cold start. Local use (`server/writecoach.db`) persists normally.

### No API key? Use demo mode

Put `LLM_MOCK=1` in `server/.env` and restart the server (or on macOS/Linux run `LLM_MOCK=1 python app.py`; in Windows PowerShell: `$env:LLM_MOCK="1"; python app.py`). Every AI feature works with **canned sample answers** — no internet or key needed — which is handy for a quick UI walk-through. The app shows a yellow **"Demo mode"** banner and every response carries `mock: true`, so sample output is never presented as real AI feedback. Set `LLM_MOCK=0` and add a key for real checks.

### Install it as an app (optional)

After the production build (`npm run build`) is being served at <http://localhost:5000> (or any HTTPS address), Chrome and Edge can install WriteCoach as an app: use the install icon in the address bar, or the **Install app** button that appears in the sidebar when the browser offers it. It then opens in its own window and its pages still load without a network; checking text still needs the server. In development (`npm run dev`) the service worker is not registered, so install prompts do not appear.

### Add the browser extension (optional)

1. Start the server (default address `http://localhost:5000`).
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `writecoach/extension` folder.
4. Select text on any page, open the WriteCoach popup and press **Use selected text**, then **Check my writing**. If your server runs on another address or port, set it under **Server settings** in the popup.

Details and permissions: [extension/README.md](extension/README.md).

---

## 🔌 API reference

All endpoints accept and return JSON (except `/api/extract`, which takes a multipart file upload). Every error has the shape `{ "error": "friendly message", "code": "..." }`. Protected routes expect `Authorization: Bearer <token>`.

| Method | Path | Auth | Body | Returns |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | — | — | `{ ok, provider, model, configured, database, auth }` |
| `POST` | `/api/auth/register` | — | `{ name, email, password }` | `{ token, user }` — `409 email_taken` if the email exists |
| `POST` | `/api/auth/login` | — | `{ email, password }` | `{ token, user }` — `401 invalid_credentials` otherwise |
| `GET` | `/api/auth/me` | user | — | `{ user }` |
| `GET` | `/api/auth/demo` | — | — | `{ accounts: [{ role, label, email, password }] }` |
| `POST` | `/api/analyze` | optional | `{ text, mode, language, dictionary? }` | `{ corrected, errors[], scores, readability, tone, vocabularySuggestions[], indianEnglish[], mock, language, mode }` |
| `POST` | `/api/tools/{tool}` | — | tool-specific (see below) | tool-specific result with `mock` |
| `POST` | `/api/chat` | — | `{ messages: [{ role: "user" \| "assistant", content }] }` | `{ reply, tip, mock }` |
| `POST` | `/api/translate` | optional | `{ text, source?: "auto" or language code, target }` | `{ translation, source, detected_source, source_language, detected_language, target, target_language, note, mock }` |
| `GET` | `/api/translate/languages` | — | — | `{ languages: [{ code, name }] }` — the 19 supported languages |
| `POST` | `/api/extract` | — | multipart form field `file` (`.pdf`, `.docx`, `.txt`, `.md`, max 5 MB) | `{ filename, text, chars, pages?, truncated? }` |
| `GET` | `/api/history` | user | — | `{ items: [...] }` — up to the last 60 saved checks, newest first |
| `POST` | `/api/history` | user | one check record `{ id?, createdAt?, text, mode, language, corrected, scores, errors[], readability, tone, … }` | `201` `{ item }` — saves the check and trims the account to the latest 60 |
| `DELETE` | `/api/me/data` | user | — | `{ ok: true }` — deletes your saved history, class membership and progress |
| `GET` | `/api/progress` | user | — | `{ progress: { points, streak, lastDaily, dailyDone } }` |
| `PUT` | `/api/progress` | user | `{ points, streak, lastDaily?, dailyDone? }` | `{ progress: { points, streak, lastDaily, dailyDone } }` — also mirrors points/streak to your class membership |
| `POST` | `/api/classes` | teacher | `{ name }` | `201` `{ class: { id, name, code, students, shared, createdAt } }` |
| `GET` | `/api/classes` | teacher | — | `{ classes: [...] }` — your own classes only |
| `GET` | `/api/class/me` | user | — | `{ membership: { id, classId, className, classCode, optedIn, nickname, points, streak, joinedAt } \| null, leaderboard: [{ rank, name, points, you }] }` |
| `POST` | `/api/class/join` | student | `{ code }` | `{ membership, leaderboard, alreadyJoined }` — `404 class_not_found` if the code is unknown |
| `POST` | `/api/class/opt-in` | user | `{ share: boolean, nickname? }` | `{ membership, leaderboard }` — `400 not_in_class` if you have not joined a class |
| `DELETE` | `/api/class/leave` | user | — | `{ ok: true }` |
| `GET` | `/api/teacher/overview` | teacher | — | `{ classes, empty, students, joined, shared, checks, avgScore, topType, types: [{ type, count }], mistakes: [{ original, fix, type, label, students, times }], focus, weeks: [{ week, score, checks }], recent: [{ name, at, score }] }` — real shared data only; `empty: true` (zeros, empty lists) until a joined student has opted in with at least one shared check |

**Tool bodies:**

| Tool | Body | Returns |
| --- | --- | --- |
| `email` | `{ kind: "email" \| "letter", purpose, recipient?, points?, tone?: "formal" \| "neutral" \| "warm" }` | `{ subject, body, tips[], mock }` |
| `resume` | `{ line, role? }` | `{ improved: [{ text, why }], note, mock }` |
| `interview` | `{ question, answer }` | `{ polished, tips[], mock }` |
| `telugu` | `{ text }` | `{ english, notes[], mock }` — `notes` explain how key Telugu phrases were translated |
| `exam` | `{ question, answer, examType?, timeLimit?, timeUsed? }` | `{ feedback, strengths[], improvements[], estimate: { band, note }, mock }` |
| `vocab` | `{ topic, context?, level?: "simple" \| "college" \| "advanced" }` | `{ words: [{ word, meaning, example, tip }], note, mock }` — five words |
| `paraphrase` | `{ text }` | `{ paraphrased, reminders[], mock }` |

- `mode` is one of `formal`, `casual`, `academic`, `email`.
- `language` (explanation language) is one of `en`, `te`, `hi`, `ta` (the corrected text always stays in English).
- `dictionary` is an optional array of names/terms the checker must not flag.
- Each error in `errors[]` is `{ id, index, original, fix, type, sentence, explanation }`. `type` is one of Grammar, Spelling, Punctuation, Word choice, Clarity, Tone, Indian English.
- A guest (no token) may call `/api/analyze`, `/api/translate` and `/api/tools/*`, but nothing is stored on the server; saved history and progress require a token.
- **Roles:** `student` and `teacher`. Teacher-only routes (`/api/classes`, `/api/teacher/overview`) return `403` for a student token; `/api/class/join` returns `403` for a teacher. The teacher dashboard never queries students outside the teacher's own classes and never returns any student's written text.

### How the AI reply is kept trustworthy

1. The model (Gemini with `responseMimeType: application/json`, or Groq with `response_format: json_object`) is asked for a single JSON object in a fixed shape.
2. The server parses it tolerantly (strips code fences, finds the outermost object) and **validates it with Pydantic models** in `server/schemas.py` (for example `RawAnalyzeReply`, `RawTranslateReply`, `RawVocabReply`): scores are clamped to 0–100, lists are cleaned, types are mapped to the fixed set above.
3. If the reply is not valid JSON or fails validation, the server **retries once** with a short correction note. If the second attempt also fails, it returns a friendly `502 invalid_response` message instead of showing broken output.
4. For `/api/analyze`, each suggested error must match an **exact substring** of the original text (overlapping or missing matches are dropped), and the corrected text is rebuilt from those located matches. The UI uses these positions to highlight and accept/reject changes, so correct sentences are left unchanged and accepted fixes always correspond to real text.
5. Prompts tell the model to preserve the writer's meaning, to change only what is wrong or clearly improvable, and — for resume lines — to use only the facts the student supplied and never invent achievements, numbers or tools.
6. The translator is told to translate the meaning directly (not word-by-word), to keep placeholders, names and formatting, and not to add explanations; its reply is checked to be a non-empty string and its detected source language is validated against the 19-language list.
7. Exam feedback is always labelled **"Estimated: …"** with a note that it is practice feedback, not an official score. When the timer was used, the actual time is passed only as context for a pacing remark — the model is told not to invent a speed grade.
8. Vocabulary booster entries must have a word and a plain-English meaning; duplicate words are dropped and at least three usable entries are required (otherwise the reply is retried).

### Error statuses

| Status | When |
| --- | --- |
| `400` | Missing/empty text, text over 6,000 characters, translation over 4,000, unsupported mode/language, same source and target language, malformed JSON body, missing file |
| `401` | Missing, expired or invalid login token; wrong email/password on login |
| `403` | A student trying a teacher-only route (or a teacher trying to join a class as a student) |
| `404` | Unknown `/api/...` route, unknown tool, unknown class code |
| `409` | Registering with an email that already has an account |
| `413` | Request body larger than 256 kB (6 MB for `/api/extract`) |
| `429` | The AI provider is rate-limiting — the app asks you to wait a few seconds |
| `502` | Provider rejected the key/model, or the reply failed validation twice |
| `503` | No API key configured, or the AI service could not be reached |
| `504` | The AI provider took longer than 45 seconds |

---

## 🔒 Privacy and your data

- **What leaves your device:** only the text (or tool input) you submit is sent to this app's own server and on to the AI provider (Google Gemini or Groq) to generate feedback. Nothing else is transmitted.
- **As a guest (no login):** your draft, check history (last 60 checks, first 1,500 characters each), scores, points, streak, personal dictionary, practice chat and settings are stored in `localStorage` in this browser only. Nothing is saved on the server.
- **With an account:** saved checks, scores and progress are stored in the server's SQLite database so they follow your login; your password is stored only as a **bcrypt** hash and login uses a signed **JWT** (7-day expiry). Passwords are never stored or logged in plain text.
- **Files:** only `.txt` / `.md` files are read in the browser. `.pdf` and `.docx` files are sent to this app's server, where **pypdf / python-docx** extract the text; the file itself is not stored and only the extracted text is placed in the editor for you to review before checking.
- **Translator:** the text you translate is sent to the AI provider and returned; it is not saved to your account or history.
- **Class and sharing:** joining a class stores only your nickname, points, streak and share switch. Nothing is shown on the class leaderboard or to your teacher unless you switch on **Share my scores**. Sharing shows only your nickname, scores, streaks and the types of mistakes you make (with the short fix pairs) — **never the full text you wrote**. Turning sharing off or leaving the class removes you from the leaderboard and the teacher's view.
- **Teacher dashboard:** shows only aggregated real data from students in the teacher's own classes who have opted in to share. There is no sample, fake or randomly generated data; an empty class shows “No student activity yet”.
- **PDF report:** generated in the browser with jsPDF and saved straight to your downloads.
- **Service worker:** the production build registers a service worker that caches the app's own pages, scripts, styles and icons so the app opens offline. It never caches `/api` responses.
- **Browser extension:** only the text you select or type in the popup is sent, to the server address you set. The extension stores that address in `chrome.storage.local` and holds no API key.
- **Delete my data:** the button at the bottom of the sidebar (with a confirmation step) removes every `wc.*` key from `localStorage` and, when logged in, calls `DELETE /api/me/data` to delete your saved history, class membership and progress on the server. Your account itself stays so you can log in again.

`localStorage` keys used: `wc.draft`, `wc.settings`, `wc.history`, `wc.dictionary`, `wc.progress`, `wc.chat`, `wc.auth` (token + user), `wc.guest`.

---

## 📏 Limits

- One check can analyse up to **6,000 characters** (about 900–1,000 words); longer texts should be checked in parts.
- Translation: up to **4,000 characters** per request; 19 languages.
- Uploads: `.pdf`, `.docx`, `.txt`, `.md` up to **5 MB**; only the first 20 PDF pages are read.
- Personal dictionary terms: up to 80, each up to 60 characters.
- Conversation practice sends the last 12 messages to the model; the server accepts up to 30 per request.
- Saved server history keeps the latest **60** checks per account.
- Daily challenge: 5 questions per local calendar day, drawn from a bank of 22. Finishing awards 10 points plus 2 for every correct answer; the streak increases the first time you finish on a given day. Practising again the same day gives no extra points.
- Exam practice timer: choose 10, 15, 20, 30, 45 minutes or no timer (default 15). It counts down in the browser tab, the answer locks when time runs out, and **Reset timer** (or choosing "No timer") unlocks it. It is a study aid, not an invigilator.
- Vocabulary booster: returns five words per request for a topic or a word you want to replace; each word can be saved to your personal dictionary, which stores up to 80 entries.
- **PDF report language:** the PDF uses built-in English fonts. When explanations are set to Telugu, Hindi or Tamil, the report still includes the scores, both versions of the text, and the list of changes, but leaves the explanations out and prints a short note saying where to find them in the app.
- Voice input and read aloud use the browser's Speech Recognition / Speech Synthesis APIs (Chrome/Edge for input; read aloud depends on installed voices and may be unavailable for some languages).
- **Vercel SQLite is ephemeral:** on Vercel the database file is in `/tmp` and is reset when the function instance recycles (see “Deploy to Vercel”).

---

## 🩺 Troubleshooting

| Symptom | Fix |
| --- | --- |
| Red banner: "The AI service is not configured yet…" | No key found. Create `server/.env` from `.env.example`, add `GEMINI_API_KEY` or `GROQ_API_KEY`, and restart the server. |
| "The AI service rejected the request…" | The key is wrong/expired or the model name is not available to your account. Check `GEMINI_API_KEY` / `GEMINI_MODEL` or `GROQ_API_KEY` / `GROQ_MODEL`. |
| "The AI model was not found…" | The model name in `.env` does not exist for that provider — restore the default. |
| "rate-limited / too many requests" | Free tiers have per-minute limits. Wait a few seconds and retry. |
| "Could not reach the AI service…" | No internet, or a firewall blocks the provider. |
| Logged-in users are sent back to the login page after a server restart or redeploy | The JWT secret changed. Set a fixed, private `JWT_SECRET` in `server/.env` (and in Vercel's environment variables) so tokens stay valid. |
| Port 5000 already in use | Change `PORT` in `server/.env` (or set `HOST` to listen on one network address only) and the `/api` proxy target in `client/vite.config.js`. |
| The app loads but every check fails in dev | Make sure the Python server terminal is still running on port 5000 (`python app.py`). |
| `ModuleNotFoundError: No module named 'fastapi'` | Install the server's dependencies: `python -m pip install -r requirements.txt` from `writecoach/server`. |
| `'python' is not recognized` (Windows) | Install Python 3.10+ from <https://www.python.org/downloads/> and tick **Add python.exe to PATH**, or use `py app.py` instead of `python app.py`. |
| Teacher dashboard is empty for a real class | Students must join with the class code on the **Class** page **and** switch on **Share my scores**. Until then the teacher sees “No student activity yet”. |
| "No class was found with that code" | Check the code with your teacher (codes are 6 characters, case-insensitive). On Vercel, classes created before a cold start no longer exist because the database is ephemeral. |
| Voice input button does nothing | Use Chrome or Edge, allow microphone access, and check that the page is on `localhost` or HTTPS. |
| No "Install app" button appears | It only shows for a production build served on `localhost` or HTTPS, after the browser decides the app is installable; in Chrome/Edge you can also use the install icon in the address bar. |
| Installed app opens offline but checks fail | Expected — checking text needs the server. The offline cache only holds the app's pages and files. |
| Extension says "Could not reach WriteCoach at …" | Start the server, then open **Server settings** in the popup and set the address it runs on (default `http://localhost:5000`). |
| Extension cannot read "Use selected text" on a page | Browser pages (`chrome://`, `edge://`, the extension gallery) and some PDF viewers do not allow it. Copy the text and paste it into the popup's box instead. |

---

## 🧪 What was verified

### Backend rebuild (FastAPI + SQLite + JWT)

- API contract tests (96 checks) all passed against the server in demo mode (`LLM_MOCK=1`): health, CORS headers and preflight, demo accounts, register / login / `/api/auth/me`, wrong password `401`, duplicate email `409`, tampered token `401`, role escalation blocked (student → teacher routes `403`, teacher → student join `403`), analyze, all seven tools, chat, translator (19 languages listed, auto-detect, swap, same-language `400`), file extract (PDF, DOCX, TXT, unsupported `.doc`, corrupt file, over-size file), history save/list/trim, progress get/put, class create/join (lowercase code)/opt-in/leaderboard/leave, teacher overview empty → real data → empty again after opt-out and after leave, no sample data in the teacher response, delete-my-data, and unknown `/api` routes returning JSON `404`.

### Real AI keys

- a real Gemini key was used end-to-end through the new server for `/api/analyze` (`mock: false`, corrected text, two located errors) and `/api/translate` in several pairs — auto-detected Hindi → English, Telugu → English, English → Hindi, English → French and English → Japanese all returned real translations (`mock: false`). `/api/chat` also answered with `mock: false`.
- Groq was verified earlier in the project with the same client (`openai/gpt-oss-120b`).

### Browser walkthrough in headless Edge (mock server, fresh database)

- root redirects to `/login`; guest editor, guest dashboard and class prompts; translator (auto-detect English → Hindi, swap, English → Japanese); teacher demo login shows the Teacher nav and “No student activity yet”, creates a class with a code and copies the code; registering a new student works and the Teacher nav is hidden; `/teacher` shows the “for teacher accounts” notice for a student; editor check with mock score; `.docx` and `.pdf` uploads fill the editor through `/api/extract`; dashboard KPIs from the saved account; joining a class with a lowercase code, private-by-default status, sharing as a nickname, leaderboard entry, and the teacher dashboard then showing the real KPI values, mistake rows, focus items and recent check.
- No console errors; desktop and mobile screenshots reviewed.

### Vercel deployment

- `/api/health` (`configured: true`, `database: "sqlite"`, `auth: "jwt"`), demo login, a real `POST /api/analyze` and `POST /api/translate` (`mock: false`), role enforcement on `/api/teacher/overview` (`401`/`403`), `/api/extract`, static assets, the manifest and service worker, and the single-page fallback on deep routes — checked on the live alias after the final deploy.

### Theme and logo

- the re-coloured app was built and walked through in headless Edge at desktop and mobile widths (Login, Editor, Translator, Learn, Tools, Dashboard charts, Class, Teacher dashboard, sidebar and mobile menu), with the new icons rendered from the logo SVG.

- `npm run build` completes for the client; `python app.py` starts Uvicorn and serves both the API and the built app, including the manifest, service worker and icons, with the single-page fallback for routes such as `/teacher`.
### Teacher numbers and translator voice (later update)

- the teacher page banner was removed and replaced by the live connection strip plus per-class joined → sharing counts, checked in headless Edge against the API with 0, 1 and 2 students (1 joined → 0 sharing; 2 joined → 1 sharing); the translator’s **Voice input** and language-aware **Read aloud** were checked with stubbed speech APIs (Telugu input → recognition lang `te-IN`, English while Auto-detect, changing From stops listening, read aloud `ja-JP` / `hi-IN`, editor voice input still `en-IN`).

### Voice recognition robustness (later update)

- `listen()` in `client/src/lib/speech.js` now commits final phrases, restarts after the browser ends recognition on a pause, keeps interim words on Stop, falls back to English with a notice on `language-not-supported`, stops after three silent rounds with a message, and handles a blocked microphone.
- Checked in headless Edge with a stubbed recogniser: pause → restart → second phrase appended ("Hello world how are you"), interim kept after Stop, Odia `or-IN` → fallback `en-IN` + notice, three `no-speech` rounds → message and stop, `not-allowed` → message with no restart loop, Auto-detect **Speak in** selector (Telugu `te-IN`, hidden when From is Hindi `hi-IN`), Editor accumulation, and translating dictated text — no console errors.

### Not tested

- read-aloud voice output in every one of the 19 languages depends on voices installed on the device; the "Use selected text" button inside a real extension toolbar popup cannot be clicked in headless Edge.

---

## 📝 Notes

- Built as a hackathon prototype for SRKIT HackForge 2026.
- AI suggestions can be wrong. Always review a change before you submit your writing.
