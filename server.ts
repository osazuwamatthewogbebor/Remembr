import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Modality } from "@google/genai";
import dotenv from "dotenv";
import { AppState, Reminder, ReminderFrequency, Contact } from "./src/types";
import { loadUserState, saveUserState, verifyUserToken, getDefaultOnboardedState, getSupabase, createProfile, verifyProfile } from "./server/db";

// Load environment variables
dotenv.config();

// Mistral TTS fallback — only used when Gemini quota is exceeded
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY || "";
if (!MISTRAL_API_KEY) {
  console.warn("Mistral API key not configured, TTS fallback unavailable");
}

async function tryMistralTTS(text: string): Promise<string | null> {
  if (!MISTRAL_API_KEY) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const response = await fetch("https://api.mistral.ai/v1/audio/speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${MISTRAL_API_KEY}`,
      },
      body: JSON.stringify({
        model: "voxtral-mini-tts-2603",
        input: text,
        response_format: "mp3",
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const data = await response.arrayBuffer();
    const base64 = Buffer.from(data).toString("base64");
    return base64;
  } catch {
    return null;
  }
}

export const app = express();
const PORT = 5000;
const STORE_PATH = path.join(process.cwd(), "remembr_store.json");

// TTS audio cache — keyed by "text|lang", valid for 1 hour
const ttsCache = new Map<string, { audio: string; timestamp: number }>();
const TTS_CACHE_TTL = 60 * 60 * 1000;

// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini SDK
// Use process.env.GEMINI_API_KEY. It must set User-Agent header to 'aistudio-build'
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function getDefaultState(): AppState {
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
        audioBase64: "" // Empty base64 means demo mode, will generate simulated comfort speech playback in client
      }
    ],
    patientPhotoBase64: null,
    identityAnchorMsg: "You are Mama Ngozi. You are safe. Your son Chidi is on his way.",
    identityAnchorVoiceBase64: null,
    rideRequests: [],
  };
}

// Convert string time to minutes since midnight for event distance validation
function parseTimeToMinutes(timeStr: string): number {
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

// Ensure database/store file exists
function loadState(): AppState {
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

function saveState(state: AppState) {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to save store:", err);
  }
}

function getDeviceCode(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const code = Math.abs(hash) % 900000 + 100000;
  return code.toString();
}

const translationCache: Record<string, Record<string, string>> = {};

const OFFLINE_TRANSLATIONS: Record<string, Record<string, string>> = {
  pidgin: {
    "take your morning tablets": "Take your morning medicine",
    "drink a glass of water": "Drink glass of water",
    "chidi is visiting": "Chidi dey come visit you today",
    "call emeka by 6pm": "Call Emeka by 6pm"
  },
  hausa: {
    "take your morning tablets": "Sha kwayoyin safe",
    "drink a glass of water": "Sha gilashin ruwa",
    "chidi is visiting": "Chidi yana kawo muku ziyara yau",
    "call emeka by 6pm": "Kira Emeka da karfe 6 na yamma"
  },
  igbo: {
    "take your morning tablets": "Ṅụọ ọgwụ ụtụtụ gị",
    "drink a glass of water": "Ṅụọ otu iko mmiri",
    "chidi is visiting": "Chidi na-abịa leta gị taa",
    "call emeka by 6pm": "Kpọọ Emeka n'elekere isii nke mgbede"
  },
  yoruba: {
    "take your morning tablets": "Lo ogun owurọ rẹ",
    "drink a glass of water": "Mu ife omi kan",
    "chidi is visiting": "Chidi n bọ wa bẹ ọ wo loni",
    "call emeka by 6pm": "Pe Emeka ni ago mẹfa iṣẹju"
  }
};

async function translateText(text: string, targetLanguage: string): Promise<string> {
  if (!targetLanguage || targetLanguage.toLowerCase() === "english") {
    return text;
  }
  
  const langKey = targetLanguage.toLowerCase();
  const lookupText = text.trim().toLowerCase();
  if (OFFLINE_TRANSLATIONS[langKey] && OFFLINE_TRANSLATIONS[langKey][lookupText]) {
    return OFFLINE_TRANSLATIONS[langKey][lookupText];
  }

  try {
    const prompt = `You are an expert Nigerian translator. Translate this short task title or notification ("${text}") into the language or dialect "${targetLanguage}" (e.g. Hausa, Igbo, Yoruba, or Nigerian Pidgin). Keep it short, natural, comforting, and extremely easy to understand for a Nigerian elderly person with memory loss. Return ONLY the translated text. Do not write any other text, quotes, or explanations.`;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: prompt }] }],
    });
    const result = response.text?.trim() || text;
    // Strip quotes if Gemini wrapped them
    return result.replace(/^["']|["']$/g, "").trim();
  } catch (err) {
    console.error(`Failed to translate "${text}" to ${targetLanguage}:`, err);
    return text;
  }
}

