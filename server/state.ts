import express from "express";
import { AppState, Reminder } from "../src/types";
import {
  loadUserState,
  saveUserState,
  verifyUserToken,
  getDefaultOnboardedState,
  getSupabase,
} from "./db";
import fs from "fs";
import path from "path";
import { parseTimeToMinutes } from "../src/utils/time";

const STORE_PATH = path.join(process.cwd(), "remembr_store.json");

export { getDefaultOnboardedState } from "./db";
export { parseTimeToMinutes } from "../src/utils/time";

export function getDefaultState(): AppState {
  return {
    patientName: "Mama Ngozi",
    reminders: [
      {
        id: "rem-1",
        title: "Take your morning tablets",
        time: "08:00 AM",
        icon: "pill",
        acknowledged: false,
        acknowledgedAt: null,
        frequency: "daily",
      },
      {
        id: "rem-2",
        title: "Drink a glass of water",
        time: "11:30 AM",
        icon: "water",
        acknowledged: false,
        acknowledgedAt: null,
        frequency: "daily",
      },
      {
        id: "rem-3",
        title: "Chidi is visiting",
        time: "04:00 PM",
        icon: "person",
        acknowledged: false,
        acknowledgedAt: null,
        frequency: "weekly",
      }
    ],
    contacts: [
      {
        id: "con-1",
        name: "Chidi",
        relationship: "Your Son",
        bgColor: "bg-amber-100 text-amber-800 border-amber-200",
        voiceIntro: "This is your son, Chidi. He visits you every weekend and loves your jollof rice.",
      },
      {
        id: "con-2",
        name: "Amaka",
        relationship: "Your Daughter",
        bgColor: "bg-teal-100 text-teal-800 border-teal-200",
        voiceIntro: "This is your daughter, Amaka. She lives in Lekki and calls you every evening.",
      },
      {
        id: "con-3",
        name: "Blessing",
        relationship: "Close Friend",
        bgColor: "bg-rose-100 text-rose-800 border-rose-200",
        voiceIntro: "This is your close friend, Blessing. You have been friends since high school in Enugu.",
      }
    ],
    homeAddress: "No. 12, Jane-Obioha Street, off Adeniran Ogunsanya, Surulere, Lagos, Nigeria",
    homeCoordinates: { lat: 6.4952, lng: 3.3512 },
    activeNudge: null,
    preferredLanguage: "english",
    activeAlert: null,
    sosLogs: [
      {
        message: "🚨 Emergency SOS! Mama Ngozi clicked 'Get Help'!",
        location: "Lat: 6.4952, Lng: 3.3512 (Adeniran Ogunsanya, Surulere)",
        timestamp: "Yesterday, 04:12 PM",
        resolved: true,
        resolvedAt: "04:18 PM",
      },
      {
        message: "🚨 Emergency SOS! Patient went outside geo-fence boundaries!",
        location: "Lat: 6.4975, Lng: 3.3530 (Adeniran Ogunsanya, Surulere)",
        timestamp: "3 days ago, 11:05 AM",
        resolved: true,
        resolvedAt: "11:22 AM",
      }
    ],
    voiceJournals: [
      {
        id: "vj-demo",
        timestamp: "Yesterday, 06:30 PM",
        audioBase64: ""
      }
    ],
    patientPhotoBase64: null,
    identityAnchorMsg: "You are Mama Ngozi. You are safe. Your son Chidi is on his way.",
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  };
}

export function loadState(): AppState {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Failed to load store, fallback to default:", err);
  }
  const defaultState = getDefaultState();
  saveState(defaultState);
  return defaultState;
}

export function saveState(state: AppState) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save store:", err);
  }
}

export function getDeviceCode(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const code = Math.abs(hash) % 900000 + 100000;
  return code.toString();
}

export async function getPatientNameForUser(userId: string): Promise<string> {
  const supabase = getSupabase();
  if (!supabase) return "Mama Ngozi";

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("patient_name")
      .eq("id", userId)
      .single();

    if (error || !data || !data.patient_name) {
      return "Mama Ngozi";
    }
    return data.patient_name;
  } catch {
    return "Mama Ngozi";
  }
}

export async function getPasscodeForUser(userId: string): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("passcode")
      .eq("id", userId)
      .single();

    if (error || !data || !data.passcode) {
      return null;
    }
    return data.passcode;
  } catch {
    return null;
  }
}

export async function getRequestState(req: express.Request): Promise<{ state: AppState; userId: string | null }> {
  const authHeader = req.headers.authorization || req.headers["x-user-id"];
  let userId: string | null = null;

  if (authHeader && typeof authHeader === "string") {
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      userId = await verifyUserToken(token);
    } else {
      userId = authHeader;
    }
  }

  if (userId) {
    const pairingOwner = req.headers["x-pairing-owner"];
    const effectiveUserId = typeof pairingOwner === "string" && pairingOwner ? pairingOwner : userId;

    let state = await loadUserState(effectiveUserId);
    if (!state) {
      const patientName = await getPatientNameForUser(effectiveUserId);
      state = getDefaultOnboardedState(patientName);
      await saveUserState(effectiveUserId, state);
    }

    const passcode = await getPasscodeForUser(effectiveUserId);
    const pairingCode = getDeviceCode(effectiveUserId);
    if (passcode && !state.passcode) {
      state = { ...state, passcode };
    }
    if (!state.pairingCode) {
      state = { ...state, pairingCode };
    }
    return { state, userId: effectiveUserId };
  }

  return { state: loadState(), userId: null };
}

export async function saveRequestState(req: express.Request, state: AppState, userId: string | null) {
  if (userId) {
    await saveUserState(userId, state);
  } else {
    saveState(state);
  }
}
