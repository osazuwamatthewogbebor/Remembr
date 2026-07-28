import React, { useState, useEffect, useRef } from "react";
import {
  Pill,
  Droplet,
  User,
  Utensils,
  Phone,
  Clock,
  Bell,
  CheckCircle2,
  AlertCircle,
  Plus,
  Send,
  RefreshCw,
  Loader2,
  Heart,
  ShieldAlert,
  Mic,
  Users,
  CalendarCheck,
  Lock,
  MapPin,
  Key,
  Settings,
  Volume2,
  Trash2,
  Sparkles,
  Lightbulb,
  Upload,
  Image as ImageIcon,
  Check,
  HelpCircle,
  HeartHandshake,
  ChevronRight,
  Play,
  Copy,
  Car,
  X
} from "lucide-react";
import { Reminder, ReminderIcon, ReminderFrequency, Contact, ActiveAlert, VoiceJournal, RideRequest } from "../types";
import { Language } from "../utils/translations";
import CaregiverVoiceRecorder from "./CaregiverVoiceRecorder";
import { playEmergencyAlertSound, playTtsText } from "../utils/audio";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { getClientSupabase, checkIsDemoMode } from "../utils/supabaseClient";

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
  onSendNudge: (title: string, icon: ReminderIcon) => Promise<void>;
  onResetState: () => Promise<void>;
  passcode: string;
  onPasscodeChange: (newPasscode: string) => void;
  onUpdateReminderVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  onUpdateContactVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  onAddContact: (name: string, relationship: string, voiceIntro: string, avatarBase64: string | null) => Promise<void>;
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

interface CopingTip {
  id: string;
  category: "communication" | "self-care" | "routine" | "coping";
  title: string;
  content: string;
  motivation: string;
}

const COPE_GUIDE_TIPS: CopingTip[] = [
  {
    id: "tip-1",
    category: "communication",
    title: "Avoid 'Do you remember?'",
    content: "Asking an amnesia patient if they remember something highlights their cognitive deficits and can trigger embarrassment, failure, or anger. Supply facts directly. Say: 'Look, here is your grandson Chidi' instead of 'Do you know who this is?'",
    motivation: "💡 Supply memories gently instead of quizzing them."
  },
  {
    id: "tip-2",
    category: "self-care",
    title: "Embrace the '5-Minute Breather'",
    content: "Caring for a loved one is highly demanding. When the pressure mounts, step away into another room, place your hand on your heart, and take 5 slow, deep belly breaths. Your peace of mind is vital.",
    motivation: "❤️ You cannot pour from an empty cup. Self-care is a duty."
  },
  {
    id: "tip-3",
    category: "communication",
    title: "The rule of 'Agree & Redirect'",
    content: "If they insist on a false belief (e.g. they want to go to their old childhood home), do not correct them or argue. Validate the emotion ('I hear you, you miss Enugu') and redirect ('Let's drink some cold water and talk about the old days first').",
    motivation: "🤝 Connection and calm are more important than cold facts."
  },
  {
    id: "tip-4",
    category: "routine",
    title: "Establish strong sensory anchors",
    content: "Familiar sounds, old songs (like highlife or gospel tracks), and familiar voices trigger a feeling of peace even when specific memories are missing. Use your recorded voice notes for alarms so they always hear a loving relative's voice.",
    motivation: "🎵 Love operates on emotional frequencies that memory cannot erase."
  },
  {
    id: "tip-5",
    category: "coping",
    title: "Build joy in the present moment",
    content: "Long-term plans and old memories might fade, but the emotional quality of the 'now' is fully alive. A warm hug, a shared laugh over food, or a relaxing shoulder rub creates a chemical residue of happiness that lingers long after they forget why.",
    motivation: "✨ Every beautiful moment is completely real, even if forgotten tomorrow."
  },
  {
    id: "tip-6",
    category: "communication",
    title: "Use short, single-step tasks",
    content: "Asking complex questions ('Do you want to bath first or eat, or should we go see the neighbor?') overwhelms cognitive processing. Break instructions down: 'Here is your warm lunch. Let's eat together.'",
    motivation: "🌸 Keep instructions focused, simple, and encouraging."
  },
  {
    id: "tip-7",
    category: "self-care",
    title: "Assemble your family circle",
    content: "Don't bear the load alone. Use the Family tab to register more relatives, upload their pictures, and record voice notes. Let them call in and help maintain the patient's comforting social network.",
    motivation: "✊ It takes a village. Sharing the care is sharing the love."
  }
];

const CARE_MOTIVATIONS = [
  "You are doing an incredibly noble thing. Your patience is a beautiful act of love.",
  "Even when they cannot find the words or the names, their heart still registers your warmth and safety.",
  "One day, one hour, one breath at a time. Take pride in the gentle care you are providing.",
  "You are the anchor in their storm. Do not forget to be gentle with yourself, too.",
  "Your voice is the melody of safety for them. Thank you for showing up today."
];

