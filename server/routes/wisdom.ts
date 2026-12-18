import express from "express";
import { getAi, getAiModel } from "../ai";
import { searchRag } from "../rag/retrieve";

let cachedWisdom = "";
let lastWisdomFetchTime = 0;

export function registerWisdomRoute(app: express.Application): void {
  app.get("/api/caregiver/wisdom", async (req, res) => {
    const now = Date.now();
    if (cachedWisdom && (now - lastWisdomFetchTime < 12 * 60 * 60 * 1000)) {
      return res.json({ wisdom: cachedWisdom });
    }

    try {
      // Search RAG for relevant caregiver tips
      const ragResult = await searchRag(
        "daily encouraging tip for elder caregiver managing memory loss amnesia Nigeria self-care patience",
        { topK: 3, threshold: 0.6 }
      );
      
      const context = ragResult.chunks.map(c => c.content).join("\n\n");
      
      const systemInstruction = `You are a warm, deeply empathetic Nigerian elder-care companion. Generate a short, comforting, and practical daily encouraging tip for a caregiver managing a patient with memory loss (amnesia) in Nigeria.

Requirements:
- Tone: Warm, respectful, deeply empathetic, supportive, culturally Nigerian
- Focus: Self-care, patience, honoring the relationship, practical guidance
- Length: Max 2-3 sentences
- No formatting, titles, quotes, or markdown
- Return only the plain comforting tip
- Include Nigerian cultural context (Pidgin, local references) where natural`;

      const userContent = `Context from caregiver guide:
${context}`;

      const response = await getAi().models.generateContent({
        model: getAiModel(),
        contents: [{ parts: [{ text: userContent }] }],
        config: {
          systemInstruction: { parts: [{ text: systemInstruction }] },
        },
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
