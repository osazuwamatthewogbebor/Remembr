import { useState, useEffect, useCallback } from "react";
import { AppState } from "../types";

export function useDemoMode() {
  const [skippedToDemo, setSkippedToDemo] = useState(() => {
    return localStorage.getItem("remembr_skipped_to_demo") === "true";
  });

  useEffect(() => {
    const handleCustomAuthChange = (e: CustomEvent) => {
      if (e.detail?.key === "remembr_skipped_to_demo") {
        setSkippedToDemo(e.detail.value === "true");
      }
    };

    window.addEventListener("remembr-auth-change", handleCustomAuthChange as EventListener);
    return () => window.removeEventListener("remembr-auth-change", handleCustomAuthChange as EventListener);
  }, []);

  useEffect(() => {
    if (skippedToDemo) {
      localStorage.setItem("remembr_skipped_to_demo", "true");
    } else {
      localStorage.removeItem("remembr_skipped_to_demo");
    }
  }, [skippedToDemo]);

  const getDemoState = useCallback((): AppState => ({
    patientName: "Mama Ngozi",
    reminders: [
      { id: "rem-1", title: "Take your morning tablets", time: "08:00 AM", icon: "pill", acknowledged: false, acknowledgedAt: null, frequency: "daily" },
      { id: "rem-2", title: "Drink a glass of water", time: "11:30 AM", icon: "water", acknowledged: false, acknowledgedAt: null, frequency: "daily" },
      { id: "rem-3", title: "Chidi is visiting", time: "04:00 PM", icon: "person", acknowledged: false, acknowledgedAt: null, frequency: "weekly" },
    ],
    contacts: [
      { id: "con-1", name: "Chidi", relationship: "Your Son", bgColor: "bg-amber-100 text-amber-800 border-amber-200", voiceIntro: "This is your son, Chidi. He visits you every weekend and loves your jollof rice." },
      { id: "con-2", name: "Amaka", relationship: "Your Daughter", bgColor: "bg-teal-100 text-teal-800 border-teal-200", voiceIntro: "This is your daughter, Amaka. She lives in Lekki and calls you every evening." },
      { id: "con-3", name: "Blessing", relationship: "Close Friend", bgColor: "bg-rose-100 text-rose-800 border-rose-200", voiceIntro: "This is your close friend, Blessing. You have been friends since high school in Enugu." },
    ],
    homeAddress: "No. 12, Jane-Obioha Street, off Adeniran Ogunsanya, Surulere, Lagos, Nigeria",
    homeCoordinates: { lat: 6.4952, lng: 3.3512 },
    activeNudge: null,
    preferredLanguage: "english",
    activeAlert: null,
    sosLogs: [],
    voiceJournals: [],
    patientPhotoBase64: null,
    identityAnchorMsg: "You are Mama Ngozi. You are safe. Your son Chidi is on the way.",
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  }), []);

  return { skippedToDemo, setSkippedToDemo, getDemoState };
}