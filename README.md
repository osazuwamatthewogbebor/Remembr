# Remembr

**Dignified independence & peace of mind for seniors and their family caregivers.**

---

## Why We Built This

As our loved ones age, simple daily routines—like keeping track of medications, staying on schedule, or finding their way home—can become overwhelming. Standard smartphones are often cluttered with tiny text, complex menus, and passwords, creating unnecessary frustration for older adults.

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
- **Schedule Management** — Remotely add, edit, and schedule routines, medications, and notes
- **Voice Personalization** — Record custom audio guidance in the family's preferred language
- **Instant SOS Alerts** — Receive immediate notifications if your loved one needs help
- **Safe Ride Approvals** — Approve or manage automated transport requests (Uber/Bolt)
- **Simple Device Pairing** — Link a new tablet instantly using a generated 6-digit code
- **Caregiver Resource Hub** — Practical guides on communication, routine planning, and caregiver self-care

---

## How It Works

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  React + TypeScript + Tailwind CSS                           │
│  - Patient Home Screen                                       │
│  - Caregiver Dashboard                                       │
│  - Auth / Onboarding                                         │
└───────────────────────┬─────────────────────────────────────┘
                        │ HTTPS / JSON
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                    Backend                                   │
│  Express.js + TypeScript                                     │
│  - REST API                                                  │
│  - Supabase Auth & Database                                  │
│  - Gemini AI / Mistral AI (TTS & translation)                │
│  - TTS Audio Generation                                      │
│  - State Management                                          │
└─────────────────────────────────────────────────────────────┘
```

### Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, Lucide Icons |
| Backend | Express.js, TypeScript, ESM |
| Database | Supabase (PostgreSQL + Auth) |
| AI / Voice | Google Gemini, Mistral AI, Web Speech API fallback |
| Deployment | Render |
| Build | Vite, esbuild |

### Key Flows
1. **Auth & Onboarding** — Caregiver signs up → creates patient profile → gets 6-digit pairing code
2. **Device Pairing** — Patient tablet enters pairing code → links to caregiver profile
3. **Daily Use** — Patient interacts with reminders, location, SOS via simple UI
4. **Caregiver Monitoring** — Real-time sync via 3-second polling to `/api/state`
5. **Emergency** — SOS triggers alert + ride booking + caregiver notification

### Device Pairing
The patient's tablet is paired using a **6-digit code** displayed in the caregiver's portal. The patient never needs to remember a password or PIN — the caregiver simply enters the code once on the patient's device, and the link is established. The tablet stays in "loved one mode" automatically.

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn
- Supabase project with `profiles`, `states` tables
- Gemini API key and/or Mistral API key

### Installation

```bash
# Install dependencies
npm install

# Start development server (frontend + backend)
npm run dev

# Build for production
npm run build
```

### Environment Variables

Create a `.env` file in the root:

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key

# AI / TTS
GEMINI_API_KEY=your-gemini-key
MISTRAL_API_KEY=your-mistral-key

# Frontend (Vite)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=https://your-backend-domain.com
```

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
2. Set environment variables (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `MISTRAL_API_KEY`)
3. Port: `3000`
4. Build command: `npm install && npm run build`
5. Start command: `npm start`

---

## Screenshots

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
- Patient-facing home screen with 4-tab navigation
- Caregiver dashboard with full state management
- Multi-language voice support (English, Hausa, Igbo, Yoruba, Pidgin)
- TTS with Gemini primary, Mistral fallback, English-only graceful degradation
- Passcode-protected caregiver portal
- SOS emergency alert + ride booking integration
- Device pairing with 6-digit code
- Supabase auth with live cloud credentials
- Real-time state sync via polling
- Voice journal recording for caregivers
- Location-aware features with geolocation API
- Caregiver tips: communication, self-care, routine, coping

### Roadmap
- Native iOS / Android app for personalization and native features
- Widgets for reminders on home screen
- Offline-first mode with background sync
- Push notifications for SOS alerts
- Apple Health / Google Fit integration for medication adherence
- Voice biometrics for patient identification
- Smart watch companion for caregivers
- Push notifications for caregiver alerts
- Offline mode with local-first sync
- Apple Watch / Wear OS companion app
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