async function getTranslation(text: string, targetLanguage: string): Promise<string> {
  if (!targetLanguage || targetLanguage.toLowerCase() === "english") return text;
  
  if (!translationCache[targetLanguage]) {
    translationCache[targetLanguage] = {};
  }
  
  if (translationCache[targetLanguage][text]) {
    return translationCache[targetLanguage][text];
  }
  
  const translated = await translateText(text, targetLanguage);
  translationCache[targetLanguage][text] = translated;
  return translated;
}

async function getTranslatedState(state: AppState): Promise<AppState> {
  const lang = state.preferredLanguage || "english";
  if (lang === "english") return filterRemindersByFrequency(state);

  try {
    const translatedReminders = await Promise.all(
      state.reminders.map(async (r) => ({
        ...r,
        title: await getTranslation(r.title, lang),
      }))
    );

    let translatedActiveNudge = null;
    if (state.activeNudge) {
      translatedActiveNudge = {
        ...state.activeNudge,
        title: await getTranslation(state.activeNudge.title, lang),
      };
    }

    const filteredState = {
      ...state,
      reminders: translatedReminders,
      activeNudge: translatedActiveNudge,
    };
    return filterRemindersByFrequency(filteredState);
  } catch (err) {
    console.error("Failed to translate state:", err);
    return filterRemindersByFrequency(state);
  }
}

function filterRemindersByFrequency(state: AppState): AppState {
  const now = new Date();
  const dayIndex = now.getDay();
  const dayMap = { 0: "sun", 1: "mon", 2: "tue", 3: "wed", 4: "thu", 5: "fri", 6: "sat" };
  const currentDay = dayMap[dayIndex as keyof typeof dayMap];

  const filtered = state.reminders.filter((r) => {
    switch (r.frequency) {
      case "once":
        return !r.acknowledged;
      case "daily":
        return true;
      case "weekly":
        return dayIndex >= 1 && dayIndex <= 5;
      case "mon":
      case "tue":
      case "wed":
      case "thu":
      case "fri":
      case "sat":
      case "sun":
        return currentDay === r.frequency;
      default:
        return true;
    }
  });

  return { ...state, reminders: filtered };
}

async function getPatientNameForUser(userId: string): Promise<string> {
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

async function getRequestState(req: express.Request): Promise<{ state: AppState; userId: string | null }> {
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
    return { state, userId: effectiveUserId };
  }

  return { state: loadState(), userId: null };
}

async function saveRequestState(req: express.Request, state: AppState, userId: string | null) {
  if (userId) {
    await saveUserState(userId, state);
  } else {
    saveState(state);
  }
}

// API Routes
let cachedWisdom = "";
let lastWisdomFetchTime = 0;

app.get("/api/caregiver/wisdom", async (req, res) => {
  const now = Date.now();
  if (cachedWisdom && (now - lastWisdomFetchTime < 12 * 60 * 60 * 1000)) {
    return res.json({ wisdom: cachedWisdom });
  }

  try {
    const prompt = "Generate a short, extremely comforting, inspiring, and practical daily encouraging tip for an elder-caregiver managing a patient with memory loss (amnesia) in Nigeria. The tone should be warm, respectful, deeply empathetic, and supportive. Focus on self-care, patience, and honoring the relationship. Keep the response brief (max 2-3 sentences). Do not include any formatting, titles, quotes, or markdown. Return only the plain comforting tip.";
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ parts: [{ text: prompt }] }],
    });
    
    const tip = response.text?.trim() || "You are doing an incredibly noble thing. Your patience is a beautiful act of love.";
    cachedWisdom = tip.replace(/^["']|["']$/g, "").trim();
    lastWisdomFetchTime = now;
    res.json({ wisdom: cachedWisdom });
  } catch (err) {
    console.error("Failed to generate caregiver wisdom:", err);
    res.json({ wisdom: "You are the anchor in their storm. Do not forget to be gentle with yourself, too. Your care is a beautiful expression of love." });
  }
});

