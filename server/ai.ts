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

/** Resolve the general-purpose Gemini text/reasoning model, defaulting to gemini-4-hydrogen. */
export function getAiModel(): string {
  if (process.env.GEMINI_AI_MODEL) {
    return process.env.GEMINI_AI_MODEL;
  }
  const envModel = process.env.GEMINI_MODEL;
  if (envModel && !envModel.includes("tts")) {
    return envModel;
  }
  return "gemini-4-hydrogen";
}

/** Resolve the Gemini TTS model, defaulting to gemini-3.8-flash-tts. */
export function getTtsModel(): string {
  if (process.env.GEMINI_TTS_MODEL) {
    return process.env.GEMINI_TTS_MODEL;
  }
  const envModel = process.env.GEMINI_MODEL;
  if (envModel && envModel.includes("tts")) {
    return envModel;
  }
  return "gemini-3.8-flash-tts";
}

/** Resolve the Gemini embedding model, migrating shut-down text-embedding-004 to gemini-embedding-2. */
export function getEmbeddingModel(): string {
  const envEmbedding = process.env.EMBEDDING_MODEL;
  if (!envEmbedding || envEmbedding === "text-embedding-004") {
    return "gemini-embedding-2";
  }
  return envEmbedding;
}
