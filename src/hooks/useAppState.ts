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

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const response = await fetchWithAuth("/api/state");
      if (response.ok) {
        const data = await response.json();
        if (isMounted.current && !isMutatingRef.current) {
          setAppState(data);
        }
      } else if (getFallbackState) {
        if (isMounted.current && !isMutatingRef.current) {
          setAppState(getFallbackState());
        }
      }
    } catch (err) {
      console.error("Failed to fetch shared state:", err);
      if (getFallbackState && isMounted.current && !isMutatingRef.current) {
        setAppState(getFallbackState());
      }
    } finally {
      if (isMounted.current) {
        setIsLoading(false);
      }
    }
  }, [fetchWithAuth, getFallbackState]);

  return { appState, setAppState, isLoading, setIsLoading, isMutating, setIsMutating, fetchState };
}
