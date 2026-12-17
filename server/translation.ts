import { getAi, getAiModel } from "./ai";
import { OFFLINE_TRANSLATIONS } from "../src/utils/translations";

export const translationCache: Record<string, Record<string, string>> = {};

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
    const prompt = `You are an expert Nigerian translator. Translate this short task title or notification ("${text}") into the language or dialect "${targetLanguage}" (e.g. Hausa, Igbo, Yoruba, or Nigerian Pidgin). Keep it short, natural, comforting, and extremely easy to understand for a Nigerian elderly person with memory loss. Return ONLY the translated text. Do not write any other text, quotes, or explanations.`;
      const response = await getAi().models.generateContent({
      model: getAiModel(),
      contents: [{ parts: [{ text: prompt }] }],
    });
    const result = response.text?.trim() || text;
    return result.replace(/^["']|["']$/g, "").trim();
  } catch (err) {
    console.error(`Failed to translate "${text}" to ${targetLanguage}:`, err);
    return text;
  }
}

export async function getTranslation(text: string, targetLanguage: string): Promise<string> {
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
