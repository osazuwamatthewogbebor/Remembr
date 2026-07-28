import React from "react";
import { AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react";

interface SafetyStepProps {
  onNext: () => void;
  onBack: () => void;
}

export default function SafetyStep({ onNext, onBack }: SafetyStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full">
      <div className="flex justify-center gap-1.5 pt-2">
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
        <div className="h-1.5 w-2 rounded-full bg-stone-200" />
        <div className="h-1.5 w-6 rounded-full bg-amber-500" />
      </div>

      <div className="my-auto py-6 text-center space-y-6">
        <div className="bg-rose-50/50 border border-rose-100 p-4 rounded-3xl max-w-70 mx-auto shadow-sm relative overflow-hidden">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
            <AlertTriangle size={24} />
          </div>
          <h4 className="text-rose-950 font-black text-xs">Emergency Assistance</h4>
          <p className="text-[10px] text-rose-700 mt-1 max-w-50 mx-auto leading-relaxed font-semibold">
            One-tap SOS alerts dispatch location live, notifying caregivers instantly via active portal takeovers.
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-display font-black text-stone-900 tracking-tight">
            Safe Navigation & Alerts
          </h2>
          <p className="text-xs text-stone-500 leading-relaxed max-w-65 mx-auto">
            The simplified &ldquo;Where Am I&rdquo; card guides your loved one back home. If they feel disoriented, a single-tap SOS button puts caregivers on high-alert instantly.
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
          id="onboard-next-3"
          onClick={onNext}
          className="flex-1 py-3.5 bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
          style={{ minHeight: "44px" }}
        >
          <span>Finish Onboarding</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
