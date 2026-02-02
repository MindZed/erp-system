// src/app/components/ForgotPasswordModal.tsx

"use client";

import { useState, useEffect } from "react"; // Added useEffect
import { requestPasswordReset, resetPasswordWithOtp } from "@/actions/auth/user.password.actions";
import { RiInformationLine, RiCloseLine, RiShieldKeyholeLine, RiCheckboxCircleFill } from "@/app/components/Svgs/svgs";

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModal({ isOpen, onClose }: ForgotPasswordModalProps) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", isError: false });
  const [timer, setTimer] = useState(0); // Cooldown state

  // Tactical Timer Logic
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
    if (timer > 0) return; // Block requests during cooldown

    setLoading(true);
    setMessage({ text: "", isError: false });

    const result = await requestPasswordReset(email);
    setLoading(false);

    if (result.isSuccess) {
      setStep(2);
      setTimer(60); // Initialize 60s cooldown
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
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-zBlack/80 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md rounded-[2.5rem] border border-white/10 bg-zGrey-1 p-8 shadow-2xl overflow-hidden">
        <div className={`absolute top-[-20%] right-[-20%] h-40 w-40 rounded-full blur-[60px] transition-colors duration-500 ${step === 3 ? 'bg-green-500/20' : 'bg-primaryRed/10'}`}></div>

        <button onClick={closeAndReset} className="absolute right-6 top-6 text-zGrey-3 hover:text-white transition-colors z-20">
          <RiCloseLine width={24} height={24} />
        </button>

        {step === 3 ? (
          <div className="flex flex-col items-center text-center py-6 animate-in fade-in zoom-in duration-300">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10 text-green-500 shadow-[0_0_20px_rgba(34,197,94,0.2)]">
              <RiCheckboxCircleFill width={40} height={40} />
            </div>
            <h2 className="text-2xl font-black uppercase tracking-wide text-white">Reset Complete</h2>
            <p className="mt-3 text-[11px] font-bold text-zGrey-3 uppercase tracking-widest leading-relaxed px-4">
              Credentials have been successfully updated. You may now access the Command Center with your new access key.
            </p>
            <button
              onClick={closeAndReset}
              className="mt-8 w-full rounded-xl bg-white py-4 text-[10px] font-black uppercase tracking-[0.2em] text-zBlack transition-all hover:bg-green-500 hover:text-white"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <>
            <div className="mb-6 flex flex-col items-center text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primaryRed/10 text-primaryRed">
                <RiShieldKeyholeLine width={24} height={24} />
              </div>
              <h2 className="text-xl font-black uppercase tracking-wide text-white [word-spacing:0.35em]">
                {step === 1 ? "Clearance Request" : "System Override"}
              </h2>

              <p className="mt-1 text-[12px] font-black uppercase tracking-widest text-zGrey-3">
                {step === 1 ? "Phase 01 - Identity Link" : "Phase 02 - Key Validation"}
              </p>
            </div>

            {message.text && (
              <div className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-[10px] font-bold uppercase italic leading-tight ${message.isError
                  ? "border-primaryRed/20 bg-primaryRed/10 text-primaryRed shadow-[0_0_15px_rgba(237,28,36,0.1)]"
                  : "border-blue-500/20 bg-blue-500/10 text-blue-400"
                }`}>
                <RiInformationLine width={18} height={18} className="shrink-0" />
                <span>{message.text}</span>
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="group relative">
                  <input
                    type="email"
                    placeholder="ENTER EMAIL/USERNAME"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-white/5 bg-white/[0.03] px-4 py-4 text-xs font-bold uppercase tracking-widest text-white placeholder:text-zGrey-3 focus:border-primaryRed/50 focus:bg-white/[0.05] focus:outline-none transition-all"
                  />
                </div>
                <button
                  disabled={loading || timer > 0}
                  className="w-full rounded-xl bg-white py-4 text-[10px] font-black uppercase tracking-[0.2em] text-zBlack transition-all hover:bg-primaryRed hover:text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-xl"
                >
                  {loading ? "COMMUNICATING..." : "DISPATCH CLEARANCE CODE"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <input
                  name="otp"
                  type="text"
                  placeholder="6-DIGIT CODE"
                  required
                  maxLength={6}
                  autoComplete="one-time-code"
                  className="w-full rounded-xl border border-white/5 bg-white/[0.03] px-4 py-4 text-xs font-bold uppercase tracking-widest text-white placeholder:text-zGrey-3 focus:border-primaryRed/50 focus:outline-none transition-all"
                />
                <input
                  name="newPassword"
                  type="password"
                  placeholder="NEW ACCESS KEY"
                  required
                  minLength={4}
                  className="w-full rounded-xl border border-white/5 bg-white/[0.03] px-4 py-4 text-xs font-bold uppercase tracking-widest text-white placeholder:text-zGrey-3 focus:border-primaryRed/50 focus:outline-none transition-all"
                />
                <button
                  disabled={loading}
                  className="w-full rounded-xl bg-primaryRed py-4 text-[10px] font-black uppercase tracking-[0.2em] text-white transition-all hover:bg-red-700 disabled:opacity-50 shadow-xl"
                >
                  {loading ? "VALIDATING..." : "EXECUTE OVERRIDE"}
                </button>

                {/* Resend Logic */}
                <div className="flex flex-col gap-4 pt-2">
                  <button
                    type="button"
                    disabled={timer > 0 || loading}
                    onClick={() => handleRequestOtp()}
                    className={`text-[10px] font-black uppercase tracking-widest transition-all ${timer > 0 ? "text-zGrey-3 cursor-not-allowed" : "text-white hover:text-primaryRed"}`}
                  >
                    {timer > 0 ? `Resend Code in ${timer}s` : "Resend Clearance Code"}
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="w-full text-[9px] font-black uppercase tracking-widest text-zGrey-3 hover:text-white transition-colors"
                  >
                    Wrong email? Go back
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