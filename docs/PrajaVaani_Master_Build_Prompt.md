# PRAJAVAANI — END-TO-END BUILD PROMPT
*(Paste this whole document into Antigravity as the project brief. Attach the workflow PDF and UI wireframe docx alongside it.)*

You are building **PrajaVaani** ("Voice of the People") — a multilingual AI civic-feedback platform for Andhra Pradesh. Citizens report local development problems (roads, water, health, education, electricity, sanitation) via voice, text, or photo, in English or Telugu. Gemini classifies, translates, deduplicates, and prioritizes every submission so an MP's office sees a ranked, evidence-backed action list instead of a flood of unstructured complaints.

Build a **fully working prototype** — not a mockup. Every screen must be wired to real Firebase data and real Gemini API calls. No dummy buttons, no "coming soon" states, no hardcoded fake responses standing in for AI calls.

---

## 1. TECH STACK (fixed — do not substitute)

| Layer | Choice |
|---|---|
| Frontend | React (Vite), TypeScript, Tailwind CSS |
| Backend | Firebase — Auth, Firestore, Cloud Functions, Storage, Hosting |
| AI | Gemini API — translation, classification, urgency scoring, spam/duplicate detection, embeddings for similarity search, MP-side plain-language explanations |
| Maps | Google Maps Platform (hotspot heatmap) — if no key is available, stub behind a clearly labeled `MapPlaceholder` component that still renders real data as a list |
| Voice | Web Speech API (browser) for voice capture in the prototype; note in code comments where Cloud Speech-to-Text would replace it in production |
| Auth | Firebase Auth — phone OTP for citizens, email/password for MP/staff |

---

## 2. DESIGN SYSTEM

**Direction:** clean, minimal, professional civic product — trustworthy like a government service, not flashy like a consumer app. Generous white space, rounded-xl cards, soft shadows, no gradients-for-decoration. Must read clearly to a non-technical MP's office in under 5 minutes and to low-literacy citizens via icons + color, not just text.

**Palette — Indigo + Amber (civic trust + warmth), extending the indigo already in the wireframes:**

| Token | Hex | Use |
|---|---|---|
| `primary` (Indigo 600) | `#4F46E5` | Brand, primary buttons, active nav, links |
| `primary-dark` (Indigo 700) | `#4338CA` | Hover/pressed states |
| `primary-light` (Indigo 50) | `#EEF2FF` | Selected chips, subtle backgrounds |
| `accent` (Amber 500) | `#F59E0B` | Priority/urgency highlights, "action needed" badges |
| `accent-dark` (Amber 600) | `#D97706` | Amber hover state |
| `success` (Emerald 500) | `#10B981` | Resolved status |
| `warning` (Amber 400) | `#FBBF24` | Pending status |
| `critical` (Rose 500) | `#F43F5E` | Critical priority |
| `neutral-900` | `#111827` | Headings |
| `neutral-500` | `#6B7280` | Body/secondary text |
| `neutral-100` | `#F3F4F6` | Page background |
| `white` | `#FFFFFF` | Cards |

**Type:** Inter or system-ui. Headings semi-bold, tight tracking. Body 15–16px, 1.6 line-height for readability by non-native English/Telugu readers.

**Components:** pill-shaped toggle for role/language switch (matches the wireframe), rounded input fields with left icon (person/phone/mail/lock), full-width primary buttons, badge chips for status/category/priority (colored per token above), slide-over panel (not a new route) for record detail on the MP dashboard, bottom tab bar on citizen mobile views (Home / Submissions / Profile).

---

## 3. SCREENS & FLOW (exact structure from the attached wireframes — keep structure, replace only the black-and-white styling with the palette above)

1. **Splash / Home** — Top bar: logo "PrajaVaani" + tagline "Civic AI · Andhra Pradesh", language pill (EN/TE) top right, "About" link, "Sign In" button. Hero: "PrajaVaani — Every citizen voice shapes Policy", one-line description, two role cards ("Citizen Login" / "MP/Staff Login"). Below: "Accessibility first" section with three channel cards (Voice, Text, Photo). Below: dark "How PrajaVaani Works" 4-step strip (Citizen Submits → AI Processes → Themes Surface → MP Acts).

2. **Role + Auth screen** — Pill toggle "I'm a Citizen" / "I'm an MP/Staff".
   - Citizen: Name (optional) + phone number → "Send OTP" → 6-digit OTP input → "Verify & Continue" (demo OTP shown on screen for hackathon judging, e.g. `123456`).
   - MP/Staff: Email + password, "Sign In" (seed one demo MP account).

3. **Citizen Chatbot (Home tab)** — Full-screen conversational UI. Bot opens with a greeting, asks name → address/location → nature of the problem, accepting voice (mic icon), photo (camera icon), or typed text in the same input bar. Top-right corner: language pill, dashboard-style icon, profile icon. Bottom tab bar: Home / Submissions / Profile.

4. **Submission logic (implement exactly, in a Cloud Function):**
   - Generate an embedding of the new complaint (text, translated to a base language first if needed) and run a similarity search against existing complaints **at the same location**.
   - **Case A — Duplicate of an open complaint:** increment its occurrence count, link this citizen to it, do not create a new record. Bot replies confirming it's already been logged and its current status.
   - **Case B — Matches a complaint already marked resolved:** bot replies with the same resolution message given to the original reporter, and logs this as a repeat-mention (for re-scoring signal) without creating a new active record.
   - **Case C — No match:** create a new complaint record with an initial theme tag, run classification (category, urgency) and a spam/low-quality check before accepting it. Bot confirms successful submission.

