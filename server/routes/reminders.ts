import express from "express";
import { AppState, Reminder, ReminderFrequency } from "../../src/types";
import { getRequestState, saveRequestState, parseTimeToMinutes } from "../state";
import { getTranslatedState } from "../translation";

export function registerReminderRoutes(app: express.Application): void {
  app.put("/api/reminders/:id", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const { title, time, icon, frequency } = req.body;

    const reminder = (state.reminders as Reminder[]).find(r => r.id === id);
    if (!reminder) {
      return res.status(404).json({ error: "Reminder not found" });
    }

    if (title) reminder.title = title;
    if (time) reminder.time = time;
    if (icon) reminder.icon = icon;
    if (frequency && ["once","daily","weekly","mon","tue","wed","thu","fri","sat","sun"].includes(frequency)) {
      reminder.frequency = frequency;
    }

    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.delete("/api/reminders/:id", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;

    state.reminders = state.reminders.filter(r => r.id !== id);
    if (state.activeNudge && state.activeNudge.id === id) {
      state.activeNudge = null;
    }

    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/reminders", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { title, time, icon, frequency } = req.body;
    if (!title || !time || !icon) {
      return res.status(400).json({ error: "Missing required fields: title, time, icon" });
    }

    const reminderFrequency: ReminderFrequency = (frequency && ["once","daily","weekly","mon","tue","wed","thu","fri","sat","sun"].includes(frequency)) ? frequency : "daily";

    const newMinutes = parseTimeToMinutes(time);
    const conflict = (state.reminders as Reminder[]).find(r => {
      if (r.acknowledged) return false;
      const existingMinutes = parseTimeToMinutes(r.time);
      const diff = Math.abs(newMinutes - existingMinutes);
      return diff < 15;
    });

    if (conflict) {
      return res.status(400).json({
        error: `Scheduling Conflict! A pending task ("${conflict.title}" at ${conflict.time}) is within 15 minutes of this time. Please select a time at least 15 minutes apart to avoid overwhelming ${state.patientName || "Mama Ngozi"}.`
      });
    }

    const newReminder: Reminder = {
      id: `rem-${Date.now()}`,
      title,
      time,
      icon,
      acknowledged: false,
      acknowledgedAt: null,
      frequency: reminderFrequency,
    };

    state.reminders.push(newReminder);
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/reminders/:id/acknowledge", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const { acknowledgedAt } = req.body;

    let reminder = (state.reminders as Reminder[]).find(r => r.id === id);
    if (!reminder && state.activeNudge && state.activeNudge.id === id) {
      reminder = state.activeNudge;
    }

    if (!reminder) {
      return res.status(404).json({ error: "Reminder not found" });
    }

    reminder.acknowledged = true;
    reminder.acknowledgedAt = acknowledgedAt || new Date().toLocaleTimeString("en-US", { hour: '2-digit', minute: '2-digit' });

    if (state.activeNudge && state.activeNudge.id === id) {
      state.activeNudge = null;
    }

    if (reminder.frequency === "once") {
      state.reminders = state.reminders.filter(r => r.id !== id);
    }

    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/reminders/:id/voice", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const { voiceBase64 } = req.body;

    const reminder = (state.reminders as Reminder[]).find(r => r.id === id);
    if (!reminder) {
      return res.status(404).json({ error: "Reminder not found" });
    }

    reminder.voiceBase64 = voiceBase64;
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });
}