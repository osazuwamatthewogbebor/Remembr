import { useState } from "react";
import {
  Pill,
  Droplet,
  User,
  Utensils,
  Phone,
  Clock,
  Heart,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Mic,
} from "lucide-react";
import { Reminder, ReminderIcon, ReminderFrequency } from "../../types";
import CaregiverVoiceRecorder from "../CaregiverVoiceRecorder";

interface ReminderManagerProps {
  reminders: Reminder[];
  onAddReminder: (title: string, time: string, icon: ReminderIcon, frequency: ReminderFrequency) => Promise<void>;
  onSendNudge: (title: string, icon: ReminderIcon) => Promise<void>;
  onUpdateReminderVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  patientName: string;
  preferredLanguage: string;
}

export default function ReminderManager({
  reminders,
  onAddReminder,
  onSendNudge,
  onUpdateReminderVoice,
  patientName,
  preferredLanguage,
}: ReminderManagerProps) {
  const [showAddReminderForm, setShowAddReminderForm] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskTime, setNewTaskTime] = useState("");
  const [newTaskIcon, setNewTaskIcon] = useState<ReminderIcon>("pill");
  const [newTaskFrequency, setNewTaskFrequency] = useState<ReminderFrequency>("daily");
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [recordingReminderId, setRecordingReminderId] = useState<string | null>(null);

  const presetIcons: { value: ReminderIcon; label: string }[] = [
    { value: "pill", label: "💊 Medicine" },
    { value: "water", label: "💧 Water" },
    { value: "person", label: "👤 Person" },
    { value: "food", label: "🍲 Meal" },
    { value: "phone", label: "📞 Phone" },
    { value: "clock", label: "⏰ Clock" },
    { value: "heart", label: "❤️ Heart Check" },
  ];

  const QUICK_NUDGES: { title: string; icon: ReminderIcon }[] = [
    { title: "Drink a glass of water", icon: "water" },
    { title: "Time to check your blood pressure", icon: "heart" },
    { title: "Please call Chidi back", icon: "phone" },
    { title: "Take your malaria medicine", icon: "pill" },
  ];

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

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskTime) return;

    setIsSavingTask(true);
    setTaskFormError(null);
    try {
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

  return (
    <div id="caregiver-tasks-tab" className="space-y-6 animate-fadeIn">
      <div className="bg-linear-to-r from-amber-50 to-orange-50 border border-amber-200/60 rounded-2xl p-4 flex items-start gap-3.5 relative overflow-hidden">
        <div className="text-amber-500 mt-0.5 shrink-0">
          <Sparkles size={18} className="animate-pulse" />
        </div>
        <div className="flex-1 select-none">
          <span className="text-[9px] font-extrabold text-amber-800 uppercase tracking-wider block mb-0.5">
            Caregiver Warmth & Motivation
          </span>
          <p className="text-xs text-stone-700 italic font-medium leading-relaxed">
            "You are doing an incredibly noble thing. Your patience is a beautiful act of love."
          </p>
        </div>
      </div>

      <div className="space-y-3">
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
  );
}

function Bell({ size, className }: { size?: number; className?: string }) {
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
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

function Sparkles({ size, className }: { size?: number; className?: string }) {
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
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  );
}
