import { apiGet, apiPost, apiDelete } from "./api";
import { AppState } from "../types";
import { Reminder, ReminderIcon, ReminderFrequency } from "../types";
import { Contact } from "../types";

export async function fetchState(authSession: { token: string; user: { id: string } } | null): Promise<AppState | null> {
  try {
    const response = await apiGet("/api/state", authSession);
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch {
    return null;
  }
}

export async function acknowledgeReminder(
  id: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost(`/api/reminders/${id}/acknowledge`, {
    acknowledgedAt: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
  }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function addReminder(
  title: string,
  time: string,
  icon: ReminderIcon,
  frequency: ReminderFrequency,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/reminders", { title, time, icon, frequency }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  const errData = await response.json();
  throw new Error(errData.error || "Failed to add reminder");
}

export async function clearAlert(authSession: { token: string; user: { id: string } } | null): Promise<AppState | null> {
  const response = await apiPost("/api/state/alert/clear", {}, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function triggerHelp(
  message: string,
  location: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/state/alert", { message, location }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function sendNudge(
  title: string,
  icon: ReminderIcon,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/nudge", { title, icon }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function resetState(authSession: { token: string; user: { id: string } } | null): Promise<AppState | null> {
  const response = await apiPost("/api/state/reset", {}, authSession);
  if (response.ok) {
    return await response.json();
  }
  return null;
}

export async function updateLanguage(
  language: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/state/language", { language }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function updateSettings(
  settings: {
    homeAddress?: string;
    patientName?: string;
    identityAnchorMsg?: string;
    patientPhotoBase64?: string | null;
    identityAnchorVoiceBase64?: string | null;
  },
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/state/settings", settings, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function updateReminderVoice(
  id: string,
  voiceBase64: string | null,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost(`/api/reminders/${id}/voice`, { voiceBase64 }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function updateContactVoice(
  id: string,
  voiceBase64: string | null,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost(`/api/contacts/${id}/voice`, { voiceBase64 }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function addContact(
  name: string,
  relationship: string,
  voiceIntro: string,
  avatarBase64: string | null,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/contacts", { name, relationship, voiceIntro, avatarBase64 }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  const errData = await response.json();
  throw new Error(errData.error || "Failed to add family contact.");
}

export async function deleteContact(
  id: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiDelete(`/api/contacts/${id}`, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function saveVoiceJournal(
  audioBase64: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/voice-journals", { audioBase64 }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  const errData = await response.json();
  throw new Error(errData.error || "Failed to upload voice journal.");
}

export async function bookRide(
  provider: "Uber" | "Bolt",
  destination: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/state/ride-request", { provider, destination }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}

export async function approveRide(
  id: string,
  message: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<{ state: AppState; rideUrl?: string } | null> {
  const response = await apiPost("/api/state/ride-request/approve", { id, approve: true, message }, authSession);
  if (response.ok) {
    return await response.json();
  }
  return null;
}

export async function rejectRide(
  id: string,
  authSession: { token: string; user: { id: string } } | null
): Promise<AppState | null> {
  const response = await apiPost("/api/state/ride-request/approve", { id, approve: false }, authSession);
  if (response.ok) {
    const data = await response.json();
    return data.state;
  }
  return null;
}
