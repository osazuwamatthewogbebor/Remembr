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
  getFallbackState: (() => AppState) | null
): UseAppStateReturn {
  const [appState, setAppState] = useState<AppState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const isMounted = useRef(true);
  const isMutatingRef = useRef(isMutating);
  isMutatingRef.current = isMutating;
  const getFallbackStateRef = useRef(getFallbackState);
  getFallbackStateRef.current = getFallbackState;

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchState = useCallback(async () => {
    console.log("[useAppState] fetchState running, isMutating:", isMutatingRef.current);
    try {
      const response = await fetchWithAuth("/api/state");
      console.log("[useAppState] fetchState response status:", response.status);
      if (response.ok) {
        const data = await response.json();
        console.log("[useAppState] fetchState got data, keys:", Object.keys(data));
        if (isMounted.current && !isMutatingRef.current) {
          setAppState(data);
        }
      } else if (getFallbackStateRef.current) {
        if (isMounted.current && !isMutatingRef.current) {
          setAppState(getFallbackStateRef.current());
        }
      }
    } catch (err) {
      console.error("[useAppState] fetchState error:", err);
      if (getFallbackStateRef.current && isMounted.current && !isMutatingRef.current) {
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
