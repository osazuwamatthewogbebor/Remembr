import React from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Heart,
  User,
  ArrowRight,
  Clock,
} from "lucide-react";

interface AuthFormStepProps {
  isSignUp: boolean;
  isLoading: boolean;
  error: string | null;
  successMsg: string | null;
  onAuth: (e: React.FormEvent) => void;
  onToggleMode: () => void;
  onBack: () => void;
  onExit: () => void;
  formState: {
    email: string;
    password: string;
    passcode: string;
    caregiverName: string;
    patientName: string;
    homeAddress: string;
  };
  onFormStateChange: (field: string, value: string) => void;
  isDemo: boolean;
  onForgotPassword: () => void;
  sessionExpired?: boolean;
}

export default function AuthFormStep({
  isSignUp,
  isLoading,
  error,
  successMsg,
  onAuth,
  onToggleMode,
  onBack,
  onExit,
  formState,
  onFormStateChange,
  isDemo,
  onForgotPassword,
  sessionExpired = false,
}: AuthFormStepProps) {
  const { email, password, passcode, caregiverName, patientName, homeAddress } = formState;
  const [showPassword, setShowPassword] = React.useState(false);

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
            Caregiver Authentication
          </span>
        </div>
      </div>

      <div className="my-auto py-4">
        <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-sm space-y-4">
          {sessionExpired && (
            <div className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-100 p-2.5 rounded-xl flex items-center gap-2">
              <Clock size={14} className="shrink-0" />
              <span>Your session expired. Please sign in again.</span>
            </div>
          )}
          <div className="flex bg-stone-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => { if (isSignUp) onToggleMode(); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${!isSignUp ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { if (!isSignUp) onToggleMode(); }}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${isSignUp ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={onAuth} className="space-y-3.5">
            {isSignUp && (
              <div className="space-y-3.5 animate-fadeIn">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Caregiver Name</label>
                  <div className="relative">
                    <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="e.g. Chidi"
                      value={caregiverName}
                      onChange={(e) => onFormStateChange("caregiverName", e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Loved One&apos;s Name</label>
                  <div className="relative">
                    <Heart size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400 animate-pulse" />
                    <input
                      type="text"
                      placeholder="e.g. Mama Ngozi"
                      value={patientName}
                      onChange={(e) => onFormStateChange("patientName", e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Loved One&apos;s Home Address</label>
                  <div className="relative">
                    <MapPin size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="e.g. Adeniran Ogunsanya, Surulere"
                      value={homeAddress}
                      onChange={(e) => onFormStateChange("homeAddress", e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Portal Passcode</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="At least 4 digits"
                      value={passcode}
                      onChange={(e) => onFormStateChange("passcode", e.target.value.replace(/\D/g, ""))}
                      className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                    />
                  </div>
                  <p className="text-[10px] text-stone-400">Use this PIN to unlock the caregiver portal later.</p>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Email Address</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => onFormStateChange("email", e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Password</label>
              <div className="relative">
                <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={password}
                  onChange={(e) => onFormStateChange("password", e.target.value)}
                  className="w-full pl-9 pr-10 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-right text-[10px] text-amber-600 hover:text-amber-700 font-medium underline"
                >
                  Forgot password?
                </button>
              )}
            </div>

            {error && (
              <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-xl">
                &nbsp;{error}
              </div>
            )}
            {successMsg && (
              <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl animate-pulse">
                &nbsp;{successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Validating credentials...</span>
                </>
              ) : (
                <>
                  <span>{isSignUp ? "Create Caregiver Account" : "Access Caregiver Portal"}</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center pb-2">
        <p className="text-[9px] text-stone-400 leading-relaxed max-w-60 mx-auto">
          {isDemo
            ? "⚡ Sandbox mode is active. Fill in sample details to log in instantly."
            : "☁️ Live storage synchronizes all schedules instantly across loved ones and caregivers."}
        </p>
      </div>
    </div>
  );
}