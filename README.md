# Remembr

**Dignified independence & peace of mind for seniors and their family caregivers.**

---

## Why We Built This

As our loved ones age, simple daily routines; like keeping track of medications, staying on schedule, or finding their way home, can become overwhelming. Standard smartphones are often cluttered with tiny text, complex menus, and passwords, creating unnecessary frustration for older adults.

At the same time, family caregivers face a constant balancing act. They worry about an aging parent's safety, location, and daily well-being while managing their own busy lives. They need a simple, respectful way to stay connected and provide support without taking away their loved one's independence.

Remembr bridges this gap with a two-part system: a simplified, high-contrast mobile-first interface designed specifically for seniors, paired with a real-time management dashboard for family caregivers. It speaks in the user's native language, provides gentle audio reminders, tracks safe navigation, and provides instant emergency support when needed.

---

## The Problem We Solve

| Pain Point | How Remembr Fixes It |
|---|---|
| Tech frustration & forgotten passwords | Zero passwords or PINs — simple 6-digit code pairs devices seamlessly |
| Navigation hesitation or getting lost | Spoken location lookup + clear, step-by-step guidance back home |
| Difficulty recognizing contacts or numbers | Photo-based contact grid with personal voice messages from family |
| Missed medications & daily routines | Timely spoken audio reminders recorded by family members |
| Caregiver anxiety & distance monitoring | Live dashboard with location updates, activity logs, and instant SOS alerts |
| Language & accessibility barriers | Voice support in English, Hausa, Igbo, Yoruba, and Pidgin |
| Unexpected emergencies | One-tap SOS alert to caregiver + option to request a safe ride home |

---

## What It Does

### For the Senior (Loved-One Portal)

A clean, stress-free interface with large buttons, high-contrast visuals, and simple voice guidance:

- **"Where Am I?"** — Speaks current location and nearby landmarks clearly
- **"Show Me Home"** — Provides simple, easy-to-follow spoken directions home
- **"Family & Contacts"** — Tap any family photo to hear a familiar recorded introduction (e.g., *"This is your son, Chidi"*)
- **"My Day"** — Spoken schedule reminders for medications, appointments, and daily tasks
- **"Emergency Assistance"** — One-tap SOS button to instantly alert caregivers and coordinate a safe ride home
- **Zero-Friction Access** — No accounts, passwords, or PINs required on the senior's device

### For the Family Caregiver

A comprehensive web dashboard giving you full visibility and control:

- **Active Monitoring** — View real-time location, active schedule, and system alerts
- **Schedule Management** — Remotely add, edit, and schedule routines, medications, and notes (once, daily, weekly, or specific days)
- **Voice Personalization** — Record custom audio guidance in the family's preferred language
- **Voice Cache Management** — Clear cached TTS audio from the caregiver portal settings so new recordings always use updated voice settings
- **Instant SOS & ReAct Emergency Analysis** — Receive immediate notifications with AI-generated response plans, escalation steps, and Nigerian emergency protocol context
- **Safe Ride Approvals** — Approve or manage automated transport requests (Uber/Bolt)
- **Simple Device Pairing** — Link a new tablet instantly using a generated 6-digit code
- **AI Daily Wisdom & Caregiver Resource Hub** — RAG-powered daily encouragement plus practical guides on communication, routine planning, and caregiver self-care
- **Account Recovery** — Built-in caregiver forgot-password and password-reset flow

---

