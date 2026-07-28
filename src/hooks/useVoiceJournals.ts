import { useState, useCallback } from "react";
import { AppState } from "../types";

export function useVoiceJournals(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>,
  isMutating: boolean,
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>
) {
  const handleSaveVoiceJournal = useCallback(async (audioBase64: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/voice-journals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64 }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to upload voice journal.");
      }
    } catch (err: any) {
      console.error("Failed to upload voice journal:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  return { handleSaveVoiceJournal };
}
