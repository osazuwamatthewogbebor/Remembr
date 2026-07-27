# Plan: Mistral TTS Fallback + Recurring Reminders

## Part A: Mistral TTS Fallback

### Problem
When Gemini TTS quota is exceeded, the current implementation returns `{ audio: "" }` and the client skips audio entirely. A better UX is to try Mistral Voxtral TTS as a fallback for English text, and only show a subtle "audio unavailable" indicator if Mistral also fails.

### Current State
- `server.ts:885-894`: Quota-exceeded catch block returns `{ audio: "" }` with HTTP 200
- `src/utils/audio.ts:55-59`: Client checks `data.audio === ""` and returns `null` (no Web Speech fallback)
- No Mistral client is configured in the server
- `@mistralai/mistralai` npm package is ESM-only and has had security issues (compromised v2.2.2-v2.2.4)

### Changes

#### A1. Add Mistral REST API helper to `server.ts`
- Do NOT install `@mistralai/mistralai` SDK (ESM-only, security concerns)
- Instead, call Mistral's TTS API directly via `fetch()`:
  - Endpoint: `POST https://api.mistral.ai/v1/audio/speech`
  - Model: `voxtral-mini-tts-2603`
  - Headers: `Authorization: Bearer ${process.env.MISTRAL_API_KEY}`, `Content-Type: application/json`
  - Body: `{ model: "voxtral-mini-tts-2603", input: text, response_format: "mp3" }`
  - Timeout: 10 seconds (AbortController)
  - Returns base64 audio string on success, `null` on failure

#### A2. Add `MISTRAL_API_KEY` env var check
- If `process.env.MISTRAL_API_KEY` is not set, skip Mistral fallback entirely
- Log a warn on server startup: `"Mistral API key not configured, TTS fallback unavailable"`

#### A3. Update quota-exceeded catch block in `server.ts` (lines 885-894)
- When Gemini quota is exceeded:
  1. If `lang === "english"` (or no lang specified) AND `MISTRAL_API_KEY` is set: try Mistral fallback
     - If Mistral succeeds: return `{ audio: mistralBase64 }` with HTTP 200
     - If Mistral fails or times out: return `{ audio: "", fallbackUnavailable: true }` with HTTP 200
  2. If `lang !== "english"` (local language): return `{ audio: "", fallbackUnavailable: true }` with HTTP 200
     - Do NOT attempt Mistral for local languages (Voxtral only supports English among the 9 languages, and doesn't support Nigerian Pidgin, Hausa, Igbo, or Yoruba)

#### A4. Update client-side `playTtsText` in `src/utils/audio.ts` (lines 55-59)
- After `data.audio === ""` check, check `data.fallbackUnavailable`
- If `fallbackUnavailable` is true:
  - Log a quiet info message: `"TTS unavailable (quota exceeded), audio skipped"`
  - Call `onPlayingStateChange(false)` if provided
  - Return `null` immediately
- This replaces the current behavior of returning `null` for all empty audio responses

#### A5. Add `quotaExceeded` flag to TTS response for UX awareness
- Response shape when quota is exceeded and Mistral fallback is attempted:
  - `{ audio: string; quotaExceeded?: boolean }` when Mistral succeeds
  - `{ audio: ""; fallbackUnavailable: true }` when both fail
- Client can use `quotaExceeded` to show a subtle indicator (e.g., a small icon next to the audio button)

### Validation
1. Verify Mistral fallback works for English TTS when Gemini quota is exceeded
2. Verify local-language TTS returns empty audio (not Mistral) when Gemini quota is exceeded
3. Verify both Mistral and Gemini failing returns `{ audio: "", fallbackUnavailable: true }`
4. Verify the TTS cache still works for non-quota-exceeded requests
5. Verify Mistral is NOT called when `MISTRAL_API_KEY` is not set

---

## Part B: Recurring Reminders

### Problem
Reminders currently show up every day regardless of whether they've been acknowledged. There's no way to set a reminder as "once" so it disappears after triggering, or to set specific recurrence patterns (daily, weekly on specific days).

### Current State
- `Reminder` type (`src/types.ts:3-11`) has: `id`, `title`, `time`, `icon`, `acknowledged`, `acknowledgedAt`, `voiceBase64`
- No `frequency` or `recurrence` field exists
- Reminders are stored in `AppState.reminders` and persisted via `saveUserState`
- The `handleAcknowledge` function marks a reminder as `acknowledged: true` with `acknowledgedAt` timestamp
- There's no logic to remove or hide "once" reminders after acknowledgment

### Changes

#### B1. Add `frequency` field to `Reminder` type (`src/types.ts`)
```typescript
export interface Reminder {
  id: string;
  title: string;
  time: string;
  icon: ReminderIcon;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  voiceBase64?: string;
  frequency: ReminderFrequency; // NEW
}

export type ReminderFrequency = "once" | "daily" | "weekly" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
```

#### B2. Add `frequency` to `getDefaultOnboardedState` (`server/db.ts`)
- New reminders default to `frequency: "daily"` (backward compatible with existing reminders)
- Existing reminders without a `frequency` field should be treated as `"daily"` (migration in `loadUserState`)

#### B3. Add frequency UI to reminder creation/editing (`src/components/CaregiverDashboard.tsx`)
- In the "Add Reminder" form, add a frequency selector dropdown
- Options: "Once", "Daily", "Weekly (Mon-Fri)", "Weekly (Mon-Sun)", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"
- Default selection: "Daily"

#### B4. Add frequency-based reminder filtering (`server/db.ts` or `server.ts`)
- Add a function `filterRemindersByFrequency(reminders: Reminder[]): Reminder[]` that:
  - For `"once"` reminders: returns them only if `acknowledged === false`
  - For `"daily"` reminders: returns them always (current behavior)
  - For `"weekly"` reminders: returns them only on weekdays (Mon-Fri)
  - For `"mon"` through `"sun"` reminders: returns them only on the matching day
  - Uses `new Date().getDay()` to determine the current day (0=Sun, 1=Mon, ..., 6=Sat)
- This function is called when loading state for the patient app, so filtered reminders are never shown to the patient

#### B5. Handle "once" reminders after acknowledgment
- When a "once" reminder is acknowledged (`handleAcknowledge`), it stays in the list but is filtered out by `filterRemindersByFrequency`
- Alternative: remove "once" reminders entirely from the list after acknowledgment (cleaner UX)
- Recommendation: remove "once" reminders after acknowledgment to keep the list clean

#### B6. Add `frequency` to the TTS nudge prompt
- When a nudge is triggered for a reminder, include the frequency in the prompt context
- Example: "This is your daily medication reminder" vs "This is your one-time reminder"

#### B7. Migration for existing reminders
- In `loadUserState`, check if existing reminders have a `frequency` field
- If missing, default to `"daily"` (preserves current behavior for existing users)

### Validation
1. Verify "once" reminders disappear after acknowledgment
2. Verify "daily" reminders show every day (current behavior preserved)
3. Verify "weekly" reminders only show on weekdays
4. Verify day-specific reminders (mon, tue, etc.) only show on their respective days
5. Verify existing reminders without a `frequency` field default to "daily"
6. Verify the frequency selector UI works correctly in the caregiver dashboard