app.get("/api/device/code", async (req, res) => {
  const { userId } = await getRequestState(req);
  if (!userId) {
    return res.json({ code: "123456" });
  }
  res.json({ code: getDeviceCode(userId) });
});

app.post("/api/device/setup", async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ error: "Code is required" });
  }

  if (code === "123456" || code === "482910") {
    const state = loadState();
    return res.json({
      success: true,
      userId: "demo-usr-default",
      token: "demo-token-default",
      state: await getTranslatedState(state)
    });
  }

  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase.from("states").select("user_id, state");
      if (!error && data) {
        for (const row of data) {
          if (row.user_id && getDeviceCode(row.user_id) === code) {
            return res.json({
              success: true,
              userId: row.user_id,
              token: `device-token-${row.user_id}`,
              state: await getTranslatedState(row.state as AppState)
            });
          }
        }
      }
    } catch (err) {
      console.error("Error during device code lookup with Supabase:", err);
    }
  }

  const fallbackCode = getDeviceCode("demo-usr-default");
  if (code === fallbackCode) {
    const state = loadState();
    return res.json({
      success: true,
      userId: "demo-usr-default",
      token: "demo-token-default",
      state: await getTranslatedState(state)
    });
  }

  res.status(404).json({ error: "Invalid device connection code. Please check and try again." });
});

app.post("/api/state/identity", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { identityAnchorMsg, patientPhotoBase64, identityAnchorVoiceBase64 } = req.body;

  if (identityAnchorMsg !== undefined) {
    state.identityAnchorMsg = identityAnchorMsg;
  }
  if (patientPhotoBase64 !== undefined) {
    state.patientPhotoBase64 = patientPhotoBase64;
  }
  if (identityAnchorVoiceBase64 !== undefined) {
    state.identityAnchorVoiceBase64 = identityAnchorVoiceBase64;
  }

  await saveRequestState(req, state, userId);
  res.json({ success: true, state: await getTranslatedState(state) });
});

app.post("/api/state/ride-request", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { provider, destination } = req.body;

  if (!provider || !destination) {
    return res.status(400).json({ error: "Provider and destination are required" });
  }

  const newRequest = {
    id: `ride-${Date.now()}`,
    status: "pending" as const,
    provider,
    destination,
    timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)"
  };

  if (!state.rideRequests) {
    state.rideRequests = [];
  }
  state.rideRequests.unshift(newRequest);

  await saveRequestState(req, state, userId);
  res.json({ success: true, state: await getTranslatedState(state), rideRequest: newRequest });
});

app.post("/api/state/ride-request/approve", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { id, approve, message } = req.body;

  if (!id) {
    return res.status(400).json({ error: "Request ID is required" });
  }

  if (!state.rideRequests) {
    state.rideRequests = [];
  }

  const request = state.rideRequests.find(r => r.id === id);
  if (!request) {
    return res.status(404).json({ error: "Ride request not found" });
  }

  request.status = approve ? "approved" : "rejected";
  if (message) {
    request.caregiverMessage = message;
  }

  if (approve) {
    const encodedDest = encodeURIComponent(request.destination);
    if (request.provider === "Uber") {
      request.rideUrl = `https://m.uber.com/ul/?action=setPickup&dropoff[formatted_address]=${encodedDest}`;
    } else if (request.provider === "Bolt") {
      request.rideUrl = `https://bolt.eu/ride?destination=${encodedDest}`;
    }
  }

  await saveRequestState(req, state, userId);
  res.json({ success: true, state: await getTranslatedState(state), rideUrl: request.rideUrl || null });
});

app.get("/api/state", async (req, res) => {
  const { state } = await getRequestState(req);
  const translated = await getTranslatedState(state);
  res.json(translated);
});

