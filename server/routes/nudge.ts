import express from "express";
import { ReminderFrequency } from "../../src/types";
import { getRequestState, saveRequestState } from "../state";
import { getTranslatedState } from "../translation";

export function registerNudgeRoutes(app: express.Application): void {
  app.post("/api/nudge", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { title, icon, frequency } = req.body;
    
    if (!title) {
      return res.status(400).json({ error: "Title is required for a nudge" });
    }

    const nudgeFrequency: ReminderFrequency = (frequency && ["once","daily","weekly","mon","tue","wed","thu","fri","sat","sun"].includes(frequency)) ? frequency : "daily";

    const frequencyLabel = nudgeFrequency === "daily" ? "daily" : nudgeFrequency === "once" ? "one-time" : nudgeFrequency;

    const nudgeReminder = {
      id: `nudge-${Date.now()}`,
      title: `[${frequencyLabel}] ${title}`,
      time: "Now",
      icon: icon || "bell",
      acknowledged: false,
      acknowledgedAt: null,
      frequency: nudgeFrequency,
    };

    state.activeNudge = nudgeReminder;
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/nudge/clear", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    state.activeNudge = null;
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });
}