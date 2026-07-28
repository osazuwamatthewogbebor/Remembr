import { useState, useCallback } from "react";
import { Reminder } from "../types";

export function useTakeover() {
  const [currentTakeover, setCurrentTakeover] = useState<Reminder | null>(null);
  const [rideNotification, setRideNotification] = useState<{ id: string; status: string; provider: string; destination: string; message?: string } | null>(null);

  const handleDismissTakeover = useCallback(() => {
    setCurrentTakeover(null);
  }, []);

  return {
    currentTakeover,
    setCurrentTakeover,
    rideNotification,
    setRideNotification,
    handleDismissTakeover,
  };
}
