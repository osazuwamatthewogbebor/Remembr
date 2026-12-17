import React, { useState, useEffect, useRef } from "react";
import {
  Sparkles,
  RefreshCw,
  Loader2,
  HeartHandshake,
  ChevronRight,
  HelpCircle,
  Heart,
  Lightbulb,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  Key,
  Users,
  Copy,
  X,
} from "lucide-react";
import { Reminder, ReminderIcon, ReminderFrequency, Contact, ActiveAlert, VoiceJournal, RideRequest } from "../types";
import { Language } from "../utils/translations";
import { getApiUrl } from "../utils/api";
import CaregiverVoiceRecorder from "./CaregiverVoiceRecorder";
import { playEmergencyAlertSound, playTtsText } from "../utils/audio";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { getClientSupabase, checkIsDemoMode } from "../utils/supabaseClient";

import ReminderManager from "./caregiver/ReminderManager";
import ContactManager from "./caregiver/ContactManager";
import IdentitySettings from "./caregiver/IdentitySettings";
import LanguageSettings from "./caregiver/LanguageSettings";
import SOSLogs from "./caregiver/SOSLogs";
import VoiceJournalList from "./caregiver/VoiceJournalList";

interface CaregiverDashboardProps {
  patientName: string;
  reminders: Reminder[];
  contacts: Contact[];
  sosLogs?: ActiveAlert[];
  voiceJournals: VoiceJournal[];
  preferredLanguage: Language;
  activeAlert?: ActiveAlert | null;
  rideRequests?: RideRequest[];
  onApproveRide?: (id: string, message: string) => Promise<void>;
  onRejectRide?: (id: string) => Promise<void>;
  onAddReminder: (title: string, time: string, icon: ReminderIcon, frequency: ReminderFrequency) => Promise<void>;
  onUpdateReminder: (id: string, updates: { title?: string; time?: string; icon?: string; frequency?: string }) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
  onSendNudge: (title: string, icon: ReminderIcon) => Promise<void>;
  onResetState: () => Promise<void>;
  passcode: string;
  onPasscodeChange: (newPasscode: string) => void;
  pairingCode?: string;
  onUpdateReminderVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  onUpdateContactVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  onAddContact: (name: string, relationship: string, voiceIntro: string, avatarBase64: string | null) => Promise<void>;
  onUpdateContact: (id: string, updates: { name?: string; relationship?: string; voiceIntro?: string; avatarBase64?: string | null; bgColor?: string }) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  onLanguageChange: (lang: Language) => void;
  onClearAlert: () => Promise<void>;
  onLogout?: () => void;
  homeAddress?: string;
  identityAnchorMsg?: string;
  patientPhotoBase64?: string | null;
  identityAnchorVoiceBase64?: string | null;
  onUpdateSettings?: (settings: {
    homeAddress?: string;
    patientName?: string;
    identityAnchorMsg?: string;
    patientPhotoBase64?: string | null;
    identityAnchorVoiceBase64?: string | null;
  }) => Promise<void>;
}

