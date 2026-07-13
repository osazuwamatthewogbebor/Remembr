import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabase: SupabaseClient | null = null;
let isDemoMode = true;

const url = (import.meta as any).env.VITE_SUPABASE_URL || "";
const key = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || "";

if (url && key) {
  try {
    supabase = createClient(url, key);
    isDemoMode = false;
    console.log("Supabase Client initialized with live cloud credentials.");
  } catch (err) {
    console.error("Error initializing live Supabase Client:", err);
  }
} else {
  console.log("No Supabase VITE_ variables found. Remembr running in offline/demo mode.");
}

export function getClientSupabase(): SupabaseClient | null {
  return supabase;
}

export function checkIsDemoMode(): boolean {
  return isDemoMode;
}
