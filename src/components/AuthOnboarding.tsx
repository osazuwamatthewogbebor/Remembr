import React, { useEffect, useRef, useState } from "react";
import { checkIsDemoMode } from "../utils/supabaseClient";
import { getApiUrl } from "../utils/api";

import SplashStep from "./auth/SplashStep";
import VoiceNudgeStep from "./auth/VoiceNudgeStep";
import FamilyStep from "./auth/FamilyStep";
import SafetyStep from "./auth/SafetyStep";
import AccessModeStep from "./auth/AccessModeStep";
import AuthFormStep from "./auth/AuthFormStep";
import DeviceSetupStep from "./auth/DeviceSetupStep";
import ForgotPasswordStep from "./auth/ForgotPasswordStep";
import ResetPasswordStep from "./auth/ResetPasswordStep";

function makeLocalId(seed: string) {
  return `local-${seed.replace(/[^a-z0-9]/gi, "").slice(0, 8).toLowerCase() || "user"}`;
}

interface AuthFormState {
  email: string;
  password: string;
  passcode: string;
  caregiverName: string;
  patientName: string;
  homeAddress: string;
}

interface AuthOnboardingProps {
  onAuthSuccess: (session: { user: { id: string; email: string }; token: string }) => void;
  onSkipToDemo: () => void;
  onLovedOneSetupSuccess: (session: { user: { id: string; email: string }; token: string }) => void;
}

