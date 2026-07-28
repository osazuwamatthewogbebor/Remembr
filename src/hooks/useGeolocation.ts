import { useState, useEffect, useMemo } from "react";
import { adjustTimeByHours } from "../utils/translations";

export function useGeolocation(appState: { reminders?: any[] } | null) {
  const [hourShift, setHourShift] = useState<number>(0);
  const [locationName, setLocationName] = useState<string>("");

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const lagosLongitude = 3.3792;
          const diff = longitude - lagosLongitude;
          const calculatedShift = Math.round(diff / 15);
          setHourShift(calculatedShift);
          setLocationName(`Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`);
          console.log(`Detected geolocation: Lat ${latitude}, Lng ${longitude}. Hour shift relative to Lagos: ${calculatedShift}`);
        },
        (err) => {
          console.warn("Geolocation access failed or denied, using default timezone:", err);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    }
  }, []);

  const adjustedReminders = useMemo(() => {
    if (!appState?.reminders) return [];
    if (hourShift === 0) return appState.reminders;
    return appState.reminders.map(r => ({
      ...r,
      time: adjustTimeByHours(r.time, hourShift)
    }));
  }, [appState?.reminders, hourShift]);

  return { hourShift, locationName, adjustedReminders };
}
