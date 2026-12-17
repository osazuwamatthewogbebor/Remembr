import express from "express";
import { getRequestState, saveRequestState, getDefaultOnboardedState } from "../state";
import { saveUserState, verifyUserToken } from "../db";
import { getTranslatedState } from "../translation";
import { getDefaultState, saveState } from "../state";

export function registerStateRoutes(app: express.Application): void {
  app.get("/api/state", async (req, res) => {
    const { state } = await getRequestState(req);
    if (!state) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const translated = await getTranslatedState(state);
    res.json(translated);
  });

  app.post("/api/state/onboard", async (req, res) => {
    const { patientName, homeAddress } = req.body;
    const authHeader = req.headers.authorization;
    let userId: string | null = null;
    
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      userId = await verifyUserToken(token);
    }
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized. Please sign in with Supabase first." });
    }

    const newState = getDefaultOnboardedState(patientName, homeAddress);
    await saveUserState(userId, newState);
    res.json({ success: true, state: newState });
  });

  app.post("/api/state/reset", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const defaultState = getDefaultState();
    await saveUserState(userId, defaultState);
    const translated = await getTranslatedState(defaultState);
    res.json(translated);
  });

  app.post("/api/state/settings", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { homeAddress, patientName, identityAnchorMsg, patientPhotoBase64, identityAnchorVoiceBase64 } = req.body;

    if (homeAddress !== undefined) state.homeAddress = homeAddress;
    if (patientName !== undefined) state.patientName = patientName;
    if (identityAnchorMsg !== undefined) state.identityAnchorMsg = identityAnchorMsg;
    if (patientPhotoBase64 !== undefined) state.patientPhotoBase64 = patientPhotoBase64;
    if (identityAnchorVoiceBase64 !== undefined) state.identityAnchorVoiceBase64 = identityAnchorVoiceBase64;

    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/state/language", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { language } = req.body;
    if (!language) {
      return res.status(400).json({ error: "Language is required" });
    }
    state.preferredLanguage = language;
    await saveRequestState(req, state, userId);
    res.json({ success: true, preferredLanguage: language });
  });

  app.post("/api/state/identity", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { identityAnchorMsg, patientPhotoBase64, identityAnchorVoiceBase64 } = req.body;

    if (identityAnchorMsg !== undefined) {
      state.identityAnchorMsg = identityAnchorMsg;
    }
    if (patientPhotoBase64 !== undefined) {
      state.patientPhotoBase64 = patientPhotoBase64;
    }
    if (identityAnchorVoiceBase64 !== undefined) {
      state.identityAnchorVoiceBase64 = identityAnchorVoiceBase64;
    }

    await saveRequestState(req, state, userId);
    res.json({ success: true, state: await getTranslatedState(state) });
  });

  app.post("/api/state/alert", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { message, location } = req.body;
    const timestamp = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)";
    
    const newAlert = {
      message: message || "Emergency SOS Triggered",
      location: location || "Unknown Location",
      timestamp: timestamp,
      resolved: false,
      resolvedAt: null,
    };
    
    state.activeAlert = newAlert;
    if (!state.sosLogs) state.sosLogs = [];
    state.sosLogs.unshift(newAlert);
    
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/state/alert/clear", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    
    if (state.activeAlert) {
      const resolvedTime = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      if (!state.sosLogs) state.sosLogs = [];
      const activeInLogs = state.sosLogs.find(
        log => log.timestamp === state.activeAlert?.timestamp && !log.resolved
      );
      if (activeInLogs) {
        activeInLogs.resolved = true;
        activeInLogs.resolvedAt = resolvedTime;
      } else {
        const firstUnresolved = state.sosLogs.find(l => !l.resolved);
        if (firstUnresolved) {
          firstUnresolved.resolved = true;
          firstUnresolved.resolvedAt = resolvedTime;
        }
      }
    }
    
    state.activeAlert = null;
    await saveRequestState(req, state, userId);
    const translated = await getTranslatedState(state);
    res.json({ success: true, state: translated });
  });

  app.post("/api/state/ride-request", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { provider, destination } = req.body;

    if (!provider || !destination) {
      return res.status(400).json({ error: "Provider and destination are required" });
    }

    const newRequest = {
      id: `ride-${Date.now()}`,
      status: "pending" as const,
      provider,
      destination,
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)"
    };

    if (!state.rideRequests) {
      state.rideRequests = [];
    }
    state.rideRequests.unshift(newRequest);

    await saveRequestState(req, state, userId);
    res.json({ success: true, state: await getTranslatedState(state), rideRequest: newRequest });
  });

  app.post("/api/state/ride-request/approve", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const { id, approve, message } = req.body;

    if (!id) {
      return res.status(400).json({ error: "Request ID is required" });
    }

    if (!state.rideRequests) {
      state.rideRequests = [];
    }

    const request = state.rideRequests.find(r => r.id === id);
    if (!request) {
      return res.status(404).json({ error: "Ride request not found" });
    }

    request.status = approve ? "approved" : "rejected";
    if (message) {
      request.caregiverMessage = message;
    }

    if (approve) {
      const encodedDest = encodeURIComponent(request.destination);
      if (request.provider === "Uber") {
        request.rideUrl = `https://m.uber.com/ul/?action=setPickup&dropoff[formatted_address]=${encodedDest}`;
      } else if (request.provider === "Bolt") {
        request.rideUrl = `https://bolt.eu/ride?destination=${encodedDest}`;
      }
    }

    await saveRequestState(req, state, userId);
    res.json({ success: true, state: await getTranslatedState(state), rideUrl: request.rideUrl || null });
  });
}