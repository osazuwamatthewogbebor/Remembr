import { createClient, SupabaseClient } from "@supabase/supabase-js";

let supabase: SupabaseClient | null = null;

const url = (import.meta as any).env.VITE_SUPABASE_URL || "";
const key = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || "";

if (url && key) {
  try {
    supabase = createClient(url, key);
    console.log("Supabase Client initialized with live cloud credentials.");
  } catch (err) {
    console.error("Error initializing live Supabase Client:", err);
  }
} else {
  console.warn("Supabase VITE_ variables not found. Auth will not work without Supabase configuration.");
}

export function getClientSupabase(): SupabaseClient | null {
  return supabase;
}

export function checkIsDemoMode(): boolean {
  return false;
}