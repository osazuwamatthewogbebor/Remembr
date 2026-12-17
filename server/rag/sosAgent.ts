import { getAi } from "../ai";
import { searchRag } from "../rag/retrieve";

const GEMINI_AI_MODEL = process.env.GEMINI_AI_MODEL || "gemini-2.5-flash";

export interface SOSContext {
  patientName: string;
  location: string;
  homeAddress: string;
  timeOfDay: string;
  activeMedications: string[];
  recentAlerts: number;
  caregiverContacts: Array<{ name: string; relationship: string; phone?: string }>;
  nearbyHospitals: string[];
}

export interface SOSAction {
  type: "alert_contacts" | "call_emergency" | "book_ride" | "send_nudge" | "log_only" | "escalate";
  priority: "low" | "medium" | "high" | "critical";
  reasoning: string;
  params: Record<string, any>;
  delayMs?: number;
}

export interface SOSResponsePlan {
  immediateActions: SOSAction[];
  escalationActions: SOSAction[];
  reasoning: string;
  confidence: number;
}

const SOS_SYSTEM_PROMPT = `You are an expert elder-care emergency response coordinator for Nigeria. 
Analyze the SOS situation and create a structured response plan using ReAct (Reasoning + Acting).

CONTEXT AVAILABLE:
- Patient details (name, location, medications, recent alerts)
- Caregiver contacts with relationships
- Nigerian emergency numbers and nearby hospitals
- Cultural context (family hierarchy, communication style)

RESPONSE PLAN FORMAT (JSON):
{
  "immediateActions": [
    {
      "type": "alert_contacts|call_emergency|book_ride|send_nudge|log_only",
      "priority": "low|medium|high|critical",
      "reasoning": "Why this action is needed",
      "params": { ... },
      "delayMs": 0
    }
  ],
  "escalationActions": [
    {
      "type": "alert_contacts|call_emergency|book_ride|send_nudge|escalate",
      "priority": "high|critical",
      "reasoning": "Escalation if unresolved after 5 minutes",
      "params": { ... },
      "delayMs": 300000
    }
  ],
  "reasoning": "Overall assessment and rationale",
  "confidence": 0.85
}

ACTION TYPES & PARAMS:
- alert_contacts: { contactIds: string[], message: string, channels: ["push","sms","call"] }
- call_emergency: { number: "112"|"199"|"767"|"0800-225-5322", reason: string }
- book_ride: { provider: "Uber"|"Bolt", destination: string, patientName: string }
- send_nudge: { title: string, icon: string, message: string }
- log_only: { severity: "info"|"warning"|"critical" }
- escalate: { action: "call_emergency"|"alert_all_contacts", reason: string }

PRIORITY RULES:
- critical: Life-threatening, immediate danger, unresponsive patient
- high: Medical emergency, fall, medication crisis, wandering far from home
- medium: Disorientation, anxiety, missed medication, minor injury
- low: Routine check-in, mild confusion, non-urgent

NIGERIA EMERGENCY NUMBERS:
- National: 112, 199
- Lagos: 767, 112
- Ambulance (Lagos): 0800-225-5322
- FRSC: 122

DECISION FRAMEWORK:
1. ASSESS: Location vs home, time, medications due, recent alerts
2. REASON: Is this life-threatening? Is patient wandering? Medical emergency?
3. ACT: Choose minimal effective response, respect dignity
4. ESCALATE: If no resolution in 5 min → emergency services
5. CULTURAL: Involve family hierarchy, use respectful communication`;

export async function analyzeSOS(context: SOSContext): Promise<SOSResponsePlan> {
  // Search RAG for relevant SOS protocols
  const ragQuery = `SOS emergency response protocol Nigeria elderly memory loss ${context.location} ${context.timeOfDay} medications`;
  const ragResult = await searchRag(ragQuery, { topK: 3, threshold: 0.5 });
  const ragContext = ragResult.chunks.map(c => c.content).join("\n\n");

  const patientMeds = context.activeMedications.length > 0 
    ? context.activeMedications.join(", ") 
    : "None recorded";
  
  const contactsList = context.caregiverContacts
    .map(c => `${c.name} (${c.relationship})${c.phone ? ` - ${c.phone}` : ""}`)
    .join("; ") || "No contacts registered";

  const prompt = `${SOS_SYSTEM_PROMPT}

RAG CONTEXT (Emergency Protocols):
${ragContext}

CURRENT SOS EVENT:
- Patient: ${context.patientName}
- Location: ${context.location}
- Home Address: ${context.homeAddress}
- Time: ${context.timeOfDay}
- Active Medications: ${patientMeds}
- Recent Alerts (24h): ${context.recentAlerts}
- Caregiver Contacts: ${contactsList}
- Nearby Hospitals: ${context.nearbyHospitals.join(", ") || "Unknown"}

ANALYZE AND RETURN JSON RESPONSE PLAN:`;

  try {
    const response = await getAi().models.generateContent({
      model: GEMINI_AI_MODEL,
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        temperature: 0.3,
        maxOutputTokens: 1500,
      },
    });

    const text = response.text?.trim() || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const jsonStr = jsonMatch ? jsonMatch[0] : text;
    
    const plan = JSON.parse(jsonStr) as SOSResponsePlan;
    
    // Validate and sanitize
    return {
      immediateActions: plan.immediateActions || [],
      escalationActions: plan.escalationActions || [],
      reasoning: plan.reasoning || "SOS triggered, defaulting to alert contacts",
      confidence: Math.max(0, Math.min(1, plan.confidence || 0.7)),
    };
  } catch (error) {
    console.error("SOS analysis failed:", error);
    return getDefaultSOSPlan(context);
  }
}

