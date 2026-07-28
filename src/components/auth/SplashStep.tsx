import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";

interface SplashStepProps {
  onNext: () => void;
}

export default function SplashStep({ onNext }: SplashStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-6 animate-fadeIn text-center h-full">
      <div className="my-auto space-y-6">
        <div className="w-20 h-20 bg-amber-500 text-white rounded-3xl flex items-center justify-center mx-auto shadow-md rotate-3">
          <Sparkles size={44} className="animate-pulse" />
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-black text-stone-900 tracking-tight">
            Remembr
          </h1>
          <p className="text-stone-500 text-sm max-w-65 mx-auto leading-relaxed">
            Empathetic memory-support & caregiver connection for your loved ones.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <button
          id="splash-get-started-btn"
          onClick={onNext}
          className="w-full py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm rounded-2xl shadow-md active:scale-95 transition-all flex items-center justify-center gap-2"
          style={{ minHeight: "48px" }}
        >
          <span>Begin Onboarding</span>
          <ArrowRight size={16} />
        </button>
        <p className="text-[10px] text-stone-400 font-medium">
          Supporting families with dignity and live connection
        </p>
      </div>
    </div>
  );
}
