import React, { useState, useEffect } from "react";
import { Pill, Droplet, User, Utensils, Phone, Clock, Bell, Volume2, Check, Loader2 } from "lucide-react";
import { Reminder } from "../types";
import { playTtsText } from "../utils/audio";
import { motion, AnimatePresence } from "motion/react";
import { Language, translations, getGreeting } from "../utils/translations";

interface TakeoverModalProps {
  reminder: Reminder | null;
  onDone: (id: string) => void;
  onDismiss: () => void;
  preferredLanguage: Language;
  patientName: string;
}

export default function TakeoverModal({ reminder, onDone, onDismiss, preferredLanguage, patientName }: TakeoverModalProps) {
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<any>(null);
  const [ripples, setRipples] = useState<{ x: number; y: number; id: number }[]>([]);
  const [ttsEnglishOnly, setTtsEnglishOnly] = useState(false);

  const createRipple = (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const id = Date.now();
    setRipples((prev) => [...prev, { x, y, id }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 600);
  };

  useEffect(() => {
    if (!reminder) return;
    
    // Trigger rhythmic vibration haptic alert
    if ("vibrate" in navigator) {
      navigator.vibrate([200, 100, 200, 100, 500]);
    }
    
    // Auto-read aloud when the reminder arrives to assist users with cognitive/visual deficits
    const timer = setTimeout(() => {
      handleReadAloud();
    }, 800);

    return () => {
      clearTimeout(timer);
      if (currentAudio) {
        currentAudio.stop();
      }
    };
  }, [reminder, preferredLanguage]);

  if (!reminder) return null;

  const getIcon = () => {
    const size = 64;
    switch (reminder.icon) {
      case "pill":
        return <Pill size={size} className="text-amber-600" />;
      case "water":
        return <Droplet size={size} className="text-amber-600" />;
      case "person":
        return <User size={size} className="text-amber-600" />;
      case "food":
        return <Utensils size={size} className="text-amber-600" />;
      case "phone":
        return <Phone size={size} className="text-amber-600" />;
      case "clock":
        return <Clock size={size} className="text-amber-600" />;
      default:
        return <Bell size={size} className="text-amber-600" />;
    }
  };

  const handleReadAloud = async () => {
    if (currentAudio) {
      currentAudio.stop();
    }
    
    const greeting = getGreeting(preferredLanguage, patientName || "Mama Ngozi");
    const timeToText = translations[preferredLanguage]["timeTo"] || "It is time to:";
    const playText = `${greeting}. ${timeToText} ${reminder.title}`;

    const audioInstance = await playTtsText(
      playText,
      (playing) => setIsPlayingAudio(playing),
      preferredLanguage,
      reminder.voiceBase64,
      () => setTtsEnglishOnly(true)
    );
    setCurrentAudio(audioInstance);
  };

  return (
    <div id="takeover-overlay" className="absolute inset-0 bg-stone-900/95 flex flex-col justify-between p-6 z-50">
      
      {/* Visual background ripple effect if speaking */}
      <AnimatePresence>
        {isPlayingAudio && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.15 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-amber-500 rounded-[32px] pointer-events-none"
            style={{
              backgroundImage: "radial-gradient(circle, var(--color-warm-500) 0%, transparent 60%)"
            }}
          />
        )}
      </AnimatePresence>

      {/* Top Section with Nigerian Showcase Badge */}
      <div className="flex justify-between items-center z-10">
        <span className="text-xs tracking-wider uppercase font-semibold text-stone-400 bg-stone-800 px-3 py-1.5 rounded-full select-none">
          Live Reminder
        </span>
        <span className="text-stone-300 text-sm font-medium">
          {reminder.time}
        </span>
      </div>

      {/* Center content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-4 my-auto z-10 haptic-vibrate">
        {/* Pulsing Icon Ring */}
        <div className="relative mb-8">
          <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-xl animate-pulse scale-150" />
          <div className="w-28 h-28 rounded-full bg-amber-100 flex items-center justify-center shadow-lg border-4 border-amber-300 pulse-gentle">
            {getIcon()}
          </div>
        </div>

        {/* Action Title */}
        <h2 className="text-3xl font-display font-bold text-white tracking-tight leading-snug mb-4">
          {reminder.title}
        </h2>
        
        <p className="text-lg text-stone-300 max-w-[280px]">
          {translations[preferredLanguage]["pleaseDo"] || "Please do this task now."}
        </p>

        {ttsEnglishOnly && (
          <div className="mt-3 bg-amber-500/10 border border-amber-400/30 rounded-xl p-3 text-xs font-bold text-amber-200 animate-fadeIn select-none">
            {translations[preferredLanguage]["englishOnlyNotice"] || "English voice only for now"}
          </div>
        )}

        {/* Speak Aloud Trigger */}
        <button
          id="tts-read-aloud-btn"
          onClick={handleReadAloud}
          disabled={isPlayingAudio}
          className={`mt-8 flex items-center justify-center gap-3 px-6 py-4 rounded-2xl text-lg font-medium transition-all ${
            isPlayingAudio 
              ? "bg-amber-500/35 text-amber-200 border border-amber-500/40" 
              : "bg-stone-800 hover:bg-stone-700 text-amber-100 border border-stone-700 active:scale-95"
          }`}
          style={{ minHeight: "56px" }}
        >
          {isPlayingAudio ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-amber-300" />
              <span>{translations[preferredLanguage]["speaking"] || "Speaking..."}</span>
            </>
          ) : (
            <>
              <Volume2 className="w-6 h-6 text-amber-400 animate-pulse" />
              <span>
                {reminder.voiceBase64
                  ? (translations[preferredLanguage]["caregiverVoiceBadge"] || "Play Caregiver's Voice Note")
                  : (translations[preferredLanguage]["readAloud"] || "Read Aloud")}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Huge Done button */}
      <div className="w-full pb-6 z-10">
        <button
          id="reminder-done-btn"
          onClick={(e) => {
            createRipple(e);
            setTimeout(() => {
              if (currentAudio) currentAudio.stop();
              onDone(reminder.id);
            }, 300); // short delay to let user see/feel ripple
          }}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-2xl py-5 rounded-2xl flex items-center justify-center gap-3 shadow-lg hover:shadow-emerald-900/20 transition-all active:scale-[0.98] relative overflow-hidden"
          style={{ minHeight: "72px" }}
        >
          {ripples.map((ripple) => (
            <span
              key={ripple.id}
              className="absolute bg-white/40 rounded-full animate-ripple pointer-events-none"
              style={{
                left: ripple.x,
                top: ripple.y,
                transform: "translate(-50%, -50%)",
                width: "120px",
                height: "120px",
              }}
            />
          ))}
          <Check className="w-8 h-8 stroke-[3]" />
          <span>{translations[preferredLanguage]["done"] || "Done ✓"}</span>
        </button>
      {/* Dismiss button */}
        <button
          id="reminder-dismiss-btn"
          onClick={() => {
            if (currentAudio) currentAudio.stop();
            onDismiss();
          }}
          className="w-full mt-3 bg-transparent hover:bg-stone-800/50 text-stone-400 hover:text-stone-200 font-display font-bold text-lg py-3 rounded-2xl border border-stone-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          style={{ minHeight: "56px" }}
        >
          <span>{translations[preferredLanguage]["dismiss"] || "Dismiss"}</span>
        </button>
      </div>
    </div>
  );
}
