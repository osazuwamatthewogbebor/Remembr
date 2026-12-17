import express from "express";
import { GoogleGenAI, Modality } from "@google/genai";
import { getAi } from "./ai";
import dotenv from "dotenv";
dotenv.config();


const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY || "";
if (!MISTRAL_API_KEY) {
  console.warn("Mistral API key not configured, TTS fallback unavailable");
}

// Model names from environment variables with defaults (updated for current free tier models)
const GEMINI_TTS_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-preview-tts";
const MISTRAL_TTS_MODEL = process.env.MISTRAL_MODEL || "voxtral-mini-2507";

export const ttsCache = new Map<string, { audio: string; timestamp: number }>();
export const TTS_CACHE_TTL = 60 * 60 * 1000;

export async function tryMistralTTS(text: string): Promise<string | null> {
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
        model: MISTRAL_TTS_MODEL,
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

export async function handleTTSRoute(req: express.Request, res: express.Response): Promise<void> {
  const { text, lang } = req.body;
  if (!text) {
    res.status(400).json({ error: "Text is required for speech generation" });
    return;
  }

  const cacheKey = `${text}|${lang || "english"}`;
  const cached = ttsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TTS_CACHE_TTL) {
    res.json({ audio: cached.audio });
    return;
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

    const response = await getAi().models.generateContent({
      model: GEMINI_TTS_MODEL,
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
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
    const isNetworkOrServerError = !error.status || error.status >= 500;

    if (isQuotaExceeded || isNetworkOrServerError) {
      console.warn("Gemini TTS unavailable, attempting Mistral English fallback");
      const mistralAudio = await tryMistralTTS(text);
      if (mistralAudio) {
        res.json({ audio: mistralAudio, englishOnly: true });
        return;
      }
    }
    console.error("Gemini TTS API error:", error);
    res.status(500).json({ error: error.message || "An error occurred with Gemini TTS generation", englishOnly: true });
  }
}
