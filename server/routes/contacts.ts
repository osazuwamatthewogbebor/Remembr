import express from "express";
import { Contact } from "../../src/types";
import { getRequestState, saveRequestState } from "../state";
import { getTranslatedState } from "../translation";

export function registerContactRoutes(app: express.Application): void {
  app.put("/api/contacts/:id", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const { name, relationship, voiceIntro, avatarBase64, bgColor } = req.body;

    const contactIndex = state.contacts.findIndex(c => c.id === id);
    if (contactIndex === -1) {
      return res.status(404).json({ error: "Contact not found." });
    }

    const contact = state.contacts[contactIndex];
    if (name) contact.name = name;
    if (relationship) contact.relationship = relationship;
    if (voiceIntro) contact.voiceIntro = voiceIntro;
    if (avatarBase64 !== undefined) contact.avatarBase64 = avatarBase64;
    if (bgColor) contact.bgColor = bgColor;

    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/contacts", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { name, relationship, voiceIntro, avatarBase64, voiceBase64 } = req.body;
    if (!name || !relationship || !voiceIntro) {
      return res.status(400).json({ error: "Name, relationship, and description are required." });
    }

    const bgColors = [
      "bg-amber-100 text-amber-800 border-amber-200",
      "bg-teal-100 text-teal-800 border-teal-200",
      "bg-rose-100 text-rose-800 border-rose-200",
      "bg-emerald-100 text-emerald-800 border-emerald-200",
      "bg-indigo-100 text-indigo-800 border-indigo-200",
      "bg-orange-100 text-orange-800 border-orange-200",
      "bg-purple-100 text-purple-800 border-purple-200",
    ];
    const selectedBg = bgColors[state.contacts.length % bgColors.length];

    const newContact: Contact = {
      id: `con-${Date.now()}`,
      name,
      relationship,
      bgColor: selectedBg,
      voiceIntro,
      voiceBase64: voiceBase64 || null,
      avatarBase64: avatarBase64 || null,
    };

    state.contacts.push(newContact);
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const index = state.contacts.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Contact not found." });
    }

    state.contacts.splice(index, 1);
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/contacts/:id/voice", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id } = req.params;
    const { voiceBase64 } = req.body;

    const contact = state.contacts.find(c => c.id === id);
    if (!contact) {
      return res.status(404).json({ error: "Contact not found" });
    }

    contact.voiceBase64 = voiceBase64;
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });
}