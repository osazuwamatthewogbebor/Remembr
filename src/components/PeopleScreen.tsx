import React, { useState } from "react";
import { Contact } from "../types";
import { ArrowLeft, Volume2, Loader2, Home, Users, MapPin } from "lucide-react";
import { playTtsText } from "../utils/audio";
import { Language, translations } from "../utils/translations";

interface PeopleScreenProps {
  contacts: Contact[];
  activeTab: "home" | "people" | "where";
  onTabChange: (tab: "home" | "people" | "where") => void;
  preferredLanguage: Language;
}

export default function PeopleScreen({ contacts, activeTab, onTabChange, preferredLanguage }: PeopleScreenProps) {
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<any>(null);
  const [ttsEnglishOnly, setTtsEnglishOnly] = useState(false);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  const handlePlayVoice = async (contact: Contact) => {
    if (currentAudio) {
      currentAudio.stop();
    }
    const audioInstance = await playTtsText(
      contact.voiceIntro,
      (playing) => setIsPlayingAudio(playing),
      preferredLanguage,
      contact.voiceBase64,
      () => setTtsEnglishOnly(true)
    );
    setCurrentAudio(audioInstance);
  };

  const handleCloseDetail = () => {
    if (currentAudio) {
      currentAudio.stop();
    }
    setSelectedContact(null);
  };

  return (
    <div id="people-screen" className="flex-1 flex flex-col h-full relative overflow-hidden bg-warm-100">
      <div className="flex-1 overflow-y-auto p-6 pb-12">
        {selectedContact ? (
          /* Detail overlay view */
          <div id="contact-detail-view" className="flex-1 flex flex-col animate-fadeIn">
            {/* Back button with huge touch target */}
            <button
              id="back-to-contacts-btn"
              onClick={handleCloseDetail}
              className="flex items-center gap-2 text-stone-600 hover:text-stone-900 mb-6 font-display font-medium text-lg self-start py-3 px-1"
              style={{ minHeight: "56px" }}
            >
              <ArrowLeft className="w-6 h-6 text-stone-500" />
              <span>{translations[preferredLanguage]["back"] || "Go Back"}</span>
            </button>

            <div className="flex-1 flex flex-col items-center justify-center text-center px-4 my-auto">
              {/* Huge Photo Placeholder */}
              {selectedContact.avatarBase64 ? (
                <img
                  src={selectedContact.avatarBase64}
                  alt={selectedContact.name}
                  className="w-40 h-40 rounded-full object-cover border-4 border-white shadow-md mb-6"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  className={`w-40 h-40 rounded-full flex items-center justify-center text-5xl font-extrabold font-display border-4 shadow-md mb-6 ${selectedContact.bgColor}`}
                >
                  {getInitials(selectedContact.name)}
                </div>
              )}

              {/* Name & Relationship */}
              <h2 className="text-3xl font-display font-black text-stone-900 tracking-tight leading-snug">
                {selectedContact.name}
              </h2>
              <p className="text-xl font-medium text-amber-700 mt-1">
                {selectedContact.relationship}
              </p>

              {/* Description card */}
              <div className="w-full bg-white rounded-2xl p-6 shadow-sm border border-stone-200 mt-6 select-none">
                <p className="text-stone-700 text-lg leading-relaxed font-normal">
                  {selectedContact.voiceIntro}
                </p>
              </div>

              {/* Play voice note button */}
              <button
                id="play-contact-voice-btn"
                onClick={() => handlePlayVoice(selectedContact)}
                disabled={isPlayingAudio}
                className={`mt-8 w-full max-w-[280px] flex items-center justify-center gap-3 py-4 rounded-2xl text-lg font-bold shadow-sm transition-all active:scale-[0.97] ${
                  isPlayingAudio
                    ? "bg-amber-100 text-amber-800 border-2 border-amber-300"
                    : "bg-amber-500 hover:bg-amber-600 text-white border-2 border-transparent"
                }`}
                style={{ minHeight: "64px" }}
              >
                {isPlayingAudio ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin text-amber-700" />
                    <span>{translations[preferredLanguage]["speaking"] || "Speaking..."}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-6 h-6" />
                    <span>{translations[preferredLanguage]["readAloud"] || "Play Voice Note"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Primary contacts list view */
          <div className="flex-1 flex flex-col">
            <div id="contacts-header" className="mb-6 select-none">
              <h1 className="text-3xl font-display font-extrabold text-stone-900 tracking-tight leading-tight">
                {translations[preferredLanguage]["people"] || "People I Know"}
              </h1>
              <p className="text-stone-500 mt-1 text-base">
                {translations[preferredLanguage]["companionScreen"] || "Tap any face to hear who they are."}
              </p>
            </div>

            {ttsEnglishOnly && (
              <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-800 animate-fadeIn select-none">
                {translations[preferredLanguage]["englishOnlyNotice"] || "English voice only for now"}
              </div>
            )}

            <div id="contacts-grid" className="grid grid-cols-2 gap-4">
              {contacts.map((contact) => (
                <button
                  id={`contact-card-${contact.id}`}
                  key={contact.id}
                  onClick={() => setSelectedContact(contact)}
                  className="bg-white rounded-3xl p-5 shadow-sm border-2 border-stone-200 hover:border-amber-300 transition-all text-center flex flex-col items-center active:scale-[0.98]"
                  style={{ minHeight: "180px" }}
                >
                  {/* Micro Avatar */}
                  {contact.avatarBase64 ? (
                    <img
                      src={contact.avatarBase64}
                      alt={contact.name}
                      className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm mb-3"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div
                      className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold font-display border shadow-inner mb-3 ${contact.bgColor}`}
                    >
                      {getInitials(contact.name)}
                    </div>
                  )}
                  <h3 className="text-lg font-display font-black text-stone-900 leading-tight">
                    {contact.name}
                  </h3>
                  <span className="text-sm font-medium text-amber-700 mt-1">
                    {contact.relationship.split(" — ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
