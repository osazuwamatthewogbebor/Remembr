# Codebase Refactoring Plan: SRP, SOLID, DRY, YAGNI

## Summary

The codebase has several files that violate Single Responsibility Principle, mix concerns, and duplicate logic. This plan breaks them into focused modules.

## Current State

| File | Lines | Primary Issues |
|------|-------|---------------|
| `src/App.tsx` | 1223 | Monolithic: auth, state, routing, all CRUD handlers, polling, timers, passcode, geolocation |
| `server.ts` | 1045 | Monolithic: TTS, translation, all API routes, data seeding, caching |
| `src/components/CaregiverDashboard.tsx` | 2061 | Giant component: reminders CRUD, contacts CRUD, voice recording, settings, ride mgmt, SOS logs, journals |
| `src/components/AuthOnboarding.tsx` | 857 | All 6 onboarding steps in one component |
| `server/db.ts` | 394 | Mixed: Supabase auth, local JSON fallback, default state generation |
| `src/utils/translations.ts` | 228 | Duplicated translation data also in `server.ts` OFFLINE_TRANSLATIONS |

## Refactoring Phases

### Phase 1: Extract App.tsx into focused hooks and components

**Goal:** Reduce App.tsx from 1223 lines to ~200 lines of view orchestration only.

1. **`src/hooks/useAuth.ts`** — Auth session state, login/logout, session persistence to localStorage
2. **`src/hooks/useDemoMode.ts`** — Demo mode state (`skippedToDemo`), demo state fallback (`getDemoState`), fetch with demo fallback
3. **`src/hooks/useAppState.ts`** — `appState`, `setAppState`, `fetchState`, polling interval, `isMutating` state
4. **`src/hooks/useReminders.ts`** — All reminder CRUD handlers (`handleAcknowledge`, `handleAddReminder`, `handleTriggerHelp`, `handleSendNudge`, `handleResetState`, warning alerts logic, 30-sec demo timer, nudge watching)
5. **`src/hooks/useContacts.ts`** — Contact CRUD handlers (`handleAddContact`, `handleDeleteContact`)
6. **`src/hooks/useVoiceJournals.ts`** — Voice journal handler (`handleSaveVoiceJournal`)
7. **`src/hooks/useRideRequests.ts`** — Ride request handlers (`handleBookRide`, `handleApproveRide`, `handleRejectRide`)
8. **`src/hooks/useSettings.ts`** — Settings handlers (`handleUpdateSettings`, `handleUpdateLanguage`, `handleUpdateReminderVoice`, `handleUpdateContactVoice`, `handleUpdateSettings`)
9. **`src/hooks/usePasscode.ts`** — Passcode state, verification, PIN entry logic
10. **`src/hooks/useGeolocation.ts`** — Geolocation, timezone shift detection
11. **`src/hooks/useTakeover.ts`** — `currentTakeover`, `rideNotification`, `handleDismissTakeover`

App.tsx becomes: import all hooks, compose them, render the appropriate view based on `activeView` + `patientTab`.

### Phase 2: Extract server.ts into focused modules

**Goal:** Reduce server.ts from 1045 lines to ~150 lines of route registration only.

1. **`server/tts.ts`** — `tryMistralTTS()`, TTS cache, `/api/tts` route handler, Gemini TTS call
2. **`server/translation.ts`** — `OFFLINE_TRANSLATIONS`, `translateText()`, `getTranslation()`, `getTranslatedState()`, `filterRemindersByFrequency()`
3. **`server/state.ts`** — `getDefaultState()`, `getDefaultOnboardedState()`, `loadState()`, `saveState()`, `getRequestState()`, `saveRequestState()`, `getPatientNameForUser()`
4. **`server/routes/auth.ts`** — `/api/auth/signup`, `/api/auth/signin`
5. **`server/routes/state.ts`** — `/api/state`, `/api/state/onboard`, `/api/state/reset`, `/api/state/settings`, `/api/state/language`, `/api/state/identity`, `/api/state/alert`, `/api/state/alert/clear`, `/api/state/ride-request`, `/api/state/ride-request/approve`
6. **`server/routes/reminders.ts`** — `/api/reminders`, `/api/reminders/:id/acknowledge`
7. **`server/routes/contacts.ts`** — `/api/contacts`, `/api/contacts/:id` (DELETE), `/api/contacts/:id/voice`
8. **`server/routes/voice-journals.ts`** — `/api/voice-journals`
9. **`server/routes/nudge.ts`** — `/api/nudge`, `/api/nudge/clear`
10. **`server/routes/device.ts`** — `/api/device/code`, `/api/device/setup`
11. **`server/routes/wisdom.ts`** — `/api/caregiver/wisdom`
12. **`server/index.ts`** — Express app setup, middleware, route mounting, Vite dev server, server start

