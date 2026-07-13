import React from "react";
import { User, Lock, Heart, ShieldAlert, Globe } from "lucide-react";
import { Language } from "../utils/translations";

interface PhoneFrameProps {
  children: React.ReactNode;
  activeView: "patient" | "caregiver" | "landing";
  onViewChange: (view: "patient" | "caregiver" | "landing") => void;
  onSwitchToCaregiver: () => void;
  preferredLanguage: Language;
  onLanguageChange: (lang: Language) => void;
}

export default function PhoneFrame({
  children,
  activeView,
  onViewChange,
  onSwitchToCaregiver,
  preferredLanguage,
  onLanguageChange,
}: PhoneFrameProps) {
  return (
    <div className="min-h-screen w-full bg-stone-900 flex items-center justify-center p-0 sm:p-4 md:p-6">
      <div id="phone-container" className="h-screen sm:h-[840px] w-full sm:w-[410px] sm:max-w-[410px] sm:rounded-none sm:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] sm:border sm:border-stone-800 bg-warm-100 flex flex-col font-sans select-none overflow-hidden relative">
        
        {/* Seamless Integrated Header Bar at the top of the viewport */}
      <div className="h-14 bg-white border-b border-stone-100 px-3.5 flex justify-between items-center select-none z-40 shrink-0">
        <div className="flex items-center gap-1.5">
          <div className={`w-2.5 h-2.5 rounded-full ${activeView === "caregiver" ? "bg-emerald-500 animate-pulse" : "bg-amber-500 animate-pulse"}`} />
          <span className="font-display font-black text-stone-900 text-base tracking-tight">
            Remembr
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Selector */}
          {activeView !== "landing" && (
            <div className="relative flex items-center bg-stone-50 border border-stone-200 rounded-xl px-2 py-1 shadow-sm">
              <Globe size={11} className="text-stone-500 mr-1 shrink-0" />
              <select
                id="language-select"
                value={preferredLanguage}
                onChange={(e) => onLanguageChange(e.target.value as Language)}
                className="bg-transparent text-[11px] font-bold text-stone-700 focus:outline-none cursor-pointer pr-1"
              >
                <option value="english">English</option>
                <option value="hausa">Hausa</option>
                <option value="igbo">Igbo</option>
                <option value="yoruba">Yoruba</option>
                <option value="pidgin">Pidgin</option>
              </select>
            </div>
          )}

          {/* Switch Button */}
          {activeView !== "landing" && (
            <button
              id="frame-view-switch-btn"
              onClick={() => {
                if (activeView === "patient") {
                  onSwitchToCaregiver();
                } else {
                  onViewChange("patient");
                }
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-[10px] font-bold shadow-sm transition-all active:scale-95"
              style={{ minHeight: "30px" }}
            >
              {activeView === "patient" ? (
                <>
                  <Lock size={10} className="text-stone-300" />
                  <span>Portal</span>
                </>
              ) : (
                <>
                  <User size={10} className="text-stone-300" />
                  <span>Loved One</span>
                </>
              )}
            </button>
          )}

          {activeView === "landing" && (
            <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider font-mono">
              Companion
            </span>
          )}
        </div>
      </div>

      {/* Seamless Content Area */}
      <div id="phone-content" className="flex-1 flex flex-col relative bg-warm-100 overflow-hidden">
        {children}
      </div>
      
    </div>
  </div>
  );
}
