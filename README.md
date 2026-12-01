# PrajaVaani (ప్రజావాణి · प्रजावाणी)

**Voice-First Civic Grievance Prototype for India** — Speak a local civic complaint in **Telugu, Hindi, or English**, hear it categorized and read back for confirmation, receive a spoken tracking ID, and check live resolution progress by voice.

Built to start with **one command** (`docker compose up --build`), **zero paid APIs**, **no cloud database**, and **no `.env` or secret keys required**.

---

## Core End-to-End Flow

1. **Public Portal (`/`)**: Select **తెలుగు (Telugu)**, **हिंदी (Hindi)**, or **English**, then choose **Sign In & Speak Grievance** or **Check Status by Voice**.
2. **Guided Voice Citizen Login (`/login`)**: Walks citizens step-by-step by voice (with full keyboard editing at every step):
   - **Name** -> spoken prompt & automatic Indian name normalization (e.g., `"Meghana"`)
   - **10-Digit Mobile Number** -> parses spoken digits across English, Telugu, and Hindi
   - **Town / Village / Ward** -> captures area with Indian place-name correction (e.g., `"Palasa"`)
   - **Verification Code (OTP)** -> uniform demo OTP **`123456`** (same for all users)
3. **Hands-Free Grievance Intake (`/talk`)**:
   - Tap the microphone and speak your problem -> live interim transcript -> server-side trilingual NLP classification (`roads`, `water`, `electricity`, `streetlights`, `sanitation`, `drainage`, `health`, `education`, `other`).
   - Guided prompt asks for the exact location (with a 1-tap option for your registered area) -> TTS reads back the summary -> say **"Yes" / "అవును" / "हाँ"** to submit.
   - Generates a sequential tracking ID (`PV1009+`, seeded with `PV1001`–`PV1008`) and reads it aloud digit by digit.
4. **Automatic Duplicate Detection**: If neighbours already reported the same open issue in the same category and area (`0.6 * charTrigramJaccard + 0.4 * locationTokenOverlap >= 0.55`), the report links to the existing ID, increments `report_count`, and boosts severity.
5. **Live Voice Status Tracking (`/track`)**:
   - Tap **Check Status by Voice** and say a complaint ID (e.g., `"PV1001"`, `"P V one zero zero one"`) or phone number—or view **My Submitted Grievances** automatically when signed in.
   - Auto-syncs every 5 seconds so status updates from officers reflect live on the citizen tracker.
6. **Isolated Officer Portal (`/officer` -> `/admin`)**:
   - Hidden from citizen workflows; accessible via the **Officer Portal** link in the header/footer and protected by separate officer sign-in (`officer@ap.gov.in` / `password123`).
   - Displays KPI metrics and complaints sorted by severity & citizen report count, allowing officers to update status (`Submitted` -> `Under Review` -> `In Progress` -> `Resolved`) with action notes written to `status_history`.

---

## Quick Start (Docker — Recommended)

**Prerequisites:** Docker & Docker Compose. No `.env` file or API keys are required.

```bash
git clone <your-repo-url>
cd PrajaVaani-main
docker compose up --build
```

Open **http://localhost:3000** in Google Chrome (desktop or Android) for full Web Speech voice support.

- **Port:** `3000:3000` (serves both the React frontend and `/api/*` backend from a single container).
- **Persistence:** SQLite database stored at `/data/prajavaani.db` inside the `praja_data` Docker volume, automatically seeded with 8 trilingual demo complaints (`PV1001`–`PV1008`) on first start.

---

## Demo Credentials

| Portal | How to Sign In |
|---|---|
| **Citizen** (`/login`) | Any 10-digit mobile number + OTP **`123456`** (voice-guided or typed) |
| **Officer** (`/officer`) | Email **`officer@ap.gov.in`** (or `mp@ap.gov.in`) + Password **`password123`** |

---

## Local Development (Without Docker)

