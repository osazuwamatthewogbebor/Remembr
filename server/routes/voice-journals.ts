import express from "express";
import { getRequestState, saveRequestState } from "../state";
import { getTranslatedState } from "../translation";

export function registerVoiceJournalRoutes(app: express.Application): void {
  app.post("/api/voice-journals", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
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
}