export function parseTimeToMinutes(timeStr: string): number {
  const cleaned = timeStr.trim().toUpperCase();
  const isPM = cleaned.endsWith("PM");
  const isAM = cleaned.endsWith("AM");
  
  let timeOnly = cleaned.replace(/AM|PM/g, "").trim();
  const parts = timeOnly.split(":");
  if (parts.length < 2) return 0;
  
  let hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  
  if (isPM && hours < 12) {
    hours += 12;
  } else if (isAM && hours === 12) {
    hours = 0;
  }
  return hours * 60 + minutes;
}