const COPE_GUIDE_TIPS = [
  {
    id: "tip-1",
    category: "communication" as const,
    title: "Avoid 'Do you remember?'",
    content: "Asking an amnesia patient if they remember something highlights their cognitive deficits and can trigger embarrassment, failure, or anger. Supply facts directly. Say: 'Look, here is your grandson Chidi' instead of 'Do you know who this is?'",
    motivation: "💡 Supply memories gently instead of quizzing them.",
  },
  {
    id: "tip-2",
    category: "self-care" as const,
    title: "Embrace the '5-Minute Breather'",
    content: "Caring for a loved one is highly demanding. When the pressure mounts, step away into another room, place your hand on your heart, and take 5 slow, deep belly breaths. Your peace of mind is vital.",
    motivation: "❤️ You cannot pour from an empty cup. Self-care is a duty.",
  },
  {
    id: "tip-3",
    category: "communication" as const,
    title: "The rule of 'Agree & Redirect'",
    content: "If they insist on a false belief (e.g. they want to go to their old childhood home), do not correct them or argue. Validate the emotion ('I hear you, you miss Enugu') and redirect ('Let's drink some cold water and talk about the old days first').",
    motivation: "🤝 Connection and calm are more important than cold facts.",
  },
  {
    id: "tip-4",
    category: "routine" as const,
    title: "Establish strong sensory anchors",
    content: "Familiar sounds, old songs (like highlife or gospel tracks), and familiar voices trigger a feeling of peace even when specific memories are missing. Use your recorded voice notes for alarms so they always hear a loving relative's voice.",
    motivation: "🎵 Love operates on emotional frequencies that memory cannot erase.",
  },
  {
    id: "tip-5",
    category: "coping" as const,
    title: "Build joy in the present moment",
    content: "Long-term plans and old memories might fade, but the emotional quality of the 'now' is fully alive. A warm hug, a shared laugh over food, or a relaxing shoulder rub creates a chemical residue of happiness that lingers long after they forget why.",
    motivation: "✨ Every beautiful moment is completely real, even if forgotten tomorrow.",
  },
  {
    id: "tip-6",
    category: "communication" as const,
    title: "Use short, single-step tasks",
    content: "Asking complex questions ('Do you want to bath first or eat, or should we go see the neighbor?') overwhelms cognitive processing. Break instructions down: 'Here is your warm lunch. Let's eat together.'",
    motivation: "🌸 Keep instructions focused, simple, and encouraging.",
  },
  {
    id: "tip-7",
    category: "self-care" as const,
    title: "Assemble your family circle",
    content: "Don't bear the load alone. Use the Family tab to register more relatives, upload their pictures, and record voice notes. Let them call in and help maintain the patient's comforting social network.",
    motivation: "✊ It takes a village. Sharing the care is sharing the love.",
  },
];

const CARE_MOTIVATIONS = [
  "You are doing an incredibly noble thing. Your patience is a beautiful act of love.",
  "Even when they cannot find the words or the names, their heart still registers your warmth and safety.",
  "One day, one hour, one breath at a time. Take pride in the gentle care you are providing.",
  "You are the anchor in their storm. Do not forget to be gentle with yourself, too.",
  "Your voice is the melody of safety for them. Thank you for showing up today.",
];

const SCENARIOS = [
  {
    title: "Patient asks for their mother (who passed away long ago)",
    dont: "Don't argue or break the news harshly: 'Mama, your mother died 30 years ago! Don't you remember?' (This causes panic and grief all over again).",
    do: "Acknowledge the love, validate their feelings, and redirect: 'You loved your mother very much, she was a beautiful soul. Let's look at this photo book or prepare our favorite soup together.'",
    reason: "People with amnesia feel emotions fully. Arguments cause acute grief; gentle redirection protects their peace.",
  },
  {
    title: "Patient refuses to take critical medication",
    dont: "Don't raise your voice or force them: 'You must take this pill now, the doctor said so!' (Causes paranoia and stubborn refusal).",
    do: "Make it a collaborative, pleasant activity: 'Mama, here is our special herbal tea and vitamin to keep your bones strong. Let's drink together so we can go for a nice walk.'",
    reason: "A soft, reassuring approach reduces resistance. Frame it as a beneficial treat rather than a command.",
  },
  {
    title: "Patient is anxious and keeps asking: 'Where am I?'",
    dont: "Don't show annoyance: 'I've told you ten times, you are in your daughter's house in Surulere!' (Makes them feel stupid and unsafe).",
    do: "Use extreme warmth and touch: 'You are completely safe right here with me, Amaka, your daughter who loves you. We are in our warm living room. Let's hold hands.'",
    reason: "They are asking because they feel terrified. Repeat the answer with absolute calmness and a gentle hug to soothe the amygdala.",
  },
];

