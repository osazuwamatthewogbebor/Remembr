import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { AppState, Reminder } from "../src/types";

// Lazy connection cache
let supabaseClient: SupabaseClient | null = null;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getSupabase(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Supabase environment variables are not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.");
  }

  if (supabaseClient) return supabaseClient;

  try {
    supabaseClient = createClient(url, key);
    return supabaseClient;
  } catch (err) {
    console.error("Error initializing Supabase client:", err);
    throw new Error("Failed to initialize Supabase client");
  }
}

export async function createProfile(
  email: string,
  password: string,
  options: { caregiverName?: string; patientName?: string; homeAddress?: string; passcode?: string } = {}
): Promise<{ id: string; token: string }> {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();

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

  if (!data.session) {
    throw new Error("Signup succeeded but no session returned. Please try signing in.");
  }

  const profilePayload = {
    id: userId,
    email: normalizedEmail,
    caregiver_name: options.caregiverName || null,
    patient_name: options.patientName || null,
    home_address: options.homeAddress || null,
    passcode: options.passcode || null,
    created_at: new Date().toISOString(),
  };

  const { error: profileError } = await supabase.from("profiles").upsert(profilePayload, { onConflict: "id" });
  if (profileError) console.warn("Profile upsert failed:", profileError.message);

  const token = data.session.access_token;
  return { id: userId, token };
}

export async function verifyProfile(email: string, password: string): Promise<{ id: string; token: string } | null> {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();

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
    const { error: profileError } = await supabase.from("profiles").upsert(profilePayload, { onConflict: "id" });
    if (profileError) console.warn("Profile upsert failed:", profileError.message);

    return { id: userId, token };
  } catch (err: any) {
    console.warn("Supabase auth signin failed:", err?.message || err);
    throw err;
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const normalizedEmail = normalizeEmail(email);
  const supabase = getSupabase();

  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo: `${process.env.VITE_APP_URL || "http://localhost:5173"}/reset-password`,
  });

  if (error) throw error;
}

export async function updatePassword(newPassword: string): Promise<void> {
  const supabase = getSupabase();

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// Default state template for new onboarded patients (empty - no demo data)
export function getDefaultOnboardedState(patientName: string, homeAddress: string = "Lagos, Nigeria"): AppState {
  return {
    patientName: patientName || "Loved One",
    reminders: [],
    contacts: [],
    homeAddress: homeAddress || "Lagos, Nigeria",
    homeCoordinates: { lat: 6.4952, lng: 3.3512 },
    activeNudge: null,
    preferredLanguage: "english",
    activeAlert: null,
    sosLogs: [],
    voiceJournals: [],
    patientPhotoBase64: null,
    identityAnchorMsg: `You are ${patientName || "Loved One"}. You are safe. Your caregiver will be here soon.`,
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  };
}

export function migrateReminders(reminders: Reminder[]): Reminder[] {
  return reminders.map(r => ({
    ...r,
    frequency: (r as any).frequency || "daily",
  }));
}

// Load AppState for a specific user ID from Supabase.
export async function loadUserState(userId: string): Promise<AppState | null> {
  const supabase = getSupabase();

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
      const state = data.state as AppState;
      if (state.reminders) {
        state.reminders = migrateReminders(state.reminders);
      }
      return state;
    }
  } catch (err) {
    console.error(`Failed to load state from Supabase for user ${userId}:`, err);
  }

  return null;
}

// Save AppState for a specific user ID using Supabase.
export async function saveUserState(userId: string, state: AppState): Promise<boolean> {
  const supabase = getSupabase();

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

// Verify a user using Supabase auth token or a device/demo token.
export async function verifyUserToken(token: string): Promise<string | null> {
  if (!token) return null;

  if (token.startsWith("device-token-")) {
    return token.replace("device-token-", "");
  }

  if (token === "demo-token-default") {
    return "demo-usr-default";
  }

  const supabase = getSupabase();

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

export async function getProfile(userId: string) {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("profiles")
    .select("caregiver_name, patient_name, home_address, passcode")
    .eq("id", userId)
    .single();

  if (error) {
    console.warn("Profile fetch failed:", error.message);
    return null;
  }

  return data;
}