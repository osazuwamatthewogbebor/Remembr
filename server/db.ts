import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "../src/types";
import fs from "fs";
import path from "path";

// Lazy connection cache
let supabaseClient: SupabaseClient | null = null;

const DB_PATH = path.join(process.cwd(), "remembr_data.json");

interface StoredUser {
  id: string;
  email: string;
  password: string;
  createdAt: string;
  caregiverName?: string;
  patientName?: string;
  homeAddress?: string;
  passcode?: string;
}

interface StoredPairing {
  id: string;
  ownerId: string;
  createdAt: string;
}

interface DataStore {
  users: Record<string, StoredUser>;
  pairings: Record<string, StoredPairing>;
  states: Record<string, AppState>;
}

function readDataStore(): DataStore {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { users: {}, pairings: {}, states: {} };
    }

    const raw = fs.readFileSync(DB_PATH, "utf8");
    if (!raw || !raw.trim()) {
      return { users: {}, pairings: {}, states: {} };
    }

    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || {},
      pairings: parsed.pairings || {},
      states: parsed.states || {},
    };
  } catch (err) {
    console.error("Failed to read local data store, falling back to empty store:", err);
    return { users: {}, pairings: {}, states: {} };
  }
}

function writeDataStore(store: DataStore) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write local data store:", err);
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createLocalUser(email: string, password: string, options: Partial<StoredUser> = {}): { id: string; token: string } {
  const store = readDataStore();
  const normalizedEmail = normalizeEmail(email);
  const existing = Object.values(store.users).find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    throw new Error("An account with that email already exists.");
  }

  const id = `local-${Math.random().toString(36).slice(2, 10)}`;
  const user: StoredUser = {
    id,
    email: normalizedEmail,
    password,
    createdAt: new Date().toISOString(),
    ...options,
  };

  store.users[id] = user;
  writeDataStore(store);

  return {
    id,
    token: `local-token-${id}`,
  };
}

export function verifyLocalUser(email: string, password: string): { id: string; token: string } | null {
  const store = readDataStore();
  const normalizedEmail = normalizeEmail(email);
  const user = Object.values(store.users).find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || user.password !== password) {
    return null;
  }
  return { id: user.id, token: `local-token-${user.id}` };
}

export async function createProfile(email: string, password: string, options: Partial<StoredUser> = {}): Promise<{ id: string; token: string }> {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();

  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            caregiver_name: options.caregiverName || null,
            patient_name: options.patientName || null,
            home_address: options.homeAddress || null,
            passcode: options.passcode || null,
          },
        },
      });

      if (error) throw error;
      if (!data.user) throw new Error("Signup failed: no user returned");

      const userId = data.user.id;

      const profilePayload = {
        id: userId,
        email: normalizedEmail,
        caregiver_name: options.caregiverName || null,
        patient_name: options.patientName || null,
        home_address: options.homeAddress || null,
        passcode: options.passcode || null,
        created_at: new Date().toISOString(),
      };

      const { error: profileError } = await supabase.from("profiles").upsert(profilePayload, { onConflict: "email" });
      if (profileError) console.warn("Profile upsert failed:", profileError.message);

      const token = data.session?.access_token || `supabase-token-${userId}`;
      return { id: userId, token };
    } catch (err: any) {
      console.warn("Supabase auth signup failed, falling back to local storage:", err?.message || err);
    }
  }

  return createLocalUser(normalizedEmail, password, options);
}

export async function verifyProfile(email: string, password: string): Promise<{ id: string; token: string } | null> {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();

  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) throw error;
      if (!data.user) return null;

      const userId = data.user.id;
      const token = data.session?.access_token || `supabase-token-${userId}`;

      const profilePayload = {
        id: userId,
        email: normalizedEmail,
        caregiver_name: data.user.user_metadata?.caregiver_name || null,
        patient_name: data.user.user_metadata?.patient_name || null,
        home_address: data.user.user_metadata?.home_address || null,
        passcode: data.user.user_metadata?.passcode || null,
      };
      const { error: profileError } = await supabase.from("profiles").upsert(profilePayload, { onConflict: "email" });
      if (profileError) console.warn("Profile upsert failed:", profileError.message);

      return { id: userId, token };
    } catch (err: any) {
      console.warn("Supabase auth signin failed:", err?.message || err);
    }
  }

  return verifyLocalUser(normalizedEmail, password);
}

