"use client";

import { useActionState } from "react";
import { ClientStatus } from "@prisma/client";
import { updateClient } from "@/actions/client/client.actions";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { CURRENCY_OPTIONS } from "@/lib/currency";

interface ClientData {
  id: string;
  name: string;
  companyName: string | null;
  phone: string | null;
  contactEmail: string | null;
  status: ClientStatus;
  preferredCurrency?: string;
}

const initialState = {
  message: "",
};

interface EditClientFormProps {
  initialClient: ClientData;
}

export default function EditClientForm({ initialClient }: EditClientFormProps) {
  const [state, formAction, isPending] = useActionState(updateClient, initialState);

  return (
    <form
      action={formAction}
      className="space-y-6 max-w-2xl w-full mx-auto bg-[#131313]/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5 shadow-2xl transition-all duration-300 hover:border-white/10"
    >
      <input type="hidden" name="id" value={initialClient.id} />

      <div>
        <h2 className="inline-flex gap-2 text-2xl font-black uppercase tracking-tighter text-white mb-1">
          Quick <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Edit</span>
        </h2>
        <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mb-6">
          Updating Client Metadata & Billing Preferences
        </p>
      </div>

      {state.message && (
        <p
          className={`p-4 rounded-xl text-xs font-black uppercase tracking-widest border ${
            state.message.toLowerCase().includes("success")
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
              : "bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label htmlFor="name" className="inline-flex gap-1 text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
            Contact <span>Person</span> <span>Name</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            defaultValue={initialClient.name || ""}
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="companyName" className="inline-flex gap-1 text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
            Associated <span>Company</span>
          </label>
          <input
            type="text"
            id="companyName"
            name="companyName"
            defaultValue={initialClient.companyName || ""}
            placeholder="e.g. Acme Corp"
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
          />
        </div>

        <div>
          <label htmlFor="email" className="inline-flex gap-1 text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
            Direct <span>Email</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            defaultValue={initialClient.contactEmail || ""}
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
          />
        </div>

        <div>
          <label htmlFor="phone" className="inline-flex gap-1 text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
            Phone <span>No.</span>
          </label>
          <input
            type="text"
            id="phone"
            name="phone"
            defaultValue={initialClient.phone || ""}
            className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
          />
        </div>

        <div>
          <HeroSelect
            id="status"
            name="status"
            label="Client Status"
            isRequired
            defaultValue={initialClient.status}
            options={Object.values(ClientStatus).map((status) => ({
              value: status,
              label: status,
            }))}
          />
        </div>

        <div>
          <HeroSelect
            id="preferredCurrency"
            name="preferredCurrency"
            label="Billing Currency"
            isRequired
            defaultValue={initialClient.preferredCurrency || "INR"}
            options={CURRENCY_OPTIONS}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="mt-4 w-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-black uppercase text-xs tracking-[0.2em] py-5 px-6 rounded-2xl hover:from-red-500 hover:to-rose-500 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:hover:translate-y-0 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] cursor-pointer"
      >
        {isPending ? "Saving Changes..." : "Update Client Info"}
      </button>
    </form>
  );
}
