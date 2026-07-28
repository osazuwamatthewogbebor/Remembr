import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Lock,
} from "lucide-react";

interface AccessModeStepProps {
  onSelectCaregiver: () => void;
  onSelectLovedOne: () => void;
  onSkipToDemo: () => void;
  onBack: () => void;
  onExit: () => void;
  isDemo: boolean;
}

export default function AccessModeStep({
  onSelectCaregiver,
  onSelectLovedOne,
  onSkipToDemo,
  onBack,
  onExit,
  isDemo,
}: AccessModeStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-fadeIn h-full text-center">
      <div className="mt-4">
        <div className="flex items-center justify-end px-2">
          <button
            type="button"
            onClick={onExit}
            className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
          >
            Exit
          </button>
        </div>
        <span className="text-[10px] font-extrabold text-amber-600 bg-amber-50 border border-amber-200/60 px-3 py-1 rounded-full uppercase tracking-wider">
          Choose View
        </span>
        <h2 className="text-2xl font-display font-black text-stone-900 mt-4 tracking-tight">
          Choose a Portal View
        </h2>
        <p className="text-xs text-stone-500 mt-2 max-w-60 mx-auto leading-relaxed">
          Pick the experience you want to open: the caregiver view or the loved one view.
        </p>
      </div>

      <div className="my-auto space-y-4 max-w-[320px] mx-auto w-full px-2">
        <button
          id="onboard-caregiver-role-btn"
          onClick={onSelectCaregiver}
          className="w-full text-left bg-white border border-stone-200 hover:border-amber-400 p-4 rounded-2xl shadow-sm transition-all hover:bg-amber-50/10 active:scale-[0.98] group flex items-start gap-3.5"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Lock size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-black text-stone-900 group-hover:text-amber-800">
              I am a Caregiver
            </span>
            <span className="block text-[10px] text-stone-400 mt-0.5 leading-relaxed">
              Sign in or register an account. Manage schedules, voice alerts, and contacts from your phone.
            </span>
          </div>
          <ArrowRight size={14} className="text-stone-300 mt-1 shrink-0 group-hover:text-amber-600 transition-colors" />
        </button>

        <button
          id="onboard-lovedone-role-btn"
          onClick={onSelectLovedOne}
          className="w-full text-left bg-stone-900 hover:bg-stone-800 p-4 rounded-2xl shadow-md transition-all active:scale-[0.98] group flex items-start gap-3.5 animate-pulse-slow"
        >
          <div className="w-10 h-10 rounded-xl bg-stone-800 text-emerald-400 flex items-center justify-center shrink-0 border border-stone-700">
            <Heart size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-black text-white">
              Set up a Loved One&apos;s Device
            </span>
            <span className="block text-[10px] text-stone-400 mt-0.5 leading-relaxed">
              Enter the 6-digit pairing code from the caregiver portal to link this device for daily support.
            </span>
          </div>
          <ArrowRight size={14} className="text-stone-500 mt-1 shrink-0 group-hover:text-white transition-colors" />
        </button>

        <div className="pt-2">
          <span className="text-stone-400 text-[11px] block font-semibold select-none">
            Want to test first?{" "}
            <button
              id="onboard-demo-direct-btn"
              onClick={onSkipToDemo}
              className="text-amber-600 hover:text-amber-700 underline font-black"
            >
              Try Demo Sandbox
            </button>
          </span>
        </div>
      </div>

      <div className="flex justify-center gap-1.5 pb-2">
        <button
          onClick={onBack}
          className="text-xs text-stone-400 hover:text-stone-600 font-bold flex items-center gap-1 mx-auto"
        >
          <ArrowLeft size={12} />
          <span>Back</span>
        </button>
      </div>
    </div>
  );
}