export function createPairing(ownerId: string): string {
  const store = readDataStore();
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  store.pairings[code] = {
    id: code,
    ownerId,
    createdAt: new Date().toISOString(),
  };
  writeDataStore(store);
  return code;
}

// Returns all locally-stored user IDs (used by device pairing lookup when Supabase isn't configured)
export function getAllLocalUserIds(): string[] {
  return Object.keys(readDataStore().users);
}

export function resolvePairingOwner(code: string): string | null {
  const store = readDataStore();
  return store.pairings[code]?.ownerId || null;
}

export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_KEY;
  if (!url || !key) {
    if (!url || !key) {
      console.warn("Supabase environment variables are incomplete. Using local JSON fallback.");
    }
    return null;
  }

  if (supabaseClient) return supabaseClient;

  try {
    supabaseClient = createClient(url, key);
    return supabaseClient;
  } catch (err) {
    console.error("Error initializing Supabase client:", err);
    return null;
  }
}

// Default state template for new onboarded patients
export function getDefaultOnboardedState(patientName: string, homeAddress: string = "Lagos, Nigeria"): AppState {
  return {
    patientName: patientName || "Mama Ngozi",
    reminders: [
      {
        id: "rem-1",
        title: "Take your morning tablets",
        time: "08:00 AM",
        icon: "pill",
        acknowledged: false,
        acknowledgedAt: null,
      },
      {
        id: "rem-2",
        title: "Drink a glass of water",
        time: "11:30 AM",
        icon: "water",
        acknowledged: false,
        acknowledgedAt: null,
      },
      {
        id: "rem-3",
        title: "Chidi is visiting",
        time: "04:00 PM",
        icon: "person",
        acknowledged: false,
        acknowledgedAt: null,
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
      }
    ],
    homeAddress: homeAddress || "No. 12, Jane-Obioha Street, off Adeniran Ogunsanya, Surulere, Lagos, Nigeria",
    homeCoordinates: { lat: 6.4952, lng: 3.3512 },
    activeNudge: null,
    preferredLanguage: "english",
    activeAlert: null,
    sosLogs: [],
    voiceJournals: [],
    patientPhotoBase64: null,
    identityAnchorMsg: `You are ${patientName || "Mama Ngozi"}. You are safe. Your son Chidi is on his way.`,
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  };
}

// Load AppState for a specific user ID using the configured backend.
export async function loadUserState(userId: string): Promise<AppState | null> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("states")
        .select("state")
        .eq("user_id", userId)
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          console.log(`No state record found in Supabase for user ${userId}.`);
          return null;
        }
        console.error(`Failed to load state from Supabase for user ${userId}:`, error.message);
        return null;
      }

      if (data && data.state) {
        return data.state as AppState;
      }
    } catch (err) {
      console.error(`Failed to load state from Supabase for user ${userId}:`, err);
    }
  }

  return readDataStore().states[userId] || null;
}

// Save AppState for a specific user ID using the configured backend.
export async function saveUserState(userId: string, state: AppState): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { error } = await supabase
        .from("states")
        .upsert({
          user_id: userId,
          state: state,
          updated_at: new Date().toISOString()
        }, { onConflict: "user_id" });

      if (error) {
        console.error(`Failed to save state to Supabase for user ${userId}:`, error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error(`Failed to save state to Supabase for user ${userId}:`, err);
      return false;
    }
  }

  const store = readDataStore();
  store.states[userId] = state;
  writeDataStore(store);
  return true;
}

// Verify a user using Supabase auth token or a simple local token format.
export async function verifyUserToken(token: string): Promise<string | null> {
  if (!token) return null;

  if (token.startsWith("local-token-")) {
    return token.replace("local-token-", "");
  }

  if (token.startsWith("supabase-token-")) {
    const userId = token.replace("supabase-token-", "");
    const supabase = getSupabase();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.auth.getUser(userId);
      if (!error && data.user) return data.user.id;
    } catch (err) {
      console.warn("Supabase admin user lookup failed:", err);
    }
    const { data: profile } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (profile) return userId;
    return null;
  }

  const supabase = getSupabase();
  if (!supabase) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      console.warn("Supabase auth verification failed:", error?.message);
      return null;
    }
    return data.user.id;
  } catch (err) {
    console.error("Error verifying Supabase token:", err);
    return null;
  }
}
