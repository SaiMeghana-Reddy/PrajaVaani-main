# PrajaVaani — Submission Deck Text & 3-Minute Demo Script

## Part A: 3-Minute Demo Video Script

- **0:00 — Problem (phone screen)**: "Civic grievance portals today force citizens to type in English across multi-page forms. PrajaVaani lets any citizen report a problem just by speaking in Telugu, Hindi, or English."
- **0:15 — Speak complaint (Telugu code-mixed)**: Open `http://localhost:3000`, tap the giant mic button. Speak: *"బెంజ్ సర్కిల్ మెయిన్ రోడ్డు మీద పెద్ద గుంతలు ఉన్నాయి."*
- **0:50 — Live transcript, classification & spoken confirmation**: Show live interim transcript, category chip (`Roads`), spoken location capture, and spoken read-back confirmation. Say *"అవును"* (`avunu`).
- **1:20 — Complaint ID read aloud**: Show generated ID (e.g., `PV1009`) and department routing (`Roads & Buildings / Municipal Engineering`, simulated).
- **1:35 — Duplicate detection demo**: Report the same pothole on Benz Circle again -> show `"neighbours already reported this. I have added your voice to complaint PV1009"` and priority boost.
- **2:00 — Voice status check**: Switch to Track -> tap **Check Status by Voice** -> say `"PV1009"` -> app speaks `"Complaint PV1009 is Submitted"` and displays the timeline.
- **2:20 — Admin update & voice re-check**: Open `/admin`, change `PV1009` status to `In Progress` with a note -> return to Track -> ask by voice again -> app speaks `"Complaint PV1009 is In Progress"`.
- **2:40 — Graceful fallback & zero-key architecture**: Show mic-denied / unsupported-browser text fallback and point out the `"Smart AI: key not set (using built-in classifier)"` badge + `/api/health` returning `ai: "local"`. Close with: *"Every voice heard, zero keys required, ready for the last mile."*

---

## Part B: Pitch Deck Text (Plain Text)

### Slide 1: Problem & Solution
- **Problem**: Existing civic grievance portals require typing, multi-field web forms, accounts/OTPs, and English literacy—excluding rural, elderly, and regional-language citizens.
- **Solution**: PrajaVaani is a voice-first civic grievance prototype in **Telugu, Hindi, and English** (with code-mixing tolerance). Citizens tap once, speak their problem and location, confirm by voice, receive a spoken tracking ID in under two minutes, and check status by voice.

### Slide 2: Who It Is For
- Rural and small-town citizens, senior citizens, low-literacy users, and regional-language speakers across India who are comfortable speaking on a smartphone or assisted by a local volunteer, rather than filling out web forms.

### Slide 3: Technical Architecture & Dependencies (Zero Paid APIs)
- **Voice**: Browser Web Speech API (`SpeechRecognition` for `te-IN`/`hi-IN`/`en-IN`, `speechSynthesis` for read-back, plus automatic chime + large-text fallback if a device lacks a regional TTS voice).
- **NLP (100% Local, No LLM Required)**: Weighted trilingual + transliterated keyword classifier, rule-based explainable severity scoring (1–5), char-trigram + location token duplicate detection, multilingual yes/no/status intent parser, and spoken ID parser.
- **Storage**: Built-in SQLite (`node:sqlite`) persisted on a Docker volume, served alongside the React/Vite app from a single Node + Express container on port `3000`.
- **Resilience to Speech / LLM Cost Changes**:
  - *If browser speech engines stop or become limited*: swap the `VoiceEngine` adapter to self-hosted open-source STT/TTS (Whisper, Vosk, or AI4Bharat IndicWhisper) with zero UI or FSM changes; full keyboard fallback is already built in.
  - *If LLM API costs rise*: the default build already runs with zero LLM calls and zero API keys (`GEMINI_API_KEY` is strictly optional).

### Slide 4: Launch & Rollout Plan
1. Pilot in one gram panchayat or municipal ward office.
2. Train local volunteers, ASHA workers, and ward secretaries as assisted-voice facilitators.
3. Place QR codes and shareable links at panchayat notice boards and community WhatsApp groups.
4. Phase 2: connect the same backend API to a toll-free IVR line and WhatsApp voice-note intake.
5. Generate weekly resolution reports for ward officers.

### Slide 5: Honest Limitations
- Web Speech API STT requires Chrome/Edge/Android WebView and internet access (Firefox and offline devices use the built-in text fallback).
- Speech recognition accuracy varies on heavy rural dialects and noisy backgrounds (mitigated by confidence checks, edit/re-record prompts, and code-mixed transliteration lexicons).
- Department routing in this prototype is a simulated static mapping; real deployment requires integration with municipal/state grievance APIs and officer follow-through.
