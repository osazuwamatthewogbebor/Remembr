import React, { useEffect, useRef, useState } from "react";
import { 
  Heart, 
  Lock, 
  Mail, 
  User, 
  MapPin, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  Shield, 
  UserCheck, 
  Eye, 
  EyeOff, 
  Loader2, 
  Volume2, 
  Users, 
  Compass,
  AlertTriangle
} from "lucide-react";
import { checkIsDemoMode } from "../utils/supabaseClient";

function makeLocalId(seed: string) {
  return `local-${seed.replace(/[^a-z0-9]/gi, "").slice(0, 8).toLowerCase() || "user"}`;
}

interface AuthOnboardingProps {
  onAuthSuccess: (session: { user: { id: string; email: string }; token: string }) => void;
  onSkipToDemo: () => void;
  onLovedOneSetupSuccess: (session: { user: { id: string; email: string }; token: string }) => void;
}

export default function AuthOnboarding({ onAuthSuccess, onSkipToDemo, onLovedOneSetupSuccess }: AuthOnboardingProps) {
  // Navigation states: 
  // 0: Splash, 1: Nudges Slide, 2: People Slide, 3: Safety Slide, 4: Path Choice, 5: Auth Portal, 6: Device Setup
  const [step, setStep] = useState<number>(0);

  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Device setup states
  const [setupCode, setSetupCode] = useState("");
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);
  const setupInputRef = useRef<HTMLInputElement>(null);

  // Form states for Caregiver Authentication
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passcode, setPasscode] = useState("");
  const [caregiverName, setCaregiverName] = useState("");
  const [patientName, setPatientName] = useState("");
  const [homeAddress, setHomeAddress] = useState("");

  const isDemo = checkIsDemoMode();

  useEffect(() => {
    if (step === 6) {
      const focusTimer = window.setTimeout(() => {
        setupInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(focusTimer);
    }
  }, [step]);

  const handleDeviceSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setSetupLoading(true);

    if (!setupCode || setupCode.length < 6) {
      setSetupError("Please enter a valid 6-digit connection code.");
      setSetupLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/device/setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code: setupCode }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to setup device connection.");
      }

      const data = await response.json();
      setSuccessMsg("Device successfully connected! Opening dashboard...");

      localStorage.setItem("remembr_is_loved_one_device", "true");
      localStorage.setItem("remembr_pairing_code", setupCode.toUpperCase());
      localStorage.setItem("remembr_pairing_owner", data.userId);
      localStorage.setItem("remembr_shared_state_key", data.userId);

      setTimeout(() => {
        onLovedOneSetupSuccess({
          user: { id: data.userId, email: `${data.userId}@remembr-device.local` },
          token: data.token,
        });
      }, 1500);

    } catch (err: any) {
      console.error("Device setup error:", err);
      setSetupError(err.message || "Could not connect. Please check the code.");
    } finally {
      setSetupLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    if (!email || !password) {
      setError("Please fill in email and password.");
      setIsLoading(false);
      return;
    }

    if (isSignUp && (!caregiverName || !patientName)) {
      setError("Please provide your name and your loved one's name.");
      setIsLoading(false);
      return;
    }

    const normalizedPasscode = (passcode || "").replace(/\D/g, "").trim();
    if (isSignUp && (!normalizedPasscode || normalizedPasscode.length < 4)) {
      setError("Please choose a caregiver passcode with at least 4 digits.");
      setIsLoading(false);
      return;
    }

    try {
      const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/signin";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          caregiverName: isSignUp ? caregiverName : undefined,
          patientName: isSignUp ? patientName : undefined,
          homeAddress: isSignUp ? homeAddress : undefined,
          passcode: isSignUp ? normalizedPasscode : undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      const session = {
        user: { id: data.user.id, email: data.user.email || email },
        token: data.token,
      };

      localStorage.setItem("remembr_session", JSON.stringify(session));
      localStorage.setItem("remembr_passcode", isSignUp ? normalizedPasscode : (localStorage.getItem("remembr_passcode") || ""));
      const pairingCode = (data.pairingCode || session.user.id.slice(-6).toUpperCase()).toUpperCase();
      localStorage.setItem("remembr_pairing_code", pairingCode);
      localStorage.setItem("remembr_pairing_owner", session.user.id);
      localStorage.setItem("remembr_shared_state_key", session.user.id);

      if (isSignUp) {
        try {
          const onboardResponse = await fetch("/api/state/onboard", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${session.token}`,
              "x-user-id": session.user.id,
            },
            body: JSON.stringify({
              patientName,
              homeAddress: homeAddress || "Lagos, Nigeria",
            }),
          });

          if (!onboardResponse.ok) {
            const errText = await onboardResponse.json();
            console.warn("Onboarding state creation failed:", errText.error || "Failed to initialize profile.");
          }
        } catch (err: any) {
          console.warn("Onboarding state creation failed:", err);
        }
      }

      setSuccessMsg(isSignUp ? "Account created. Signing you in..." : "Signing you in...");
      setTimeout(() => {
        onAuthSuccess(session);
      }, 800);
    } catch (err: any) {
      console.error("Authentication Error:", err);
      setError(err.message || "An authentication error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    setStep((prev) => prev + 1);
  };

  const prevStep = () => {
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleExitOnboarding = () => {
    setStep(0);
    setIsSignUp(false);
    setError(null);
    setSuccessMsg(null);
    setSetupError(null);
    setSetupCode("");
    setEmail("");
    setPassword("");
    setPasscode("");
    setCaregiverName("");
    setPatientName("");
    setHomeAddress("");
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 h-full select-none overflow-y-auto min-h-0 bg-stone-50">
      
      {/* STEP 0: SPLASH SCREEN */}
      {step === 0 && (
        <div className="flex-1 flex flex-col justify-between py-6 animate-fadeIn text-center h-full">
          <div className="my-auto space-y-6">
            <div className="w-20 h-20 bg-amber-500 text-white rounded-[24px] flex items-center justify-center mx-auto shadow-md rotate-3">
              <Sparkles size={44} className="animate-pulse" />
            </div>
            <div className="space-y-2">
              <h1 className="text-4xl font-display font-black text-stone-900 tracking-tight">
                Remembr
              </h1>
              <p className="text-stone-500 text-sm max-w-[260px] mx-auto leading-relaxed">
                Empathetic memory-support & caregiver connection for your loved ones.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <button
              id="splash-get-started-btn"
              onClick={nextStep}
              className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm rounded-2xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
              style={{ minHeight: "48px" }}
            >
              <span>Begin Onboarding</span>
              <ArrowRight size={16} />
            </button>
            <p className="text-[10px] text-stone-400 font-medium">
              Supporting families with dignity and live connection
            </p>
          </div>
        </div>
      )}

      {/* STEP 1: VOICE NUDGES ONBOARDING SLIDE */}
      {step === 1 && (
        <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
          {/* Progress indicators */}
          <div className="flex justify-center gap-1.5 pt-2">
            <div className="h-1.5 w-6 rounded-full bg-amber-500" />
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
          </div>

          {/* Interactive Illustration */}
          <div className="my-auto py-6 text-center space-y-6">
            <div className="bg-amber-50 border border-amber-200/50 p-5 rounded-3xl max-w-[280px] mx-auto shadow-sm relative overflow-hidden">
              <div className="absolute top-2 right-2 flex gap-1 items-center bg-amber-500 text-white text-[8px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full animate-pulse">
                <Volume2 size={8} /> Active
              </div>
              <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Volume2 size={24} />
              </div>
              <h4 className="text-stone-900 font-bold text-xs">Caregiver Voice Alert</h4>
              <p className="text-[11px] font-mono text-stone-500 mt-1 italic">
                &ldquo;Mama, it is time for your afternoon tea. Take the red pill.&rdquo;
              </p>
              
              {/* Sound wave simulation */}
              <div className="flex justify-center gap-1 mt-3">
                <div className="w-1 h-3 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                <div className="w-1 h-6 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
                <div className="w-1 h-4 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                <div className="w-1 h-7 bg-amber-600 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
                <div className="w-1 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.5s" }} />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
                Warm Voice Nudges
              </h2>
              <p className="text-xs text-stone-500 leading-relaxed max-w-[260px] mx-auto">
                No passwords or typing for your loved one. Scheduled reminders play automatically in your recorded caregiver voice, keeping them calm and on schedule.
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="px-4 py-3.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl border border-stone-200/60"
            >
              Back
            </button>
            <button
              id="onboard-next-1"
              onClick={nextStep}
              className="flex-1 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
              style={{ minHeight: "44px" }}
            >
              <span>Continue</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: FAMILIAR FACES ONBOARDING SLIDE */}
      {step === 2 && (
        <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
          {/* Progress indicators */}
          <div className="flex justify-center gap-1.5 pt-2">
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
            <div className="h-1.5 w-6 rounded-full bg-amber-500" />
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
          </div>

          {/* Interactive Illustration */}
          <div className="my-auto py-6 text-center space-y-6">
            <div className="bg-white border border-stone-200 p-4 rounded-3xl max-w-[280px] mx-auto shadow-sm space-y-3">
              <h4 className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Familiar People Screen</h4>
              <div className="flex items-center gap-3 bg-stone-50 p-2.5 rounded-2xl border border-stone-100">
                <div className="w-10 h-10 rounded-full bg-stone-200 overflow-hidden flex items-center justify-center font-bold text-xs text-stone-700">
                  👦
                </div>
                <div className="text-left flex-1 min-w-0">
                  <span className="block text-xs font-bold text-stone-900 truncate">Chidi</span>
                  <span className="block text-[10px] text-stone-500 truncate">Your Son</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 animate-pulse">
                  <Volume2 size={14} />
                </div>
              </div>
              <p className="text-[10px] text-stone-400 text-center italic">
                Tap to hear Chidi speak: &ldquo;Hello Mama! I love you!&rdquo;
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
                Family Connection
              </h2>
              <p className="text-xs text-stone-500 leading-relaxed max-w-[260px] mx-auto">
                Maintain visual familiarity. Your loved one can easily view profiles of family members and tap to hear recorded, comforting voice greeting clips anytime.
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="px-4 py-3.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl border border-stone-200/60"
            >
              Back
            </button>
            <button
              id="onboard-next-2"
              onClick={nextStep}
              className="flex-1 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
              style={{ minHeight: "44px" }}
            >
              <span>Continue</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SAFE PLACES ONBOARDING SLIDE */}
      {step === 3 && (
        <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
          {/* Progress indicators */}
          <div className="flex justify-center gap-1.5 pt-2">
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
            <div className="h-1.5 w-2 rounded-full bg-stone-200" />
            <div className="h-1.5 w-6 rounded-full bg-amber-500" />
          </div>

          {/* Interactive Illustration */}
          <div className="my-auto py-6 text-center space-y-6">
            <div className="bg-rose-50/50 border border-rose-100 p-4 rounded-3xl max-w-[280px] mx-auto shadow-sm relative overflow-hidden">
              <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                <AlertTriangle size={24} />
              </div>
              <h4 className="text-rose-950 font-black text-xs">Emergency Assistance</h4>
              <p className="text-[10px] text-rose-700 mt-1 max-w-[200px] mx-auto leading-relaxed font-semibold">
                One-tap SOS alerts dispatch location live, notifying caregivers instantly via active portal takeovers.
              </p>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
                Safe Navigation & Alerts
              </h2>
              <p className="text-xs text-stone-500 leading-relaxed max-w-[260px] mx-auto">
                The simplified &ldquo;Where Am I&rdquo; card guides your loved one back home. If they feel disoriented, a single-tap SOS button puts caregivers on high-alert instantly.
              </p>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="px-4 py-3.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl border border-stone-200/60"
            >
              Back
            </button>
            <button
              id="onboard-next-3"
              onClick={nextStep}
              className="flex-1 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
              style={{ minHeight: "44px" }}
            >
              <span>Finish Onboarding</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: ACCESS MODE CHOOSER (GO TO ACCOUNT OR DEMO) */}
      {step === 4 && (
        <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full text-center">
          <div className="mt-4">
            <div className="flex items-center justify-end px-2">
              <button
                type="button"
                onClick={handleExitOnboarding}
                className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
              >
                Exit
              </button>
            </div>
            <span className="text-[10px] font-extrabold text-amber-600 bg-amber-50 border border-amber-200/60 px-3 py-1 rounded-full uppercase tracking-wider">
              Choose View
            </span>
            <h2 className="text-2xl font-display font-black text-stone-900 mt-4 tracking-tight">
              Choose a Portal View
            </h2>
            <p className="text-xs text-stone-500 mt-2 max-w-[240px] mx-auto leading-relaxed">
              Pick the experience you want to open: the caregiver view or the loved one view.
            </p>
          </div>

          <div className="my-auto space-y-4 max-w-[320px] mx-auto w-full px-2">
            {/* Action 1: Standard Caregiver Login */}
            <button
              id="onboard-caregiver-role-btn"
              onClick={() => {
                setIsSignUp(false);
                setStep(5);
              }}
              className="w-full text-left bg-white border border-stone-200 hover:border-amber-400 p-4 rounded-2xl shadow-sm transition-all hover:bg-amber-50/10 active:scale-[0.98] group flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Lock size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="block text-xs font-black text-stone-900 group-hover:text-amber-800">
                  I am a Caregiver
                </span>
                <span className="block text-[10px] text-stone-400 mt-0.5 leading-relaxed">
                  Sign in or register an account. Manage schedules, voice alerts, and contacts from your phone.
                </span>
              </div>
              <ArrowRight size={14} className="text-stone-300 mt-1 shrink-0 group-hover:text-amber-600 transition-colors" />
            </button>

            {/* Action 2: Setup Loved One Device */}
            <button
              id="onboard-lovedone-role-btn"
              onClick={() => {
                setStep(6);
                setSetupError(null);
                setSetupCode("");
              }}
              className="w-full text-left bg-stone-900 hover:bg-stone-800 p-4 rounded-2xl shadow-md transition-all active:scale-[0.98] group flex items-start gap-3.5 animate-pulse-slow"
            >
              <div className="w-10 h-10 rounded-xl bg-stone-800 text-emerald-400 flex items-center justify-center shrink-0 border border-stone-700">
                <Heart size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="block text-xs font-black text-white">
                  Set up a Loved One's Device
                </span>
                <span className="block text-[10px] text-stone-400 mt-0.5 leading-relaxed">
                  Enter the 6-digit pairing code from the caregiver portal to link this device for daily support.
                </span>
              </div>
              <ArrowRight size={14} className="text-stone-500 mt-1 shrink-0 group-hover:text-white transition-colors" />
            </button>

            {/* Demo Sandbox Quick Link */}
            <div className="pt-2">
              <span className="text-stone-400 text-[11px] block font-semibold select-none">
                Want to test first?{" "}
                <button
                  id="onboard-demo-direct-btn"
                  onClick={onSkipToDemo}
                  className="text-amber-600 hover:text-amber-700 underline font-black"
                >
                  Try Demo Sandbox
                </button>
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-1.5 pb-2">
            <button
              onClick={prevStep}
              className="text-xs text-stone-400 hover:text-stone-600 font-bold flex items-center gap-1 mx-auto"
            >
              <ArrowLeft size={12} />
              <span>Back</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: CAREGIVER LOG IN / SIGN UP FORM */}
      {step === 5 && (
        <div className="flex-1 flex flex-col justify-between p-1 animate-fadeIn h-full">
          {/* Header */}
          <div className="flex justify-between items-center py-2 shrink-0 border-b border-stone-100">
            <button
              onClick={() => { setStep(4); setError(null); }}
              className="flex items-center gap-1 text-stone-400 hover:text-stone-700 text-xs font-bold transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExitOnboarding}
                className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
              >
                Exit
              </button>
              <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-widest font-mono">
                Caregiver Authentication
              </span>
            </div>
          </div>

          {/* Form container */}
          <div className="my-auto py-4">
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-sm space-y-4">
              
              {/* Form Tab Selector */}
              <div className="flex bg-stone-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setIsSignUp(false); setError(null); }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${!isSignUp ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setIsSignUp(true); setError(null); }}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${isSignUp ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleAuth} className="space-y-3.5">
                {isSignUp && (
                  <div className="space-y-3.5 animate-fadeIn">
                    {/* Caregiver Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Caregiver Name</label>
                      <div className="relative">
                        <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="e.g. Chidi"
                          value={caregiverName}
                          onChange={(e) => setCaregiverName(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Patient Name */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Loved One's Name</label>
                      <div className="relative">
                        <Heart size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 animate-pulse" />
                        <input
                          type="text"
                          placeholder="e.g. Mama Ngozi"
                          value={patientName}
                          onChange={(e) => setPatientName(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Patient Home Address */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Loved One's Home Address</label>
                      <div className="relative">
                        <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          placeholder="e.g. Adeniran Ogunsanya, Surulere"
                          value={homeAddress}
                          onChange={(e) => setHomeAddress(e.target.value)}
                          className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Portal Passcode */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Portal Passcode</label>
                      <div className="relative">
                        <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          placeholder="At least 4 digits"
                          value={passcode}
                          onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ""))}
                          className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                        />
                      </div>
                      <p className="text-[10px] text-stone-400">Use this PIN to unlock the caregiver portal later.</p>
                    </div>
                  </div>
                )}

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Email Address</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="email"
                      placeholder="name@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Min 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Status Notifications */}
                {error && (
                  <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-xl">
                    ⚠️ {error}
                  </div>
                )}
                {successMsg && (
                  <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl animate-pulse">
                    ✓ {successMsg}
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Validating credentials...</span>
                    </>
                  ) : (
                    <>
                      <span>{isSignUp ? "Create Caregiver Account" : "Access Caregiver Portal"}</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="text-center pb-2">
            <p className="text-[9px] text-stone-400 leading-relaxed max-w-[240px] mx-auto">
              {isDemo 
                ? "⚡ Sandbox mode is active. Fill in sample details to log in instantly."
                : "☁️ Live storage synchronizes all schedules instantly across loved ones and caregivers."
              }
            </p>
          </div>
        </div>
      )}

      {/* STEP 6: DEVICE SETUP CODE INPUT SCREEN */}
      {step === 6 && (
        <div className="flex-1 flex flex-col justify-between p-1 animate-fadeIn h-full">
          {/* Header */}
          <div className="flex justify-between items-center py-2 shrink-0 border-b border-stone-100">
            <button
              onClick={() => { setStep(4); setSetupError(null); }}
              className="flex items-center gap-1 text-stone-400 hover:text-stone-700 text-xs font-bold transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExitOnboarding}
                className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
              >
                Exit
              </button>
              <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-widest font-mono">
                Loved One Device Link
              </span>
            </div>
          </div>

          {/* Code input form container */}
          <div className="my-auto py-4 text-center">
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm space-y-5">
              <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
                <Heart size={24} className="animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-black text-stone-900">
                  Connect Loved One's Device
                </h3>
                <p className="text-[11px] text-stone-500 max-w-[220px] mx-auto leading-relaxed">
                  Enter the 6-digit pairing code shown in the caregiver's portal to sync this device (e.g. <strong>123456</strong> or <strong>482910</strong>).
                </p>
              </div>

              <form onSubmit={handleDeviceSetup} className="space-y-4">
                <div className="space-y-2">
                  <input
                    ref={setupInputRef}
                    type="tel"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    placeholder="Enter Code"
                    value={setupCode}
                    onChange={(e) => setSetupCode(e.target.value.slice(0, 6))}
                    onPaste={(e) => {
                      const pasted = e.clipboardData.getData("text").slice(0, 6);
                      if (pasted) {
                        setSetupCode(pasted);
                      }
                      e.preventDefault();
                    }}
                    // pattern="\d*"
                    className="w-full text-center py-3 px-4 bg-stone-50 border-2 border-stone-100 focus:border-amber-400 rounded-2xl text-2xl font-black tracking-[12px] focus:outline-none transition-all placeholder:text-stone-300 placeholder:text-sm placeholder:tracking-normal font-mono"
                  />
                </div>

                {setupError && (
                  <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-left">
                    ⚠️ {setupError}
                  </div>
                )}
                {successMsg && (
                  <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-left animate-pulse">
                    ✓ {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={setupLoading || setupCode.length < 6}
                  className="w-full py-3 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  {setupLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Verifying link code...</span>
                    </>
                  ) : (
                    <>
                      <span>Connect & Start Loved One Mode</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="text-center pb-2">
            <p className="text-[9px] text-stone-400 leading-relaxed max-w-[240px] mx-auto">
              ✓ Once connected, this device is permanently designated as the Loved One's portal. It will open directly into the daily care view on reboot.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
