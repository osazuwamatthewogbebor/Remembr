import { useState, useEffect } from "react";

interface AuthSession {
  user: { id: string; email: string };
  token: string;
}

const emitAuthChange = (key: string, value: string | null) => {
  window.dispatchEvent(new CustomEvent("remembr-auth-change", { detail: { key, value } }));
};

export function useAuth() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => {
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

  const handleLogout = () => {
    setAuthSession(null);
    localStorage.removeItem("remembr_session");
    localStorage.removeItem("remembr_skipped_to_demo");
    localStorage.removeItem("remembr_is_loved_one_device");
    localStorage.removeItem("remembr_pairing_code");
    localStorage.removeItem("remembr_pairing_owner");
    localStorage.removeItem("remembr_shared_state_key");
    emitAuthChange("remembr_skipped_to_demo", null);
  };

  return { authSession, setAuthSession, handleLogout };
}