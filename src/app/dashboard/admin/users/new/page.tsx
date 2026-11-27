// src/app/dashboard/admin/users/new/page.tsx

"use client";

import { useActionState, useRef, useState, useEffect } from "react";
import { createUser } from "@/actions/admin/user.actions";
import LinkNext from "next/link";
import { UserRole } from "@prisma/client";
import {
  MaterialSymbolsArrowBackRounded,
  MindzedEyeOpen,
  MindzedEyeClosed
} from "@/app/components/Svgs/svgs";
import HeroSelect from "@/app/components/ui/HeroSelect";
import toast from "react-hot-toast";

const initialState = {
  message: "",
  isSuccess: false,
};

export default function NewUserPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, dispatch, isPending] = useActionState(createUser, initialState);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordError, setShowPasswordError] = useState(false);

  const passwordsMismatch =
    password.length > 0 &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;

  useEffect(() => {
    if (state.message && state.isSuccess) {
      toast.success(state.message.split(" (ID:")[0]);
      formRef.current?.reset();

      queueMicrotask(() => {
        setPassword("");
        setConfirmPassword("");
      });
    } else if (state.message && !state.isSuccess) {
      toast.error(state.message);
    }
  }, [state.message, state.isSuccess]);

  // ✅ RANDOM PASSWORD GENERATOR (12 chars, cryptographic mixed policy)
  const generateRandomPassword = () => {
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const digits = "0123456789";
    const symbols = "!@#$%^&*_-";
    const all = upper + lower + digits + symbols;
    const randomArray = new Uint32Array(12);
    window.crypto.getRandomValues(randomArray);

    const guaranteed = [
      upper[randomArray[0] % upper.length],
      lower[randomArray[1] % lower.length],
      digits[randomArray[2] % digits.length],
      symbols[randomArray[3] % symbols.length],
    ];
    for (let i = 4; i < randomArray.length; i++) {
      guaranteed.push(all[randomArray[i] % all.length]);
    }
    // Fisher-Yates shuffle using remaining crypto randomness
    const shuffleArr = new Uint32Array(guaranteed.length);
    window.crypto.getRandomValues(shuffleArr);
    for (let i = guaranteed.length - 1; i > 0; i--) {
      const j = shuffleArr[i] % (i + 1);
      [guaranteed[i], guaranteed[j]] = [guaranteed[j], guaranteed[i]];
    }
    const generatedPass = guaranteed.join("");

    setPassword(generatedPass);
    setConfirmPassword(generatedPass);
    setShowPassword(true);
    toast.success("12-Char Temporary Key Generated!");
  };

  const inputClasses = "mt-2 block w-full pl-5 pr-14 py-4 border border-white/10 rounded-2xl text-white bg-black/40 backdrop-blur-md focus:border-red-500 focus:bg-white/5 outline-none transition-all placeholder:text-white/20 selection:bg-red-500/30 shadow-inner";
  const labelClasses = "text-[12px] text-white/40 font-black uppercase tracking-[0.1em] ml-1";

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">

      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-2xl mb-12 flex justify-between items-end border-b border-white/10 pb-8">
        <div className="flex flex-col border-l-4 border-red-500 pl-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
          <h1 className="inline-flex gap-4 text-5xl font-black uppercase tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
            Onboard <span className="text-red-500 bg-none text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-500">User</span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-4">
            Provision System Access
          </p>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-2">
            Assign Security Role
          </p>
        </div>

        <LinkNext
          href="/dashboard/admin/users"
          className="flex items-center gap-2 text-white/40 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest group pb-1"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to Staff
        </LinkNext>
      </div>

      {/* --- ONBOARDING FORM --- */}
      <form
        ref={formRef}
        action={dispatch}
        onSubmit={(e) => {
          if (password !== confirmPassword) {
            e.preventDefault();
            setShowPasswordError(true);
            return;
          }
        }}
        className="w-full max-w-2xl bg-[#131313]/80 backdrop-blur-xl p-8 md:p-12 rounded-[2.5rem] border border-white/5 shadow-2xl space-y-8 relative transition-all hover:border-white/10"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div className="md:col-span-2">
            <label className={labelClasses}>Full Legal Name</label>
            <input type="text" name="name" required placeholder="Enter Full Name" className={`${inputClasses} placeholder:italic`} />
          </div>

          <div className="md:col-span-2">
            <label className={labelClasses}>System Login ID (Email)</label>
            <input type="email" name="email" required placeholder="Enter Login ID (Email)" className={`${inputClasses} placeholder:italic`} />
          </div>

          <div className="md:col-span-2">
            <HeroSelect
              name="role"
              label="Security Authorization Role"
              isRequired
              defaultValue={UserRole.EMPLOYEE}
              options={Object.values(UserRole).map((role) => ({
                value: role,
                label: role.charAt(0) + role.slice(1).toLowerCase(),
              }))}
            />
          </div>

          <div>
            <label className={labelClasses}>Department (Optional)</label>
            <input type="text" name="department" placeholder="e.g. Engineering" className={`${inputClasses} placeholder:italic`} />
          </div>

          <div>
            <label className={labelClasses}>Designation (Optional)</label>
            <input type="text" name="designation" placeholder="e.g. Senior Developer" className={`${inputClasses} placeholder:italic`} />
          </div>

          {/* --- PASSWORD HEADER & GENERATOR BUTTON --- */}
          <div className="md:col-span-2 flex justify-between items-end mt-4">
            <h3 className="text-xs font-black text-red-500 uppercase tracking-widest border-b border-red-500/30 pb-1 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
              Authentication Credentials
            </h3>
            
            {/* ✅ NEW GENERATE BUTTON */}
            <button
              type="button"
              onClick={generateRandomPassword}
              className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white bg-black/40 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 hover:border-white/30 transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(0,0,0,0.3)]"
            >
              Auto-Generate Key
            </button>
          </div>

          {/* --- PASSWORD FIELD --- */}
          <div className="relative">
            <label className={labelClasses}>Secret Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${inputClasses} ${showPasswordError && passwordsMismatch ? "border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)]" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors mt-1"
              >
                {showPassword ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* --- CONFIRM PASSWORD FIELD --- */}
          <div className="relative">
            <label className={labelClasses}>Confirm Secret</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => {
                  if (password && confirmPassword && password !== confirmPassword) {
                    setShowPasswordError(true);
                  }
                }}
                className={`${inputClasses} ${showPasswordError && passwordsMismatch ? "border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)]" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors mt-1"
              >
                {showPassword ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {showPasswordError && passwordsMismatch && (
          <p className="text-[10px] font-black uppercase text-red-500 tracking-widest text-center italic animate-pulse drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">
            Integrity Error: Passwords do not match
          </p>
        )}

        <div className="pt-6 border-t border-white/10">
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 disabled:opacity-50 disabled:transform-none disabled:shadow-none"
          >
            {isPending ? "Synchronizing Credentials..." : "Finalize System Onboarding"}
          </button>
        </div>
      </form>

      <p className="mt-12 text-[10px] font-black uppercase tracking-[0.4em] text-white/40 text-center">
        MindZed Security Protocol • Account Provisioning v3.2
      </p>
    </div>
  );
}