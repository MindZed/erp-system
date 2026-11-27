// src/app/dashboard/admin/users/components/EditUserForm.tsx

"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { UserRole } from "@prisma/client";
import { updateUser } from "@/actions/admin/user.actions";
import toast from "react-hot-toast";

interface UserData {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  department?: string | null;
  designation?: string | null;
}

interface ActionState {
  message: string;
  isSuccess: boolean;
}

const initialState: ActionState = {
  message: "",
  isSuccess: false,
};

interface EditUserFormProps {
  initialUser: UserData;
}

export default function EditUserForm({ initialUser }: EditUserFormProps) {
  const [state, dispatch, isPending] = useActionState(
    updateUser as (prevState: ActionState, formData: FormData) => Promise<ActionState>,
    initialState
  );

  useEffect(() => {
    if (state.message) {
      if (state.isSuccess) toast.success(state.message);
      else toast.error(state.message);
    }
  }, [state.message, state.isSuccess]);

  const inputClasses =
    "w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors";
  const labelClasses = "block text-[12px] font-medium text-text-secondary mb-1.5";

  return (
    <form
      action={dispatch}
      className="w-full max-w-xl bg-surface-card border border-border-subtle rounded-xl p-6 sm:p-8 space-y-6 shadow-xl"
    >
      <input type="hidden" name="id" value={initialUser.id} />
      <input type="hidden" name="email" value={initialUser.email || ""} />

      <div className="space-y-4">
        <div>
          <label htmlFor="name" className={labelClasses}>
            Full Legal Name <span className="text-action-red">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            defaultValue={initialUser.name || ""}
            className={inputClasses}
          />
        </div>

        <div>
          <label htmlFor="email" className={labelClasses}>
            Official Work Email (Fixed Login ID)
          </label>
          <input
            type="email"
            id="email"
            defaultValue={initialUser.email || ""}
            disabled
            className={`${inputClasses} opacity-50 cursor-not-allowed`}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="department" className={labelClasses}>
              Department
            </label>
            <input
              type="text"
              id="department"
              name="department"
              defaultValue={initialUser.department || ""}
              placeholder="e.g. AI Engineering & Labs"
              className={inputClasses}
            />
          </div>

          <div>
            <label htmlFor="designation" className={labelClasses}>
              Designation
            </label>
            <input
              type="text"
              id="designation"
              name="designation"
              defaultValue={initialUser.designation || ""}
              placeholder="e.g. Lead Architect"
              className={inputClasses}
            />
          </div>
        </div>

        <div>
          <label htmlFor="role" className={labelClasses}>
            System Role Authorization <span className="text-action-red">*</span>
          </label>
          <select
            id="role"
            name="role"
            defaultValue={initialUser.role}
            className="w-full h-10 px-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white text-[13px] focus:outline-none focus:border-action-red cursor-pointer"
          >
            <option value={UserRole.ADMIN}>Admin (Tier 01 - Full Control)</option>
            <option value={UserRole.MANAGER}>Manager (Tier 02 - Department Supervision)</option>
            <option value={UserRole.EMPLOYEE}>Employee (Tier 03 - Standard Execution)</option>
          </select>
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
          {isPending ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