export default function CaregiverDashboard({
  patientName,
  reminders,
  contacts,
  sosLogs = [],
  voiceJournals,
  preferredLanguage,
  activeAlert,
  rideRequests = [],
  onApproveRide,
  onRejectRide,
  onAddReminder,
  onUpdateReminder,
  onDeleteReminder,
  onSendNudge,
  onResetState,
  passcode,
  onPasscodeChange,
  pairingCode,
  onUpdateReminderVoice,
  onUpdateContactVoice,
  onAddContact,
  onUpdateContact,
  onDeleteContact,
  onLanguageChange,
  onClearAlert,
  onLogout,
  homeAddress = "",
  identityAnchorMsg = "",
  patientPhotoBase64,
  identityAnchorVoiceBase64,
  onUpdateSettings,
}: CaregiverDashboardProps) {
  const [activeTab, setActiveTab] = useState<"reminders" | "contacts" | "sos" | "tips" | "settings">("reminders");

  const [dailyWisdom, setDailyWisdom] = useState<string>("");
  const [isLoadingWisdom, setIsLoadingWisdom] = useState<boolean>(false);

  const [playingJournalId, setPlayingJournalId] = useState<string | null>(null);
  const [activeAudio, setActiveAudio] = useState<HTMLAudioElement | null>(null);
  const [activeTtsStop, setActiveTtsStop] = useState<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      if (activeAudio) activeAudio.pause();
      if (activeTtsStop) activeTtsStop.stop();
    };
  }, [activeAudio, activeTtsStop]);

  const fetchDailyWisdom = async () => {
    setIsLoadingWisdom(true);
    try {
      const res = await fetch(getApiUrl("/api/caregiver/wisdom"));
      if (res.ok) {
        const data = await res.json();
        setDailyWisdom(data.wisdom);
      } else {
        setDailyWisdom("You are doing an incredibly noble thing. Your patience is a beautiful act of love.");
      }
    } catch (err) {
      console.error("Error fetching caregiver wisdom:", err);
      setDailyWisdom("You are doing an incredibly noble thing. Your patience is a beautiful act of love.");
    } finally {
      setIsLoadingWisdom(false);
    }
  };

  useEffect(() => {
    fetchDailyWisdom();
  }, []);

  const [motivationIndex, setMotivationIndex] = useState(0);
  const [selectedTipCategory, setSelectedTipCategory] = useState<"all" | "communication" | "self-care" | "routine" | "coping">("all");
  const [favoritedTips, setFavoritedTips] = useState<Record<string, boolean>>({});
  const [simScenario, setSimScenario] = useState<number | null>(null);

  const nextMotivation = () => {
    setMotivationIndex((prev) => (prev + 1) % CARE_MOTIVATIONS.length);
  };

  useEffect(() => {
    if (activeAlert) {
      const alertAudio = playEmergencyAlertSound();
      return () => {
        alertAudio.stop();
      };
    }
  }, [activeAlert?.timestamp]);

  const filteredTips = COPE_GUIDE_TIPS.filter(
    (t) => selectedTipCategory === "all" || t.category === selectedTipCategory
  );

  return (
    <div
      id="caregiver-dashboard-container"
      className="flex-1 flex flex-col h-full bg-stone-50 overflow-hidden relative font-sans text-stone-800"
    >
      <div className="flex-1 overflow-y-auto px-6 pt-6 pb-24">
        <div id="caregiver-header-info" className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-display font-black text-stone-900 tracking-tight flex items-center gap-2">
              Caregiver Portal
            </h1>
            <p className="text-xs text-stone-500 font-medium">
              Daily companion system for <span className="text-amber-800 font-bold">{patientName}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold bg-stone-200 text-stone-600 px-2.5 py-1 rounded-full uppercase tracking-wider select-none">
              Portal Mode
            </span>
          </div>
        </div>

        <div className="grid grid-cols-5 bg-stone-200/50 p-1.5 rounded-2xl gap-1 mb-6 border border-stone-200/60 shadow-inner">
          <button
            id="tab-reminders"
            onClick={() => setActiveTab("reminders")}
            className={`py-2 px-0.5 rounded-xl text-[10px] font-extrabold transition-all flex flex-col items-center justify-center gap-1 min-w-0 ${
              activeTab === "reminders" ? "bg-white text-stone-900 shadow-sm font-black" : "text-stone-500 hover:text-stone-800 hover:bg-stone-100/30"
            }`}
          >
            <CalendarCheck size={16} className={activeTab === "reminders" ? "text-amber-600 stroke-[2.5]" : "text-stone-500"} />
            <span className="truncate w-full text-center">Schedule</span>
          </button>
          <button
            id="tab-contacts"
            onClick={() => setActiveTab("contacts")}
            className={`py-2 px-0.5 rounded-xl text-[10px] font-extrabold transition-all flex flex-col items-center justify-center gap-1 min-w-0 ${
              activeTab === "contacts" ? "bg-white text-stone-900 shadow-sm font-black" : "text-stone-500 hover:text-stone-800 hover:bg-stone-100/30"
            }`}
          >
            <Users size={16} className={activeTab === "contacts" ? "text-amber-600 stroke-[2.5]" : "text-stone-500"} />
            <span className="truncate w-full text-center">Family</span>
          </button>
          <button
            id="tab-sos"
            onClick={() => setActiveTab("sos")}
            className={`py-2 px-0.5 rounded-xl text-[10px] font-extrabold transition-all flex flex-col items-center justify-center gap-1 min-w-0 ${
              activeTab === "sos" ? "bg-white text-stone-900 shadow-sm font-black" : "text-stone-500 hover:text-stone-800 hover:bg-stone-100/30"
            }`}
          >
            <ShieldAlert size={16} className={activeTab === "sos" ? "text-rose-600 stroke-[2.5]" : "text-stone-500"} />
            <span className="truncate w-full text-center">SOS Logs</span>
          </button>
          <button
            id="tab-tips"
            onClick={() => setActiveTab("tips")}
            className={`py-2 px-0.5 rounded-xl text-[10px] font-extrabold transition-all flex flex-col items-center justify-center gap-1 min-w-0 ${
              activeTab === "tips" ? "bg-white text-stone-900 shadow-sm font-black" : "text-stone-500 hover:text-stone-800 hover:bg-stone-100/30"
            }`}
          >
            <Lightbulb size={16} className={activeTab === "tips" ? "text-amber-500 stroke-[2.5]" : "text-stone-500"} />
            <span className="truncate w-full text-center">Tips</span>
          </button>
          <button
            id="tab-settings"
            onClick={() => setActiveTab("settings")}
            className={`py-2 px-0.5 rounded-xl text-[10px] font-extrabold transition-all flex flex-col items-center justify-center gap-1 min-w-0 ${
              activeTab === "settings" ? "bg-white text-stone-900 shadow-sm font-black" : "text-stone-500 hover:text-stone-800 hover:bg-stone-100/30"
            }`}
          >
            <Settings size={16} className={activeTab === "settings" ? "text-amber-600 stroke-[2.5]" : "text-stone-500"} />
            <span className="truncate w-full text-center">Settings</span>
          </button>
        </div>

        {activeTab === "reminders" && (
          <div className="space-y-6 animate-fadeIn">
            <ReminderManager
              reminders={reminders}
              onAddReminder={onAddReminder}
              onUpdateReminder={onUpdateReminder}
              onDeleteReminder={onDeleteReminder}
              onSendNudge={onSendNudge}
              onUpdateReminderVoice={onUpdateReminderVoice}
              patientName={patientName}
              preferredLanguage={preferredLanguage}
            />
            <VoiceJournalList
              voiceJournals={voiceJournals}
              patientName={patientName}
              preferredLanguage={preferredLanguage}
            />
          </div>
        )}

        {activeTab === "contacts" && (
          <ContactManager
            contacts={contacts}
            onAddContact={onAddContact}
            onUpdateContact={onUpdateContact}
            onDeleteContact={onDeleteContact}
            onUpdateContactVoice={onUpdateContactVoice}
          />
        )}

        {activeTab === "sos" && (
          <SOSLogs
            sosLogs={sosLogs}
            activeAlert={activeAlert}
            rideRequests={rideRequests}
            onClearAlert={onClearAlert}
            onApproveRide={onApproveRide || (() => Promise.resolve())}
            onRejectRide={onRejectRide || (() => Promise.resolve())}
          />
        )}

        {activeTab === "tips" && (
          <div id="caregiver-tips-tab" className="space-y-6 animate-fadeIn select-none">
            <div>
              <span className="text-[9px] font-extrabold tracking-widest text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full uppercase">
                Caregiver Coping Guide
              </span>
              <h3 className="text-xl font-display font-black text-stone-900 mt-2 tracking-tight">
                Tips, Tricks & Emotional Support
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Expert tips and interactive communication models to make managing patient amnesia smoother and more stress-free.
              </p>
            </div>

            <div className="bg-linear-to-br from-amber-900 to-amber-950 text-white rounded-3xl p-5 border border-amber-950 shadow-md relative overflow-hidden">
              <div className="absolute right-0 bottom-0 w-32 h-32 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />
              <div className="absolute left-0 top-0 w-24 h-24 rounded-full bg-orange-500/10 blur-xl pointer-events-none" />

              <div className="relative space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-amber-400 animate-pulse" />
                    <span className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                      Daily Wisdom for Caregivers
                    </span>
                  </div>
                  <button
                    onClick={() => fetchDailyWisdom()}
                    disabled={isLoadingWisdom}
                    className="p-1.5 hover:bg-white/10 rounded-lg text-amber-300 hover:text-white transition-all active:scale-95 disabled:opacity-50"
                    title="Refresh Encouragement"
                  >
                    <RefreshCw size={12} className={isLoadingWisdom ? "animate-spin" : ""} />
                  </button>
                </div>

                {isLoadingWisdom ? (
                  <div className="py-4 flex flex-col items-center gap-2 text-center text-amber-300">
                    <Loader2 size={20} className="animate-spin text-amber-400" />
                    <span className="text-xs font-medium animate-pulse">Consulting Companion...</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm font-medium leading-relaxed italic text-amber-100">
                      "{dailyWisdom || "You are doing an incredibly noble thing. Your patience is a beautiful act of love."}"
                    </p>
                    <p className="text-[10px] text-amber-400/80 font-bold tracking-wider uppercase">
                      — AI Companion Advice
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-amber-800 text-white rounded-2xl p-5 shadow-sm border border-amber-900 relative overflow-hidden">
              <div className="absolute right-0 top-0 opacity-10 transform translate-x-4 -translate-y-4">
                <HelpCircle size={150} />
              </div>
              <div className="relative">
                <div className="flex items-center gap-2 mb-2">
                  <HeartHandshake className="w-5 h-5 text-amber-200 shrink-0" />
                  <h4 className="font-display font-bold text-sm text-amber-100">Caregiver Communication Simulator</h4>
                </div>
                <p className="text-xs text-amber-100/90 leading-relaxed">
                  How should you react to difficult amnesia scenarios? Choose a scenario below to see the compassionate "Do's & Don'ts".
                </p>

                <div className="space-y-2 mt-4">
                  {SCENARIOS.map((sc, index) => (
                    <button
                      key={index}
                      onClick={() => setSimScenario(simScenario === index ? null : index)}
                      className={`w-full text-left p-3 rounded-xl text-xs font-semibold flex justify-between items-center transition-all ${
                        simScenario === index
                          ? "bg-white text-stone-950 shadow-sm"
                          : "bg-amber-900/60 text-white hover:bg-amber-900"
                      }`}
                    >
                      <span className="line-clamp-1 pr-2">{sc.title}</span>
                      <ChevronRight size={14} className={`shrink-0 transition-transform ${simScenario === index ? "rotate-90 text-stone-950" : "text-amber-300"}`} />
                    </button>
                  ))}
                </div>

                {simScenario !== null && (
                  <div className="bg-stone-50 text-stone-800 p-4 rounded-xl mt-4 space-y-3.5 animate-scaleUp text-xs border border-amber-900/10">
                    <h5 className="font-bold text-stone-900 border-b pb-1.5 flex items-center gap-1">
                      <Sparkles size={12} className="text-amber-600" />
                      {SCENARIOS[simScenario].title}
                    </h5>
                    
                    <div className="space-y-2">
                      <div className="bg-rose-50 border-l-4 border-rose-500 p-2.5 rounded-r-lg">
                        <span className="font-bold text-rose-800 text-[10px] block uppercase tracking-wider mb-0.5">⚠️ DON'T SAY OR DO</span>
                        <p className="text-stone-700 text-xs leading-relaxed">{SCENARIOS[simScenario].dont}</p>
                      </div>

                      <div className="bg-emerald-50 border-l-4 border-emerald-500 p-2.5 rounded-r-lg">
                        <span className="font-bold text-emerald-800 text-[10px] block uppercase tracking-wider mb-0.5">✓ DO SAY OR DO</span>
                        <p className="text-stone-700 text-xs leading-relaxed">{SCENARIOS[simScenario].do}</p>
                      </div>
                    </div>

                    <div className="bg-stone-100 p-2 rounded-lg text-[11px] text-stone-600 italic">
                      <span className="font-bold text-stone-700 not-italic block mb-0.5">Why this works:</span>
                      {SCENARIOS[simScenario].reason}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-stone-400 tracking-wider uppercase block mb-3">
                Coping Tips Library
              </span>

              <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
                {(["all", "communication", "self-care", "routine", "coping"] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedTipCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold whitespace-nowrap uppercase tracking-wider border transition-all ${
                      selectedTipCategory === cat
                        ? "bg-stone-900 text-white border-stone-900"
                        : "bg-white hover:bg-stone-100 text-stone-500 border-stone-200"
                    }`}
                  >
                    {cat === "all" ? "All Categories" : cat}
                  </button>
                ))}
              </div>

              <div className="space-y-4 mt-3">
                {filteredTips.map((tip) => (
                  <div
                    key={tip.id}
                    className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-black tracking-widest text-amber-800 bg-amber-50 px-2 py-0.5 rounded uppercase">
                        {tip.category}
                      </span>
                      <button
                        onClick={() => setFavoritedTips((prev) => ({ ...prev, [tip.id]: !prev[tip.id] }))}
                        className="text-stone-400 hover:text-rose-500 transition-colors"
                      >
                        <Heart size={14} className={favoritedTips[tip.id] ? "fill-rose-500 text-rose-500" : ""} />
                      </button>
                    </div>

                    <h4 className="font-display font-extrabold text-stone-900 text-sm leading-tight">
                      {tip.title}
                    </h4>

                    <p className="text-xs text-stone-600 leading-relaxed font-normal">
                      {tip.content}
                    </p>

                    <div className="bg-stone-50 p-2.5 rounded-xl text-[10px] text-stone-700 border border-stone-100 font-bold flex items-center gap-1.5">
                      <span>{tip.motivation}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div id="caregiver-settings-tab" className="space-y-6 animate-fadeIn pb-12">
            <IdentitySettings
              patientName={patientName}
              identityAnchorMsg={identityAnchorMsg || ""}
              patientPhotoBase64={patientPhotoBase64}
              identityAnchorVoiceBase64={identityAnchorVoiceBase64}
              onUpdateSettings={onUpdateSettings || (() => Promise.resolve())}
            />

            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 select-none">
                <MapPin className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Safety & Home Address</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Update the official home coordinates and address text for your loved one. This safe zone is used to check boundaries, display "Where Am I" guides, and locate them in emergency ride dispatches.
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (onUpdateSettings) {
                    await onUpdateSettings({ homeAddress });
                  }
                }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">LOVED ONE'S SAFE ADDRESS</label>
                  <input
                    type="text"
                    required
                    value={homeAddress}
                    onChange={(e) => onUpdateSettings?.({ homeAddress: e.target.value })}
                    placeholder="e.g. No. 12, Jane-Obioha Street, Surulere, Lagos, Nigeria"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  style={{ minHeight: "38px" }}
                >
                  Save Address & Geo-fence
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 select-none">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Portal Guard PIN</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Change the passcode used to protect the caregiver portal from accidental clicks by your loved one.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (passcode.trim()) {
                    onPasscodeChange(passcode.trim());
                  }
                }}
                className="flex gap-2 items-end mt-1"
              >
                <div className="flex-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 mb-1 uppercase tracking-wider">GUARD PASSCODE PIN</label>
                  <input
                    type="text"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    required
                    placeholder="e.g. 1122334400"
                    value={passcode}
                    onChange={(e) => onPasscodeChange(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-amber-500 font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm shrink-0"
                  style={{ minHeight: "38px" }}
                >
                  Update PIN
                </button>
              </form>
            </div>

            <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200/80 shadow-sm flex flex-col gap-3">
              <div className="flex items-center gap-2 select-none">
                <Users className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Loved-one Connection Code</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Share this code with the loved-one device so it can connect to your caregiver profile and sync the same reminders and alerts.
              </p>
              <div className="rounded-xl border border-amber-200 bg-white px-3 py-3 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">PAIRING CODE</p>
                <p className="mt-1 text-2xl font-black tracking-[0.25em] text-stone-900">{pairingCode || "—"}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 select-none">
                <Key className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Change Caregiver Password</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Update your login password used to access the caregiver portal from other tablets and smartphones.
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const isDemo = checkIsDemoMode();
                  if (isDemo) {
                    alert("Password updated in sandbox mode!");
                  } else {
                    try {
                      const supabase = getClientSupabase();
                      if (!supabase) {
                        throw new Error("Supabase client is not initialized.");
                      }
                      const formData = new FormData(e.target as HTMLFormElement);
                      const newPassword = formData.get("newPassword") as string;
                      const { error } = await supabase.auth.updateUser({ password: newPassword });
                      if (error) {
                        alert(error.message);
                      } else {
                        alert("Caregiver password updated successfully in the cloud!");
                      }
                    } catch (err: any) {
                      alert(err.message || "Could not update cloud password.");
                    }
                  }
                }}
                className="space-y-3.5 mt-1"
              >
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">NEW LOGIN PASSWORD</label>
                  <input
                    type="password"
                    name="newPassword"
                    required
                    placeholder="Minimum 6 characters"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  style={{ minHeight: "38px" }}
                >
                  Change Password
                </button>
              </form>
            </div>

            <LanguageSettings
              preferredLanguage={preferredLanguage}
              onLanguageChange={onLanguageChange}
            />

            <div className="bg-white rounded-2xl p-5 border border-rose-100 shadow-sm flex flex-col gap-3">
              <h3 className="text-sm font-bold text-rose-900 select-none">System Tools & Reset</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Clicking the reset button will clear all reminders, contacts, SOS logs, and voice journals. This action cannot be undone.
              </p>

              <button
                onClick={onResetState}
                className="w-full mt-2 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl border border-rose-200/50 transition-all font-bold text-xs flex items-center justify-center gap-1.5"
                style={{ minHeight: "44px" }}
              >
                <RefreshCw size={13} />
                <span>Clear All Data</span>
              </button>
            </div>

            {onLogout && (
              <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-3">
                <h3 className="text-sm font-bold text-stone-900 select-none">Caregiver Account</h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Sign out of your account on this device. All schedules, patient records, and logs will remain safely synchronized in the cloud.
                </p>

                <button
                  id="caregiver-logout-btn"
                  onClick={onLogout}
                  className="w-full mt-2 py-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl transition-all font-bold text-xs flex items-center justify-center gap-1.5 border border-stone-200/60"
                  style={{ minHeight: "44px" }}
                >
                  <span>Sign Out of Remembr</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CalendarCheck({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size || 24}
      height={size || 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
    </svg>
  );
}

function Settings({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size || 24}
      height={size || 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
