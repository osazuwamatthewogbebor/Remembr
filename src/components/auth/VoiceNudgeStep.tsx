import React from "react";
import { ArrowLeft, ArrowRight, Volume2 } from "lucide-react";

interface VoiceNudgeStepProps {
  onNext: () => void;
  onBack: () => void;
}

export default function VoiceNudgeStep({ onNext, onBack }: VoiceNudgeStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
      <div className="flex justify-center gap-1.5 pt-2">
        <div className="h-1.5 w-6 rounded-full bg-amber-500" />
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
      </div>

      <div className="my-auto py-6 text-center space-y-6">
        <div className="bg-amber-50 border border-amber-200/50 p-5 rounded-3xl max-w-70 mx-auto shadow-sm relative overflow-hidden">
          <div className="absolute top-2 right-2 flex gap-1 items-center bg-amber-500 text-white text-[8px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded-full animate-pulse">
            <Volume2 size={8} /> Active
          </div>
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Volume2 size={24} />
          </div>
          <h4 className="text-stone-900 font-bold text-xs">Caregiver Voice Alert</h4>
          <p className="text-[11px] font-mono text-stone-500 mt-1 italic">
            &ldquo;Mama, it is time for your afternoon tea. Take the red pill.&rdquo;
          </p>

          <div className="flex justify-center gap-1 mt-3">
            <div className="w-1 h-3 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
            <div className="w-1 h-6 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.3s" }} />
            <div className="w-1 h-4 bg-amber-500 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
            <div className="w-1 h-7 bg-amber-600 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }} />
            <div className="w-1 h-2 bg-amber-400 rounded-full animate-bounce" style={{ animationDelay: "0.5s" }} />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
            Warm Voice Nudges
          </h2>
          <p className="text-xs text-stone-500 leading-relaxed max-w-65 mx-auto">
            No passwords or typing for your loved one. Scheduled reminders play automatically in your recorded caregiver voice, keeping them calm and on schedule.
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="px-4 py-3.5 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs rounded-xl border border-stone-200/60"
        >
          Back
        </button>
        <button
          id="onboard-next-1"
          onClick={onNext}
          className="flex-1 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
          style={{ minHeight: "44px" }}
        >
          <span>Continue</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
