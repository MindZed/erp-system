// src/app/components/ProfileForm.tsx

"use client";

import { useActionState, useState, useEffect } from "react";
import { UserRole } from "@prisma/client";
import { updateProfileDetails } from "@/actions/user.profile.actions";
import { updatePassword } from "@/actions/auth/user.password.actions"; // Import your password action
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
  };
  currentUserRole: UserRole;
}

export default function ProfileForm({ user, currentUserRole }: ProfileFormProps) {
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
      } else {
        toast.error(passState.message);
      }
    }
  }, [passState]);

  const isAdmin = currentUserRole === UserRole.ADMIN;
  const inputClasses = "bg-zBlack border border-zGrey-2 rounded-xl p-4 text-md text-white focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 selection:bg-primaryRed";
  const labelClasses = "text-[13px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block";

  return (
    <div className="space-y-10">
      {/* --- SECTION 1: PROFESSIONAL IDENTITY --- */}
      <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl">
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
                disabled={!isAdmin}
                placeholder={isAdmin ? "https://drive.google.com/..." : "Contact Admin to update"}
                className={`${inputClasses} ${!isAdmin ? "opacity-40 cursor-not-allowed border-dashed" : ""}`}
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
              disabled={!isAdmin}
              placeholder="React, Next.js, TypeScript..."
              className={`${inputClasses} ${!isAdmin ? "opacity-40 cursor-not-allowed border-dashed" : ""}`}
            />
          </div>

          {profileState.message && (
            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${profileState.isSuccess ? "text-green-500" : "text-primaryRed"}`}>
              {profileState.message}
            </p>
          )}

          <div className="pt-4 border-t border-zGrey-2/30 flex justify-between items-center">
            <p
              className="text-[11px] text-zGrey-3 font-bold italic uppercase"
              style={{ wordSpacing: "0.2em" }}
            >
              Sync profile details with central directory.
            </p>

            <button
              type="submit"
              disabled={isProfilePending}
              className="inline-flex px-10 py-4 bg-primaryRed text-white rounded-xl text-xs font-black uppercase tracking-wide hover:bg-red-700 transition-all disabled:opacity-50"
              style={{ wordSpacing: "0.3em" }}
            >
              {isProfilePending ? "Syncing..." : "Save Profile Details"}
            </button>

          </div>
        </form>
      </div>

      {/* --- SECTION 2: SECURITY PROTOCOL (PASSWORD) --- */}
      <div className="bg-zGrey-1 p-8 rounded-3xl border border-zGrey-2 shadow-xl relative overflow-hidden group">
        <div className="flex items-center gap-4 mb-8 border-b border-zGrey-2 pb-4">
          <div className="h-2 w-2 rounded-full bg-primaryRed animate-pulse" />
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-white">
            Credential Modification Interface
          </h3>
        </div>

        {/* FIX: Attached passAction here */}
        <form action={passAction} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 relative group/item">
              <label className={labelClasses}>Current Secret Key</label>
              <div className="relative">
                <input
                  type={showCurrentPass ? "text" : "password"}
                  name="currentPassword" // Name must match Server Action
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
                  name="newPassword" // Name must match Server Action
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
                  name="confirmNewPassword" // Name must match Server Action
                  required
                  placeholder="Confirm New Password"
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
          </div>

          <div className="pt-6 border-t border-zGrey-2/30 flex justify-between items-center">
            <p className="text-[9px] text-zGrey-3 font-bold uppercase tracking-widest max-w-[200px]">
              {isPassPending ? "Security synchronization in progress..." : "Authentication changes require valid current verification."}
            </p>
            <button
              type="submit"
              disabled={isPassPending}
              className="inline-flex px-8 py-4 bg-zBlack border border-zGrey-2 hover:border-primaryRed hover:text-primaryRed text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-50"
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