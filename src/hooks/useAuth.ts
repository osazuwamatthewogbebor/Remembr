import { useState, useEffect } from "react";

interface AuthSession {
  user: { id: string; email: string };
  token: string;
}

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
  };

  return { authSession, setAuthSession, handleLogout };
}
