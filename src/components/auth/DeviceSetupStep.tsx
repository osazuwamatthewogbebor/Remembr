import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Loader2,
} from "lucide-react";

interface DeviceSetupStepProps {
  setupCode: string;
  setupError: string | null;
  successMsg: string | null;
  setupLoading: boolean;
  onSetup: (e: React.FormEvent) => void;
  onSetupCodeChange: (value: string) => void;
  onBack: () => void;
  onExit: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

export default function DeviceSetupStep({
  setupCode,
  setupError,
  successMsg,
  setupLoading,
  onSetup,
  onSetupCodeChange,
  onBack,
  onExit,
  inputRef,
}: DeviceSetupStepProps) {
  return (
    <div className="flex-1 flex flex-col justify-between p-1 animate-fadeIn h-full">
      <div className="flex justify-between items-center py-2 shrink-0 border-b border-stone-100">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-stone-400 hover:text-stone-700 text-xs font-bold transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
          >
            Exit
          </button>
          <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-widest font-mono">
            Loved One Device Link
          </span>
        </div>
      </div>

      <div className="my-auto py-4 text-center">
        <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm space-y-5">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
            <Heart size={24} className="animate-pulse" />
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-stone-900">
              Connect Loved One&apos;s Device
            </h3>
            <p className="text-[11px] text-stone-500 max-w-55 mx-auto leading-relaxed">
              Enter the 6-digit pairing code shown in the caregiver&apos;s portal to sync this device (e.g. <strong>123456</strong> or <strong>482910</strong>).
            </p>
          </div>

          <form onSubmit={onSetup} className="space-y-4">
            <div className="space-y-2">
              <input
                ref={inputRef}
                type="tel"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                maxLength={6}
                placeholder="Enter Code"
                value={setupCode}
                onChange={(e) => onSetupCodeChange(e.target.value.slice(0, 6))}
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData("text").slice(0, 6);
                  if (pasted) {
                    onSetupCodeChange(pasted);
                  }
                  e.preventDefault();
                }}
                className="w-full text-center py-3 px-4 bg-stone-50 border-2 border-stone-100 focus:border-amber-400 rounded-2xl text-2xl font-black tracking-[12px] focus:outline-none transition-all placeholder:text-stone-300 placeholder:text-sm placeholder:tracking-normal font-mono"
              />
            </div>

            {setupError && (
              <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-left">
                &nbsp;{setupError}
              </div>
            )}
            {successMsg && (
              <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-left animate-pulse">
                &nbsp;{successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={setupLoading || setupCode.length < 6}
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              {setupLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Verifying link code...</span>
                </>
              ) : (
                <>
                  <span>Connect & Start Loved One Mode</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center pb-2">
        <p className="text-[9px] text-stone-400 leading-relaxed max-w-60 mx-auto">
          ✓ Once connected, this device is permanently designated as the Loved One&apos;s portal. It will open directly into the daily care view on reboot.
        </p>
      </div>
    </div>
  );
}
