import { useState, useCallback } from "react";
import { AppState } from "../types";

export function useRideRequests(
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>,
  setAppState: React.Dispatch<React.SetStateAction<AppState | null>>,
  isMutating: boolean,
  setIsMutating: React.Dispatch<React.SetStateAction<boolean>>
) {
  const handleBookRide = useCallback(async (provider: "Uber" | "Bolt", destination: string) => {
    console.log("[useRideRequests] handleBookRide", provider, destination);
    setIsMutating(true);
    try {
      const response = await fetchWithAuth("/api/state/ride-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, destination }),
      });
      if (response.ok) {
        const data = await response.json();
        console.log("[useRideRequests] ride request success", data);
        setAppState(data.state);
      } else {
        console.warn("[useRideRequests] ride request failed", response.status);
      }
    } catch (err) {
      console.error("[useRideRequests] ride request error:", err);
    } finally {
      setIsMutating(false);
    }
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleApproveRide = useCallback(async (id: string, message: string) => {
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
  }, [fetchWithAuth, setAppState, setIsMutating]);

  const handleRejectRide = useCallback(async (id: string) => {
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
  }, [fetchWithAuth, setAppState, setIsMutating]);

  return { handleBookRide, handleApproveRide, handleRejectRide };
}