function getDefaultSOSPlan(context: SOSContext): SOSResponsePlan {
  const isNearHome = context.location.toLowerCase().includes(context.homeAddress.toLowerCase().split(",")[0]?.toLowerCase() || "");
  const isNight = /(\d{1,2}:\d{2}\s*(PM|AM))/.test(context.timeOfDay) 
    ? parseInt(context.timeOfDay) >= 19 || parseInt(context.timeOfDay) <= 6 
    : false;

  const immediateActions: SOSAction[] = [
    {
      type: "alert_contacts",
      priority: isNearHome && !isNight ? "medium" : "high",
      reasoning: `SOS triggered at ${context.location}. ${isNearHome ? "Patient is near home." : "Patient may be wandering."} ${isNight ? "Night time increases risk." : ""}`,
      params: {
        contactIds: context.caregiverContacts.map((_, i) => `contact-${i}`),
        message: `🚨 SOS Alert: ${context.patientName} triggered emergency at ${context.location}. Please check immediately.`,
        channels: ["push", "sms"],
      },
      delayMs: 0,
    },
  ];

  if (!isNearHome || isNight || context.recentAlerts > 2) {
    immediateActions.push({
      type: "call_emergency",
      priority: "high",
      reasoning: "Patient far from home or night time or repeated alerts - escalate to emergency services",
      params: {
        number: "112",
        reason: `${context.patientName} SOS at ${context.location}. Possible wandering/medical emergency.`,
      },
      delayMs: 60000, // 1 minute delay to allow caregiver response first
    });
  }

  return {
    immediateActions,
    escalationActions: [
      {
        type: "escalate",
        priority: "critical",
        reasoning: "No response from caregivers after 5 minutes - escalate to emergency services",
        params: {
          action: "call_emergency",
          reason: `No caregiver response to ${context.patientName} SOS after 5 minutes. Location: ${context.location}`,
        },
      },
    ],
    reasoning: `Default SOS response: ${isNearHome ? "Patient near home" : "Patient possibly wandering"}, ${isNight ? "night time" : "day time"}, ${context.recentAlerts} recent alerts.`,
    confidence: 0.7,
  };
}

export async function executeSOSAction(
  action: SOSAction,
  fetchWithAuth: (url: string, options?: RequestInit) => Promise<Response>
): Promise<{ success: boolean; result?: any; error?: string }> {
  try {
    switch (action.type) {
      case "alert_contacts":
        // This would trigger push notifications to caregiver contacts
        return { success: true, result: { notified: action.params.contactIds?.length || 0 } };
      
      case "call_emergency":
        // Log emergency call (actual call would be via Twilio or similar)
        console.log(`EMERGENCY CALL: ${action.params.number} - ${action.params.reason}`);
        return { success: true, result: { emergencyNumber: action.params.number } };
      
      case "book_ride":
        const rideResponse = await fetchWithAuth("/api/state/ride-request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: action.params.provider,
            destination: action.params.destination,
          }),
        });
        return { success: rideResponse.ok, result: await rideResponse.json() };
      
      case "send_nudge":
        const nudgeResponse = await fetchWithAuth("/api/nudge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: action.params.title,
            icon: action.params.icon,
          }),
        });
        return { success: nudgeResponse.ok, result: await nudgeResponse.json() };
      
      case "log_only":
        return { success: true, result: { logged: true, severity: action.params.severity } };
      
      case "escalate":
        return executeSOSAction({
          type: action.params.action,
          priority: "critical",
          reasoning: action.params.reason,
          params: action.params,
        }, fetchWithAuth);
      
      default:
        return { success: false, error: `Unknown action type: ${action.type}` };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}