### Phase 3: Extract CaregiverDashboard into sub-components

**Goal:** Reduce CaregiverDashboard.tsx from 2061 lines to ~150 lines of orchestration.

1. **`src/components/caregiver/ReminderManager.tsx`** — Reminder list, add/edit/delete reminders, voice recording per reminder
2. **`src/components/caregiver/ContactManager.tsx`** — Contact list, add/edit/delete contacts, voice recording per contact
3. **`src/components/caregiver/IdentitySettings.tsx`** — Patient name, identity anchor message, patient photo, identity anchor voice
4. **`src/components/caregiver/LanguageSettings.tsx`** — Preferred language selector
5. **`src/components/caregiver/RideManagement.tsx`** — Ride requests list, approve/reject
6. **`src/components/caregiver/SOSLogs.tsx`** — SOS alert logs
7. **`src/components/caregiver/VoiceJournalList.tsx`** — Voice journal entries
8. **`src/components/caregiver/CaregiverDashboard.tsx`** — Thin orchestrator that renders the above sub-components

### Phase 4: Extract AuthOnboarding into step components

**Goal:** Reduce AuthOnboarding.tsx from 857 lines to ~100 lines of step navigation.

1. **`src/components/auth/SplashStep.tsx`** — Step 0
2. **`src/components/auth/VoiceNudgeStep.tsx`** — Step 1
3. **`src/components/auth/FamilyStep.tsx`** — Step 2
4. **`src/components/auth/SafetyStep.tsx`** — Step 3
5. **`src/components/auth/AccessModeStep.tsx`** — Step 4
6. **`src/components/auth/AuthFormStep.tsx`** — Step 5
7. **`src/components/auth/DeviceSetupStep.tsx`** — Step 6
8. **`src/components/auth/AuthOnboarding.tsx`** — Thin step navigator

### Phase 5: Eliminate DRY violations

1. **Remove duplicate translations** — `server.ts` `OFFLINE_TRANSLATIONS` should import from `src/utils/translations.ts` instead of duplicating the data
2. **Remove duplicate default state** — `server.ts` `getDefaultState()` should import from `server/db.ts` `getDefaultOnboardedState()` or share a common source
3. **Extract shared time-parsing** — `parseTimeToMinutes()` is duplicated in `App.tsx` and `server.ts`; move to `src/utils/time.ts`
4. **Extract shared TTS prompt builder** — The TTS prompt construction in `server.ts` should be a shared utility

### Phase 6: Add `src/services/` layer

1. **`src/services/api.ts`** — Centralized fetch wrapper with auth, error handling, and demo mode fallback (replaces inline `fetchWithAuth` and `fetchState` in App.tsx)
2. **`src/services/stateService.ts`** — All state-related API calls (acknowledge, add reminder, update settings, etc.)
3. **`src/services/authService.ts`** — All auth-related API calls (signup, signin, device setup)

## Principles Applied

- **SRP**: Each module/component has exactly one reason to change
- **OCP**: New features (e.g., new API routes) are added by adding new files, not modifying existing ones
- **LSP**: TypeScript interfaces ensure substitutability
- **ISP**: Small, focused interfaces/hooks rather than monolithic ones
- **DIP**: High-level modules (App.tsx) depend on abstractions (hooks), not low-level details (API calls)
- **DRY**: Shared utilities for translations, time parsing, TTS prompts
- **YAGNI**: No premature abstractions; extract only when a module exceeds ~200 lines or has a clear distinct responsibility

## Validation

1. Run `npm run lint` (tsc --noEmit) after each phase
2. Run `npm run build` after each phase
3. Verify all existing functionality works by testing:
   - Patient view (reminders, people, where, who am I)
   - Caregiver view (dashboard, settings, contacts)
   - Demo mode (skip to demo, read aloud, done/dismiss)
   - Auth flow (sign up, sign in, device setup)
   - TTS (read aloud, voice journals)
   - Ride requests
   - SOS alerts

## Open Questions

1. Should `server/db.ts` be split further (e.g., separate Supabase client setup from data access)?
2. Should the `src/services/` layer use a dependency injection pattern or simple module exports?
3. Should Phase 5 (DRY elimination) be done before or after the structural refactoring in Phases 1-4?
