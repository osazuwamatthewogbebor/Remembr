import React, { useState } from "react";
import { ArrowLeft, Mail, Loader2, Lock, ArrowRight } from "lucide-react";

interface ForgotPasswordStepProps {
  onSubmit: (e: React.FormEvent) => void;
  onBack: () => void;
  onExit: () => void;
  isLoading: boolean;
  error: string | null;
  successMsg: string | null;
  email: string;
  onEmailChange: (value: string) => void;
}

export default function ForgotPasswordStep({
  onSubmit,
  onBack,
  onExit,
  isLoading,
  error,
  successMsg,
  email,
  onEmailChange,
}: ForgotPasswordStepProps) {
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
            Reset Password
          </span>
        </div>
      </div>

      <div className="my-auto py-4">
        <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-sm space-y-4">
          <div className="text-center">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Lock size={24} />
            </div>
            <h3 className="text-base font-black text-stone-900">Reset Your Password</h3>
            <p className="text-[11px] text-stone-500 mt-1 max-w-55 mx-auto leading-relaxed">
              Enter your email address and we&apos;ll send you a link to create a new password.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block">Email Address</label>
              <div className="relative">
                <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="email"
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-stone-50 border border-stone-200 focus:border-amber-400 rounded-xl text-xs font-medium focus:outline-none transition-all"
                  autoComplete="email"
                  required
                />
              </div>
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
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5"
            >
              {isLoading ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Sending reset link...</span>
                </>
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="text-center pb-2">
        <p className="text-[9px] text-stone-400 leading-relaxed max-w-60 mx-auto">
          You&apos;ll receive an email with a secure link to reset your password.
        </p>
      </div>
    </div>
  );
}