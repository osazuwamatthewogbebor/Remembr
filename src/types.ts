export type ReminderIcon = 'pill' | 'water' | 'person' | 'food' | 'phone' | 'heart' | 'clock';

export type ReminderFrequency = "once" | "daily" | "weekly" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface Reminder {
  id: string;
  title: string;
  time: string; // e.g. "08:00 AM" or "04:00 PM"
  icon: ReminderIcon;
  acknowledged: boolean;
  acknowledgedAt: string | null;
  voiceBase64?: string; // Caregiver's custom recorded voice
  frequency: ReminderFrequency;
}

export interface Contact {
  id: string;
  name: string;
  relationship: string;
  bgColor: string; // Tailwind background color class, e.g., 'bg-orange-100 text-orange-700'
  voiceIntro: string; // Text to read aloud, e.g. "This is your son, Chidi"
  voiceBase64?: string | null; // Caregiver's custom recorded voice
  avatarBase64?: string | null; // Custom uploaded profile picture as base64
}

export interface ActiveAlert {
  message: string;
  location?: string;
  timestamp: string;
  resolved?: boolean;
  resolvedAt?: string | null;
}

export interface VoiceJournal {
  id: string;
  timestamp: string; // e.g., "Today, 10:15 AM"
  audioBase64: string; // Base64 audio string or data URL
}

export interface RideRequest {
  id: string;
  status: "pending" | "approved" | "rejected";
  provider: "Uber" | "Bolt";
  timestamp: string;
  destination: string;
  caregiverMessage?: string;
  rideUrl?: string;
}

export interface AppState {
  patientName: string;
  reminders: Reminder[];
  contacts: Contact[];
  homeAddress: string;
  homeCoordinates: { lat: number; lng: number };
  activeNudge: Reminder | null; // For simulating live caregiver nudges
  preferredLanguage?: 'english' | 'hausa' | 'igbo' | 'yoruba' | 'pidgin';
  activeAlert?: ActiveAlert | null; // Live patient security emergency/SOS alerts
  sosLogs?: ActiveAlert[];
  voiceJournals?: VoiceJournal[];
  patientPhotoBase64?: string | null;
  identityAnchorMsg?: string;
  identityAnchorVoiceBase64?: string | null;
  rideRequests?: RideRequest[];
  passcode?: string;
  pairingCode?: string;
}
