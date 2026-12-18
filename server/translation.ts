import { getAi, getAiModel } from "./ai";
import { OFFLINE_TRANSLATIONS } from "../src/utils/translations";
import dotenv from "dotenv";
dotenv.config();

const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY || "";

export const translationCache: Record<string, Record<string, string>> = {};

// Cache version bump to invalidate old translations after system prompt changes
export const TRANSLATION_CACHE_VERSION = 2;

export function clearTranslationCache(): void {
  Object.keys(translationCache).forEach((lang) => delete translationCache[lang]);
}

export async function translateText(text: string, targetLanguage: string): Promise<string> {
  if (!targetLanguage || targetLanguage.toLowerCase() === "english") {
    return text;
  }
  
  const langKey = targetLanguage.toLowerCase();
  const lookupText = text.trim().toLowerCase();
  if (OFFLINE_TRANSLATIONS[langKey] && OFFLINE_TRANSLATIONS[langKey][lookupText]) {
    return OFFLINE_TRANSLATIONS[langKey][lookupText];
  }

  try {
    const systemInstruction = `You are an expert Nigerian translator. Translate this short task title or notification into the language or dialect "${targetLanguage}" (e.g. Hausa, Igbo, Yoruba, or Nigerian Pidgin). Keep it short, natural, comforting, and extremely easy to understand for a Nigerian elderly person with memory loss. Return ONLY the translated text. Do not write any other text, quotes, or explanations.`;
    const response = await getAi().models.generateContent({
      model: getAiModel(),
      contents: [{ parts: [{ text }] }],
      config: {
        systemInstruction: { parts: [{ text: systemInstruction }] },
      },
    });
    const result = response.text?.trim() || text;
    return result.replace(/^["']|["']$/g, "").trim();
  } catch (err: any) {
    const isRateLimited = err.status === 429 || (err.message && (err.message.includes("RESOURCE_EXHAUSTED") || err.message.includes("quota")));
    if (isRateLimited && MISTRAL_API_KEY) {
      console.warn("Gemini translation rate limited, attempting Mistral fallback");
      const mistralTranslation = await tryMistralTranslation(text, targetLanguage);
      if (mistralTranslation) {
        return mistralTranslation;
      }
    }
    console.error(`Failed to translate "${text}" to ${targetLanguage}:`, err);
    return text;
  }
}

async function tryMistralTranslation(text: string, targetLanguage: string): Promise<string | null> {
  if (!MISTRAL_API_KEY) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${MISTRAL_API_KEY}`,
      },
      body: JSON.stringify({
        model: "mistral-small-latest",
        messages: [
          {
            role: "system",
            content: `You are an expert Nigerian translator. Translate this short text into ${targetLanguage} (e.g. Nigerian Pidgin, Hausa, Igbo, Yoruba). Keep it short, natural, comforting, and easy to understand for an elderly person with memory loss. Return ONLY the translated text, no quotes or explanations.`,
          },
          { role: "user", content: text },
        ],
        temperature: 0.3,
        max_tokens: 200,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const data = await response.json();
    const result = data.choices?.[0]?.message?.content?.trim() || "";
    return result.replace(/^["']|["']$/g, "").trim() || null;
  } catch {
    return null;
  }
}

export async function getTranslation(text: string, targetLanguage: string): Promise<string> {
  if (!targetLanguage || targetLanguage.toLowerCase() === "english") return text;
  
  const cacheKey = `v${TRANSLATION_CACHE_VERSION}|${text}`;
  
  if (!translationCache[targetLanguage]) {
    translationCache[targetLanguage] = {};
  }
  
  if (translationCache[targetLanguage][cacheKey]) {
    return translationCache[targetLanguage][cacheKey];
  }
  
  const translated = await translateText(text, targetLanguage);
  translationCache[targetLanguage][cacheKey] = translated;
  return translated;
}

export async function getTranslatedState(state: any): Promise<any> {
  if (!state) return null;
  
  const lang = state.preferredLanguage || "english";
  if (lang === "english") return filterRemindersByFrequency(state);

  try {
    const translatedReminders = await Promise.all(
      state.reminders.map(async (r: any) => ({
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

export function filterRemindersByFrequency(state: any): any {
  const now = new Date();
  const dayIndex = now.getDay();
  const dayMap = { 0: "sun", 1: "mon", 2: "tue", 3: "wed", 4: "thu", 5: "fri", 6: "sat" };
  const currentDay = dayMap[dayIndex as keyof typeof dayMap];

  const reminders = Array.isArray(state.reminders) ? state.reminders : [];
  const filtered = reminders.filter((r: any) => {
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
