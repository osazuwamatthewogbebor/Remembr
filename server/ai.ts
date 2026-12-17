import { GoogleGenAI } from "@google/genai";

let aiInstance: InstanceType<typeof GoogleGenAI> | null = null;

export function getAi() {
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

/** Resolve the general-purpose Gemini text/reasoning model from GEMINI_AI_MODEL. */
export function getAiModel(): string {
  return process.env.GEMINI_AI_MODEL || "gemini-4-hydrogen";
}

/** Resolve the Gemini TTS model from GEMINI_TTS_MODEL. */
export function getTtsModel(): string {
  return process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
}

/** Resolve the Gemini embedding model from EMBEDDING_MODEL. */
export function getEmbeddingModel(): string {
  return process.env.EMBEDDING_MODEL || "gemini-embedding-2";
}
