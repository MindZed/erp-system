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

  // ✅ RANDOM PASSWORD GENERATOR
  const generateRandomPassword = () => {
    // Ensuring it does not repeat by using crypto-grade randomness
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    const randomArray = new Uint32Array(8);
    window.crypto.getRandomValues(randomArray);
    
    let generatedPass = "";
    for (let i = 0; i < randomArray.length; i++) {
      generatedPass += chars[randomArray[i] % chars.length];
    }

    setPassword(generatedPass);
    setConfirmPassword(generatedPass);
    setShowPassword(true); // Auto-show so the Admin can see what was generated
    toast.success("Secure Key Generated!");
  };

  const inputClasses = "mt-2 block w-full pl-5 pr-14 py-4 border border-zGrey-2 rounded-xl text-white bg-zBlack focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 selection:bg-primaryRed";
  const labelClasses = "text-[12px] text-zGrey-3 font-black uppercase tracking-[0.1em] ml-1";

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">

      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-2xl mb-12 flex justify-between items-end border-b border-zGrey-2/30 pb-8">
        <div className="flex flex-col border-l-4 border-primaryRed pl-6">
          <h1 className="inline-flex gap-4 text-5xl font-black uppercase tracking-wide leading-none">
            Onboard <span className="text-primaryRed">User</span>
          </h1>
          <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.3em] mt-4 opacity-80">
            Provision System Access
          </p>
          <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-[0.3em] mt-4 opacity-80">
            Assign Security Role
          </p>
        </div>

        <LinkNext
          href="/dashboard/admin/users"
          className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest group pb-1"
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
        className="w-full max-w-2xl bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 shadow-2xl space-y-8 relative"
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
            <label className={labelClasses}>Security Authorization Role</label>
            <select name="role" defaultValue={UserRole.EMPLOYEE} className={inputClasses}>
              {Object.values(UserRole).map((role) => (
                <option key={role} value={role} className="bg-zGrey-1">{role.charAt(0) + role.slice(1).toLowerCase()}</option>
              ))}
            </select>
          </div>

          {/* --- PASSWORD HEADER & GENERATOR BUTTON --- */}
          <div className="md:col-span-2 flex justify-between items-end mt-4">
            <h3 className="text-xs font-black text-primaryRed uppercase tracking-widest border-b border-primaryRed/30 pb-1">
              Authentication Credentials
            </h3>
            
            {/* ✅ NEW GENERATE BUTTON */}
            <button
              type="button"
              onClick={generateRandomPassword}
              className="text-[10px] font-black uppercase tracking-widest text-zGrey-3 hover:text-white bg-zBlack px-3 py-1.5 rounded-lg border border-zGrey-2 hover:border-zGrey-3 transition-all flex items-center gap-2"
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
                className={`${inputClasses} ${showPasswordError && passwordsMismatch ? "border-primaryRed" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-zGrey-3 hover:text-primaryRed transition-colors mt-1"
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
                className={`${inputClasses} ${showPasswordError && passwordsMismatch ? "border-primaryRed" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-zGrey-3 hover:text-primaryRed transition-colors mt-1"
              >
                {showPassword ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {showPasswordError && passwordsMismatch && (
          <p className="text-[10px] font-black uppercase text-primaryRed tracking-widest text-center italic animate-pulse">
            Integrity Error: Passwords do not match
          </p>
        )}

        <div className="pt-6 border-t border-zGrey-2">
          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-primaryRed text-white py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] hover:bg-red-700 transition-all hover:scale-[1.01] shadow-xl shadow-primaryRed/20 disabled:opacity-50"
          >
            {isPending ? "Synchronizing Credentials..." : "Finalize System Onboarding"}
          </button>
        </div>
      </form>

      <p className="mt-12 text-[10px] font-black uppercase tracking-[0.4em] text-white opacity-80 text-center">
        MindZed Security Protocol • Account Provisioning v3.2
      </p>
    </div>
  );
}