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
    patientName: "Loved One",
    reminders: [],
    contacts: [],
    homeAddress: "Lagos, Nigeria",
    homeCoordinates: { lat: 6.4952, lng: 3.3512 },
    activeNudge: null,
    preferredLanguage: "english",
    activeAlert: null,
    sosLogs: [],
    voiceJournals: [],
    patientPhotoBase64: null,
    identityAnchorMsg: "You are Loved One. You are safe. Your caregiver will be here soon.",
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

  return { state: getDefaultState(), userId: null };
}

export async function saveRequestState(req: express.Request, state: AppState, userId: string | null) {
  if (userId) {
    await saveUserState(userId, state);
  } else {
    saveState(state);
  }
}