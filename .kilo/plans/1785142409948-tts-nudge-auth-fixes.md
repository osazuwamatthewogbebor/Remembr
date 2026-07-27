# Fix Plan: TTS Caching, Nudge Flow, and App Reload

## Issue 1: TTS Caching

**Problem:** Every TTS request hits the Gemini API even for the same text+lang combination, causing delays.

**Fix:** Add an in-memory LRU cache on the server (`server.ts`) keyed by `text + lang`. Cache entries should be valid for 1 hour. When a TTS request comes in, check the cache first; if hit, return the cached audio; if miss, call Gemini and store the result.

**Files to modify:**
- `server.ts` — add a `ttsCache` Map/Object near the top of the file, check it in the `/api/tts` route before calling Gemini, store results after generation

**Key details:**
- Cache key: `text + "|" + lang`
- Cache TTL: 1 hour (3600000ms)
- Use a simple Map with timestamp tracking (no external deps needed)
- Also cache the translation result for the same text+lang combo (the `getTranslation` function already has `translationCache` — extend the pattern)

## Issue 2: Nudge Flow — Add Dismiss Option

**Problem:** The takeover modal only has a "Done" button that marks the reminder as acknowledged. Users who haven't completed the task yet are forced to either complete it or lose the reminder.

**Fix:** Add a "Dismiss" (or "Later") button to the `TakeoverModal` that closes the modal without marking the reminder as acknowledged. The reminder will still be pending and will re-trigger at the next check interval (check that this is implemented and keeps on till the task is marked as done).

**Files to modify:**
- `src/components/TakeoverModal.tsx` — add a secondary "Dismiss" button below the "Done" button
- `src/App.tsx` — add a `handleDismissTakeover` function that clears `currentTakeover` without calling the acknowledge API

**Design decisions:**
- "Dismiss" button should be styled as a ghost/outline button (not a prominent green button)
- Dismiss should NOT call the acknowledge API — the reminder stays pending
- After dismiss, the takeover modal closes and the user returns to the patient home view
- The reminder will re-trigger at the next 60-second check interval if still pending

## Issue 3: App Reloads to Onboarding After Done/Signout

**Problem:** After clicking "Done" on a takeover modal (or signing out in caregiver portal), the app reloads to the onboarding steps instead of staying on the current view.

**Root cause investigation needed:**
- The `handleAcknowledge` function in `App.tsx` calls `/api/reminders/${id}/acknowledge`, updates `appState`, and clears `currentTakeover`. This should NOT cause a reload to onboarding.
- The `handleLogout` function clears `authSession` and `skippedToDemo`, which correctly shows the landing/onboarding screen. This is expected behavior for signout.
- The `fetchState` polling (every 3 seconds) might be overwriting `appState` with stale data after an acknowledge, causing a re-render that briefly shows the loading state.

**Fix plan:**
1. Verify that `handleAcknowledge` doesn't inadvertently clear auth state — it doesn't based on current code
2. The real issue might be that after acknowledging, the `fetchState` polling returns the updated state where the reminder is acknowledged, and the `currentTakeover` is already cleared — this should be fine
3. If the issue persists, add a guard in `fetchState` to not overwrite `appState` if the component is unmounting
4. For signout: this is expected behavior — user is correctly returned to onboarding

**Files to modify:**
- `src/App.tsx` — add cleanup for the polling interval when the component unmounts (already done via `useEffect` return cleanup), verify no state reset on acknowledge

## Validation Steps

1. **TTS Cache:** Generate TTS for the same reminder text twice; the second call should be instant (no Gemini API call). Check server logs for "Gemini TTS API error" — should not appear for cached requests.
2. **Nudge Dismiss:** Trigger a takeover modal, click "Dismiss" — modal closes, reminder stays pending, re-triggers at next interval. Click "Done" — reminder is marked acknowledged.
3. **App Reload:** After dismissing a takeover, verify the app stays on the patient home view. After signing out, verify the app goes to onboarding (expected).
