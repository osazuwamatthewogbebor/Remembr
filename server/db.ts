import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "../src/types";

// Lazy connection cache
let supabaseClient: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.warn("SUPABASE_URL or SUPABASE_ANON_KEY not configured. Supabase Auth disabled.");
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

// Load AppState for a specific user ID using Supabase
export async function loadUserState(userId: string): Promise<AppState | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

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
  return null;
}

// Save AppState for a specific user ID using Supabase
export async function saveUserState(userId: string, state: AppState): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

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

// Verify a user using Supabase auth token
export async function verifyUserToken(token: string): Promise<string | null> {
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
