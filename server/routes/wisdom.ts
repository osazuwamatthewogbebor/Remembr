import express from "express";
import { getAi } from "../ai";

let cachedWisdom = "";
let lastWisdomFetchTime = 0;

export function registerWisdomRoute(app: express.Application): void {
  app.get("/api/caregiver/wisdom", async (req, res) => {
    const now = Date.now();
    if (cachedWisdom && (now - lastWisdomFetchTime < 12 * 60 * 60 * 1000)) {
      return res.json({ wisdom: cachedWisdom });
    }

    try {
      const prompt = "Generate a short, extremely comforting, inspiring, and practical daily encouraging tip for an elder-caregiver managing a patient with memory loss (amnesia) in Nigeria. The tone should be warm, respectful, deeply empathetic, and supportive. Focus on self-care, patience, and honoring the relationship. Keep the response brief (max 2-3 sentences). Do not include any formatting, titles, quotes, or markdown. Return only the plain comforting tip.";
      const response = await getAi().models.generateContent({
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
}