export default function AuthOnboarding({ onAuthSuccess, onSkipToDemo, onLovedOneSetupSuccess }: AuthOnboardingProps) {
  const authExpired = localStorage.getItem("remembr_auth_expired") === "true";
  if (authExpired) {
    localStorage.removeItem("remembr_auth_expired");
  }
  const [step, setStep] = useState<number>(authExpired ? 5 : 0);

  const [sessionExpired, setSessionExpired] = useState(authExpired);

  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [setupCode, setSetupCode] = useState("");
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupLoading, setSetupLoading] = useState(false);
  const setupInputRef = useRef<HTMLInputElement>(null);

  const [formState, setFormState] = useState<AuthFormState>({
    email: "",
    password: "",
    passcode: "",
    caregiverName: "",
    patientName: "",
    homeAddress: "",
  });

  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");

  const isDemo = checkIsDemoMode();

  useEffect(() => {
    if (step === 6) {
      const focusTimer = window.setTimeout(() => {
        setupInputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(focusTimer);
    }
  }, [step]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const type = params.get("type");
    if (token && type === "recovery") {
      setResetToken(token);
      setStep(7);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleFormStateChange = (field: keyof AuthFormState, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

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
      const response = await fetch(getApiUrl("/api/device/setup"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: setupCode }),
      });

      if (!response.ok) {
        let data: any = {};
        try {
          data = await response.json();
        } catch (e) {
          console.error("Device setup response JSON parse failed:", e);
          throw new Error("Server returned an invalid response. Please try again.");
        }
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

    if (!formState.email || !formState.password) {
      setError("Please fill in email and password.");
      setIsLoading(false);
      return;
    }

    if (formState.password.length < 6) {
      setError("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    if (isSignUp && (!formState.caregiverName || !formState.patientName)) {
      setError("Please provide your name and your loved one's name.");
      setIsLoading(false);
      return;
    }

    const normalizedPasscode = (formState.passcode || "").replace(/\D/g, "").trim();
    if (isSignUp && (!normalizedPasscode || normalizedPasscode.length < 4)) {
      setError("Please choose a caregiver passcode with at least 4 digits.");
      setIsLoading(false);
      return;
    }

    try {
      const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/signin";
      const response = await fetch(getApiUrl(endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formState.email,
          password: formState.password,
          caregiverName: isSignUp ? formState.caregiverName : undefined,
          patientName: isSignUp ? formState.patientName : undefined,
          homeAddress: isSignUp ? formState.homeAddress : undefined,
          passcode: isSignUp ? normalizedPasscode : undefined,
        }),
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch (e) {
        console.error("Auth response JSON parse failed:", e);
        throw new Error("Server returned an invalid response. Please try again.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      const session = {
        user: { id: data.user.id, email: data.user.email || formState.email },
        token: data.token,
      };

      localStorage.setItem("remembr_session", JSON.stringify(session));
      localStorage.setItem("remembr_passcode", data.passcode || (isSignUp ? normalizedPasscode : (localStorage.getItem("remembr_passcode") || "")));
      const pairingCode = (data.pairingCode || session.user.id.slice(-6).toUpperCase()).toUpperCase();
      localStorage.setItem("remembr_pairing_code", pairingCode);
      localStorage.setItem("remembr_pairing_owner", session.user.id);
      localStorage.setItem("remembr_shared_state_key", session.user.id);

      if (isSignUp) {
        try {
          const onboardResponse = await fetch(getApiUrl("/api/state/onboard"), {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${session.token}`,
              "x-user-id": session.user.id,
            },
            body: JSON.stringify({
              patientName: formState.patientName,
              homeAddress: formState.homeAddress || "Lagos, Nigeria",
            }),
          });

          if (!onboardResponse.ok) {
            let errData: any = {};
            try {
              errData = await onboardResponse.json();
            } catch (e) {
              console.error("Onboard response JSON parse failed:", e);
            }
            console.warn("Onboarding state creation failed:", errData.error || "Failed to initialize profile.");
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

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    if (!formState.email) {
      setError("Please enter your email address.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(getApiUrl("/api/auth/forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formState.email }),
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch (e) {
        console.error("Forgot password response JSON parse failed:", e);
        throw new Error("Server returned an invalid response. Please try again.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to send reset email.");
      }

      setSuccessMsg("Reset link sent! Check your email.");
    } catch (err: any) {
      console.error("Forgot password error:", err);
      setError(err.message || "Failed to send reset email.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    if (!resetToken) {
      setError("Invalid or expired reset link.");
      setIsLoading(false);
      return;
    }

    if (resetPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      setIsLoading(false);
      return;
    }

    if (resetPassword !== resetConfirmPassword) {
      setError("Passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(getApiUrl("/api/auth/reset-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetPassword, token: resetToken }),
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch (e) {
        console.error("Reset password response JSON parse failed:", e);
        throw new Error("Server returned an invalid response. Please try again.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to update password.");
      }

      setSuccessMsg(data.message || "Password updated successfully. You can now sign in.");
    } catch (err: any) {
      console.error("Reset password error:", err);
      setError(err.message || "Failed to update password.");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => setStep((prev) => prev + 1);
  const prevStep = () => setStep((prev) => Math.max(0, prev - 1));

  const handleExitOnboarding = () => {
    setStep(0);
    setIsSignUp(false);
    setError(null);
    setSuccessMsg(null);
    setSetupError(null);
    setSetupCode("");
    setResetToken(null);
    setResetPassword("");
    setResetConfirmPassword("");
    setFormState({
      email: "",
      password: "",
      passcode: "",
      caregiverName: "",
      patientName: "",
      homeAddress: "",
    });
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return <SplashStep onNext={nextStep} />;
      case 1:
        return <VoiceNudgeStep onNext={nextStep} onBack={prevStep} />;
      case 2:
        return <FamilyStep onNext={nextStep} onBack={prevStep} />;
      case 3:
        return <SafetyStep onNext={nextStep} onBack={prevStep} />;
      case 4:
        return (
          <AccessModeStep
            onSelectCaregiver={() => { setIsSignUp(false); setStep(5); }}
            onSelectLovedOne={() => { setStep(6); setSetupError(null); setSetupCode(""); }}
            onSkipToDemo={onSkipToDemo}
            onBack={prevStep}
            onExit={handleExitOnboarding}
            isDemo={isDemo}
          />
        );
      case 5:
        return (
          <AuthFormStep
            isSignUp={isSignUp}
            isLoading={isLoading}
            error={error}
            successMsg={successMsg}
            onAuth={handleAuth}
            onToggleMode={() => setIsSignUp((prev) => !prev)}
            onBack={() => { setStep(4); setError(null); setSuccessMsg(null); }}
            onExit={handleExitOnboarding}
            formState={formState}
            onFormStateChange={handleFormStateChange}
            isDemo={isDemo}
            onForgotPassword={() => { setStep(7); setError(null); setSuccessMsg(null); }}
            sessionExpired={sessionExpired}
          />
        );
      case 6:
        return (
          <DeviceSetupStep
            setupCode={setupCode}
            setupError={setupError}
            successMsg={successMsg}
            setupLoading={setupLoading}
            onSetup={handleDeviceSetup}
            onSetupCodeChange={setSetupCode}
            onBack={() => { setStep(4); setSetupError(null); }}
            onExit={handleExitOnboarding}
            inputRef={setupInputRef}
          />
        );
      case 7:
        if (resetToken) {
          return (
            <ResetPasswordStep
              onSubmit={handleResetPassword}
              onExit={handleExitOnboarding}
              isLoading={isLoading}
              error={error}
              successMsg={successMsg}
              token={resetToken}
              password={resetPassword}
              onPasswordChange={setResetPassword}
              confirmPassword={resetConfirmPassword}
              onConfirmPasswordChange={setResetConfirmPassword}
            />
          );
        }
        return (
          <ForgotPasswordStep
            onSubmit={handleForgotPassword}
            onBack={() => { setStep(5); setError(null); setSuccessMsg(null); }}
            onExit={handleExitOnboarding}
            isLoading={isLoading}
            error={error}
            successMsg={successMsg}
            email={formState.email}
            onEmailChange={(value) => handleFormStateChange("email", value)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-6 h-full select-none overflow-y-auto min-h-0 bg-stone-50">
      {renderStep()}
    </div>
  );
}