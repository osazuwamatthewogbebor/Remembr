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
