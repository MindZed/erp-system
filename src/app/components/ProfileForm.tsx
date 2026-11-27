// src/app/components/ProfileForm.tsx

"use client";

import { useActionState, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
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

  // --- ACTION STATE 1: PROFILE DETAILS ---
  const [profileState, profileAction, isProfilePending] = useActionState(updateProfileDetails, {
    message: "",
    isSuccess: false,
  });

  // --- ACTION STATE 2: PASSWORD SECURITY ---
  const [passState, passAction, isPassPending] = useActionState(updatePassword, {
    message: "",
    isSuccess: false,
  });

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // LISTEN FOR PASSWORD UPDATE RESULTS
  useEffect(() => {
    if (passState.message) {
      if (passState.isSuccess) {
        toast.success(passState.message);
        updateSession({ mustChangePassword: false }).catch(() => {});
        router.refresh();
      } else {
        toast.error(passState.message);
      }
    }
  }, [passState, router, updateSession]);

  const inputClasses = "mt-2 block w-full px-4 py-4 border border-white/10 rounded-2xl text-white bg-black/40 backdrop-blur-md focus:border-red-500 focus:bg-white/5 outline-none transition-all placeholder:text-white/20 shadow-inner [color-scheme:dark]";
  const labelClasses = "text-[12px] text-white/40 font-black uppercase tracking-[0.1em] ml-1";

  return (
    <div className="space-y-8">
      {/* --- SECTION 1: PROFESSIONAL IDENTITY --- */}
      <div className="bg-[#131313]/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] border border-white/5 shadow-2xl transition-all hover:border-white/10">
        <form action={profileAction} className="space-y-6">
          <input type="hidden" name="userId" value={user.id} />

          <div className="flex flex-col">
            <label htmlFor="bio" className={labelClasses}>Professional Bio</label>
            <textarea
              id="bio"
              name="bio"
              defaultValue={user.bio || ""}
              placeholder="Tell us about your professional journey..."
              className={`${inputClasses} h-32 resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col">
              <label htmlFor="mobile" className={labelClasses}>Mobile Number</label>
              <input
                id="mobile"
                name="mobile"
                type="text"
                defaultValue={user.mobile || ""}
                placeholder="+91 XXXXX XXXXX"
                className={inputClasses}
              />
            </div>

            <div className="flex flex-col">
              <label htmlFor="cvUrl" className={labelClasses}>CV / Resume Link</label>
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

          <div className="flex flex-col">
            <label htmlFor="skills" className={labelClasses}>Skills & Expertise (Comma separated)</label>
            <input
              id="skills"
              name="skills"
              type="text"
              defaultValue={user.skills.join(", ")}
              placeholder="React, Next.js, TypeScript..."
              className={inputClasses}
            />
          </div>

          {profileState.message && (
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${profileState.isSuccess ? "text-emerald-500 drop-shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]"}`}>
              {profileState.message}
            </p>
          )}

          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p
              className="text-[11px] text-white/40 font-bold italic uppercase"
              style={{ wordSpacing: "0.2em" }}
            >
              Sync profile details with central directory.
            </p>

            <button
              type="submit"
              disabled={isProfilePending}
              className="w-full md:w-auto py-4 px-10 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:shadow-[0_0_25px_rgba(239,68,68,0.5)] hover:-translate-y-1 disabled:opacity-50 disabled:transform-none disabled:shadow-none"
              style={{ wordSpacing: "0.3em" }}
            >
              {isProfilePending ? "Syncing..." : "Save Profile Details"}
            </button>

          </div>
        </form>
      </div>

      {/* --- SECTION 2: UPDATE PASSWORD --- */}
      <div id="update-password" className={`bg-[#131313]/80 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] border shadow-2xl relative overflow-hidden group transition-all ${user.mustChangePassword ? "border-red-500/60 shadow-[0_0_30px_rgba(239,68,68,0.2)]" : "border-white/5 hover:border-white/10"}`}>
        <div className="flex items-center justify-between gap-4 mb-8 border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]" />
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white/80">
              Update Password
            </h3>
          </div>
          {user.mustChangePassword && (
            <span className="text-[9px] font-black uppercase tracking-widest bg-red-500/20 text-red-400 border border-red-500/40 px-3 py-1 rounded-full">
              Action Required
            </span>
          )}
        </div>

        <form action={passAction} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 relative group/item">
              <label className={labelClasses}>Current Secret Key</label>
              <div className="relative">
                <input
                  type={showCurrentPass ? "text" : "password"}
                  name="currentPassword"
                  required
                  placeholder="Verify Existing Password"
                  className={`${inputClasses} w-full pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-zGrey-3 hover:text-primaryRed transition-colors mt-1"
                >
                  {showCurrentPass ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="relative group/item">
              <label className={labelClasses}>New Secret Key</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  name="newPassword" 
                  required
                  placeholder="Enter New Password"
                  className={`${inputClasses} w-full pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-zGrey-3 hover:text-primaryRed transition-colors mt-1"
                >
                  {showNewPass ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="relative group/item">
              <label className={labelClasses}>Verify New Secret</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  name="confirmNewPassword" 
                  required
                  placeholder="Confirm New Password"
                  className={`${inputClasses} w-full pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors mt-1"
                >
                  {showNewPass ? <MindzedEyeOpen className="h-5 w-5" /> : <MindzedEyeClosed className="h-5 w-5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-[9px] text-white/40 font-bold uppercase tracking-widest max-w-[200px] text-center md:text-left">
              {isPassPending ? "Security synchronization in progress..." : "Authentication changes require valid current verification."}
            </p>
            <button
              type="submit"
              disabled={isPassPending}
              className="w-full md:w-auto py-4 px-10 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all duration-300 text-white bg-black/40 backdrop-blur-md border border-white/10 hover:border-red-500 hover:text-red-400 hover:bg-red-500/10 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)] disabled:opacity-50 disabled:hover:border-white/10 disabled:hover:bg-black/40 disabled:hover:text-white disabled:hover:shadow-none"
              style={{ wordSpacing: "0.3em" }}
            >
              {isPassPending ? "Processing..." : "Update Credentials"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}