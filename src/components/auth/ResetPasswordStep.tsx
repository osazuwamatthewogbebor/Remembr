import React, { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ArrowRight, CheckCircle2 } from "lucide-react";

interface ResetPasswordStepProps {
  onSubmit: (e: React.FormEvent) => void;
  onExit: () => void;
  isLoading: boolean;
  error: string | null;
  successMsg: string | null;
  token: string;
  password: string;
  onPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
}

export default function ResetPasswordStep({
  onSubmit,
  onExit,
  isLoading,
  error,
  successMsg,
  token,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
}: ResetPasswordStepProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <div className="flex-1 flex flex-col justify-between p-1 animate-fadeIn h-full">
      <div className="flex justify-between items-center py-2 shrink-0 border-b border-stone-100">
        <div className="w-20" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            className="text-[10px] font-bold text-stone-500 hover:text-stone-700"
          >
            Exit
          </button>
          <span className="text-[9px] font-extrabold text-stone-400 uppercase tracking-widest font-mono">
            New Password
          </span>
        </div>
      </div>

      <div className="my-auto py-4">
        <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-sm space-y-4">
          {successMsg && !isLoading ? (
            <div className="text-center animate-fadeIn">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 size={28} />
              </div>
              <h3 className="text-base font-black text-stone-900">Password Updated</h3>
              <p className="text-[11px] text-stone-500 mt-1 max-w-55 mx-auto leading-relaxed">
                {successMsg}
              </p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <Lock size={24} />
                </div>
                <h3 className="text-base font-black text-stone-900">Create New Password</h3>
                <p className="text-[11px] text-stone-500 mt-1 max-w-55 mx-auto leading-relaxed">
                  Your new password must be at least 6 characters.
                </p>
              </div>

              <form onSubmit={onSubmit} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">New Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Min 6 characters"
                      value={password}
                      onChange={(e) => onPasswordChange(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                      autoComplete="new-password"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Confirm New Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={(e) => onConfirmPasswordChange(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                      autoComplete="new-password"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <div className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 p-2.5 rounded-xl">
                    &nbsp;{error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    <>
                      <span>Update Password</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      <div className="text-center pb-2">
        <p className="text-[9px] text-stone-400 leading-relaxed max-w-60 mx-auto">
          {successMsg && !isLoading
            ? "You can now sign in with your new password."
            : "Passwords must match and be at least 6 characters."}
        </p>
      </div>
    </div>
  );
}