export default function CaregiverDashboard({
  patientName,
  reminders,
  contacts,
  sosLogs = [],
  voiceJournals = [],
  preferredLanguage,
  activeAlert,
  rideRequests = [],
  onApproveRide,
  onRejectRide,
  onAddReminder,
  onSendNudge,
  onResetState,
  passcode,
  onPasscodeChange,
  onUpdateReminderVoice,
  onUpdateContactVoice,
  onAddContact,
  onDeleteContact,
  onLanguageChange,
  onClearAlert,
  onLogout,
  homeAddress = "",
  identityAnchorMsg = "",
  patientPhotoBase64 = null,
  identityAnchorVoiceBase64 = null,
  onUpdateSettings
}: CaregiverDashboardProps) {
  // Tabs: reminders, contacts, sos, tips, settings
  const [activeTab, setActiveTab] = useState<"reminders" | "contacts" | "sos" | "tips" | "settings">("reminders");

  // Daily Wisdom states
  const [dailyWisdom, setDailyWisdom] = useState<string>("");
  const [isLoadingWisdom, setIsLoadingWisdom] = useState<boolean>(false);

  // Voice Journal states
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
      const res = await fetch("/api/caregiver/wisdom");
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

  // Voice recording targets
  const [recordingReminderId, setRecordingReminderId] = useState<string | null>(null);
  const [recordingContactId, setRecordingContactId] = useState<string | null>(null);

  // Forms expanded state
  const [showAddReminderForm, setShowAddReminderForm] = useState(false);
  const [showAddContactForm, setShowAddContactForm] = useState(false);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskTime, setNewTaskTime] = useState("");
  const [newTaskIcon, setNewTaskIcon] = useState<ReminderIcon>("pill");
  const [newTaskFrequency, setNewTaskFrequency] = useState<ReminderFrequency>("daily");
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [isSavingTask, setIsSavingTask] = useState(false);

  // New contact form state
  const [newContactName, setNewContactName] = useState("");
  const [newContactRelation, setNewContactRelation] = useState("");
  const [newContactIntro, setNewContactIntro] = useState("");
  const [newContactAvatar, setNewContactAvatar] = useState<string | null>(null);
  const [contactFormError, setContactFormError] = useState<string | null>(null);
  const [isSavingContact, setIsSavingContact] = useState(false);

  // File Upload Ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const patientPhotoInputRef = useRef<HTMLInputElement>(null);

  // Settings states
  const [editPatientName, setEditPatientName] = useState(patientName);
  const [patientNameSuccess, setPatientNameSuccess] = useState(false);
  const [tempPasscode, setTempPasscode] = useState(passcode);
  const [passcodeSuccess, setPasscodeSuccess] = useState(false);

  const [editHomeAddress, setEditHomeAddress] = useState(homeAddress);
  const [editIdentityAnchorMsg, setEditIdentityAnchorMsg] = useState(identityAnchorMsg);
  const [editPatientPhoto, setEditPatientPhoto] = useState<string | null>(patientPhotoBase64);
  const [editAnchorVoice, setEditAnchorVoice] = useState<string | null>(identityAnchorVoiceBase64);

  // For password / account profile update states
  const [newPassword, setNewPassword] = useState("");
  const [passwordSuccessMsg, setPasswordSuccessMsg] = useState<string | null>(null);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const [profileSuccess, setProfileSuccess] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [addressSuccess, setAddressSuccess] = useState(false);
  const [pairingCode, setPairingCode] = useState("");
  const [copiedPairingCode, setCopiedPairingCode] = useState(false);

  const handleCopyPairingCode = async () => {
    if (!pairingCode) return;

    try {
      await navigator.clipboard.writeText(pairingCode);
      setCopiedPairingCode(true);
      setTimeout(() => setCopiedPairingCode(false), 2000);
    } catch (err) {
      console.error("Failed to copy pairing code", err);
    }
  };

  // Sync settings states when props load/change
  useEffect(() => {
    setEditPatientName(patientName);
  }, [patientName]);

  useEffect(() => {
    setEditHomeAddress(homeAddress);
  }, [homeAddress]);

  useEffect(() => {
    setEditIdentityAnchorMsg(identityAnchorMsg);
  }, [identityAnchorMsg]);

  useEffect(() => {
    setEditPatientPhoto(patientPhotoBase64);
  }, [patientPhotoBase64]);

  useEffect(() => {
    setEditAnchorVoice(identityAnchorVoiceBase64);
  }, [identityAnchorVoiceBase64]);

  useEffect(() => {
    const syncPairingCode = () => {
      if (typeof window !== "undefined") {
        setPairingCode(localStorage.getItem("remembr_pairing_code") || "");
      }
    };

    syncPairingCode();
    window.addEventListener("storage", syncPairingCode);

    return () => window.removeEventListener("storage", syncPairingCode);
  }, []);

  // Motivation index
  const [motivationIndex, setMotivationIndex] = useState(0);

  // Tip categories filter
  const [selectedTipCategory, setSelectedTipCategory] = useState<"all" | "communication" | "self-care" | "routine" | "coping">("all");
  const [favoritedTips, setFavoritedTips] = useState<Record<string, boolean>>({});

  // Communication Simulator Scenarios
  const [simScenario, setSimScenario] = useState<number | null>(null);
  const [rideMessages, setRideMessages] = useState<Record<string, string>>({});

  // Quick Nudges presets
  const QUICK_NUDGES: { title: string; icon: ReminderIcon }[] = [
    { title: "Drink a glass of water", icon: "water" },
    { title: "Time to check your blood pressure", icon: "heart" },
    { title: "Please call Chidi back", icon: "phone" },
    { title: "Take your malaria medicine", icon: "pill" },
  ];

  const presetIcons: { value: ReminderIcon; label: string }[] = [
    { value: "pill", label: "💊 Medicine" },
    { value: "water", label: "💧 Water" },
    { value: "person", label: "👤 Person" },
    { value: "food", label: "🍲 Meal" },
    { value: "phone", label: "📞 Phone" },
    { value: "clock", label: "⏰ Clock" },
    { value: "heart", label: "❤️ Heart Check" }
  ];

  // Sound alarms on live incoming SOS alerts
  useEffect(() => {
    if (activeAlert) {
      const alertAudio = playEmergencyAlertSound();
      return () => {
        alertAudio.stop();
      };
    }
  }, [activeAlert?.timestamp]);

  // Rotate motivational tips
  const nextMotivation = () => {
    setMotivationIndex((prev) => (prev + 1) % CARE_MOTIVATIONS.length);
  };

  const getIconComponent = (iconName: string, size = 18) => {
    switch (iconName) {
      case "pill":
        return <Pill size={size} />;
      case "water":
        return <Droplet size={size} />;
      case "person":
        return <User size={size} />;
      case "food":
        return <Utensils size={size} />;
      case "phone":
        return <Phone size={size} />;
      case "clock":
        return <Clock size={size} />;
      case "heart":
        return <Heart size={size} />;
      default:
        return <Bell size={size} />;
    }
  };

  // Convert File to Base64
  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (under 1MB for reliable localstorage base64 storage)
      if (file.size > 1.2 * 1024 * 1024) {
        setContactFormError("Image is too large. Please select a photo under 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewContactAvatar(reader.result as string);
        setContactFormError(null);
      };
      reader.onerror = () => {
        setContactFormError("Failed to read image file.");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskTime) return;

    setIsSavingTask(true);
    setTaskFormError(null);
    try {
      // Format time to AM/PM beautifully
      const [hours, minutes] = newTaskTime.split(":");
      const hr = parseInt(hours, 10);
      const ampm = hr >= 12 ? "PM" : "AM";
      const formattedHr = hr % 12 === 0 ? 12 : hr % 12;
      const timeStr = `${formattedHr}:${minutes} ${ampm}`;

      await onAddReminder(newTaskTitle.trim(), timeStr, newTaskIcon, newTaskFrequency);
      setNewTaskTitle("");
      setNewTaskTime("");
      setNewTaskIcon("pill");
      setNewTaskFrequency("daily");
      setShowAddReminderForm(false);
    } catch (err: any) {
      console.error(err);
      setTaskFormError(err.message || "Conflict: Choose a different time.");
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactRelation.trim() || !newContactIntro.trim()) {
      setContactFormError("Please fill out all required fields.");
      return;
    }

    setIsSavingContact(true);
    setContactFormError(null);
    try {
      await onAddContact(
        newContactName.trim(),
        newContactRelation.trim(),
        newContactIntro.trim(),
        newContactAvatar
      );
      setNewContactName("");
      setNewContactRelation("");
      setNewContactIntro("");
      setNewContactAvatar(null);
      setShowAddContactForm(false);
    } catch (err: any) {
      console.error(err);
      setContactFormError(err.message || "Failed to save contact.");
    } finally {
      setIsSavingContact(false);
    }
  };

  // Scenarios database for communication simulator
  const SCENARIOS = [
    {
      title: "Patient asks for their mother (who passed away long ago)",
      dont: "Don't argue or break the news harshly: 'Mama, your mother died 30 years ago! Don't you remember?' (This causes panic and grief all over again).",
      do: "Acknowledge the love, validate their feelings, and redirect: 'You loved your mother very much, she was a beautiful soul. Let's look at this photo book or prepare our favorite soup together.'",
      reason: "People with amnesia feel emotions fully. Arguments cause acute grief; gentle redirection protects their peace."
    },
    {
      title: "Patient refuses to take critical medication",
      dont: "Don't raise your voice or force them: 'You must take this pill now, the doctor said so!' (Causes paranoia and stubborn refusal).",
      do: "Make it a collaborative, pleasant activity: 'Mama, here is our special herbal tea and vitamin to keep your bones strong. Let's drink together so we can go for a nice walk.'",
      reason: "A soft, reassuring approach reduces resistance. Frame it as a beneficial treat rather than a command."
    },
    {
      title: "Patient is anxious and keeps asking: 'Where am I?'",
      dont: "Don't show annoyance: 'I've told you ten times, you are in your daughter's house in Surulere!' (Makes them feel stupid and unsafe).",
      do: "Use extreme warmth and touch: 'You are completely safe right here with me, Amaka, your daughter who loves you. We are in our warm living room. Let's hold hands.'",
      reason: "They are asking because they feel terrified. Repeat the answer with absolute calmness and a gentle hug to soothe the amygdala."
    }
  ];

  const filteredTips = COPE_GUIDE_TIPS.filter(
    (t) => selectedTipCategory === "all" || t.category === selectedTipCategory
  );

  return (
    <div
      id="caregiver-dashboard-container"
      className="flex-1 flex flex-col h-full bg-stone-50 overflow-hidden relative font-sans text-stone-800"
    >
      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pt-6 pb-24">
        {/* Portal Header */}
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

        {/* Active Emergency SOS Alert Banner */}
        {activeAlert && (
          <div
            id="emergency-sos-alert"
            className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-5 mb-6 shadow-md flex flex-col gap-3 animate-scaleUp"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm animate-pulse">
                <AlertCircle size={22} />
              </div>
              <div>
                <span className="text-[9px] font-extrabold tracking-wider uppercase text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                  Emergency Notification
                </span>
                <h4 className="font-display font-extrabold text-rose-900 text-base mt-1 leading-snug">
                  {activeAlert.message}
                </h4>
                <p className="text-stone-600 text-xs mt-1 leading-relaxed">
                  Location: <span className="underline select-all text-stone-950 font-semibold">{activeAlert.location || "Surulere, Lagos"}</span> • Triggered at {activeAlert.timestamp}
                </p>
              </div>
            </div>

            <button
              onClick={onClearAlert}
              className="mt-2 w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95"
            >
              I've Responded & Solved It ✓
            </button>
          </div>
        )}

        {/* Sub Navigation Tabs */}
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

        {/* ==================== TAB 1: SCHEDULE & REMINDERS ==================== */}
        {activeTab === "reminders" && (
          <div id="caregiver-tasks-tab" className="space-y-6 animate-fadeIn">
            {/* Motivation Banner */}
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60 rounded-2xl p-4 flex items-start gap-3.5 relative overflow-hidden">
              <div className="text-amber-500 mt-0.5 shrink-0">
                <Sparkles size={18} className="animate-pulse" />
              </div>
              <div className="flex-1 select-none">
                <span className="text-[9px] font-extrabold text-amber-800 uppercase tracking-wider block mb-0.5">
                  Caregiver Warmth & Motivation
                </span>
                <p className="text-xs text-stone-700 italic font-medium leading-relaxed">
                  "{CARE_MOTIVATIONS[motivationIndex]}"
                </p>
                <button
                  onClick={nextMotivation}
                  className="text-[10px] font-bold text-amber-800 hover:underline mt-1.5 flex items-center gap-0.5"
                >
                  Next Affirmation →
                </button>
              </div>
            </div>

            {/* Recharts Completion Trends Card */}
            {(() => {
              const totalReminders = reminders.length;
              const completedReminders = reminders.filter((r) => r.acknowledged).length;
              const todayRate = totalReminders > 0 ? Math.round((completedReminders / totalReminders) * 100) : 100;
              const trendData = [
                { day: "Mon", rate: 80 },
                { day: "Tue", rate: 100 },
                { day: "Wed", rate: 75 },
                { day: "Thu", rate: 90 },
                { day: "Fri", rate: 85 },
                { day: "Sat", rate: 100 },
                { day: "Today", rate: todayRate },
              ];

              return (
                <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm space-y-3">
                  <div className="flex items-center justify-between select-none">
                    <div>
                      <h3 className="text-xs font-black tracking-wider text-stone-400 uppercase">
                        7-Day Compliance Trends
                      </h3>
                      <p className="text-[10px] text-stone-500">Visual tracking of memory task completion.</p>
                    </div>
                    <span className="bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-[10px] px-2.5 py-1 rounded-full">
                      Today: {todayRate}% Completed
                    </span>
                  </div>
                  <div className="w-full h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={trendData} margin={{ top: 10, right: 5, left: -25, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
                        <XAxis dataKey="day" stroke="#a8a29e" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#a8a29e" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                        <Tooltip
                          contentStyle={{ backgroundColor: "#1c1917", borderRadius: "12px", border: "none", color: "#fff", fontSize: "11px" }}
                          labelStyle={{ fontWeight: "bold" }}
                          formatter={(value: any) => [`${value}% Done`, "Completion Rate"]}
                        />
                        <Bar dataKey="rate" fill="#d97706" radius={[4, 4, 0, 0]} barSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })()}

            {/* Loved One's Voice Journals Section */}
            <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black tracking-wider text-stone-400 uppercase select-none">
                    Loved One's Voice Diary
                  </h3>
                  <p className="text-[10px] text-stone-500 select-none">Recorded audio updates of your loved one's day.</p>
                </div>
                <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 font-extrabold text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1 select-none animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Live Sync
                </span>
              </div>

              {voiceJournals.length === 0 ? (
                <div className="text-center py-6 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                  <Mic className="mx-auto text-stone-300 mb-1.5" size={20} />
                  <p className="text-xs text-stone-500">No voice diary logs uploaded yet.</p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {voiceJournals.map((journal) => {
                    const isDemo = journal.id === "vj-demo";
                    const isPlaying = playingJournalId === journal.id;
                    return (
                      <div
                        key={journal.id}
                        className="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-100"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${isPlaying ? "bg-rose-100 text-rose-600 animate-pulse" : "bg-amber-100 text-amber-700"}`}>
                            {isPlaying ? <Mic size={16} className="animate-pulse" /> : <Volume2 size={16} />}
                          </div>
                          <div>
                            <span className="text-[9px] font-bold text-stone-400 block uppercase tracking-wider">
                              {journal.timestamp}
                            </span>
                            <span className="text-xs font-bold text-stone-800">
                              {isDemo ? `${patientName}'s Daily Greeting (Demo)` : `${patientName}'s Recorded Update`}
                            </span>
                          </div>
                        </div>

                        <button
                          id={`play-journal-btn-${journal.id}`}
                          onClick={async () => {
                            // If playing this journal, stop it
                            if (isPlaying) {
                              if (activeAudio) activeAudio.pause();
                              if (activeTtsStop) activeTtsStop.stop();
                              setPlayingJournalId(null);
                              setActiveAudio(null);
                              setActiveTtsStop(null);
                              return;
                            }

                            // Stop any other currently playing journal first
                            if (activeAudio) activeAudio.pause();
                            if (activeTtsStop) activeTtsStop.stop();

                            setPlayingJournalId(journal.id);

                            if (isDemo) {
                              const demoText = `Hello my child! I am having a beautiful day. I had my morning medicine, and Blessing visited me. I am resting now, don't worry about me.`;
                              try {
                                const ttsResult = await playTtsText(
                                  demoText,
                                  (playing) => {
                                    if (!playing) setPlayingJournalId(null);
                                  },
                                  preferredLanguage
                                );
                                if (ttsResult) setActiveTtsStop(ttsResult);
                              } catch (e) {
                                console.error(e);
                                setPlayingJournalId(null);
                              }
                            } else {
                              try {
                                const audio = new Audio(journal.audioBase64);
                                audio.onended = () => {
                                  setPlayingJournalId(null);
                                  setActiveAudio(null);
                                };
                                audio.onerror = () => {
                                  setPlayingJournalId(null);
                                  setActiveAudio(null);
                                };
                                setActiveAudio(audio);
                                await audio.play();
                              } catch (err) {
                                console.error("Base64 audio play failed, running fallback TTS:", err);
                                try {
                                  const ttsResult = await playTtsText(
                                    "I am having a very good day today.",
                                    (playing) => {
                                      if (!playing) setPlayingJournalId(null);
                                    },
                                    preferredLanguage
                                  );
                                  if (ttsResult) setActiveTtsStop(ttsResult);
                                } catch (e) {
                                  setPlayingJournalId(null);
                                }
                              }
                            }
                          }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all active:scale-95 shadow-sm ${isPlaying ? "bg-rose-600 hover:bg-rose-700 text-white animate-pulse" : "bg-stone-900 hover:bg-stone-800 text-white"}`}
                        >
                          {isPlaying ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                              <span>Stop</span>
                            </>
                          ) : (
                            <>
                              <Play size={11} fill="white" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Tasks section */}
            <div>
              <div className="flex justify-between items-center mb-4 select-none">
                <div>
                  <h3 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
                    Daily Schedule & Custom Voice Notes
                  </h3>
                  <p className="text-[11px] text-stone-500">Record a warm local voice to comfort the patient on alarm.</p>
                </div>
                <button
                  onClick={() => setShowAddReminderForm(!showAddReminderForm)}
                  className="flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all active:scale-95"
                >
                  <Plus size={14} />
                  <span>Add Task</span>
                </button>
              </div>

              {/* Add Task Form */}
              {showAddReminderForm && (
                <div className="bg-white border-2 border-amber-200 rounded-2xl p-4 mb-4 shadow-sm animate-scaleUp">
                  <form onSubmit={handleTaskSubmit} className="space-y-3">
                    <h4 className="text-xs font-extrabold text-stone-800 uppercase tracking-wider">New Patient Task</h4>
                    <div>
                      <label className="block text-[10px] font-bold text-stone-400 mb-1">TASK DESCRIPTION</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Take afternoon blood pressure"
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">TIME</label>
                        <input
                          type="time"
                          required
                          value={newTaskTime}
                          onChange={(e) => setNewTaskTime(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">ICON ACCENT</label>
                        <select
                          value={newTaskIcon}
                          onChange={(e) => setNewTaskIcon(e.target.value as ReminderIcon)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                        >
                          {presetIcons.map((i) => (
                            <option key={i.value} value={i.value}>
                              {i.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-stone-400 mb-1">FREQUENCY</label>
                      <select
                        value={newTaskFrequency}
                        onChange={(e) => setNewTaskFrequency(e.target.value as ReminderFrequency)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                      >
                        <option value="daily">Daily</option>
                        <option value="once">Once (disappears after triggering)</option>
                        <option value="weekly">Weekly (Mon–Fri)</option>
                        <option value="mon">Monday only</option>
                        <option value="tue">Tuesday only</option>
                        <option value="wed">Wednesday only</option>
                        <option value="thu">Thursday only</option>
                        <option value="fri">Friday only</option>
                        <option value="sat">Saturday only</option>
                        <option value="sun">Sunday only</option>
                      </select>
                    </div>

                    {taskFormError && (
                      <div className="text-rose-600 bg-rose-50 border border-rose-200 text-xs font-bold p-3 rounded-xl animate-shake">
                        ⚠️ {taskFormError}
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAddReminderForm(false)}
                        className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all border border-stone-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingTask}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
                      >
                        {isSavingTask ? <Loader2 size={14} className="animate-spin" /> : "Save Task"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* Tasks List */}
              <div className="space-y-3">
                {reminders.map((reminder) => (
                  <div key={reminder.id} className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-stone-100 border border-stone-200/60 flex items-center justify-center text-stone-600">
                          {getIconComponent(reminder.icon, 16)}
                        </div>
                        <div>
                          <h4 className="font-display font-extrabold text-stone-900 text-sm leading-tight">
                            {reminder.title}
                          </h4>
                          <span className="text-[10px] font-bold text-stone-400 block mt-0.5">
                            ⏰ {reminder.time}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Record Voice note button */}
                        <button
                          onClick={() => setRecordingReminderId(recordingReminderId === reminder.id ? null : reminder.id)}
                          className={`p-2 rounded-xl border transition-all flex items-center justify-center ${
                            reminder.voiceBase64
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : recordingReminderId === reminder.id
                              ? "bg-stone-900 text-white border-stone-900"
                              : "bg-stone-100 hover:bg-stone-200 text-stone-500 border-stone-200"
                          }`}
                          title={reminder.voiceBase64 ? "Modify Caregiver Voice Note" : "Record Voice Note"}
                          style={{ minWidth: "32px", minHeight: "32px" }}
                        >
                          <Mic size={13} className={recordingReminderId === reminder.id ? "animate-pulse text-white" : ""} />
                        </button>

                        {reminder.acknowledged ? (
                          <span className="text-emerald-700 text-[9px] font-extrabold bg-emerald-50 border border-emerald-100 px-2 py-1 rounded-full flex items-center gap-0.5">
                            <CheckCircle2 size={9} />
                            Completed
                          </span>
                        ) : (
                          <span className="text-amber-700 text-[9px] font-extrabold bg-amber-50 border border-amber-100 px-2 py-1 rounded-full flex items-center gap-0.5">
                            <AlertCircle size={9} />
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Expandable Voice Recording Component */}
                    {recordingReminderId === reminder.id && (
                      <div className="border-t border-stone-100 pt-3 animate-slideDown">
                        <CaregiverVoiceRecorder
                          existingVoice={reminder.voiceBase64}
                          onSave={(base64) => onUpdateReminderVoice(reminder.id, base64)}
                          label={`Voice instructions for "${reminder.title}"`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Live Nudges Section */}
            <div>
              <span className="text-xs font-bold tracking-wider text-stone-400 uppercase block mb-1 select-none">
                Simulate Immediate Nudges
              </span>
              <p className="text-[11px] text-stone-500 mb-3">Push these onto the patient's screen immediately to test memory cues.</p>

              <div className="grid grid-cols-2 gap-2">
                {QUICK_NUDGES.map((n, idx) => (
                  <button
                    key={idx}
                    onClick={() => onSendNudge(n.title, n.icon)}
                    className="bg-white hover:bg-stone-100 border border-stone-200/80 p-3 rounded-xl text-left flex items-start gap-2.5 transition-all active:scale-[0.98]"
                  >
                    <div className="text-amber-600 mt-0.5 shrink-0">
                      {getIconComponent(n.icon, 14)}
                    </div>
                    <span className="text-xs font-bold text-stone-800 line-clamp-2 leading-snug">{n.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: FAMILY CIRCLE ==================== */}
        {activeTab === "contacts" && (
          <div id="caregiver-contacts-tab" className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center select-none">
              <div>
                <h3 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
                  Family Circle & Faces
                </h3>
                <p className="text-[11px] text-stone-500">Add familiar faces, pictures, and comforting descriptions.</p>
              </div>
              <button
                onClick={() => setShowAddContactForm(!showAddContactForm)}
                className="flex items-center gap-1 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all active:scale-95"
              >
                <Plus size={14} />
                <span>Add Member</span>
              </button>
            </div>

            {/* Add Family Member Form */}
            {showAddContactForm && (
              <div className="bg-white border-2 border-amber-200 rounded-2xl p-5 mb-4 shadow-sm animate-scaleUp">
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <h4 className="text-xs font-extrabold text-stone-800 uppercase tracking-wider">Register Family Member</h4>

                  {/* Picture Upload Area */}
                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 mb-1">MEMBER PHOTO (REQUIRED)</label>
                    <div className="flex items-center gap-4">
                      {newContactAvatar ? (
                        <div className="relative">
                          <img
                            src={newContactAvatar}
                            alt="Preview"
                            className="w-16 h-16 rounded-full object-cover border-2 border-amber-500 shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setNewContactAvatar(null)}
                            className="absolute -top-1 -right-1 bg-stone-900 text-white p-1 rounded-full shadow-md"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="w-16 h-16 rounded-full border-2 border-dashed border-stone-300 flex flex-col items-center justify-center text-stone-400 hover:border-amber-500 hover:text-stone-600 transition-all"
                        >
                          <Upload size={16} />
                          <span className="text-[8px] font-bold mt-1">UPLOAD</span>
                        </button>
                      )}
                      <div className="flex-1">
                        <p className="text-xs text-stone-500 font-medium">Select a friendly portrait of the relative.</p>
                        <p className="text-[10px] text-stone-400">Supported format: PNG, JPG (under 1MB)</p>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarFileChange}
                          className="hidden"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-stone-400 mb-1">NAME</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Emeka"
                        value={newContactName}
                        onChange={(e) => setNewContactName(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-stone-400 mb-1">RELATIONSHIP TO PATIENT</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g., Your Grandson"
                        value={newContactRelation}
                        onChange={(e) => setNewContactRelation(e.target.value)}
                        className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-stone-400 mb-1">FAMILIAR STORY / WHO THEY ARE</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="e.g., This is your grandson, Emeka. He calls you 'Big Mummy' and loves listening to your stories."
                      value={newContactIntro}
                      onChange={(e) => setNewContactIntro(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {contactFormError && (
                    <div className="text-rose-600 bg-rose-50 border border-rose-200 text-xs font-bold p-3 rounded-xl animate-shake">
                      ⚠️ {contactFormError}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddContactForm(false)}
                      className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all border border-stone-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingContact}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
                    >
                      {isSavingContact ? <Loader2 size={14} className="animate-spin" /> : "Save Relative"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Contacts Grid */}
            <div className="space-y-4">
              {contacts.map((contact) => (
                <div key={contact.id} className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm flex flex-col gap-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {contact.avatarBase64 ? (
                        <img
                          src={contact.avatarBase64}
                          alt={contact.name}
                          className="w-12 h-12 rounded-full object-cover border border-stone-200 shadow-inner"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm border shadow-inner ${contact.bgColor}`}>
                          {contact.name.split(" ").map((n) => n[0]).join("").toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h4 className="font-display font-extrabold text-stone-900 text-sm leading-tight flex items-center gap-1.5">
                          {contact.name}
                        </h4>
                        <span className="text-[10px] font-bold text-amber-700 block mt-0.5 uppercase tracking-wider">
                          {contact.relationship}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Record voice greeting button */}
                      <button
                        onClick={() => setRecordingContactId(recordingContactId === contact.id ? null : contact.id)}
                        className={`p-2 rounded-xl border transition-all flex items-center justify-center ${
                          contact.voiceBase64
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : recordingContactId === contact.id
                            ? "bg-stone-900 text-white border-stone-900"
                            : "bg-stone-100 hover:bg-stone-200 text-stone-500 border-stone-200"
                        }`}
                        title={contact.voiceBase64 ? "Modify Caregiver Voice Note" : "Record Voice Note"}
                        style={{ minWidth: "32px", minHeight: "32px" }}
                      >
                        <Mic size={13} className={recordingContactId === contact.id ? "animate-pulse text-white" : ""} />
                      </button>

                      {/* Delete contact button */}
                      <button
                        onClick={() => {
                          if (confirm(`Remove ${contact.name} from Family Circle?`)) {
                            onDeleteContact(contact.id);
                          }
                        }}
                        className="p-2 bg-stone-100 hover:bg-rose-50 text-stone-400 hover:text-rose-600 rounded-xl border border-stone-200/80 transition-all flex items-center justify-center"
                        title="Remove Contact"
                        style={{ minWidth: "32px", minHeight: "32px" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-stone-600 leading-relaxed bg-stone-50 p-2.5 rounded-xl border border-stone-100 italic">
                    "{contact.voiceIntro}"
                  </p>

                  {/* Expandable Voice recording panel */}
                  {recordingContactId === contact.id && (
                    <div className="border-t border-stone-100 pt-3 animate-slideDown">
                      <CaregiverVoiceRecorder
                        existingVoice={contact.voiceBase64}
                        onSave={(base64) => onUpdateContactVoice(contact.id, base64)}
                        label={`Voice Intro for ${contact.name}`}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 2.5: SOS EMERGENCY LOGS ==================== */}
        {activeTab === "sos" && (
          <div id="caregiver-sos-tab" className="space-y-6 animate-fadeIn">
            <div className="select-none">
              <h3 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
                Emergency SOS Alert History
              </h3>
              <p className="text-[11px] text-stone-500">Track and respond to immediate patient help signals and geofence alerts.</p>
            </div>

            {/* If there is an active alert, show response card here too */}
            {activeAlert ? (
              <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-4 shadow-sm flex flex-col gap-3 animate-pulse">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
                    <AlertCircle size={18} />
                  </div>
                  <div>
                    <span className="text-[9px] font-extrabold tracking-wider uppercase text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                      ACTIVE EMERGENCY
                    </span>
                    <h4 className="font-display font-extrabold text-rose-950 text-sm mt-1 leading-snug">
                      {activeAlert.message}
                    </h4>
                    <p className="text-stone-700 text-xs mt-0.5">
                      Location: <span className="underline select-all text-stone-900 font-semibold">{activeAlert.location || "Surulere, Lagos"}</span> • Triggered at {activeAlert.timestamp}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClearAlert}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                >
                  I've Responded & Solved It ✓
                </button>
              </div>
) : (
               <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 select-none">
                 <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                   <CheckCircle2 size={18} />
                 </div>
                 <div>
                   <h4 className="font-display font-bold text-emerald-900 text-sm">All Secure & Safe</h4>
                   <p className="text-stone-500 text-xs mt-0.5">No active patient distress alerts at this moment.</p>
                 </div>
               </div>
             )}

            {/* Ride Requests */}
            {rideRequests && rideRequests.length > 0 && (
              <div className="space-y-3">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Ride Requests</span>
                {rideRequests.map((req) => (
                  <div
                    key={req.id}
                    className={`rounded-2xl p-4 border shadow-sm flex flex-col gap-3 transition-all ${
                      req.status === "pending"
                        ? "bg-amber-50 border-amber-200"
                        : req.status === "approved"
                        ? "bg-emerald-50 border-emerald-200"
                        : "bg-stone-50 border-stone-200"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        req.provider === "Uber" ? "bg-black text-white" : "bg-lime-600 text-white"
                      }`}>
                        <Car size={18} />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-extrabold tracking-wider uppercase bg-white/60 px-1.5 py-0.5 rounded">
                            {req.provider}
                          </span>
                          <span className={`text-[9px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded ${
                            req.status === "pending"
                              ? "bg-amber-100 text-amber-700"
                              : req.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-stone-200 text-stone-600"
                          }`}>
                            {req.status}
                          </span>
                        </div>
                        <h4 className="font-display font-bold text-stone-900 text-sm mt-1 leading-snug">
                          Ride to {req.destination}
                        </h4>
                        <p className="text-stone-500 text-xs mt-0.5">
                          Requested at {req.timestamp}
                        </p>
                        {req.caregiverMessage && (
                          <p className="text-stone-600 text-xs mt-1 italic">
                            Message: "{req.caregiverMessage}"
                          </p>
                        )}
                        {req.rideUrl && (
                          <a
                            href={req.rideUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 underline mt-1 inline-block"
                          >
                            Open {req.provider} →
                          </a>
                        )}
                      </div>
                    </div>

                    {req.status === "pending" && onApproveRide && onRejectRide && (
                      <div className="flex flex-col gap-2 mt-1">
                        <textarea
                          placeholder="Add a message for your loved one (e.g. 'Hey mama, I'm coming to get you')..."
                          value={rideMessages[req.id] || ""}
                          onChange={(e) => setRideMessages(prev => ({ ...prev, [req.id]: e.target.value }))}
                          className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 resize-none"
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => onApproveRide(req.id, rideMessages[req.id] || "")}
                            className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1"
                          >
                            <Check size={14} />
                            Approve & Book
                          </button>
                          <button
                            onClick={() => onRejectRide(req.id)}
                            className="flex-1 py-2 bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1"
                          >
                            <X size={14} />
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* SOS History Logs */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Past Alerts History</span>
              {(!sosLogs || sosLogs.length === 0) ? (
                <div className="text-center py-8 text-stone-400 text-xs bg-white rounded-2xl border border-stone-200/60 shadow-inner">
                  No previous emergency distress calls logged.
                </div>
              ) : (
                <div className="space-y-3">
                  {sosLogs.map((log, index) => (
                    <div
                      key={index}
                      className="rounded-2xl p-4 border shadow-sm flex flex-col gap-2.5 transition-all bg-white border-stone-200/80"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                            log.resolved ? "bg-stone-100 text-stone-600" : "bg-rose-100 text-rose-700 font-black animate-bounce"
                          }`}>
                            🚨
                          </div>
                          <div>
                            <h4 className="font-display font-extrabold text-stone-900 text-xs leading-tight">
                              {log.message}
                            </h4>
                            <span className="text-[10px] text-stone-400 block mt-0.5">
                              {log.timestamp}
                            </span>
                          </div>
                        </div>

                        {log.resolved ? (
                          <span className="text-stone-500 text-[9px] font-extrabold bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                            Resolved at {log.resolvedAt || "N/A"}
                          </span>
                        ) : (
                          <span className="text-rose-700 text-[9px] font-black bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0 animate-pulse">
                            Active Distress
                          </span>
                        )}
                      </div>

                      {log.location && (
                        <div className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-xl border border-stone-100/60 flex items-center justify-between">
                          <span className="truncate">📍 Location: {log.location}</span>
                          <a
                            href={`https://maps.google.com/?q=${encodeURIComponent(log.location)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-amber-800 font-bold hover:underline shrink-0 pl-2 text-[10px]"
                          >
                            View Map
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: COPING GUIDE & TIPS ==================== */}
        {activeTab === "tips" && (
          <div id="caregiver-tips-tab" className="space-y-6 animate-fadeIn select-none">
            {/* Elegant Header of Tips tab */}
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

            {/* Daily Wisdom Service Card (Gemini generated) */}
            <div className="bg-gradient-to-br from-amber-900 to-amber-950 text-white rounded-3xl p-5 border border-amber-950 shadow-md relative overflow-hidden">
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

            {/* Interactive Communication Simulator Section */}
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

                {/* Scenario buttons */}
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

                {/* Active Scenario Comparison */}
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

            {/* Amnesia Care Tips Library with Filters */}
            <div>
              <span className="text-xs font-bold text-stone-400 tracking-wider uppercase block mb-3">
                Coping Tips Library
              </span>

              {/* Category selector chips */}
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

              {/* Tips cards list */}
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

        {/* ==================== TAB 4: PORTAL SETTINGS ==================== */}
        {activeTab === "settings" && (
          <div id="caregiver-settings-tab" className="space-y-6 animate-fadeIn pb-12">
            
            {/* Loved One Profile & Reassurance Identity */}
            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 select-none">
                <User className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Loved One Profile & Identity</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Maintain your loved one's display credentials, a personal identification photo, and comfort settings utilized for disorientation and reassurance screens.
              </p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setIsSavingProfile(true);
                  if (onUpdateSettings) {
                    await onUpdateSettings({
                      patientName: editPatientName,
                      identityAnchorMsg: editIdentityAnchorMsg,
                      patientPhotoBase64: editPatientPhoto,
                      identityAnchorVoiceBase64: editAnchorVoice
                    });
                  }
                  setProfileSuccess(true);
                  setTimeout(() => setProfileSuccess(false), 3000);
                  setIsSavingProfile(false);
                }}
                className="space-y-4"
              >
                {/* Photo Upload Section */}
                <div>
                  <label className="block text-[9px] font-extrabold text-stone-400 mb-1.5 uppercase tracking-wider">
                    LOVED ONE'S PROFILE PHOTO
                  </label>
                  <div className="flex items-center gap-4">
                    {editPatientPhoto ? (
                      <div className="relative group shrink-0">
                        <img
                          src={editPatientPhoto}
                          alt={editPatientName}
                          className="w-16 h-16 rounded-full border-2 border-amber-400 object-cover object-center shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                        <button
                          type="button"
                          onClick={() => setEditPatientPhoto(null)}
                          className="absolute -top-1 -right-1 bg-rose-500 text-white p-1 rounded-full hover:bg-rose-600 transition-all shadow-sm"
                          title="Remove Photo"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => patientPhotoInputRef.current?.click()}
                        className="w-16 h-16 rounded-full border-2 border-dashed border-stone-300 bg-stone-50 text-stone-400 flex flex-col items-center justify-center hover:bg-stone-100 hover:border-amber-400 transition-all shrink-0"
                        title="Upload Profile Photo"
                      >
                        <Upload size={16} />
                        <span className="text-[8px] font-bold mt-1 uppercase tracking-wider">Add</span>
                      </button>
                    )}
                    <div className="flex-1 text-left">
                      <p className="text-xs font-semibold text-stone-700">Familiar Portrait</p>
                      <p className="text-[10px] text-stone-400 leading-normal mt-0.5">
                        A clear face picture helps keep your loved one oriented and triggers visual recognition on the main "Who Am I" dashboard.
                      </p>
                      <input
                        type="file"
                        ref={patientPhotoInputRef}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setEditPatientPhoto(reader.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>

                {/* Name field */}
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
                    LOVED ONE'S NAME
                  </label>
                  <input
                    type="text"
                    required
                    value={editPatientName}
                    onChange={(e) => setEditPatientName(e.target.value)}
                    placeholder="e.g. Mama Ngozi"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                  />
                </div>

                {/* Identity Anchor Message Field */}
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
                    REASSURANCE / IDENTITY ANCHOR STATEMENT
                  </label>
                  <textarea
                    rows={3}
                    value={editIdentityAnchorMsg}
                    onChange={(e) => setEditIdentityAnchorMsg(e.target.value)}
                    placeholder="e.g. You are Mama Ngozi. You are safe in your house in Surulere. Your son Chidi is on his way."
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 font-medium leading-relaxed"
                  />
                  <p className="text-[10px] text-stone-400 leading-normal mt-0.5">
                    This message is read aloud in your Nigerian-accented companion voice whenever your loved one clicks "Who Am I" to help orient them.
                  </p>
                </div>

                {/* Identity Anchor Voice Recording Block */}
                <div className="space-y-2 border-t border-stone-100 pt-3">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
                    RECORD CUSTOM COMFORT VOICE ANCHOR
                  </label>
                  <p className="text-[10px] text-stone-400 leading-normal">
                    Optionally record a personal reassuring audio clip of your own voice. This will play immediately when they open the "Who Am I" reassurance screen.
                  </p>
                  <CaregiverVoiceRecorder
                    existingVoice={editAnchorVoice}
                    onSave={(base64) => setEditAnchorVoice(base64)}
                    label={`Warm audio reassurance for ${editPatientName}`}
                  />
                </div>

                {profileSuccess && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn select-none">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>Loved One profile saved successfully!</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  style={{ minHeight: "38px" }}
                >
                  {isSavingProfile ? <Loader2 size={14} className="animate-spin" /> : "Save Profile & Reassurance settings"}
                </button>
              </form>
            </div>

            {/* Home Address & Safety Settings */}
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
                    await onUpdateSettings({
                      homeAddress: editHomeAddress
                    });
                  }
                  setAddressSuccess(true);
                  setTimeout(() => setAddressSuccess(false), 3000);
                }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">LOVED ONE'S SAFE ADDRESS</label>
                  <input
                    type="text"
                    required
                    value={editHomeAddress}
                    onChange={(e) => setEditHomeAddress(e.target.value)}
                    placeholder="e.g. No. 12, Jane-Obioha Street, Surulere, Lagos, Nigeria"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                  />
                </div>

                {addressSuccess && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn select-none">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>Safe Home Address updated!</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  style={{ minHeight: "38px" }}
                >
                  Save Address & Geo-fence
                </button>
              </form>
            </div>

            {/* Portal Security Settings (Passcode PIN) */}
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
                  if (tempPasscode.trim()) {
                    onPasscodeChange(tempPasscode.trim());
                    setPasscodeSuccess(true);
                    setTimeout(() => setPasscodeSuccess(false), 3000);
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
                    value={tempPasscode}
                    onChange={(e) => setTempPasscode(e.target.value.replace(/\D/g, ""))}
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

              {passcodeSuccess && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn select-none">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>Passcode updated!</span>
                </div>
              )}
            </div>

            {/* Loved-one pairing code */}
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
              <button
                type="button"
                onClick={handleCopyPairingCode}
                className="w-full py-2.5 rounded-xl border border-amber-200 bg-amber-100 text-amber-800 text-xs font-bold transition-all hover:bg-amber-200 flex items-center justify-center gap-2"
              >
                <Copy size={14} />
                {copiedPairingCode ? "Copied!" : "Copy code"}
              </button>
            </div>

            {/* Caregiver Account Password Settings */}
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
                  if (!newPassword || newPassword.length < 6) {
                    setPasswordErrorMsg("Password must be at least 6 characters long.");
                    return;
                  }
                  
                  setIsUpdatingPassword(true);
                  setPasswordErrorMsg(null);
                  setPasswordSuccessMsg(null);

                  const isDemo = checkIsDemoMode();
                  if (isDemo) {
                    setTimeout(() => {
                      setPasswordSuccessMsg("✓ Caregiver password successfully updated in sandbox mode!");
                      setNewPassword("");
                      setIsUpdatingPassword(false);
                    }, 1000);
                  } else {
                    try {
                      const supabase = getClientSupabase();
                      if (!supabase) {
                        throw new Error("Supabase client is not initialized.");
                      }
                      const { error } = await supabase.auth.updateUser({ password: newPassword });
                      if (error) {
                        setPasswordErrorMsg(error.message);
                      } else {
                        setPasswordSuccessMsg("Caregiver password updated successfully in the cloud!");
                        setNewPassword("");
                      }
                    } catch (err: any) {
                      setPasswordErrorMsg(err.message || "Could not update cloud password.");
                    } finally {
                      setIsUpdatingPassword(false);
                    }
                  }
                }}
                className="space-y-3.5 mt-1"
              >
                <div className="space-y-1">
                  <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">NEW LOGIN PASSWORD</label>
                  <input
                    type="password"
                    required
                    placeholder="Minimum 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                {passwordErrorMsg && (
                  <div className="bg-rose-50 border border-rose-100 rounded-xl p-2.5 text-xs font-semibold text-rose-700 select-none">
                    ⚠️ {passwordErrorMsg}
                  </div>
                )}

                {passwordSuccessMsg && (
                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn select-none">
                    <CheckCircle2 size={14} className="shrink-0" />
                    <span>{passwordSuccessMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isUpdatingPassword || !newPassword}
                  className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  style={{ minHeight: "38px" }}
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    "Change Password"
                  )}
                </button>
              </form>
            </div>

            {/* Language Selection */}
            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 select-none">
                <GlobeIcon className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-bold text-stone-900">Preferred Accent Translation</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">
                Choose the default language/dialect the AI and custom audio uses when interacting with your loved one.
              </p>

              <div className="grid grid-cols-2 gap-2 mt-1">
                {([
                  { code: "english", label: "🇳🇬 Nigerian English" },
                  { code: "pidgin", label: "🗣️ Pidgin English" },
                  { code: "yoruba", label: "👑 Yoruba" },
                  { code: "igbo", label: "🦅 Igbo" },
                  { code: "hausa", label: "🏜️ Hausa" }
                ] as const).map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => onLanguageChange(lang.code)}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-all ${
                      preferredLanguage === lang.code
                        ? "bg-stone-900 text-white border-stone-900"
                        : "bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200"
                    }`}
                  >
                    <span>{lang.label}</span>
                    {preferredLanguage === lang.code && <Check size={14} className="text-amber-400 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* System Actions & Reset */}
            <div className="bg-white rounded-2xl p-5 border border-rose-100 shadow-sm flex flex-col gap-3">
              <h3 className="text-sm font-bold text-rose-900 select-none">System Tools & Reset</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Clicking the reset button will erase the cache database and return all family list and reminder schedules to default.
              </p>

              <button
                onClick={onResetState}
                className="w-full mt-2 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl border border-rose-200/50 transition-all font-bold text-xs flex items-center justify-center gap-1.5"
                style={{ minHeight: "44px" }}
              >
                <RefreshCw size={13} />
                <span>Reset Demo Database</span>
              </button>
            </div>

            {/* Logout/Sign Out Block */}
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

// Custom simple fallback wrapper for missing globe icon
function GlobeIcon({ className, ...props }: any) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...props}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}
