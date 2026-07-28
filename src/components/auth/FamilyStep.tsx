import React from "react";
import { ArrowLeft, ArrowRight, Volume2 } from "lucide-react";

interface FamilyStepProps {
  onNext: () => void;
  onBack: () => void;
}

export default function FamilyStep({ onNext, onBack }: FamilyStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
      <div className="flex justify-center gap-1.5 pt-2">
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
        <div className="h-1.5 w-6 rounded-full bg-amber-500" />
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
      </div>

      <div className="my-auto py-6 text-center space-y-6">
        <div className="bg-white border border-stone-200 p-4 rounded-3xl max-w-70 mx-auto shadow-sm space-y-3">
          <h4 className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Familiar People Screen</h4>
          <div className="flex items-center gap-3 bg-stone-50 p-2.5 rounded-2xl border border-stone-100">
            <div className="w-10 h-10 rounded-full bg-stone-200 overflow-hidden flex items-center justify-center font-bold text-xs text-stone-700">
              👦
            </div>
            <div className="text-left flex-1 min-w-0">
              <span className="block text-xs font-bold text-stone-900 truncate">Chidi</span>
              <span className="block text-[10px] text-stone-500 truncate">Your Son</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 animate-pulse">
              <Volume2 size={14} />
            </div>
          </div>
          <p className="text-[10px] text-stone-400 text-center italic">
            Tap to hear Chidi speak: &ldquo;Hello Mama! I love you!&rdquo;
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
            Family Connection
          </h2>
          <p className="text-xs text-stone-500 leading-relaxed max-w-65 mx-auto">
            Maintain visual familiarity. Your loved one can easily view profiles of family members and tap to hear recorded, comforting voice greeting clips anytime.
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
          id="onboard-next-2"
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