Requires **Node.js 22+** (uses Node's built-in `node:sqlite`, so no native C++ build tools are required; verified on Node 24).

```bash
npm install
npm run dev
```

- Frontend (Vite dev server): `http://localhost:5173` (proxies `/api` to `http://localhost:3000`)
- Backend (Express API): `http://localhost:3000`

### Production Build & Start Locally

```bash
npm run build
npm start
```

### Tests & Linting

```bash
npm test   # Runs Vitest unit + SQLite API integration suite
npm run lint
```

**Measured Test Accuracy:** On the bundled unit test benchmark of **56 trilingual & code-mixed utterances** across 8 civic categories (`tests/classifier.test.ts`), the rule-based classifier achieved **100% (56/56)** accuracy. *(Measured on our curated test suite, not a claim of production field accuracy.)*

---

## Architecture & Project Structure

```
├─ Dockerfile                  # Multi-stage Node 24 Alpine image (zero native addons)
├─ docker-compose.yml          # Exposes 3000:3000 with persistent praja_data volume
├─ .env.example                # Optional placeholders only (app starts without .env)
├─ server/
│   ├─ index.ts                # Express server, static /dist serving, rate limiter
│   ├─ db.ts                   # Built-in node:sqlite schema, migrations, 8-row seed
│   ├─ routes/
│   │   ├─ classify.ts         # POST /api/classify
│   │   └─ complaints.ts       # Auth, complaints CRUD, dedupe, status history
│   ├─ nlp/
│   │   ├─ lexicon.ts          # Trilingual + transliterated keyword tables & routing map
│   │   ├─ classifier.ts       # Weighted scoring + disambiguation rules
│   │   ├─ severity.ts         # Explainable 1–5 priority scoring with reasons[]
│   │   ├─ dedupe.ts           # Char-trigram Jaccard + location token overlap
│   │   ├─ intent.ts           # te/hi/en yes, no, status, repeat, problem, place
│   │   └─ numbers.ts          # Spoken ID ("P V ten twenty four") & phone parser
│   └─ providers/              # LocalProvider (default) + optional GeminiProvider
├─ src/
│   ├─ voice/
│   │   ├─ VoiceEngine.ts      # Web Speech STT/TTS, echo guard, chime fallback
│   │   ├─ speechCorrection.ts # Indian town & name phonetic correction
│   │   ├─ useDialog.ts        # Guided complaint conversation FSM + offline drafts
│   │   └─ prompts.ts          # Spoken prompts in te / hi / en
│   ├─ pages/                  # Welcome, Login (Citizen & Officer), Talk, Track, Admin
│   ├─ components/             # MicButton, Transcript, ComplaintCard, LanguagePicker
│   └─ utils/                  # i18n strings and API client
└─ tests/                      # Vitest classifier, NLP, speech correction, and API tests
```

---

## Environment Variables (All Optional)

See [.env.example](.env.example). **Do not create a `.env` file unless you want to override defaults or enable optional Gemini classification:**

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Express server port |
| `DB_PATH` | `./data/prajavaani.db` (`/data/prajavaani.db` in Docker) | SQLite database file path |
| `GEMINI_API_KEY` | *(empty)* | Optional Gemini API key. When unset, `/api/health` reports `{"ok":true,"ai":"local","gemini":"key not set"}` and the app runs 100% locally. |

---

## API Contract

| Method | Path | Body / Query | Response |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ ok, ai: "local" \| "gemini", gemini: "key not set" \| "ready" }` |
| `POST` | `/api/auth/login` | `{ phone, otp, name?, area?, language }` | `{ ok, user }` (demo OTP: `123456`) |
| `POST` | `/api/auth/officer` | `{ email, password }` | `{ ok, user }` |
| `POST` | `/api/classify` | `{ text, language }` | `{ category, confidence, severityPreview, matchedTerms, department }` |
| `POST` | `/api/complaints` | `{ phone?, citizenName?, language, transcript, location }` | `{ id, category, department, duplicateOf?, reportCount, severity, status }` |
| `GET` | `/api/complaints` | `?phone=&status=` | `{ complaints: [...] }` |
| `GET` | `/api/complaints/:id` | — | `{ complaint, history }` |
| `GET` | `/api/status/:idOrPhone` | — | `{ mode, complaint, history, complaints? }` |
| `PATCH` | `/api/complaints/:id/status` | `{ status, note? }` | `{ complaint, history }` |
| `POST` | `/api/duplicates` | `{ transcript, location, category? }` | `{ match? }` |

---

## Known Limitations

- **Web Speech API Browser Support**: Browser `SpeechRecognition` works best in Chrome (desktop and Android) and requires internet access. In Firefox, mic-denied, or offline environments, PrajaVaani automatically switches to the guided keyboard fallback. If a device lacks a regional TTS voice (such as Telugu), PrajaVaani plays a chime and displays large on-screen prompt text.
- **Simulated Department Routing**: Category-to-department mapping (`Roads & Buildings`, `Water Supply`, `DISCOM`, etc.) is a static prototype lookup and does not integrate with live government portals.
- **Regional Accent & Dialect Recognition**: Browser STT can mishear rural accents or regional proper nouns; PrajaVaani applies multi-alternative selection (`maxAlternatives = 5`) and Indian town/name phonetic normalization (`speechCorrection.ts`) plus inline editing at every step.
