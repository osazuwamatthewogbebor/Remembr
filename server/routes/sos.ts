import express from "express";
import { getRequestState, saveRequestState } from "../state";
import { analyzeSOS, executeSOSAction, SOSContext } from "../rag/sosAgent";

export function registerSOSRoutes(app: express.Application): void {
  // ReAct SOS Analysis endpoint
  app.post("/api/sos/analyze", async (req, res) => {
    const { state, userId } = await getRequestState(req);
    if (!state || !userId) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { location, triggerReason } = req.body;
    
    const sosContext: SOSContext = {
      patientName: state.patientName || "Mama Ngozi",
      location: location || "Unknown location",
      homeAddress: state.homeAddress || "Lagos, Nigeria",
      timeOfDay: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      activeMedications: state.reminders
        .filter(r => !r.acknowledged && (r.icon === "pill" || r.title.toLowerCase().includes("med")))
        .map(r => r.title),
      recentAlerts: state.sosLogs?.filter(log => {
        const logTime = new Date(log.timestamp).getTime();
        return Date.now() - logTime < 24 * 60 * 60 * 1000;
      }).length || 0,
      caregiverContacts: state.contacts.map(c => ({
        name: c.name,
        relationship: c.relationship,
        // phone would come from profile
      })),
      nearbyHospitals: [], // Could be populated from location API
    };

    const plan = await analyzeSOS(sosContext);
    
    // Execute immediate actions
    const fetchWithAuth = async (url: string, options?: RequestInit) => {
      const headers = {
        ...(options?.headers || {}),
        "Authorization": req.headers.authorization,
        "x-user-id": userId,
      } as Record<string, string>;
      
      const pairingOwner = req.headers["x-pairing-owner"];
      if (pairingOwner) {
        headers["x-pairing-owner"] = pairingOwner as string;
      }
      
      return fetch(`http://localhost:3000${url}`, { ...options, headers });
    };

    const actionResults = [];
    for (const action of plan.immediateActions) {
      const result = await executeSOSAction(action, fetchWithAuth);
      actionResults.push({ action, result });
    }

    // Schedule escalation if needed
    if (plan.escalationActions.length > 0) {
      // In production, use a job queue (bull, redis, etc.)
      // For now, log the escalation plan
      console.log("SOS Escalation scheduled:", plan.escalationActions);
    }

    // Log the SOS with analysis
    const timestamp = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + " (Today)";
    const newAlert = {
      message: `SOS: ${triggerReason || "Emergency triggered"} at ${sosContext.location}`,
      location: sosContext.location,
      timestamp,
      resolved: false,
      resolvedAt: null,
      analysis: plan.reasoning,
      confidence: plan.confidence,
      actions: plan.immediateActions.map(a => a.type),
    };

    state.activeAlert = newAlert;
    if (!state.sosLogs) state.sosLogs = [];
    state.sosLogs.unshift(newAlert);

    await saveRequestState(req, state, userId);
    
    res.json({ 
      success: true, 
      plan,
      actionResults,
      alert: newAlert,
    });
  });

  // Traditional SOS endpoint (backward compatible)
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
      timestamp,
      resolved: false,
      resolvedAt: null,
    };
    
    state.activeAlert = newAlert;
    if (!state.sosLogs) state.sosLogs = [];
    state.sosLogs.unshift(newAlert);
    
    await saveRequestState(req, state, userId);
    res.json({ success: true, state: state });
  });
}