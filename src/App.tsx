import React, { useState, useEffect, useMemo, useRef } from "react";
import PhoneFrame from "./components/PhoneFrame";
import PatientHome from "./components/PatientHome";
import PeopleScreen from "./components/PeopleScreen";
import WhereAmIScreen from "./components/WhereAmIScreen";
import WhoAmIScreen from "./components/WhoAmIScreen";
import CaregiverDashboard from "./components/CaregiverDashboard";
import TakeoverModal from "./components/TakeoverModal";
import AuthOnboarding from "./components/AuthOnboarding";
import { AppState, Reminder, ReminderIcon, ReminderFrequency } from "./types";
import { Heart, User, Sparkles, BookOpen, ChevronRight, Activity, ArrowRight, Home, Users, MapPin, Lock, ShieldAlert, Check, X, Clock } from "lucide-react";
import { Language, adjustTimeByHours } from "./utils/translations";

export default function App() {
  const [authSession, setAuthSession] = useState<{ user: { id: string; email: string }; token: string } | null>(() => {
    const saved = localStorage.getItem("remembr_session");
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch (err) {
      console.warn("Failed to parse stored session, clearing invalid session data:", err);
      localStorage.removeItem("remembr_session");
      return null;
    }
  });
  const [skippedToDemo, setSkippedToDemo] = useState(() => {
    return localStorage.getItem("remembr_skipped_to_demo") === "true";
  });

  const [appState, setAppState] = useState<AppState | null>(null);
  const [activeView, setActiveView] = useState<"patient" | "caregiver" | "landing" > (() => {
    return localStorage.getItem("remembr_is_loved_one_device") === "true" ? "patient" : "landing";
  });
  const [patientTab, setPatientTab] = useState<"home" | "people" | "where" | "who">("home");
  const [currentTakeover, setCurrentTakeover] = useState<Reminder | null>(null);
  const [rideNotification, setRideNotification] = useState<{ id: string; status: string; provider: string; destination: string; message?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Authentication fetch interceptor
  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const headers = {
      ...(options.headers || {}),
    } as Record<string, string>;

    if (authSession) {
      headers["Authorization"] = `Bearer ${authSession.token}`;
      headers["x-user-id"] = authSession.user.id;
      const pairingOwner = localStorage.getItem("remembr_shared_state_key");
      if (pairingOwner) {
        headers["x-pairing-owner"] = pairingOwner;
      }
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  const handleLogout = () => {
    setAuthSession(null);
    setSkippedToDemo(false);
    localStorage.removeItem("remembr_session");
    localStorage.removeItem("remembr_skipped_to_demo");
    setAppState(null);
    setActiveView("landing");
  };

  // Geolocation-based timezone shift detection
  const [hourShift, setHourShift] = useState<number>(0);
  const [locationName, setLocationName] = useState<string>("");

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const lagosLongitude = 3.3792;
          const diff = longitude - lagosLongitude;
          const calculatedShift = Math.round(diff / 15);
          setHourShift(calculatedShift);
          setLocationName(`Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
          console.log(`Detected geolocation: Lat ${latitude}, Lng ${longitude}. Hour shift relative to Lagos: ${calculatedShift}`);
        },
        (err) => {
          console.warn("Geolocation access failed or denied, using default timezone:", err);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  const adjustedReminders = useMemo(() => {
    if (!appState?.reminders) return [];
    if (hourShift === 0) return appState.reminders;
    return appState.reminders.map(r => ({
      ...r,
      time: adjustTimeByHours(r.time, hourShift)
    }));
  }, [appState?.reminders, hourShift]);

  // Passcode Security States
  const [passcode, setPasscode] = useState<string>("");
  const [passcodeVerificationOpen, setPasscodeVerificationOpen] = useState(false);
  const [enteredPasscode, setEnteredPasscode] = useState("");
  const [passcodeError, setPasscodeError] = useState(false);

  const getStoredPasscode = () => {
    if (typeof window === "undefined") return "";
    return (localStorage.getItem("remembr_passcode") || "").trim();
  };

  const syncStoredPasscode = () => {
    setPasscode(getStoredPasscode());
  };

  useEffect(() => {
    syncStoredPasscode();
  }, []);

  useEffect(() => {
    if (passcodeVerificationOpen) {
      syncStoredPasscode();
    }
  }, [passcodeVerificationOpen]);

  const activePasscode = (passcode || getStoredPasscode()).trim();

  // Update passcode & persist to localStorage
  const handlePasscodeChange = (newPasscode: string) => {
    const normalized = newPasscode.replace(/\D/g, "").trim();
    setPasscode(normalized);
    if (typeof window !== "undefined") {
      localStorage.setItem("remembr_passcode", normalized);
    }
  };

  const openPasscodeVerification = () => {
    setEnteredPasscode("");
    setPasscodeError(false);
    syncStoredPasscode();
    setPasscodeVerificationOpen(true);
  };

  const handlePinPress = (digit: string) => {
    const normalizedDigit = digit.replace(/\D/g, "");
    if (!normalizedDigit) return;

    const nextVal = (enteredPasscode + normalizedDigit).replace(/\D/g, "");
    setEnteredPasscode(nextVal);

    const currentPasscode = getStoredPasscode();
    if (!currentPasscode) {
      setPasscodeError(true);
      return;
    }

    if (nextVal === currentPasscode) {
      setPasscodeVerificationOpen(false);
      setPasscodeError(false);
      setActiveView("caregiver");
      setEnteredPasscode("");
      return;
    }

    if (nextVal.length >= currentPasscode.length) {
      setPasscodeError(true);
      setTimeout(() => {
        setEnteredPasscode("");
        setPasscodeError(false);
      }, 800);
    }
  };

  const handleBackspace = () => {
    setEnteredPasscode((prev) => prev.slice(0, -1));
    setPasscodeError(false);
  };

  // Keyboard support for passcode entry
  useEffect(() => {
    if (!passcodeVerificationOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        handlePinPress(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        setPasscodeVerificationOpen(false);
        setEnteredPasscode("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [passcodeVerificationOpen, enteredPasscode, passcode]);

  // Fetch state on mount & when session changes
  useEffect(() => {
    if (!authSession && !skippedToDemo) {
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    fetchState();
    
    // Setup state polling every 3 seconds to keep views perfectly synchronized live
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [authSession, skippedToDemo]);

  // 30-Second demo timer
  useEffect(() => {
    const timer = setTimeout(() => {
      if (appState) {
        // Find the "Drink a glass of water" reminder
        const waterReminder = appState.reminders.find(
          (r) => r.id === "rem-2" || r.title.toLowerCase().includes("water")
        );
        // If it's not yet completed and patient is viewing, trigger popup
        if (waterReminder && !waterReminder.acknowledged) {
          setCurrentTakeover(waterReminder);
        }
      }
    }, 30000); // exactly 30 seconds

    return () => clearTimeout(timer);
  }, [appState === null]); // Run once appState is first loaded

  // Trigger warnings at 10, 5, and 0 minutes before scheduled reminders to assist the patient
  const [triggeredAlerts, setTriggeredAlerts] = useState<Record<string, number[]>>({});

  useEffect(() => {
    if (!adjustedReminders || adjustedReminders.length === 0) return;

    const checkSchedules = () => {
      const now = new Date();
      const currentHours = now.getHours();
      const currentMinutes = now.getMinutes();
      const currentTotal = currentHours * 60 + currentMinutes;

      const parseTimeToMinutes = (timeStr: string) => {
        const cleaned = timeStr.trim().toUpperCase();
        const isPM = cleaned.endsWith("PM");
        const isAM = cleaned.endsWith("AM");
        
        let timeOnly = cleaned.replace(/AM|PM/g, "").trim();
        const parts = timeOnly.split(":");
        if (parts.length < 2) return 0;
        
        let hours = parseInt(parts[0], 10);
        const minutes = parseInt(parts[1], 10);
        
        if (isPM && hours < 12) {
          hours += 12;
        } else if (isAM && hours === 12) {
          hours = 0;
        }
        return hours * 60 + minutes;
      };

      adjustedReminders.forEach((reminder) => {
        if (reminder.acknowledged) return;

        const reminderTotal = parseTimeToMinutes(reminder.time);
        const diff = reminderTotal - currentTotal;

        // Trigger warning popup at 10 mins, 5 mins, and 0 mins before
        if (diff === 10 || diff === 5 || diff === 0) {
          const alreadyTriggered = triggeredAlerts[reminder.id] || [];
          if (!alreadyTriggered.includes(diff)) {
            setTriggeredAlerts((prev) => ({
              ...prev,
              [reminder.id]: [...(prev[reminder.id] || []), diff],
            }));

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
  }, [appState?.reminders, triggeredAlerts]);

  // Watch server-pushed active nudges
  useEffect(() => {
    if (appState?.activeNudge) {
      setCurrentTakeover(appState.activeNudge);
    } else if (currentTakeover && currentTakeover.id.startsWith("nudge-")) {
      setCurrentTakeover(null);
    }
  }, [appState?.activeNudge?.id, appState?.activeNudge]);

  const getDemoState = (): AppState => ({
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
    identityAnchorMsg: "You are Mama Ngozi. You are safe. Your son Chidi is on his way.",
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  });

  const fetchState = async () => {
    try {
      const response = await fetchWithAuth("/api/state");
      if (response.ok) {
        const data = await response.json();
        if (isMounted.current && !isMutating) {
          setAppState(data);

          // Check for ride status changes
          if (data.rideRequests && appState) {
            const prevRequests = appState.rideRequests || [];
            const newRequests = data.rideRequests;
            newRequests.forEach((newReq: any) => {
              const prevReq = prevRequests.find((r: any) => r.id === newReq.id);
              if (prevReq && prevReq.status !== newReq.status) {
                setRideNotification({
                  id: newReq.id,
                  status: newReq.status,
                  provider: newReq.provider,
                  destination: newReq.destination,
                  message: newReq.caregiverMessage,
                });
              }
            });
          }
        }
      } else if (skippedToDemo && !authSession) {
        if (isMounted.current && !isMutating) {
          setAppState(getDemoState());
        }
      }
    } catch (err) {
      console.error("Failed to fetch shared state:", err);
      if (skippedToDemo && !authSession && isMounted.current && !isMutating) {
        setAppState(getDemoState());
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  };

  const [isMutating, setIsMutating] = useState(false);

  const handleDismissTakeover = () => {
    setCurrentTakeover(null);
  };

  const handleAcknowledge = async (id: string) => {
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
        setTriggeredAlerts((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      } else if (skippedToDemo && !authSession) {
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
        setTriggeredAlerts((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    } catch (err) {
      console.error("Failed to acknowledge reminder:", err);
      if (skippedToDemo && !authSession) {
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
        setTriggeredAlerts((prev) => {
          const updated = { ...prev };
          delete updated[id];
          return updated;
        });
      }
    } finally {
      setIsMutating(false);
    }
  };

  const handleAddReminder = async (title: string, time: string, icon: ReminderIcon, frequency: ReminderFrequency = "daily") => {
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
  };

  const handleClearAlert = async () => {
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
  };

  const handleTriggerHelp = async (locationStr: string) => {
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
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to trigger SOS help alert:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleSendNudge = async (title: string, icon: ReminderIcon) => {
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
  };

  const handleResetState = async () => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/reset", {
        method: "POST",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data);
        setCurrentTakeover(null);
        setTriggeredAlerts({});
      }
    } catch (err) {
      console.error("Failed to reset state:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleUpdateLanguage = async (newLang: Language) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: newLang }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to update language:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleUpdateSettings = async (settings: {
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
  };

  const handleUpdateReminderVoice = async (id: string, voiceBase64: string | null) => {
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
  };

  const handleUpdateContactVoice = async (id: string, voiceBase64: string | null) => {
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
  };

  const handleAddContact = async (
    name: string,
    relationship: string,
    voiceIntro: string,
    avatarBase64: string | null
  ) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, relationship, voiceIntro, avatarBase64 }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      } else {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to add family contact.");
      }
    } catch (err: any) {
      console.error("Failed to add contact:", err);
      throw err;
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth(`/api/contacts/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to delete contact:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveVoiceJournal = async (audioBase64: string) => {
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
  };

  const handleBookRide = async (provider: "Uber" | "Bolt", destination: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/ride-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, destination }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to post ride request:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleApproveRide = async (id: string, message: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/ride-request/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, approve: true, message }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
        if (data.rideUrl) {
          window.open(data.rideUrl, "_blank");
        }
      }
    } catch (err) {
      console.error("Failed to approve ride request:", err);
    } finally {
      setIsMutating(false);
    }
  };

  const handleRejectRide = async (id: string) => {
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/ride-request/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, approve: false }),
      });
      if (response.ok) {
        const data = await response.json();
        setAppState(data.state);
      }
    } catch (err) {
      console.error("Failed to reject ride request:", err);
    } finally {
      setIsMutating(false);
    }
  };

  if (!authSession && !skippedToDemo) {
    return (
      <PhoneFrame
        activeView="landing"
        onViewChange={() => {}}
        onSwitchToCaregiver={() => {}}
        preferredLanguage="english"
        onLanguageChange={() => {}}
      >
        <AuthOnboarding
          onAuthSuccess={(session) => {
            setAuthSession(session);
            localStorage.setItem("remembr_session", JSON.stringify(session));
            setIsLoading(true);
          }}
          onSkipToDemo={() => {
            setSkippedToDemo(true);
            localStorage.setItem("remembr_skipped_to_demo", "true");
            setIsLoading(true);
          }}
          onLovedOneSetupSuccess={(session) => {
            setAuthSession(session);
            localStorage.setItem("remembr_session", JSON.stringify(session));
            localStorage.setItem("remembr_is_loved_one_device", "true");
            setActiveView("patient");
            setIsLoading(true);
          }}
        />
      </PhoneFrame>
    );
  }

  if (isLoading || !appState) {
    return (
      <div className="min-h-screen w-full bg-stone-950 flex items-center justify-center p-4">
        <div className="text-center space-y-6 max-w-sm">
          {/* Pulsing and glowing ambient logo wrapper */}
          <div className="relative w-28 h-28 mx-auto mb-2">
            {/* Ambient pulsing layers */}
            <div className="absolute inset-0 rounded-4xl bg-amber-500/10 animate-ping opacity-60" style={{ animationDuration: '3s' }} />
            <div className="absolute inset-0 rounded-4xl bg-amber-500/15 animate-pulse scale-110" />
            {/* Primary badge */}
            <div className="absolute inset-2 bg-linear-to-tr from-amber-500 to-amber-600 text-white rounded-3xl flex items-center justify-center shadow-[0_10px_30px_rgba(245,158,11,0.3)] transform rotate-3">
              <Sparkles size={48} className="animate-pulse" />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <h1 className="text-3xl font-display font-extrabold text-stone-100 tracking-tight">
              Remembr
            </h1>
            <p className="text-[10px] text-amber-500 font-extrabold tracking-widest uppercase">
              ELDERS MEMORY COMPANION
            </p>
          </div>

          <div className="w-20 h-1 bg-stone-800 rounded-full mx-auto overflow-hidden relative">
            <div className="absolute top-0 bottom-0 left-0 bg-amber-500 rounded-full w-10 animate-pulse" style={{ animationDuration: '1.5s' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <PhoneFrame
      activeView={activeView}
      onViewChange={setActiveView}
      onSwitchToCaregiver={() => {
        openPasscodeVerification();
      }}
      preferredLanguage={appState.preferredLanguage || "english"}
      onLanguageChange={handleUpdateLanguage}
    >
      {/* Absolute overlay for Patient Takeover reminders */}
      {activeView === "patient" && currentTakeover && (
        <TakeoverModal
          reminder={currentTakeover}
          onDone={handleAcknowledge}
          onDismiss={handleDismissTakeover}
          preferredLanguage={appState.preferredLanguage || "english"}
          patientName={appState.patientName}
        />
      )}

      {/* Ride Status Notification */}
      {activeView === "patient" && rideNotification && (
        <div
          id="ride-status-notification"
          className={`absolute top-4 left-4 right-4 p-4 rounded-2xl shadow-lg z-40 animate-scaleUp ${
            rideNotification.status === "approved"
              ? "bg-emerald-50 border-2 border-emerald-500"
              : rideNotification.status === "rejected"
              ? "bg-stone-100 border-2 border-stone-400"
              : "bg-amber-50 border-2 border-amber-500"
          }`}
        >
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              rideNotification.status === "approved"
                ? "bg-emerald-500 text-white"
                : rideNotification.status === "rejected"
                ? "bg-stone-500 text-white"
                : "bg-amber-500 text-white"
            }`}>
              {rideNotification.status === "approved" ? <Check size={22} /> : 
               rideNotification.status === "rejected" ? <X size={22} /> : 
               <Clock size={22} />}
            </div>
            <div className="flex-1">
              <span className="text-[9px] font-extrabold tracking-wider uppercase bg-white/60 px-2 py-0.5 rounded-md">
                {rideNotification.provider} Ride Update
              </span>
              <h4 className="font-display font-extrabold text-stone-900 text-base mt-1 leading-snug">
                {rideNotification.status === "approved"
                  ? "Your ride is booked!"
                  : rideNotification.status === "rejected"
                  ? "Ride was cancelled"
                  : "Ride request sent"}
              </h4>
              <p className="text-stone-600 text-xs mt-1">
                Destination: {rideNotification.destination}
              </p>
              {rideNotification.message && (
                <p className="text-stone-700 text-xs mt-1 italic">
                  "{rideNotification.message}"
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => setRideNotification(null)}
            className="mt-3 w-full py-2 bg-white/80 hover:bg-white text-stone-700 font-bold text-xs rounded-xl border border-stone-200 transition-all"
          >
            OK
          </button>
        </div>
      )}

      {/* Full-screen PIN entry overlay inside phone frame */}
      {passcodeVerificationOpen && (
        <div className="absolute inset-0 bg-stone-900/95 flex flex-col justify-between p-6 z-50 animate-fadeIn text-white select-none">
          {/* Header */}
          <div className="flex justify-between items-center mt-4">
            <span className="text-xs font-bold text-stone-400 tracking-wider uppercase">Portal Security</span>
            <button
              id="cancel-passcode-btn"
              onClick={() => {
                setPasscodeVerificationOpen(false);
                setEnteredPasscode("");
              }}
              className="text-stone-400 hover:text-white text-sm font-bold bg-stone-800 px-3 py-1.5 rounded-xl transition-all"
            >
              Cancel
            </button>
          </div>

          {/* Secure Display */}
          <div className="text-center my-auto flex flex-col items-center">
            <div className={`w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 ${passcodeError ? "animate-bounce" : ""}`}>
              <ShieldAlert size={28} />
            </div>
            <h3 className="text-lg font-display font-bold tracking-tight">Enter Caregiver Code</h3>
            <p className="text-xs text-stone-400 mt-1 max-w-60 leading-relaxed">
              Please enter your PIN code to access configuration options.
            </p>

            {/* Masked dots */}
            <div className="flex gap-2 justify-center items-center h-10 mt-6">
              {Array.from({ length: activePasscode.length || 4 }).map((_, i) => {
                const filled = i < enteredPasscode.length;
                return (
                  <div
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
                      passcodeError
                        ? "bg-rose-500 border-rose-500 scale-110"
                        : filled
                        ? "bg-emerald-400 border-emerald-400 scale-110"
                        : "border-stone-700 bg-transparent"
                    }`}
                  />
                );
              })}
            </div>

            {passcodeError && (
              <span className="text-xs font-bold text-rose-400 mt-3 animate-pulse">
                Incorrect Passcode
              </span>
            )}
          </div>

          {/* Keypad Grid */}
          <div className="mb-6 space-y-3">
            <div className="grid grid-cols-3 gap-3 max-w-70 mx-auto">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                <button
                  key={num}
                  id={`pin-btn-${num}`}
                  onClick={() => handlePinPress(num)}
                  className="w-16 h-16 rounded-full bg-stone-800 hover:bg-stone-700 active:scale-90 transition-all font-display font-bold text-xl flex items-center justify-center mx-auto shadow-inner"
                  style={{ minHeight: "64px" }}
                >
                  {num}
                </button>
              ))}
              <button
                id="pin-btn-clear"
                onClick={() => setEnteredPasscode("")}
                className="w-16 h-16 rounded-full bg-stone-900 text-stone-500 hover:text-stone-300 font-bold text-xs flex items-center justify-center mx-auto active:scale-95 transition-all"
                style={{ minHeight: "64px" }}
              >
                Clear
              </button>
              <button
                id="pin-btn-0"
                onClick={() => handlePinPress("0")}
                className="w-16 h-16 rounded-full bg-stone-800 hover:bg-stone-700 active:scale-90 transition-all font-display font-bold text-xl flex items-center justify-center mx-auto shadow-inner"
                style={{ minHeight: "64px" }}
              >
                0
              </button>
              <button
                id="pin-btn-backspace"
                onClick={handleBackspace}
                className="w-16 h-16 rounded-full bg-stone-900 text-stone-400 hover:text-white font-bold text-sm flex items-center justify-center mx-auto active:scale-95 transition-all"
                style={{ minHeight: "64px" }}
              >
                ←
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View routing router */}
      {activeView === "landing" && (
        <div id="landing-screen" className="flex-1 flex flex-col justify-between p-6 h-full select-none overflow-y-auto min-h-0">
          <div className="flex justify-end">
            <button
              id="exit-landing-btn"
              onClick={handleLogout}
              className="text-sm font-semibold text-stone-500 hover:text-stone-800 transition-colors"
            >
              Exit
            </button>
          </div>

          {/* Logo Brand area */}
          <div className="my-auto text-center py-8">
            <div className="w-20 h-20 bg-amber-500 text-white rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-md rotate-3">
              <Sparkles size={40} className="animate-pulse" />
            </div>
            <h1 className="text-4xl font-display font-extrabold text-stone-900 tracking-tight">
              Remembr
            </h1>
            <p className="text-lg text-stone-500 mt-2 max-w-70 mx-auto leading-relaxed">
              Dignified connection & simple memory-support for your loved ones.
            </p>
          </div>

          {/* Interactive Role Buttons */}
          <div className="space-y-4">
            <span className="text-xs font-semibold tracking-wider text-stone-400 uppercase text-center block">
              Choose your view
            </span>

            <button
              id="select-patient-view-btn"
              onClick={() => {
                setActiveView("patient");
                setPatientTab("home");
              }}
              className="w-full bg-white hover:bg-amber-50/20 border-2 border-stone-200 hover:border-amber-400 p-5 rounded-3xl flex items-center justify-between text-left shadow-sm transition-all active:scale-[0.98] group"
              style={{ minHeight: "110px" }}
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center shrink-0">
                  <User size={28} />
                </div>
                <div>
                  <h3 className="text-lg font-display font-bold text-stone-900 group-hover:text-amber-800">
                    Loved One View
                  </h3>
                  <p className="text-stone-500 text-sm mt-0.5 max-w-50">
                    Open the simple, high-contrast daily support experience.
                  </p>
                </div>
              </div>
              <ArrowRight className="text-stone-400 group-hover:text-amber-600 transition-colors shrink-0" size={24} />
            </button>

            <button
              id="select-caregiver-view-btn"
              onClick={() => {
                openPasscodeVerification();
              }}
              className="w-full bg-white hover:bg-amber-50/20 border-2 border-stone-200 hover:border-amber-400 p-5 rounded-3xl flex items-center justify-between text-left shadow-sm transition-all active:scale-[0.98] group"
              style={{ minHeight: "110px" }}
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center shrink-0">
                  <Heart size={28} />
                </div>
                <div>
                  <h3 className="text-lg font-display font-bold text-stone-900 group-hover:text-emerald-800">
                    Caregiver View
                  </h3>
                  <p className="text-stone-500 text-sm mt-0.5 max-w-50">
                    Open the management view and unlock caregiver controls.
                  </p>
                </div>
              </div>
              <ArrowRight className="text-stone-400 group-hover:text-amber-600 transition-colors shrink-0" size={24} />
            </button>
          </div>

          <div className="h-6" />
        </div>
      )}

      {activeView === "patient" && (
        <div className="flex-1 flex flex-col h-full overflow-hidden relative">
          {/* Subview container */}
          <div className="flex-1 min-h-0 relative overflow-hidden">
            {patientTab === "home" && (
              <PatientHome
                patientName={appState.patientName}
                reminders={adjustedReminders}
                onSelectReminder={setCurrentTakeover}
                activeTab={patientTab}
                onTabChange={setPatientTab}
                preferredLanguage={appState.preferredLanguage || "english"}
                onTriggerHelp={handleTriggerHelp}
                onSaveVoiceJournal={handleSaveVoiceJournal}
              />
            )}

            {patientTab === "people" && (
              <PeopleScreen
                contacts={appState.contacts}
                activeTab={patientTab}
                onTabChange={setPatientTab}
                preferredLanguage={appState.preferredLanguage || "english"}
              />
            )}

            {patientTab === "where" && (
              <WhereAmIScreen
                homeAddress={appState.homeAddress}
                activeTab={patientTab}
                onTabChange={setPatientTab}
                preferredLanguage={appState.preferredLanguage || "english"}
                onBookRide={handleBookRide}
                rideRequests={appState.rideRequests || []}
                onTriggerHelp={handleTriggerHelp}
              />
            )}

            {patientTab === "who" && (
              <WhoAmIScreen
                patientName={appState.patientName}
                patientPhotoBase64={appState.patientPhotoBase64}
                identityAnchorMsg={appState.identityAnchorMsg}
                identityAnchorVoiceBase64={appState.identityAnchorVoiceBase64}
                homeAddress={appState.homeAddress}
                preferredLanguage={appState.preferredLanguage || "english"}
              />
            )}
          </div>

          {/* Shared bottom navigation bar that sits perfectly at the bottom */}
          <div
            id="patient-bottom-nav"
            className="h-20 bg-white border-t border-stone-200 flex items-center justify-around px-4 z-30 shrink-0"
          >
            <button
              id="nav-home-btn"
              onClick={() => setPatientTab("home")}
              className={`flex flex-col items-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
                patientTab === "home" ? "text-amber-700 font-bold" : "text-stone-400 hover:text-stone-600"
              }`}
              style={{ minHeight: "56px" }}
            >
              <Home size={22} className={patientTab === "home" ? "stroke-[2.5]" : "stroke-2"} />
              <span className="text-[11px]">Home</span>
            </button>

            <button
              id="nav-people-btn"
              onClick={() => setPatientTab("people")}
              className={`flex flex-col items-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
                patientTab === "people" ? "text-amber-700 font-bold" : "text-stone-400 hover:text-stone-600"
              }`}
              style={{ minHeight: "56px" }}
            >
              <Users size={22} className={patientTab === "people" ? "stroke-[2.5]" : "stroke-2"} />
              <span className="text-[11px]">Family</span>
            </button>

            <button
              id="nav-where-btn"
              onClick={() => setPatientTab("where")}
              className={`flex flex-col items-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
                patientTab === "where" ? "text-amber-700 font-bold" : "text-stone-400 hover:text-stone-600"
              }`}
              style={{ minHeight: "56px" }}
            >
              <MapPin size={22} className={patientTab === "where" ? "stroke-[2.5]" : "stroke-2"} />
              <span className="text-[11px]">Safety</span>
            </button>

            <button
              id="nav-who-btn"
              onClick={() => setPatientTab("who")}
              className={`flex flex-col items-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
                patientTab === "who" ? "text-amber-700 font-bold" : "text-stone-400 hover:text-stone-600"
              }`}
              style={{ minHeight: "56px" }}
            >
              <Heart size={22} className={patientTab === "who" ? "stroke-[2.5] fill-amber-700/10 text-amber-700" : "stroke-2"} />
              <span className="text-[11px]">Who Am I</span>
            </button>
          </div>
        </div>
      )}

      {activeView === "caregiver" && (
        <div className="flex-1 flex flex-col h-full">
          <CaregiverDashboard
            patientName={appState.patientName}
            reminders={appState.reminders}
            contacts={appState.contacts}
            sosLogs={appState.sosLogs || []}
            voiceJournals={appState.voiceJournals || []}
            preferredLanguage={appState.preferredLanguage || "english"}
            activeAlert={appState.activeAlert}
            rideRequests={appState.rideRequests || []}
            onAddReminder={handleAddReminder}
            onSendNudge={handleSendNudge}
            onResetState={handleResetState}
            passcode={passcode}
            onPasscodeChange={handlePasscodeChange}
            onUpdateReminderVoice={handleUpdateReminderVoice}
            onUpdateContactVoice={handleUpdateContactVoice}
            onAddContact={handleAddContact}
            onDeleteContact={handleDeleteContact}
            onLanguageChange={handleUpdateLanguage}
            onClearAlert={handleClearAlert}
            onLogout={handleLogout}
            onApproveRide={handleApproveRide}
            onRejectRide={handleRejectRide}
            homeAddress={appState.homeAddress || ""}
            identityAnchorMsg={appState.identityAnchorMsg || ""}
            patientPhotoBase64={appState.patientPhotoBase64}
            identityAnchorVoiceBase64={appState.identityAnchorVoiceBase64}
            onUpdateSettings={handleUpdateSettings}
          />
        </div>
      )}
    </PhoneFrame>
  );
}