## How It Works

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                             │
│  React + TypeScript + Tailwind CSS (Modular Hooks & Views)  │
│  - Loved-One Portal (Home, People, Where Am I, Who Am I)    │
│  - Caregiver Dashboard (Schedule, Family, SOS, Tips, Admin) │
│  - Onboarding, Auth & Password Reset Flow                   │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS / JSON
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Express.js)                     │
│  Modular REST API (server/routes/*)                         │
│  - Supabase Auth, PostgreSQL & pgvector RAG Store           │
│  - Gemini 2.5 Flash (Translation, Wisdom, ReAct SOS)       │
│  - Gemini 3.8 TTS + Mistral English Fallback & Cache        │
│  - Gemini Embedding 2 (768-dim RAG Retrieval)               │
└─────────────────────────────────────────────────────────────┘
```

### Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, Motion |
| Backend | Express.js, TypeScript, ESM (Render & Vercel serverless compatible) |
| Database & RAG | Supabase (PostgreSQL + Auth + `pgvector` similarity search) |
| AI / Voice | Google Gemini (`gemini-2.5-flash`, `gemini-3.8-flash-tts`, `gemini-embedding-2`), Mistral AI fallback, Web Speech API fallback |
| Deployment | Render, Vercel, Docker |
| Build | Vite, esbuild, tsx |

### Key Flows
1. **Auth & Onboarding** — Caregiver signs up (or resets password) → sets guard PIN & patient profile → gets 6-digit pairing code
2. **Device Pairing** — Patient tablet enters pairing code → links to caregiver profile
3. **Daily Use** — Patient interacts with reminders, voice journals, location, and SOS via simple UI
4. **Caregiver Monitoring** — Real-time sync via 3-second polling to `/api/state`
5. **Emergency & ReAct SOS** — SOS triggers alert + RAG-grounded ReAct assessment (`/api/sos/analyze`) + ride booking + caregiver notification

### Device Pairing
The patient's tablet is paired using a **6-digit code** displayed in the caregiver's portal. The patient never needs to remember a password or PIN — the caregiver simply enters the code once on the patient's device, and the link is established. The tablet stays in "loved one mode" automatically.

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn
- Supabase project with `supabase/migrations/001_init.sql` (`profiles`, `states`) and `server/rag/migration.sql` (`pgvector` `rag_chunks`) applied
- Gemini API key and/or Mistral API key

### Installation

```bash
# Install dependencies
npm install

# Start development server (frontend + backend)
npm run dev

# (Optional) Ingest RAG knowledge base into Supabase
npx tsx server/rag/ingest.ts

# Type-check & build for production
npm run lint
npm run build
```

### Environment Variables

Create a `.env` file in the root (see `.env.example` for all options):

```env
# Server
PORT=5000
NODE_ENV=development
VITE_APP_URL=http://localhost:5173

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# AI / TTS
GEMINI_API_KEY=your-gemini-key
GEMINI_AI_MODEL=gemini-2.5-flash
GEMINI_TTS_MODEL=gemini-3.8-flash-tts
EMBEDDING_MODEL=gemini-embedding-2
MISTRAL_API_KEY=your-mistral-key
MISTRAL_MODEL=voxtral-mini-tts-2603
```

### Voice Cache Management

To clear cached TTS audio (e.g. after changing voice settings or if audio sounds wrong):

```bash
# Clear server-side TTS cache
POST /api/tts/clear-cache
```

Or click **"Refresh Voice Audio Cache"** in the caregiver portal's Identity Settings section. This clears both server and client caches — no profile data is lost.

### Production Build

```bash
# Build frontend + backend
npm run build

# Start production server
npm start
```

---

## Deployment

### Render
1. Connect your GitHub repo
2. Set environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_APP_URL`, `GEMINI_API_KEY`, `GEMINI_AI_MODEL`, `GEMINI_TTS_MODEL`, `EMBEDDING_MODEL`, `MISTRAL_API_KEY`, `MISTRAL_MODEL`)
3. Port: `5000` (or set `PORT` as needed)
4. Build command: `npm install && npm run build`
5. Start command: `npm start`

### Vercel / Docker
- **Vercel:** Configured via `vercel.json` and `api/index.ts` (`serverless-http` wrapper)
- **Docker:** Multi-stage `Dockerfile` included (exposes port `3000`)

---

## Screenshots

### Loved-One Portal — Home Screen
<p align="center">
  <img src="assets/loved-one-portalA.png" alt="Loved one portal home">
</p>

*The patient's home screen uses large buttons, high contrast, and voice guidance for easy interaction.*
### Loved-One Portal — Task Flow
<p align="center">
  <img src="assets/loved-one-portalB.png" alt="Loved one portal task flow">
</p>

*Reminders appear as simple, spoken prompts. The patient can acknowledge tasks with one tap.*
### Loved-One Portal — Family Contacts
<p align="center">
  <img src="assets/loved-one-portal-family.png" alt="Loved one portal family contacts">
</p>

*Tap any face to hear a caregiver-recorded introduction: "This is your son, Chidi."*
### Loved-One Portal — Where Am I?
<p align="center">
  <img src="assets/loved-one-portal-location.png" alt="Loved one portal location">
</p>

*The "Where Am I?" screen speaks the current location and nearby landmarks in the patient's preferred language.*
### Loved-One Portal — Who Am I?
<p align="center">
  <img src="assets/loved-one-portal-who-am-i.png" alt="Loved one portal identity">
</p>

*The identity anchor card reinforces who the patient is and who their family is, reducing confusion and anxiety.*

### Caregiver Portal — Family Overview
<p align="center">
  <img src="assets/care-giver-portal-family.png" alt="Caregiver portal family overview">
</p>

*The caregiver dashboard shows the patient's profile, daily reminders, and quick access to SOS alerts and ride requests.*
### Caregiver Portal — Schedule & Reminders
<p align="center">
  <img src="assets/care-giver-portal-schedule.png" alt="Caregiver portal schedule">
</p>

*Reminders are displayed as a clear timeline. Caregivers can add medications, appointments, and voice notes.*
### Caregiver Portal — SOS & Emergency
<p align="center">
  <img src="assets/care-giver-portal-sos.png" alt="Caregiver portal SOS">
</p>

*Live SOS alerts appear instantly. Caregivers can approve ride requests and see the patient's last known location.*
---

## Caregiver Tips

The caregiver dashboard includes practical guidance for caring for someone with dementia:

### Communication
- **Avoid "Do you remember?"** — Instead, say: "Look, here is your grandson Chidi."
- **Use simple sentences** — One idea at a time. Speak slowly and clearly.
- **Maintain eye contact** — It grounds them in the present moment.
- **Validate, don't correct** — If they say something inaccurate, gently redirect rather than argue.

### Self-Care
- **You cannot pour from an empty cup.** Take breaks, even 5-minute ones.
- **Ask for help** — Family, friends, or professional respite care.
- **Sleep matters** — Prioritize rest; caregiver burnout is real.
- **Keep a journal** — Write down what works, what doesn't, and small wins.

### Routine
- **Consistency reduces anxiety.** Keep meals, baths, and bedtime at the same time.
- **Use visual cues** — Place labels on drawers, use picture clocks, keep routines visible.
- **Prepare transitions** — Give advance warning before changing activities.

### Coping
- **Pick your battles.** Not everything needs to be perfect.
- **Focus on safety and comfort** — These are more important than accuracy.
- **Celebrate small moments** — A smile, a shared laugh, a calm moment — these are victories.
- **Join a support group** — You are not alone.

---

## Contributing

We welcome contributions from developers, designers, caregivers, and anyone who cares about dignified technology for people with dementia.

### How to Contribute
1. Fork the repo
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Make your changes and test locally: `npm run dev`
4. Commit: `git commit -m "Add: your feature"`
5. Push: `git push origin feature/your-feature`
6. Open a Pull Request

### Code of Conduct
- Be respectful and inclusive
- Focus on accessibility and simplicity
- Test with real users whenever possible
- Keep the patient experience dignified and calm

---

## Scope of Work

### Completed
- Patient-facing home screen with simplified navigation & daily voice diary
- Caregiver dashboard with full state management & modular UI components
- Multi-language voice & translation support (English, Hausa, Igbo, Yoruba, Pidgin) powered by `gemini-2.5-flash`
- Cached TTS with `gemini-3.8-flash-tts` primary, Mistral English fallback, and Web Speech API fallback
- RAG-backed daily caregiver wisdom & ReAct SOS emergency analysis via Supabase `pgvector` and `gemini-embedding-2`
- Passcode-protected caregiver portal + forgot/reset password recovery flow
- SOS emergency alert + ride booking approval workflow
- Device pairing with 6-digit code & demo sandbox mode
- Supabase Auth & PostgreSQL persistence with real-time polling sync
- Voice journal recording for patients and voice note recording for caregivers
- Location-aware features with geolocation API
- Caregiver tips: communication, self-care, routine, coping

### Roadmap
- Native iOS / Android app for personalization and native features
- Widgets for reminders on home screen
- Offline-first mode with background sync
- Push notifications for caregiver SOS alerts
- Apple Health / Google Fit integration for medication adherence
- Voice biometrics for patient identification
- Apple Watch / Wear OS companion app for caregivers
- Advanced analytics dashboard
- Medication adherence tracking with photos
- Multi-patient support for care facilities

---

## Live Link

- **Render:** https://remembr.onrender.com
- **Caregiver Portal:** Access via login at the link above

---

## Author

Built with empathy by **Osazuwa Matthew Ogbebor**.

*"Technology should serve humanity. For people with dementia, it should restore dignity, independence, and connection."*

---

## License

MIT
