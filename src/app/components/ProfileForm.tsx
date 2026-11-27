// src/app/components/ProfileForm.tsx

"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { UserRole } from "@prisma/client";
import { updateProfileDetails } from "@/actions/user.profile.actions";
import { updatePassword } from "@/actions/auth/user.password.actions";
import { MindzedEyeOpen, MindzedEyeClosed } from "@/app/components/Svgs/svgs";
import toast from "react-hot-toast";

interface ProfileFormProps {
  user: {
    id: string;
    bio: string | null;
    mobile: string | null;
    cvUrl: string | null;
    skills: string[];
    role: UserRole;
    mustChangePassword?: boolean;
  };
  currentUserRole: UserRole;
}

export default function ProfileForm({ user, currentUserRole }: ProfileFormProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();

  // Profile Details Action
  const [profileState, profileAction, isProfilePending] = useActionState(updateProfileDetails, {
    message: "",
    isSuccess: false,
  });

  // Password Security Action
  const [passState, passAction, isPassPending] = useActionState(updatePassword, {
    message: "",
    isSuccess: false,
  });

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  const passFormRef = useRef<HTMLFormElement>(null);
  const lastHandledPassMsg = useRef<string | null>(null);
  const lastHandledProfileMsg = useRef<string | null>(null);

  useEffect(() => {
    if (passState.message && passState.message !== lastHandledPassMsg.current) {
      lastHandledPassMsg.current = passState.message;
      if (passState.isSuccess) {
        toast.success(passState.message);
        passFormRef.current?.reset();

        // If this was the mandatory first-time password rotation, terminate session and re-login
        if (user.mustChangePassword || (passState as any).wasFirstLogin) {
          setTimeout(async () => {
            if (typeof window !== "undefined") {
              sessionStorage.setItem("mindzed_pwd_changed", "1");
            }
            await signOut({ callbackUrl: "/login" });
          }, 1400);
        } else {
          updateSession({ mustChangePassword: false }).catch(() => {});
          router.replace("/dashboard/profile");
        }
      } else {
        toast.error(passState.message);
      }
    }
  }, [passState, router, updateSession, user.mustChangePassword]);

  useEffect(() => {
    if (profileState.message && profileState.message !== lastHandledProfileMsg.current) {
      lastHandledProfileMsg.current = profileState.message;
      if (profileState.isSuccess) {
        toast.success(profileState.message);
        router.refresh();
      } else {
        toast.error(profileState.message);
      }
    }
  }, [profileState, router]);

  const inputClasses =
    "w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-xs focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors";
  const labelClasses = "block text-[12px] font-medium text-text-secondary mb-1.5";

  return (
    <div className="space-y-6">
      {/* SECTION 1: PROFESSIONAL PROFILE DETAILS */}
      <div className="bg-surface-panel p-6 sm:p-8 rounded-xl border border-border-subtle shadow-sm space-y-6">
        <div className="border-b border-border-subtle pb-4">
          <h3 className="font-display text-base font-semibold text-white">
            Professional Profile Details
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Update your professional bio, verified contact number, and skills catalog.
          </p>
        </div>

        <form
          action={profileAction}
          onSubmit={() => {
            lastHandledProfileMsg.current = null;
          }}
          className="space-y-4"
        >
          <input type="hidden" name="userId" value={user.id} />

          <div>
            <label htmlFor="bio" className={labelClasses}>
              Professional Biography
            </label>
            <textarea
              id="bio"
              name="bio"
              rows={3}
              defaultValue={user.bio || ""}
              placeholder="Summary of your role, focus areas, and technical expertise..."
              className="w-full p-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-xs focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="mobile" className={labelClasses}>
                Contact Mobile Number
              </label>
              <input
                id="mobile"
                name="mobile"
                type="text"
                defaultValue={user.mobile || ""}
                placeholder="+91 98300 00000"
                className={inputClasses}
              />
            </div>

            <div>
              <label htmlFor="cvUrl" className={labelClasses}>
                CV / Resume Link
              </label>
              <input
                id="cvUrl"
                name="cvUrl"
                type="url"
                defaultValue={user.cvUrl || ""}
                placeholder="https://drive.google.com/..."
                className={inputClasses}
              />
            </div>
          </div>

          <div>
            <label htmlFor="skills" className={labelClasses}>
              Skills & Expertise (Comma separated)
            </label>
            <input
              id="skills"
              name="skills"
              type="text"
              defaultValue={user.skills?.join(", ") || ""}
              placeholder="e.g. Next.js, TypeScript, PostgreSQL, REST APIs"
              className={inputClasses}
            />
          </div>

          <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row justify-between items-center gap-3">
            <span className="text-[11px] text-text-muted">
              Changes reflect across internal project teams and client deliverables.
            </span>
            <button
              type="submit"
              disabled={isProfilePending}
              className="w-full sm:w-auto h-9 px-5 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all shadow-sm disabled:opacity-50"
            >
              {isProfilePending ? "Saving..." : "Save Profile Details"}
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: PASSWORD SECURITY */}
      <div
        id="update-password"
        className={`bg-surface-panel p-6 sm:p-8 rounded-xl border shadow-sm space-y-6 ${
          user.mustChangePassword
            ? "border-action-red shadow-action-red/10"
            : "border-border-subtle"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border-subtle pb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Account Password
            </h3>
            <p className="text-xs text-text-secondary mt-0.5">
              Ensure your account is protected with a strong, distinct password.
            </p>
          </div>
          {user.mustChangePassword && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-action-red/15 text-action-red border border-action-red/30">
              Password Reset Required
            </span>
          )}
        </div>

        {user.mustChangePassword && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-action-red/10 border border-action-red/30">
            <span className="material-symbols-outlined text-action-red text-[20px] shrink-0 mt-0.5">
              security
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-action-red uppercase tracking-wider bg-action-red/20 px-2 py-0.5 rounded border border-action-red/30">
                  SECURITY POLICY: FIRST-TIME SETUP
                </span>
              </div>
              <p className="text-xs text-white font-medium">
                Automatic Session Termination Upon Password Rotation
              </p>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                To guarantee credential integrity and clear temporary session tokens, updating your temporary password will automatically log you out. You will be redirected to the sign-in screen to authenticate once more with your new permanent password.
              </p>
            </div>
          </div>
        )}

        <form
          ref={passFormRef}
          action={passAction}
          onSubmit={() => {
            lastHandledPassMsg.current = null;
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelClasses}>Current Password</label>
            <div className="relative">
              <input
                type={showCurrentPass ? "text" : "password"}
                name="currentPassword"
                required
                placeholder="Enter current password"
                className={`${inputClasses} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPass(!showCurrentPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white transition-colors"
              >
                {showCurrentPass ? (
                  <MindzedEyeOpen className="h-4 w-4" />
                ) : (
                  <MindzedEyeClosed className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClasses}>New Password</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  name="newPassword"
                  required
                  placeholder="Minimum 8 characters"
                  className={`${inputClasses} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white transition-colors"
                >
                  {showNewPass ? (
                    <MindzedEyeOpen className="h-4 w-4" />
                  ) : (
                    <MindzedEyeClosed className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className={labelClasses}>Confirm New Password</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  name="confirmNewPassword"
                  required
                  placeholder="Re-enter new password"
                  className={`${inputClasses} pr-10`}
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row justify-between items-center gap-3">
            <span className="text-[11px] text-text-muted">
              Use at least 8 characters with letters, numbers, and symbols.
            </span>
            <button
              type="submit"
              disabled={isPassPending}
              className="w-full sm:w-auto h-9 px-5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-strong text-white text-xs font-semibold transition-all shadow-sm disabled:opacity-50"
            >
              {isPassPending ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
