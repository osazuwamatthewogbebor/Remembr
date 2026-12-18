import { useState, useEffect, useRef, useCallback } from "react";
import { AppState } from "../types";

export interface UseAppStateReturn {
  appState: AppState | null;
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  isMutating: boolean;
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>;
  fetchState: () => Promise<void>;
}

export function useAppState(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  getFallbackState: (() => AppState) | null,
  hasAuthSession: boolean,
  onAuthExpiredRef?: React.MutableRefObject<(() => void) | undefined>
): UseAppStateReturn {
  const [appState, setAppState] = useState<AppState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const isMounted = useRef(true);
  const isMutatingRef = useRef(isMutating);
  isMutatingRef.current = isMutating;
  const getFallbackStateRef = useRef(getFallbackState);
  getFallbackStateRef.current = getFallbackState;
  const hasAuthSessionRef = useRef(hasAuthSession);
  hasAuthSessionRef.current = hasAuthSession;

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchState = useCallback(async () => {
    // Don't poll /api/state when there's no auth session — avoids endless 401 loop
    if (!hasAuthSessionRef.current) {
      if (getFallbackStateRef.current && isMounted.current && !isMutatingRef.current) {
        setAppState(getFallbackStateRef.current());
      }
      if (isMounted.current) {
        setIsLoading(false);
      }
      return;
    }

    console.log("[useAppState] fetchState running, isMutating:", isMutatingRef.current);
    try {
      const response = await fetchWithAuth("/api/state");
      if (response.ok) {
        const data = await response.json();
        if (isMounted.current && !isMutatingRef.current) {
          setAppState(data);
        }
      } else {
        console.log("[useAppState] API response not ok:", response.status);
        // Handle expired/invalid auth token — stop retrying and signal auth expiry
        if (response.status === 401) {
          console.log("[useAppState] Auth token expired or invalid, signaling auth expiry");
          if (typeof window !== "undefined") {
            localStorage.removeItem("remembr_session");
            localStorage.removeItem("remembr_shared_state_key");
          }
          onAuthExpiredRef?.current?.();
          return;
        }
        if (getFallbackStateRef.current && !hasAuthSessionRef.current && isMounted.current && !isMutatingRef.current) {
          console.log("[useAppState] Using demo fallback (no auth session)");
          setAppState(getFallbackStateRef.current());
        }
      }
    } catch (err) {
      console.error("[useAppState] fetchState error:", err);
      if (getFallbackStateRef.current && !hasAuthSessionRef.current && isMounted.current && !isMutatingRef.current) {
        setAppState(getFallbackStateRef.current());
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  }, [fetchWithAuth]);

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, [fetchState]);

  return { appState, setAppState, isLoading, setIsLoading, isMutating, setIsMutating, fetchState };
}
