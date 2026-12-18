import express from "express";
import { Modality } from "@google/genai";
import { getAi, getTtsModel } from "./ai";
import { getTranslation } from "./translation";
import dotenv from "dotenv";
dotenv.config();


const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY || "";
if (!MISTRAL_API_KEY) {
  console.warn("Mistral API key not configured, TTS fallback unavailable");
}

// Model names from environment variables with defaults (current supported models)
const MISTRAL_TTS_MODEL = process.env.MISTRAL_MODEL || "voxtral-mini-tts-2603";

// Cache version bump to invalidate old audio after system prompt changes
export const TTS_CACHE_VERSION = 2;

export const ttsCache = new Map<string, { audio: string; mimeType: string; timestamp: number }>();
export const TTS_CACHE_TTL = 60 * 60 * 1000;

export function clearTtsCache(): void {
  ttsCache.clear();
}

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

  const cacheKey = `v${TTS_CACHE_VERSION}|${text}|${lang || "english"}`;
  const cached = ttsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < TTS_CACHE_TTL) {
    res.json({ audio: cached.audio, mimeType: cached.mimeType });
    return;
  }

  try {
    // Gemini 3.8 TTS treats input text strictly as a verbatim transcript.
    // Translate beforehand for non-English languages so no instructions are spoken aloud.
    let textToSpeak = lang && lang !== "english"
      ? await getTranslation(text, lang)
      : text;

    // Defense: strip any prompt-like content that might have leaked through
    textToSpeak = textToSpeak
      .replace(/^(You are an expert|Translate this|Return ONLY|Do not write|As an AI).*$/gim, "")
      .replace(/^(System:|User:|Assistant:).*$/gim, "")
      .trim();

    const response = await getAi().models.generateContent({
      model: getTtsModel(),
      contents: [{ parts: [{ text: textToSpeak }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const base64Audio = inlineData?.data;
    const mimeType = inlineData?.mimeType || "audio/wav";
    if (base64Audio) {
      ttsCache.set(cacheKey, { audio: base64Audio, mimeType, timestamp: Date.now() });
      res.json({ audio: base64Audio, mimeType });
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
        res.json({ audio: mistralAudio, mimeType: "audio/mpeg", englishOnly: true });
        return;
      }
    }
    console.error("Gemini TTS API error:", error);
    res.status(500).json({ error: error.message || "An error occurred with Gemini TTS generation", englishOnly: true });
  }
}
