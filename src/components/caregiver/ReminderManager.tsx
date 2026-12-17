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
  Edit2,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Reminder, ReminderIcon, ReminderFrequency } from "../../types";
import CaregiverVoiceRecorder from "../CaregiverVoiceRecorder";

interface ReminderManagerProps {
  reminders: Reminder[];
  onAddReminder: (title: string, time: string, icon: ReminderIcon, frequency: ReminderFrequency) => Promise<void>;
  onUpdateReminder: (id: string, updates: { title?: string; time?: string; icon?: string; frequency?: string }) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
  onSendNudge: (title: string, icon: ReminderIcon) => Promise<void>;
  onUpdateReminderVoice: (id: string, voiceBase64: string | null) => Promise<void>;
  patientName: string;
  preferredLanguage: string;
}

export default function ReminderManager({
  reminders,
  onAddReminder,
  onUpdateReminder,
  onDeleteReminder,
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
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editIcon, setEditIcon] = useState<ReminderIcon>("pill");
  const [editFrequency, setEditFrequency] = useState<ReminderFrequency>("daily");
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [reminderVoiceMode, setReminderVoiceMode] = useState<Record<string, "tts" | "recorded">>({});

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
          {reminders.map((reminder) => {
            const isEditing = editingReminderId === reminder.id;
            const voiceMode = reminderVoiceMode[reminder.id] || (reminder.voiceBase64 ? "recorded" : "tts");

            const handleEditClick = () => {
              if (isEditing) return;
              setEditingReminderId(reminder.id);
              setEditTitle(reminder.title);
              // Convert 12-hour format (e.g., "08:00 AM") to 24-hour format (e.g., "08:00") for HTML time input
              const timeMatch = reminder.time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
              if (timeMatch) {
                let hours = parseInt(timeMatch[1], 10);
                const minutes = timeMatch[2];
                const ampm = timeMatch[3].toUpperCase();
                if (ampm === "PM" && hours !== 12) hours += 12;
                if (ampm === "AM" && hours === 12) hours = 0;
                setEditTime(`${hours.toString().padStart(2, "0")}:${minutes}`);
              } else {
                setEditTime(reminder.time);
              }
              setEditIcon(reminder.icon);
              setEditFrequency(reminder.frequency);
              setEditError(null);
            };

            const handleSaveEdit = async () => {
              if (!editTitle.trim() || !editTime) {
                setEditError("Title and time are required");
                return;
              }
              setIsSavingEdit(true);
              setEditError(null);
              try {
                // Convert 24-hour format from HTML input to 12-hour format for server
                const [hours, minutes] = editTime.split(":");
                const hr = parseInt(hours, 10);
                const ampm = hr >= 12 ? "PM" : "AM";
                const formattedHr = hr % 12 === 0 ? 12 : hr % 12;
                const timeStr = `${formattedHr}:${minutes} ${ampm}`;

                await onUpdateReminder(reminder.id, {
                  title: editTitle.trim(),
                  time: timeStr,
                  icon: editIcon,
                  frequency: editFrequency,
                });
                setEditingReminderId(null);
              } catch (err: any) {
                setEditError(err.message || "Failed to update reminder");
              } finally {
                setIsSavingEdit(false);
              }
            };

            const handleCancelEdit = () => {
              setEditingReminderId(null);
              setEditError(null);
            };

            const handleDelete = async () => {
              if (!confirm(`Delete "${reminder.title}"?`)) return;
              try {
                await onDeleteReminder(reminder.id);
              } catch (err: any) {
                console.error("Failed to delete reminder:", err);
              }
            };

            const handleVoiceModeChange = (mode: "tts" | "recorded") => {
              setReminderVoiceMode(prev => ({ ...prev, [reminder.id]: mode }));
              // Don't auto-clear recorded voice - let user decide when recording new one
            };

            return (
              <div key={reminder.id} className="bg-white rounded-2xl p-3 border border-stone-200/80 shadow-sm flex flex-col gap-2">
                {isEditing ? (
                  <div className="space-y-3 animate-slideDown">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">TASK DESCRIPTION</label>
                        <input
                          type="text"
                          required
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">TIME</label>
                        <input
                          type="time"
                          required
                          value={editTime}
                          onChange={(e) => setEditTime(e.target.value)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">ICON ACCENT</label>
                        <select
                          value={editIcon}
                          onChange={(e) => setEditIcon(e.target.value as ReminderIcon)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                        >
                          {presetIcons.map((i) => (
                            <option key={i.value} value={i.value}>{i.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-stone-400 mb-1">FREQUENCY</label>
                        <select
                          value={editFrequency}
                          onChange={(e) => setEditFrequency(e.target.value as ReminderFrequency)}
                          className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-bold"
                        >
                          <option value="daily">Daily</option>
                          <option value="once">Once</option>
                          <option value="weekly">Weekly (Mon–Fri)</option>
                          <option value="mon">Monday</option>
                          <option value="tue">Tuesday</option>
                          <option value="wed">Wednesday</option>
                          <option value="thu">Thursday</option>
                          <option value="fri">Friday</option>
                          <option value="sat">Saturday</option>
                          <option value="sun">Sunday</option>
                        </select>
                      </div>
                    </div>
                    {editError && (
                      <div className="text-rose-600 bg-rose-50 border border-rose-200 text-xs font-bold p-3 rounded-xl animate-shake">
                        ⚠️ {editError}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={handleCancelEdit}
                        className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition-all border border-stone-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveEdit}
                        disabled={isSavingEdit}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
                      >
                        {isSavingEdit ? <Loader2 size={14} className="animate-spin" /> : "Save Changes"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Top row: Title/time on left, Mic + Status on right */}
                    <div className="flex items-start justify-between gap-3 px-2">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-stone-100 border border-stone-200/60 flex items-center justify-center text-stone-600 shrink-0">
                          {getIconComponent(reminder.icon, 14)}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-display font-extrabold text-stone-900 text-sm leading-tight break-words">
                            {reminder.title}
                          </h4>
                          <span className="text-[10px] font-bold text-stone-400 block mt-0.5">
                            ⏰ {reminder.time}
                          </span>
                        </div>
                      </div>

                      {/* Top-right: Mic button + Status badge */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setRecordingReminderId(recordingReminderId === reminder.id ? null : reminder.id)}
                          className={`p-1.5 rounded-lg border transition-all flex items-center justify-center ${
                            reminder.voiceBase64
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : recordingReminderId === reminder.id
                              ? "bg-stone-900 text-white border-stone-900"
                              : "bg-stone-100 hover:bg-stone-200 text-stone-500 border-stone-200"
                          }`}
                          title={reminder.voiceBase64 ? "Modify Caregiver Voice Note" : "Record Voice Note"}
                          style={{ minWidth: "28px", minHeight: "28px" }}
                        >
                          <Mic size={11} className={recordingReminderId === reminder.id ? "animate-pulse text-white" : ""} />
                        </button>

                        {reminder.acknowledged ? (
                          <span className="text-emerald-700 text-[9px] font-extrabold bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                            <CheckCircle2 size={8} />
                            Completed
                          </span>
                        ) : (
                          <span className="text-amber-700 text-[9px] font-extrabold bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                            <AlertCircle size={8} />
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle row: Voice toggle UNDER time (left-aligned, full width) */}
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-100 px-2">
                      {/* Voice Mode Toggle - Left, under time */}
                      <div className="flex items-center gap-1 bg-stone-100 rounded-lg p-1" style={{ minWidth: "80px" }}>
                        <button
                          onClick={() => handleVoiceModeChange("tts")}
                          className={`px-2.5 py-1.5 rounded text-[9px] font-bold transition-all flex items-center gap-1 ${
                            voiceMode === "tts"
                              ? "bg-white text-amber-700 shadow-sm"
                              : "text-stone-500 hover:text-stone-700"
                          }`}
                          title="Use AI Voice (TTS)"
                        >
                          <Volume2 size={11} />
                          <span>TTS</span>
                        </button>
                        <button
                          onClick={() => handleVoiceModeChange("recorded")}
                          className={`px-2.5 py-1.5 rounded text-[9px] font-bold transition-all flex items-center gap-1 ${
                            voiceMode === "recorded"
                              ? "bg-white text-emerald-700 shadow-sm"
                              : "text-stone-500 hover:text-stone-700"
                          }`}
                          title="Use Recorded Voice"
                        >
                          <VolumeX size={11} />
                          <span>Voice</span>
                        </button>
                      </div>

                      {/* Edit + Delete - Right */}
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={handleEditClick}
                          className="p-2 bg-stone-100 hover:bg-amber-50 text-stone-500 hover:text-amber-700 rounded-lg border border-stone-200/80 transition-all flex items-center justify-center"
                          title="Edit Task"
                          style={{ minWidth: "32px", minHeight: "32px" }}
                        >
                          <Edit2 size={11} />
                        </button>

                        <button
                          onClick={handleDelete}
                          className="p-2 bg-stone-100 hover:bg-rose-50 text-stone-400 hover:text-rose-600 rounded-lg border border-stone-200/80 transition-all flex items-center justify-center"
                          title="Delete Task"
                          style={{ minWidth: "32px", minHeight: "32px" }}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>

                    {recordingReminderId === reminder.id && (
                      <div className="border-t border-stone-100 pt-2 animate-slideDown px-2">
                        <CaregiverVoiceRecorder
                          existingVoice={reminder.voiceBase64}
                          onSave={(base64) => onUpdateReminderVoice(reminder.id, base64)}
                          label={`Voice instructions for "${reminder.title}"`}
                          maxDurationSeconds={60}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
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
