import React, { useCallback, useEffect, useRef } from "react";
import PhoneFrame from "./components/PhoneFrame";
import PatientHome from "./components/PatientHome";
import PeopleScreen from "./components/PeopleScreen";
import WhereAmIScreen from "./components/WhereAmIScreen";
import WhoAmIScreen from "./components/WhoAmIScreen";
import CaregiverDashboard from "./components/CaregiverDashboard";
import TakeoverModal from "./components/TakeoverModal";
import AuthOnboarding from "./components/AuthOnboarding";
import { AppState, Reminder } from "./types";
import { Heart, User, Sparkles, ArrowRight, Home, Users, MapPin, ShieldAlert, Check, X, Clock } from "lucide-react";
import { Language, adjustTimeByHours } from "./utils/translations";

import { useAuth } from "./hooks/useAuth";
import { useDemoMode } from "./hooks/useDemoMode";
import { useAppState } from "./hooks/useAppState";
import { useReminders } from "./hooks/useReminders";
import { useContacts } from "./hooks/useContacts";
import { useVoiceJournals } from "./hooks/useVoiceJournals";
import { useRideRequests } from "./hooks/useRideRequests";
import { useSettings } from "./hooks/useSettings";
import { usePasscode } from "./hooks/usePasscode";
import { useGeolocation } from "./hooks/useGeolocation";
import { useTakeover } from "./hooks/useTakeover";
import { getApiUrl } from "./utils/api";