app.post("/api/auth/signup", async (req, res) => {
  const { email, password, caregiverName, patientName, homeAddress, passcode } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const session = await createProfile(email, password, {
      caregiverName,
      patientName,
      homeAddress,
      passcode,
    });

    res.json({
      success: true,
      user: { id: session.id, email },
      token: session.token,
      pairingCode: getDeviceCode(session.id),
    });
  } catch (err: any) {
    console.error("Signup failed:", err);
    res.status(400).json({ error: err.message || "Signup failed." });
  }
});

app.post("/api/auth/signin", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const session = await verifyProfile(email, password);
    if (!session) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    res.json({
      success: true,
      user: { id: session.id, email },
      token: session.token,
      pairingCode: getDeviceCode(session.id),
    });
  } catch (err: any) {
    console.error("Signin failed:", err);
    res.status(401).json({ error: err.message || "Signin failed." });
  }
});

app.post("/api/state/onboard", async (req, res) => {
  const { patientName, homeAddress } = req.body;
  const authHeader = req.headers.authorization;
  let userId: string | null = null;
  
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    userId = await verifyUserToken(token);
  }
  
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized. Please sign in with Supabase first." });
  }

  const newState = getDefaultOnboardedState(patientName, homeAddress);
  await saveUserState(userId, newState);
  res.json({ success: true, state: newState });
});

app.post("/api/state/reset", async (req, res) => {
  const { userId } = await getRequestState(req);
  const defaultState = getDefaultState();
  if (userId) {
    await saveUserState(userId, defaultState);
  } else {
    saveState(defaultState);
  }
  const translated = await getTranslatedState(defaultState);
  res.json(translated);
});

