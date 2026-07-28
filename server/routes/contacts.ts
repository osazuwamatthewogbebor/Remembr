import express from "express";
import { Contact } from "../../src/types";
import { getRequestState, saveRequestState } from "../state";
import { getTranslatedState } from "../translation";

export function registerContactRoutes(app: express.Application): void {
  app.post("/api/contacts", async (req, res) => {
    const { state, userId } = await getRequestState(req);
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