export default function App() {
  const authHook = useAuth();
  const { authSession, setAuthSession, handleLogout } = authHook;
  const { skippedToDemo, setSkippedToDemo, getDemoState } = useDemoMode();

  const [activeView, setActiveView] = React.useState<"patient" | "caregiver" | "landing">(() => {
    return localStorage.getItem("remembr_is_loved_one_device") === "true" ? "patient" : "landing";
  });
  const [patientTab, setPatientTab] = React.useState<"home" | "people" | "where" | "who">("home");

  const fetchWithAuth = useCallback(async (url: string, options: RequestInit = {}) => {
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

    return fetch(getApiUrl(url), {
      ...options,
      headers,
    });
  }, [authSession]);

  const authExpiredHandlerRef = useRef<(() => void) | undefined>(undefined);

  const appStateResult = useAppState(fetchWithAuth, skippedToDemo ? getDemoState : null, !!authSession, authExpiredHandlerRef);
  const { appState, setAppState, isLoading, setIsLoading, isMutating, fetchState } = appStateResult;

  const handleAuthExpired = useCallback(() => {
    console.log("[App] Auth expired - clearing session and redirecting to login");
    localStorage.removeItem("remembr_session");
    localStorage.removeItem("remembr_shared_state_key");
    localStorage.setItem("remembr_auth_expired", "true");
    setAuthSession(null);
    setAppState(null);
    setActiveView("landing");
  }, [setAuthSession, setAppState, setActiveView]);

  // Keep the ref in sync so useAppState can invoke it on 401 responses
  authExpiredHandlerRef.current = handleAuthExpired;

  const takeoverHook = useTakeover();
  const { currentTakeover, setCurrentTakeover, rideNotification, setRideNotification, handleDismissTakeover } = takeoverHook;
  const geoResult = useGeolocation(appState);
  const { hourShift, adjustedReminders } = geoResult;
  const handlePasscodeVerified = useCallback(() => {
    setActiveView("caregiver");
  }, [setActiveView]);
  const passcodeHook = usePasscode(handlePasscodeVerified, appState?.passcode);
  const { activePasscode, passcodeVerificationOpen, enteredPasscode, passcodeError, openPasscodeVerification, handlePinPress, handleBackspace, setPasscodeVerificationOpen, setEnteredPasscode } = passcodeHook;

  const remindersResult = useReminders(
    fetchWithAuth, appState, setAppState, skippedToDemo, setCurrentTakeover, getDemoState, appStateResult.setIsMutating
  );
  const { handleAcknowledge, handleAddReminder, handleUpdateReminder, handleDeleteReminder, handleClearAlert, handleTriggerHelp, handleSendNudge, handleResetState } = remindersResult;

  const contactsResult = useContacts(fetchWithAuth, setAppState, isMutating, appStateResult.setIsMutating);
  const { handleAddContact, handleUpdateContact, handleDeleteContact } = contactsResult;

  const voiceJournalsResult = useVoiceJournals(fetchWithAuth, setAppState, isMutating, appStateResult.setIsMutating);
  const { handleSaveVoiceJournal } = voiceJournalsResult;

  const rideRequestsResult = useRideRequests(fetchWithAuth, setAppState, isMutating, appStateResult.setIsMutating);
  const { handleBookRide, handleApproveRide, handleRejectRide } = rideRequestsResult;

  const settingsResult = useSettings(fetchWithAuth, setAppState, isMutating, appStateResult.setIsMutating);
  const { handleUpdateLanguage, handleUpdateSettings, handleUpdateReminderVoice, handleUpdateContactVoice } = settingsResult;

  const handlePasscodeChange = useCallback((newPasscode: string) => {
    const normalized = newPasscode.replace(/\D/g, "").trim();
    if (typeof window !== "undefined") {
      localStorage.setItem("remembr_passcode", normalized);
    }
  }, []);

  useEffect(() => {
    if (!authSession && !skippedToDemo) {
      setAppState(null);
      setIsLoading(false);
    }
  }, [authSession, skippedToDemo, setAppState, setIsLoading]);

  const appStateRef = useRef(appState);
  appStateRef.current = appState;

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
    if (appState?.activeNudge) {
      setCurrentTakeover(appState.activeNudge);
    } else if (appState?.activeNudge?.id && appState.activeNudge.id.startsWith("nudge-")) {
      setCurrentTakeover(null);
    }
  }, [appState?.activeNudge?.id, appState?.activeNudge, setCurrentTakeover]);

  const prevRideRequestsRef = useRef<any[]>([]);
  useEffect(() => {
    if (!appState?.rideRequests) return;
    const prevRequests = prevRideRequestsRef.current;
    const newRequests = appState.rideRequests;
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
    prevRideRequestsRef.current = newRequests;
  }, [appState?.rideRequests, setRideNotification]);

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
            setSkippedToDemo(false);
            localStorage.removeItem("remembr_skipped_to_demo");
            localStorage.removeItem("remembr_is_loved_one_device");
            setAppState(null);
            setAuthSession(session);
            localStorage.setItem("remembr_session", JSON.stringify(session));
            setActiveView("landing");
          }}
          onSkipToDemo={() => {
            setSkippedToDemo(true);
            localStorage.setItem("remembr_skipped_to_demo", "true");
            setIsLoading(true);
          }}
          onLovedOneSetupSuccess={(session) => {
            setSkippedToDemo(false);
            localStorage.removeItem("remembr_skipped_to_demo");
            setAppState(null);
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
      <div className="min-h-screen w-full bg-stone-50 flex items-center justify-center p-4">
        <div className="text-center space-y-6 max-w-sm">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto animate-pulse">
            <Sparkles size={32} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-display font-extrabold text-stone-900 tracking-tight">
              Remembr
            </h1>
            <p className="text-[10px] text-amber-600 font-extrabold tracking-widest uppercase">
              Loading...
            </p>
          </div>
          <div className="w-24 h-1.5 bg-stone-200 rounded-full mx-auto overflow-hidden relative">
            <div className="absolute top-0 bottom-0 left-0 bg-amber-500 rounded-full w-6 animate-ping" style={{ animationDuration: '1.5s' }} />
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
      {activeView === "patient" && currentTakeover && (
        <TakeoverModal
          reminder={currentTakeover}
          onDone={handleAcknowledge}
          onDismiss={handleDismissTakeover}
          preferredLanguage={appState.preferredLanguage || "english"}
          patientName={appState.patientName}
        />
      )}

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

      {passcodeVerificationOpen && (
        <div className="absolute inset-0 bg-stone-900/95 flex flex-col justify-between p-6 z-50 animate-fadeIn text-white select-none">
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

          <div className="text-center my-auto flex flex-col items-center">
            <div className={`w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 ${passcodeError ? "animate-bounce" : ""}`}>
              <ShieldAlert size={28} />
            </div>
            <h3 className="text-lg font-display font-bold tracking-tight">Enter Caregiver Code</h3>
            <p className="text-xs text-stone-400 mt-1 max-w-60 leading-relaxed">
              Please enter your PIN code to access configuration options.
            </p>

            <div className="flex gap-2 justify-center items-center h-10 mt-6">
              {Array.from({ length: activePasscode.length || 4 }).map((_, i) => {
                const filled = i < enteredPasscode.length;
                return (
                  <div
                    key={i}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-150 ${
                      passcodeError && filled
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
                onClick={() => {}}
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
            onUpdateReminder={handleUpdateReminder}
            onDeleteReminder={handleDeleteReminder}
            onSendNudge={handleSendNudge}
            onResetState={handleResetState}
            passcode={activePasscode}
            onPasscodeChange={handlePasscodeChange}
            pairingCode={appState?.pairingCode}
            onUpdateReminderVoice={handleUpdateReminderVoice}
            onUpdateContactVoice={handleUpdateContactVoice}
            onAddContact={handleAddContact}
            onUpdateContact={handleUpdateContact}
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
