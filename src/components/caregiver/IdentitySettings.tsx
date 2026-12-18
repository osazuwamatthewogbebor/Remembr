import { useState, useEffect, useRef } from "react";
import { Trash2, Upload, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { clearTtsCache } from "../../utils/audio";

interface IdentitySettingsProps {
  patientName: string;
  identityAnchorMsg: string;
  patientPhotoBase64: string | null;
  identityAnchorVoiceBase64: string | null;
  onUpdateSettings: (settings: {
    homeAddress?: string;
    patientName?: string;
    identityAnchorMsg?: string;
    patientPhotoBase64?: string | null;
    identityAnchorVoiceBase64?: string | null;
  }) => Promise<void>;
}

export default function IdentitySettings({
  patientName,
  identityAnchorMsg,
  patientPhotoBase64,
  identityAnchorVoiceBase64,
  onUpdateSettings,
}: IdentitySettingsProps) {
  const [editPatientName, setEditPatientName] = useState(patientName);
  const [patientNameSuccess, setPatientNameSuccess] = useState(false);
  const [editIdentityAnchorMsg, setEditIdentityAnchorMsg] = useState(identityAnchorMsg);
  const [editPatientPhoto, setEditPatientPhoto] = useState<string | null>(patientPhotoBase64);
  const [editAnchorVoice, setEditAnchorVoice] = useState<string | null>(identityAnchorVoiceBase64);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isClearingVoiceCache, setIsClearingVoiceCache] = useState(false);
  const [voiceCacheCleared, setVoiceCacheCleared] = useState(false);
  const patientPhotoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setEditPatientName(patientName);
  }, [patientName]);

  useEffect(() => {
    setEditIdentityAnchorMsg(identityAnchorMsg);
  }, [identityAnchorMsg]);

  useEffect(() => {
    setEditPatientPhoto(patientPhotoBase64);
  }, [patientPhotoBase64]);

  useEffect(() => {
    setEditAnchorVoice(identityAnchorVoiceBase64);
  }, [identityAnchorVoiceBase64]);

  const handleClearVoiceCache = async () => {
    setIsClearingVoiceCache(true);
    try {
      clearTtsCache();
      await fetch("/api/tts/clear-cache", { method: "POST" });
      setVoiceCacheCleared(true);
      setTimeout(() => setVoiceCacheCleared(false), 4000);
    } catch (err) {
      console.error("Failed to clear voice cache:", err);
    } finally {
      setIsClearingVoiceCache(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2 select-none">
        <UserIcon className="w-4 h-4 text-amber-600" />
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
              identityAnchorVoiceBase64: editAnchorVoice,
            });
          }
          setPatientNameSuccess(true);
          setTimeout(() => setPatientNameSuccess(false), 3000);
          setIsSavingProfile(false);
        }}
        className="space-y-4"
      >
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
              <p className="text-[10px] text-stone-400 leading-normal mt-1">
                Supported: JPEG, PNG, WebP, GIF (under 1MB). No videos.
              </p>
              <input
                type="file"
                ref={patientPhotoInputRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    // Check file type - only allow images (no videos)
                    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
                    if (!allowedTypes.includes(file.type)) {
                      alert("Invalid file type. Please upload a JPEG, PNG, WebP, or GIF image. Videos are not allowed.");
                      return;
                    }
                    // Check file size (max 1MB)
                    if (file.size > 1 * 1024 * 1024) {
                      alert("Image is too large. Please select a photo under 1MB.");
                      return;
                    }
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setEditPatientPhoto(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
              />
            </div>
          </div>
        </div>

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

        <div className="space-y-2 border-t border-stone-100 pt-3">
          <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
            RECORD CUSTOM COMFORT VOICE ANCHOR
          </label>
          <p className="text-[10px] text-stone-400 leading-normal">
            Optionally record a personal reassuring audio clip of your own voice. This will play immediately when they open the "Who Am I" reassurance screen.
          </p>
        </div>

        {patientNameSuccess && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn select-none">
            <CheckCircle2 size={14} className="shrink-0" />
            <span>Loved One profile saved successfully!</span>
          </div>
        )}

        {voiceCacheCleared && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-2.5 text-xs font-bold text-amber-800 flex items-center gap-2 animate-fadeIn select-none">
            <RefreshCw size={14} className="shrink-0" />
            <span>Voice audio cache refreshed - new recordings will use updated settings</span>
          </div>
        )}

        <div className="space-y-2 border-t border-stone-100 pt-3">
          <label className="block text-[9px] font-extrabold text-stone-400 uppercase tracking-wider">
            VOICE AUDIO CACHE
          </label>
          <p className="text-[10px] text-stone-400 leading-normal">
            Clears saved voice audio so new TTS recordings use the latest voice settings. Safe to run anytime - no profile data is lost.
          </p>
          <button
            type="button"
            onClick={handleClearVoiceCache}
            disabled={isClearingVoiceCache}
            className="w-full py-2.5 border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            style={{ minHeight: "38px" }}
          >
            {isClearingVoiceCache ? (
              <>
                <Loader2 size={14} className="animate-spin shrink-0" />
                <span>Refreshing...</span>
              </>
            ) : (
              <>
                <RefreshCw size={14} className="shrink-0" />
                <span>Refresh Voice Audio Cache</span>
              </>
            )}
          </button>
        </div>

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
  );
}

function UserIcon({ className, ...props }: any) {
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
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
