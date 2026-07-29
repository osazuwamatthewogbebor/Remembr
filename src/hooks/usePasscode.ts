import { useState, useEffect, useCallback } from "react";
import { checkIsDemoMode } from "../utils/supabaseClient";

function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  if (checkIsDemoMode()) return true;
  if (localStorage.getItem("remembr_skipped_to_demo") === "true") return true;
  return false;
}

export function usePasscode(onVerified?: () => void, serverPasscode?: string) {
  const [passcode, setPasscode] = useState<string>("");
  const [passcodeVerificationOpen, setPasscodeVerificationOpen] = useState(false);
  const [enteredPasscode, setEnteredPasscode] = useState("");
  const [passcodeError, setPasscodeError] = useState(false);

  const getStoredPasscode = useCallback(() => {
    if (typeof window === "undefined") return serverPasscode || "";
    const stored = (localStorage.getItem("remembr_passcode") || "").trim();
    return stored || serverPasscode || "";
  }, [serverPasscode]);

  const syncStoredPasscode = useCallback(() => {
    setPasscode(getStoredPasscode());
  }, [getStoredPasscode]);

  useEffect(() => {
    syncStoredPasscode();
  }, [syncStoredPasscode]);

  useEffect(() => {
    if (passcodeVerificationOpen) {
      syncStoredPasscode();
    }
  }, [passcodeVerificationOpen, syncStoredPasscode]);

  const activePasscode = (passcode || getStoredPasscode()).trim();

  const handlePasscodeChange = (newPasscode: string) => {
    const normalized = newPasscode.replace(/\D/g, "").trim();
    setPasscode(normalized);
    if (typeof window !== "undefined") {
      localStorage.setItem("remembr_passcode", normalized);
    }
  };

  const openPasscodeVerification = useCallback(() => {
    if (isDemoMode()) {
      if (onVerified) onVerified();
      return;
    }
    setEnteredPasscode("");
    setPasscodeError(false);
    syncStoredPasscode();
    setPasscodeVerificationOpen(true);
  }, [syncStoredPasscode, onVerified]);

  const handlePinPress = useCallback((digit: string) => {
    const normalizedDigit = digit.replace(/\D/g, "");
    if (!normalizedDigit) return;

    if (isDemoMode()) {
      setPasscodeVerificationOpen(false);
      setPasscodeError(false);
      setEnteredPasscode("");
      if (onVerified) onVerified();
      return;
    }

    setEnteredPasscode((prev) => {
      const nextVal = (prev + normalizedDigit).replace(/\D/g, "");

      const currentPasscode = getStoredPasscode();
      if (!currentPasscode) {
        setPasscodeError(true);
        return nextVal;
      }

      if (nextVal === currentPasscode) {
        setPasscodeVerificationOpen(false);
        setPasscodeError(false);
        setEnteredPasscode("");
        if (onVerified) onVerified();
        return nextVal;
      }

      if (nextVal.length >= currentPasscode.length) {
        setPasscodeError(true);
        setTimeout(() => {
          setEnteredPasscode("");
          setPasscodeError(false);
        }, 800);
      }

      return nextVal;
    });
  }, [getStoredPasscode, onVerified]);

  const handleBackspace = useCallback(() => {
    setEnteredPasscode((prev) => prev.slice(0, -1));
    setPasscodeError(false);
  }, []);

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
  }, [passcodeVerificationOpen, handlePinPress, handleBackspace]);

  return {
    passcode,
    setPasscode,
    passcodeVerificationOpen,
    setPasscodeVerificationOpen,
    enteredPasscode,
    setEnteredPasscode,
    passcodeError,
    getStoredPasscode,
    activePasscode,
    handlePasscodeChange,
    openPasscodeVerification,
    handlePinPress,
    handleBackspace,
  };
}
