import { useState, useCallback } from "react";
import { AppState } from "../types";
import { Language } from "../utils/translations";

export function useSettings(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>,
  isMutating: boolean,
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>
) {
  const handleUpdateLanguage = useCallback(async (newLang: Language) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: newLang }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState((prev) => prev ? { ...prev, preferredLanguage: data.preferredLanguage } : prev);
      }
    } catch (err) {
      console.error("Failed to update language:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleUpdateSettings = useCallback(async (settings: {
    homeAddress?: string;
    patientName?: string;
    identityAnchorMsg?: string;
    patientPhotoBase64?: string | null;
    identityAnchorVoiceBase64?: string | null;
  }) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to update general settings:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleUpdateReminderVoice = useCallback(async (id: string, voiceBase64: string | null) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/reminders/${id}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voiceBase64 }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to update reminder voice:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleUpdateContactVoice = useCallback(async (id: string, voiceBase64: string | null) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/contacts/${id}/voice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voiceBase64 }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to update contact voice:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  return {
    handleUpdateLanguage,
    handleUpdateSettings,
    handleUpdateReminderVoice,
    handleUpdateContactVoice,
  };
}
