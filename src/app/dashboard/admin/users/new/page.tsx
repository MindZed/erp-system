// src/app/dashboard/admin/users/new/page.tsx

"use client";

import { useActionState, useRef, useState, useEffect } from "react";
import { createUser } from "@/actions/admin/user.actions";
import Link from "next/link";
import { UserRole } from "@prisma/client";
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

  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let part1 = "";
    let part2 = "";
    for (let i = 0; i < 4; i++) part1 += chars.charAt(Math.floor(Math.random() * chars.length));
    for (let i = 0; i < 4; i++) part2 += chars.charAt(Math.floor(Math.random() * chars.length));
    const generated = `MZ-KEY-${part1}-${part2}`;
    setPassword(generated);
    setConfirmPassword(generated);
    setShowPassword(true);
    toast.success("Temporary access key generated!");
  };

  const inputClasses =
    "w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors";
  const labelClasses = "block text-[12px] font-medium text-text-secondary mb-1.5";

  return (
    <div className="w-full px-6 py-8 min-h-[calc(100vh-56px)] flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-xl mb-8 flex justify-between items-end border-b border-border-subtle pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Provision New Staff Member
          </h1>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-xs text-text-secondary mt-1">
            Create an internal staff account and assign system role authorizations.
          </p>
        </div>

        <Link
          href="/dashboard/admin/users"
          className="text-xs text-text-secondary hover:text-white transition-colors"
        >
          ← Back to Staff Directory
        </Link>
      </div>

      {/* Form */}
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
        className="w-full max-w-xl bg-surface-card border border-border-subtle rounded-xl p-6 sm:p-8 space-y-6 shadow-xl"
      >
        <div className="space-y-4">
          <div>
            <label className={labelClasses}>
              Full Legal Name <span className="text-action-red">*</span>
            </label>
            <input
              type="text"
              name="name"
              required
              placeholder="e.g. Priya Mukherjee"
              className={inputClasses}
            />
          </div>

          <div>
            <label className={labelClasses}>
              Official Work Email <span className="text-action-red">*</span>
            </label>
            <input
              type="email"
              name="email"
              required
              placeholder="user@mindzed.tech"
              className={inputClasses}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClasses}>
                Department <span className="text-action-red">*</span>
              </label>
              <select
                name="department"
                className="w-full h-10 px-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white text-[13px] focus:outline-none focus:border-action-red cursor-pointer"
              >
                <option value="AI Engineering & Labs">AI Engineering & Labs</option>
                <option value="Core Architecture">Core Architecture</option>
                <option value="Operations & Security">Operations & Security</option>
                <option value="Finance & Audit">Finance & Audit</option>
                <option value="Client Delivery">Client Delivery</option>
              </select>
            </div>

            <div>
              <label className={labelClasses}>Designation Title</label>
              <input
                type="text"
                name="designation"
                placeholder="e.g. Lead Architect"
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label className={labelClasses}>
              System Role Authorization <span className="text-action-red">*</span>
            </label>
            <select
              name="role"
              defaultValue={UserRole.EMPLOYEE}
              className="w-full h-10 px-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white text-[13px] focus:outline-none focus:border-action-red cursor-pointer"
            >
              <option value={UserRole.ADMIN}>Admin (Tier 01 - Full Control)</option>
              <option value={UserRole.MANAGER}>Manager (Tier 02 - Department Supervision)</option>
              <option value={UserRole.EMPLOYEE}>Employee (Tier 03 - Standard Execution)</option>
            </select>
          </div>

          {/* Password Header */}
          <div className="pt-2 flex justify-between items-center">
            <span className="text-xs font-semibold text-white">Temporary Access Password</span>
            <button
              type="button"
              onClick={generateRandomPassword}
              className="text-xs text-action-red hover:underline font-mono"
            >
              + Auto-Generate Key
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClasses}>Temporary Password</label>
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClasses}
              />
            </div>

            <div>
              <label className={labelClasses}>Confirm Password</label>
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
                className={inputClasses}
              />
            </div>
          </div>

          {showPasswordError && passwordsMismatch && (
            <p className="text-xs text-status-danger font-medium">
              Passwords do not match. Please verify both fields.
            </p>
          )}

          <div className="p-3 rounded-lg bg-surface-panel border border-border-subtle text-xs text-text-secondary">
            Mandatory rotation: The member will be required to change their password on first sign-in.
          </div>
        </div>

        <div className="pt-4 border-t border-border-subtle flex items-center justify-end gap-3">
          <Link
            href="/dashboard/admin/users"
            className="h-10 px-4 rounded-lg bg-surface-card hover:bg-surface-elevated text-text-secondary hover:text-white text-xs font-medium transition-colors flex items-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isPending}
            className="h-10 px-5 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-md shadow-action-red/20 disabled:opacity-50"
          >
            {isPending ? "Provisioning..." : "Provision Staff Member"}
          </button>
        </div>
      </form>
    </div>
  );
}