5. **My Submissions** — List of the citizen's own complaints as cards: category badge, priority badge, status badge, short message, location, date.

6. **Profile** — Avatar initial, name, verified-citizen badge, phone, email, constituency, Sign out.

7. **MP Dashboard** — Left sidebar: PrajaVaani/MP Console branding, nav (Prioritized List, Hotspot Map, Analytics, AI Recommendations), signed-in MP footer. Top: search bar, notification bell. Stat cards: Total Submissions, Critical, Resolved, Resolution Rate. Tab strip: All / Critical / Pending / In Progress / Resolved, plus Filter/Export actions. Table: Citizen, Message, Category, Priority (score), Location, Status, Date — sortable, searchable.

8. **Record Detail (slide-over panel, not a new page)** — opens from a table row: full complaint text, Gemini-generated plain-language explanation of why it was prioritized (frequency, population impact, urgency, scheme fit, cost feasibility), linked citizen occurrences, status dropdown (Pending → In Progress → Resolved), and on save: writes back to Firestore, notifies citizen(s), triggers re-scoring of any remaining open duplicates of that theme.

9. **Public Transparency Tracker** — read-only page listing all works and their current status, for public trust/accountability (mentioned in the workflow doc — include as a simple public route).

---

## 4. DATA MODEL (Firestore)

```
users/{uid}            { role: 'citizen'|'mp'|'staff', name, phone, email, constituency, language }
complaints/{id}         { citizenIds: [], text, translatedText, category, urgencyScore,
                          priorityScore, status: 'pending'|'in_progress'|'resolved',
                          location: {lat, lng, name}, occurrenceCount, embedding,
                          mediaUrl, createdAt, updatedAt, resolutionText }
themes/{id}             { category, location, complaintIds: [], totalOccurrences }
mp_actions/{id}         { complaintId, mpId, action, note, timestamp }
```

## 5. GEMINI INTEGRATION (implement as Cloud Functions, called from the frontend — never call Gemini directly from the client)

- **translateAndNormalize(text)** — detect language, translate Telugu↔English, return base-language text for processing while preserving original for display.
- **classifyComplaint(text, imageUrl?)** — returns `{category, urgency: low|medium|high|critical, isSpam: boolean}`; if an image is attached, use Gemini multimodal to classify the visual (pothole, garbage, water leak, damaged building, etc.) and factor that into category/urgency.
- **embedAndMatch(text, location)** — generate an embedding, cosine-similarity search against open complaints in the same location, return best match + score for the 3-case logic in Section 3.
- **explainPriority(complaint, contextData)** — generate the MP-facing plain-language explanation shown in the record detail panel.
- **scorePriority(complaint)** — implement as `score = f(frequency, populationImpact, urgency, schemeFit, costFeasibility)`; combine Gemini's qualitative signals with simple weighted arithmetic so the score is explainable, not a black box.

## 6. MULTILINGUAL & ACCESSIBILITY REQUIREMENTS

- Every citizen-facing string exists in English and Telugu; language pill switches instantly, persists per user.
- Voice-first: mic button available on every input; never require typing to complete a submission.
- Icons paired with every label for low-literacy users.
- Status/priority communicated by color + icon + text (not color alone).

## 7. BUILD ORDER (do this in sequence, verify each step runs before moving on)

1. Scaffold React + Tailwind + Firebase project; wire the design tokens above into `tailwind.config`.
2. Firebase Auth: phone-OTP flow for citizens, email/password for MP, with role-based routing.
3. Build all static screens from Section 3 with the palette applied (get the UI right before wiring AI).
4. Firestore schema + security rules (citizens read/write only their own complaints; MP/staff read all, write status/actions).
5. Cloud Functions: translateAndNormalize → classifyComplaint → embedAndMatch → the 3-case submission logic → scorePriority → explainPriority.
6. Wire chatbot UI to the functions above; confirm all three submission cases behave correctly with test data.
7. Build MP dashboard against live Firestore data: stat cards, table, filters, search.
8. Build record detail slide-over with live `explainPriority` output and status-change write-back + re-scoring trigger.
9. Add hotspot map (or list-based `MapPlaceholder` fallback) and public transparency tracker.
10. Seed demo data (~20–25 realistic AP complaints across categories/locations) so the dashboard is populated for a live demo, matching the "Load demo data" affordance in the wireframe.

## 8. HACKATHON JUDGING — MAKE THESE VISIBLE IN THE DEMO

| Criterion | Weight | Where it shows |
|---|---|---|
| Problem-Solution Fit | 20% | Full citizen→MP loop working end to end |
| AI/Technical Execution | 25% | Real Gemini calls for translation, classification, dedup, explanation — not decorative; the dashed re-scoring feedback loop |
| Deployability & Scalability | 25% | Firebase serverless architecture, clear data model, works for one constituency and scales via `constituency` field |
| Inclusivity & Accessibility | 15% | Voice/photo/text intake, EN/TE toggle, icon-first design |
| Impact Potential | 10% | Prioritization score tied to population impact and scheme fit |
| Presentation & Clarity | 5% | Dashboard understandable by a non-technical MP's office in minutes |

---

**Build the complete, working prototype now** — every screen listed, every Cloud Function listed, wired end to end, using the exact color system and layout structure above in place of the black-and-white wireframes. Seed demo data so the MP dashboard is populated on first load.
