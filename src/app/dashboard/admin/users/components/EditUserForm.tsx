// src/app/dashboard/admin/users/components/EditUserForm.tsx

"use client";

import { useActionState, useEffect } from "react";
import { UserRole } from "@prisma/client";
import { updateUser } from "@/actions/admin/user.actions";
import toast from "react-hot-toast";

interface UserData {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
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

  const inputClasses = "mt-2 block w-full px-4 py-4 border border-zGrey-2 rounded-xl text-white bg-zBlack focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 [color-scheme:dark]";
  const labelClasses = "text-[10px] text-zGrey-3 font-black uppercase tracking-[0.2em] ml-1";

  return (
    <form
      action={dispatch}
      className="w-full max-w-2xl bg-zGrey-1 p-10 rounded-[2.5rem] border border-zGrey-2 shadow-2xl space-y-8"
    >
      <input type="hidden" name="id" value={initialUser.id} />
      <input type="hidden" name="email" value={initialUser.email || ""} />

      {/* Identity Section */}
      <div className="space-y-6">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-4 border-b border-zGrey-2 pb-2">
            System Identity
        </h3>
        
        <div>
          <label htmlFor="name" className={labelClasses}>Full Legal Name</label>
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
          <label htmlFor="email" className={labelClasses}>Email (Fixed Login ID)</label>
          <input
            type="email"
            id="email"
            defaultValue={initialUser.email || ""}
            disabled
            className={`${inputClasses} opacity-50 cursor-not-allowed border-dashed`}
          />
        </div>
      </div>

      {/* Access Section */}
      <div className="space-y-6">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-primaryRed mb-4 border-b border-zGrey-2 pb-2">
            Authorization Level
        </h3>
        <div>
          <label htmlFor="role" className={labelClasses}>Security Tier</label>
          <select
            id="role"
            name="role"
            required
            defaultValue={initialUser.role}
            className={inputClasses}
          >
            {Object.values(UserRole).map((role) => (
              <option className="bg-zGrey-1" key={role} value={role}>
                {role.charAt(0) + role.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="pt-6 border-t border-zGrey-2 space-y-6">
        <p className="text-[10px] text-zGrey-3 font-black uppercase tracking-widest text-center italic opacity-60">
          Note: Credentials must be managed by the user via the Recovery Protocol.
        </p>

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-primaryRed text-white py-5 rounded-2xl text-xs font-black uppercase tracking-[0.3em] hover:bg-red-700 transition-all hover:scale-[1.01] shadow-xl shadow-primaryRed/20 disabled:opacity-50"
        >
          {isPending ? "Applying Protocols..." : "Commit Access Changes"}
        </button>
      </div>
    </form>
  );
}