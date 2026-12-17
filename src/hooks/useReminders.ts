import { useState, useEffect, useRef, useCallback } from "react";
import { AppState } from "../types";
import { Reminder, ReminderIcon, ReminderFrequency } from "../types";
import { parseTimeToMinutes } from "../utils/time";

export function useReminders(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  appState: AppState | null,
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>,
  skippedToDemo: boolean,
  setCurrentTakeover: React.Dispatch<React.SetStateAction<Reminder | null>>,
  getDemoState: () => AppState,
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>
) {
  const [triggeredAlertsState, setTriggeredAlertsState] = useState<Record<string, number[]>>({});
  const triggeredAlertsRef = useRef(triggeredAlertsState);
  triggeredAlertsRef.current = triggeredAlertsState;
  const appStateRef = useRef(appState);
  appStateRef.current = appState;

  const handleUpdateReminder = useCallback(async (id: string, updates: { title?: string; time?: string; icon?: string; frequency?: string }) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/reminders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to update reminder");
      }
    } catch (err: any) {
      console.error("Failed to update reminder:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleDeleteReminder = useCallback(async (id: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/reminders/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to delete reminder");
      }
    } catch (err: any) {
      console.error("Failed to delete reminder:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleAcknowledge = useCallback(async (id: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/reminders/${id}/acknowledge`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acknowledgedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
        setCurrentTakeover(null);
        setTriggeredAlertsState((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      } else if (skippedToDemo) {
        setAppState((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            reminders: prev.reminders.map((r) =>
              r.id === id ? { ...r, acknowledged: true, acknowledgedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) } : r
            ),
          };
        });
        setCurrentTakeover(null);
        setTriggeredAlertsState((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    } catch (err) {
      console.error("Failed to acknowledge reminder:", err);
      if (skippedToDemo) {
        setAppState((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            reminders: prev.reminders.map((r) =>
              r.id === id ? { ...r, acknowledged: true, acknowledgedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) } : r
            ),
          };
        });
        setCurrentTakeover(null);
        setTriggeredAlertsState((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, skippedToDemo, setCurrentTakeover, setIsMutating]);

  const handleAddReminder = useCallback(async (title: string, time: string, icon: ReminderIcon, frequency: ReminderFrequency = "daily") => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, time, icon, frequency }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to add reminder");
      }
    } catch (err: any) {
      console.error("Failed to add reminder:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleClearAlert = useCallback(async () => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/alert/clear", {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to clear active alert:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleTriggerHelp = useCallback(async (locationStr: string) => {
    console.log("[useReminders] handleTriggerHelp", locationStr);
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `🚨 Emergency SOS! ${appState?.patientName || "Mama Ngozi"} clicked 'Get Help'!`,
          location: locationStr,
        }),
      });
      if (response.ok) {
        const data = await response.json();
        console.log("[useReminders] alert success", data);
        setAppState(data.state);
      } else {
        console.warn("[useReminders] alert failed", response.status);
      }
    } catch (err) {
      console.error("[useReminders] alert error:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, appState, setIsMutating]);

  const handleSendNudge = useCallback(async (title: string, icon: ReminderIcon) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/nudge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, icon }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to send nudge:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleResetState = useCallback(async () => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/reset", {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data);
        setCurrentTakeover(null);
        setTriggeredAlertsState({});
      }
    } catch (err) {
      console.error("Failed to reset state:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setCurrentTakeover, setIsMutating]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const currentAppState = appStateRef.current;
      if (currentAppState) {
        const waterReminder = currentAppState.reminders.find(
          (r) => r.id === "rem-2" || r.title.toLowerCase().includes("water")
        );
        if (waterReminder && !waterReminder.acknowledged) {
          setCurrentTakeover(waterReminder);
        }
      }
    }, 30000);

    return () => clearTimeout(timer);
  }, [setCurrentTakeover]);

  useEffect(() => {
    if (!appState?.reminders || appState.reminders.length === 0) return;

    const checkSchedules = () => {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentTotal = currentHours * 60 + currentMinutes;

      appState.reminders.forEach((reminder) => {
        if (reminder.acknowledged) return;

        const reminderTotal = parseTimeToMinutes(reminder.time);
        const diff = reminderTotal - currentTotal;

        if (diff === 10 || diff === 5 || diff === 0) {
          const alreadyTriggered = triggeredAlertsRef.current[reminder.id] || [];
          if (!alreadyTriggered.includes(diff)) {
            setTriggeredAlertsState((prev) => {
              const updated = { ...prev };
              updated[reminder.id] = [...(updated[reminder.id] || []), diff];
              return updated;
            });

            const warningPrefix = diff > 0 
              ? `[Upcoming in ${diff} Mins] `
              : "";
            
            const customAlertReminder = {
              ...reminder,
              title: `${warningPrefix}${reminder.title}`,
            };

            setCurrentTakeover(customAlertReminder);
          }
        }
      });
    };

    checkSchedules();
    const interval = setInterval(checkSchedules, 10000);
    return () => clearInterval(interval);
  }, [appState?.reminders, setCurrentTakeover]);

  useEffect(() => {
    if (appState?.activeNudge) {
      setCurrentTakeover(appState.activeNudge);
    } else if (appState?.activeNudge?.id && appState.activeNudge.id.startsWith("nudge-")) {
      setCurrentTakeover(null);
    }
  }, [appState?.activeNudge?.id, appState?.activeNudge, setCurrentTakeover]);

  return {
    handleAcknowledge,
    handleAddReminder,
    handleUpdateReminder,
    handleDeleteReminder,
    handleClearAlert,
    handleTriggerHelp,
    handleSendNudge,
    handleResetState,
  };
}