app.post("/api/reminders", async (req, res) => {
   const { state, userId } = await getRequestState(req);
   const { title, time, icon, frequency } = req.body;
   if (!title || !time || !icon) {
     return res.status(400).json({ error: "Missing required fields: title, time, icon" });
   }

   const reminderFrequency: ReminderFrequency = (frequency && ["once","daily","weekly","mon","tue","wed","thu","fri","sat","sun"].includes(frequency)) ? frequency : "daily";

   // Validate 15 minutes event distance to avoid overwhelming the patient
   const newMinutes = parseTimeToMinutes(time);
   const conflict = state.reminders.find(r => {
     if (r.acknowledged) return false; // completed tasks don't overlap/overwhelm
     const existingMinutes = parseTimeToMinutes(r.time);
     const diff = Math.abs(newMinutes - existingMinutes);
     return diff < 15;
   });

   if (conflict) {
     return res.status(400).json({
       error: `Scheduling Conflict! A pending task ("${conflict.title}" at ${conflict.time}) is within 15 minutes of this time. Please select a time at least 15 minutes apart to avoid overwhelming ${state.patientName || "Mama Ngozi"}.`
     });
   }

   const newReminder: Reminder = {
     id: `rem-${Date.now()}`,
     title,
     time,
     icon,
     acknowledged: false,
     acknowledgedAt: null,
     frequency: reminderFrequency,
   };

  state.reminders.push(newReminder);
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

app.post("/api/reminders/:id/acknowledge", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { id } = req.params;
  const { acknowledgedAt } = req.body;

  let reminder = state.reminders.find(r => r.id === id);
  if (!reminder && state.activeNudge && state.activeNudge.id === id) {
    reminder = state.activeNudge;
  }

  if (!reminder) {
    return res.status(404).json({ error: "Reminder not found" });
  }

  reminder.acknowledged = true;
  reminder.acknowledgedAt = acknowledgedAt || new Date().toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' });

  // If this was the active nudge, clear it
  if (state.activeNudge && state.activeNudge.id === id) {
    state.activeNudge = null;
  }

  // Remove "once" reminders after acknowledgment so they don't show again
  if (reminder.frequency === "once") {
    state.reminders = state.reminders.filter(r => r.id !== id);
  }

  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Sends a custom nudge (immediate notification simulation)
app.post("/api/nudge", async (req, res) => {
   const { state, userId } = await getRequestState(req);
   const { title, icon, frequency } = req.body;
   
   if (!title) {
     return res.status(400).json({ error: "Title is required for a nudge" });
   }

   const nudgeFrequency: ReminderFrequency = (frequency && ["once","daily","weekly","mon","tue","wed","thu","fri","sat","sun"].includes(frequency)) ? frequency : "daily";

   const frequencyLabel = nudgeFrequency === "daily" ? "daily" : nudgeFrequency === "once" ? "one-time" : nudgeFrequency;

   const nudgeReminder: Reminder = {
     id: `nudge-${Date.now()}`,
     title: `[${frequencyLabel}] ${title}`,
     time: "Now",
     icon: icon || "bell",
     acknowledged: false,
     acknowledgedAt: null,
     frequency: nudgeFrequency,
   };

   state.activeNudge = nudgeReminder;
   await saveRequestState(req, state, userId);
   const translated = await getTranslatedState(state);
   res.json({ success: true, state: translated });
 });

app.post("/api/nudge/clear", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  state.activeNudge = null;
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

app.post("/api/state/alert", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { message, location } = req.body;
  const timestamp = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)";
  
  const newAlert = {
    message: message || "Emergency SOS Triggered",
    location: location || "Unknown Location",
    timestamp: timestamp,
    resolved: false,
    resolvedAt: null,
  };
  
  state.activeAlert = newAlert;
  if (!state.sosLogs) state.sosLogs = [];
  state.sosLogs.unshift(newAlert);
  
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

app.post("/api/state/alert/clear", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  
  if (state.activeAlert) {
    const resolvedTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    if (!state.sosLogs) state.sosLogs = [];
    const activeInLogs = state.sosLogs.find(
      log => log.timestamp === state.activeAlert?.timestamp && !log.resolved
    );
    if (activeInLogs) {
      activeInLogs.resolved = true;
      activeInLogs.resolvedAt = resolvedTime;
    } else {
      const firstUnresolved = state.sosLogs.find(l => !l.resolved);
      if (firstUnresolved) {
        firstUnresolved.resolved = true;
        firstUnresolved.resolvedAt = resolvedTime;
      }
    }
  }
  
  state.activeAlert = null;
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Update general patient/caregiver state settings
app.post("/api/state/settings", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { homeAddress, patientName, identityAnchorMsg, patientPhotoBase64, identityAnchorVoiceBase64 } = req.body;

  if (homeAddress !== undefined) state.homeAddress = homeAddress;
  if (patientName !== undefined) state.patientName = patientName;
  if (identityAnchorMsg !== undefined) state.identityAnchorMsg = identityAnchorMsg;
  if (patientPhotoBase64 !== undefined) state.patientPhotoBase64 = patientPhotoBase64;
  if (identityAnchorVoiceBase64 !== undefined) state.identityAnchorVoiceBase64 = identityAnchorVoiceBase64;

  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Set patient's preferred language
app.post("/api/state/language", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { language } = req.body;
  if (!language) {
    return res.status(400).json({ error: "Language is required" });
  }
  state.preferredLanguage = language;
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Update custom recorded caregiver voice for a reminder
app.post("/api/reminders/:id/voice", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { id } = req.params;
  const { voiceBase64 } = req.body;

  const reminder = state.reminders.find(r => r.id === id);
  if (!reminder) {
    return res.status(404).json({ error: "Reminder not found" });
  }

  reminder.voiceBase64 = voiceBase64; // can be data URL or undefined/null to clear
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Update custom recorded caregiver voice for a contact
app.post("/api/contacts/:id/voice", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { id } = req.params;
  const { voiceBase64 } = req.body;

  const contact = state.contacts.find(c => c.id === id);
  if (!contact) {
    return res.status(404).json({ error: "Contact not found" });
  }

  contact.voiceBase64 = voiceBase64; // can be data URL or undefined/null to clear
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Add a new family contact
app.post("/api/contacts", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { name, relationship, voiceIntro, avatarBase64, voiceBase64 } = req.body;
  if (!name || !relationship || !voiceIntro) {
    return res.status(400).json({ error: "Name, relationship, and description are required." });
  }

  const bgColors = [
    "bg-amber-100 text-amber-800 border-amber-200",
    "bg-teal-100 text-teal-800 border-teal-200",
    "bg-rose-100 text-rose-800 border-rose-200",
    "bg-emerald-100 text-emerald-800 border-emerald-200",
    "bg-indigo-100 text-indigo-800 border-indigo-200",
    "bg-orange-100 text-orange-800 border-orange-200",
    "bg-purple-100 text-purple-800 border-purple-200",
  ];
  const selectedBg = bgColors[state.contacts.length % bgColors.length];

  const newContact: Contact = {
    id: `con-${Date.now()}`,
    name,
    relationship,
    bgColor: selectedBg,
    voiceIntro,
    voiceBase64: voiceBase64 || null,
    avatarBase64: avatarBase64 || null,
  };

  state.contacts.push(newContact);
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Delete a family contact
app.delete("/api/contacts/:id", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { id } = req.params;
  const index = state.contacts.findIndex(c => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: "Contact not found." });
  }

  state.contacts.splice(index, 1);
  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Add a new Voice Journal entry
app.post("/api/voice-journals", async (req, res) => {
  const { state, userId } = await getRequestState(req);
  const { audioBase64 } = req.body;
  if (!audioBase64) {
    return res.status(400).json({ error: "audioBase64 is required" });
  }

  const timestamp = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)";
  
  if (!state.voiceJournals) {
    state.voiceJournals = [];
  }

  const newJournal = {
    id: `vj-${Date.now()}`,
    timestamp,
    audioBase64,
  };

  state.voiceJournals.unshift(newJournal);

  await saveRequestState(req, state, userId);
  const translated = await getTranslatedState(state);
  res.json({ success: true, state: translated });
});

// Text-to-speech API using Gemini's gemini-3.1-flash-tts-preview model with dynamic translation
app.post("/api/tts", async (req, res) => {
  const { text, lang } = req.body;
  if (!text) {
    return res.status(400).json({ error: "Text is required for speech generation" });
  }

  const cacheKey = `${text}|${lang || "english"}`;
  const cached = ttsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TTS_CACHE_TTL) {
    return res.json({ audio: cached.audio });
  }

  try {
    let finalPrompt = `You are a warm, reassuring elder-care assistant speaking with a rich, authentic Nigerian English accent. Speak this text slowly, gently, and reassuringly: "${text}"`;
    if (lang && lang !== "english") {
      let targetLang = lang;
      let extraInstructions = "";
      if (lang === "pidgin") {
        targetLang = "Nigerian Pidgin English (Broken English)";
        extraInstructions = " Ensure it uses authentic Nigerian Pidgin grammar and comforting words like 'No worry, you dey safe with us', 'how body', 'make you', without sounding like Yoruba or Hausa.";
      }
      finalPrompt = `You are a warm, reassuring companion speaking to a Nigerian elder with memory loss. Translate this message accurately, warmly, and naturally into ${targetLang}.${extraInstructions} Speak the translated text slowly, clearly, gently, and comfortingly with an authentic, rich, local accent. Do NOT output any English translation or explanation in your speech, only speak the translated text itself. Text to translate and speak: "${text}"`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" }, // 'Kore' is warm and pleasant
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      ttsCache.set(cacheKey, { audio: base64Audio, timestamp: Date.now() });
      res.json({ audio: base64Audio });
    } else {
      res.status(500).json({ error: "Could not retrieve audio content from Gemini" });
    }
  } catch (error: any) {
    const isQuotaExceeded =
      error.status === 429 ||
      (error.message && (error.message.includes("RESOURCE_EXHAUSTED") || error.message.includes("quota")));
    if (isQuotaExceeded) {
      console.warn("Gemini TTS quota exceeded, attempting Mistral fallback");
      if (lang === "english" || !lang) {
        const mistralAudio = await tryMistralTTS(text);
        if (mistralAudio) {
          return res.json({ audio: mistralAudio, quotaExceeded: true });
        }
      }
      return res.json({ audio: "", fallbackUnavailable: true });
    }
    console.error("Gemini TTS API error:", error);
    res.status(500).json({ error: error.message || "An error occurred with Gemini TTS generation" });
  }
});

// Setup Vite Dev Server / Static Asset Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// When deployed to Vercel, skip starting a persistent server and let
// the `api/` serverless handler mount the `app` instead.
if (!process.env.VERCEL) {
  startServer();
} else {
  console.log("Detected Vercel environment — not starting local Express server.");
}
