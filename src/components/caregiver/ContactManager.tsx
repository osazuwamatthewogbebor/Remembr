import { useState, useRef } from "react";
import {
  Plus,
  Loader2,
  Trash2,
  Upload,
  Mic,
} from "lucide-react";
import { Contact } from "../../types";
import CaregiverVoiceRecorder from "../CaregiverVoiceRecorder";

interface ContactManagerProps {
  contacts: Contact[];
  onAddContact: (name: string, relationship: string, voiceIntro: string, avatarBase64: string | null) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  onUpdateContactVoice: (id: string, voiceBase64: string | null) => Promise<void>;
}

export default function ContactManager({
  contacts,
  onAddContact,
  onDeleteContact,
  onUpdateContactVoice,
}: ContactManagerProps) {
  const [showAddContactForm, setShowAddContactForm] = useState(false);
  const [newContactName, setNewContactName] = useState("");
  const [newContactRelation, setNewContactRelation] = useState("");
  const [newContactIntro, setNewContactIntro] = useState("");
  const [newContactAvatar, setNewContactAvatar] = useState<string | null>(null);
  const [contactFormError, setContactFormError] = useState<string | null>(null);
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [recordingContactId, setRecordingContactId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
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

  return (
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

      {showAddContactForm && (
        <div className="bg-white border-2 border-amber-200 rounded-2xl p-5 mb-4 shadow-sm animate-scaleUp">
          <form onSubmit={handleContactSubmit} className="space-y-4">
            <h4 className="text-xs font-extrabold text-stone-800 uppercase tracking-wider">Register Family Member</h4>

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
  );
}
