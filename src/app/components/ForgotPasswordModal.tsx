// src/app/components/ForgotPasswordModal.tsx

"use client";

import { useState, useEffect } from "react";
import { requestPasswordReset, resetPasswordWithOtp } from "@/actions/auth/user.password.actions";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModal({ isOpen, onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  if (!isOpen) return null;

  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (timer > 0) return;

    setLoading(true);
    setMessage({ text: "", isError: false });

    const result = await requestPasswordReset(email);
    setLoading(false);

    if (result.isSuccess) {
      setStep(2);
      setTimer(60);
      setMessage({ text: result.message, isError: false });
    } else {
      setMessage({ text: result.message, isError: true });
    }
  };

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("email", email);

    const result = await resetPasswordWithOtp(formData);
    setLoading(false);

    if (result.isSuccess) {
      setStep(3);
    } else {
      setMessage({ text: result.message, isError: true });
    }
  };

  const closeAndReset = () => {
    onClose();
    setTimeout(() => {
      setStep(1);
      setEmail("");
      setMessage({ text: "", isError: false });
      setTimer(0);
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="relative w-full max-w-md rounded-xl border border-border-subtle border-t-2 border-t-primary-container bg-surface-card p-6 sm:p-8 shadow-2xl overflow-hidden">
        <button
          onClick={closeAndReset}
          className="absolute right-4 top-4 p-1 text-text-muted hover:text-text-primary rounded transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>

        {step === 3 ? (
          <div className="flex flex-col items-center text-center py-4">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-status-success/10 text-status-success border border-status-success/20">
              <span className="material-symbols-outlined text-[28px]">check_circle</span>
            </div>
            <h2 className="text-xl font-display font-semibold text-text-primary">
              Password Reset Complete
            </h2>
            <p className="mt-2 text-xs text-text-secondary leading-relaxed px-2">
              Your password has been successfully updated. You may now sign in with your new password.
            </p>
            <button
              onClick={closeAndReset}
              className="mt-6 w-full h-10 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-surface-elevated text-primary border border-border-subtle">
                <span className="material-symbols-outlined text-[20px]">lock_reset</span>
              </div>
              <h2 className="text-lg font-display font-semibold text-text-primary">
                {step === 1 ? "Reset Password" : "Verify Code & Set Password"}
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                {step === 1
                  ? "Enter your work email to receive a 6-digit verification code"
                  : `Verification code sent to ${email}`}
              </p>
            </div>

            {message.text && (
              <div
                className={`mb-4 p-3 rounded-lg text-xs flex items-center gap-2 ${
                  message.isError
                    ? "bg-status-danger/10 border border-status-danger/30 text-status-danger"
                    : "bg-status-info/10 border border-status-info/30 text-status-info"
                }`}
              >
                <span className="material-symbols-outlined text-[16px] shrink-0">info</span>
                <span>{message.text}</span>
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-text-secondary">Work Email</label>
                  <input
                    type="email"
                    placeholder="noor@mindzed.tech"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 bg-canvas-alt border border-border-subtle rounded-lg px-3.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || timer > 0}
                  className="w-full h-10 rounded-lg bg-action-red hover:bg-action-red-hover disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {loading ? "Sending Code..." : "Send Verification Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-text-secondary">Verification Code</label>
                  <input
                    name="otp"
                    type="text"
                    placeholder="6-digit code"
                    required
                    maxLength={6}
                    autoComplete="one-time-code"
                    className="w-full h-10 bg-canvas-alt border border-border-subtle rounded-lg px-3.5 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all tracking-widest text-center"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-text-secondary">New Password</label>
                  <input
                    name="newPassword"
                    type="password"
                    placeholder="Enter new password"
                    required
                    minLength={6}
                    className="w-full h-10 bg-canvas-alt border border-border-subtle rounded-lg px-3.5 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-lg bg-action-red hover:bg-action-red-hover disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {loading ? "Updating Password..." : "Update Password"}
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    disabled={timer > 0 || loading}
                    onClick={() => handleRequestOtp()}
                    className={`transition-colors cursor-pointer ${
                      timer > 0 ? "text-text-muted cursor-not-allowed" : "text-primary hover:text-text-primary"
                    }`}
                  >
                    {timer > 0 ? `Resend in ${timer}s` : "Resend Code"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                  >
                    Change Email
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
