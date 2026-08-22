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

  const inputClasses = "mt-2 block w-full px-4 py-4 border border-white/10 rounded-2xl text-white bg-black/40 backdrop-blur-md focus:border-red-500 focus:bg-white/5 outline-none transition-all placeholder:text-white/20 shadow-inner [color-scheme:dark]";
  const labelClasses = "text-[12px] text-white/40 font-black uppercase tracking-[0.1em] ml-1";

  return (
    <form
      action={dispatch}
      className="w-full max-w-2xl bg-[#131313]/80 backdrop-blur-xl p-8 md:p-12 rounded-[2.5rem] border border-white/5 shadow-2xl space-y-8 transition-all hover:border-white/10"
    >
      <input type="hidden" name="id" value={initialUser.id} />
      <input type="hidden" name="email" value={initialUser.email || ""} />

      {/* Identity Section */}
      <div className="space-y-6">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 mb-4 border-b border-red-500/30 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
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
            className={`${inputClasses} opacity-50 cursor-not-allowed border-dashed border-white/20`}
          />
        </div>
      </div>

      {/* Access Section */}
      <div className="space-y-6">
        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-red-500 mb-4 border-b border-red-500/30 pb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]">
            Authorization Level
        </h3>
        <div>
          <label htmlFor="role" className={labelClasses}>Security Tier</label>
          <div className="relative">
            <select
              id="role"
              name="role"
              required
              defaultValue={initialUser.role}
              className={`${inputClasses} pr-14 appearance-none cursor-pointer`}
            >
              {Object.values(UserRole).map((role) => (
                <option className="bg-black text-white" key={role} value={role}>
                  {role.charAt(0) + role.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-white/40">
              <svg className="fill-current h-4 w-4 mt-2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-white/10 space-y-6">
        <p className="text-[10px] text-white/40 font-black uppercase tracking-widest text-center italic">
          Note: Credentials must be managed by the user via the Recovery Protocol.
        </p>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs transition-all duration-300 text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] hover:-translate-y-1 disabled:opacity-50 disabled:transform-none disabled:shadow-none"
        >
          {isPending ? "Applying Protocols..." : "Commit Access Changes"}
        </button>
      </div>
    </form>
  );
}