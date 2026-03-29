"use client";

import { useActionState } from "react";
import { ClientStatus } from "@prisma/client";
import { updateClient } from "@/actions/client/client.actions";

// Updated to include companyName
interface ClientData {
  id: string;
  name: string;        // The Person
  companyName: string | null; // The Business
  phone: string | null;
  contactEmail: string | null;
  status: ClientStatus;
}

const initialState = {
  message: "",
};

interface EditClientFormProps {
  initialClient: ClientData;
}

export default function EditClientForm({ initialClient }: EditClientFormProps) {
  // Using formAction for React 19 / Next.js 15 conventions
  const [state, formAction, isPending] = useActionState(updateClient, initialState);

  return (
    <form
      action={formAction}
      className="space-y-6 max-w-2xl w-full mx-auto bg-zGrey-1 p-8 rounded-2xl border border-zGrey-2 shadow-2xl"
    >
      {/* Hidden Field for Client ID */}
      <input type="hidden" name="id" value={initialClient.id} />

      <div>
        <h2 className="inline-flex gap-2 text-xl font-black uppercase text-white mb-1">
          Quick <span className="text-primaryRed">Edit</span>
        </h2>
        <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-widest mb-6">
          Updating Lead Metadata
        </p>
      </div>

      {/* Display Success/Error Message */}
      {state.message && (
        <p
          className={`p-4 rounded-xl text-xs font-black uppercase tracking-widest border ${
            state.message.toLowerCase().includes("success")
              ? "bg-green-500/10 border-green-500/50 text-green-500"
              : "bg-primaryRed/10 border-primaryRed/50 text-primaryRed"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Person Name Field */}
        <div className="md:col-span-2">
          <label htmlFor="name" className="inline-flex gap-1 text-[12px] text-zGrey-3 font-black uppercase tracking-wide mb-2 block">
            Contact <span>Person</span> <span>Name</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            defaultValue={initialClient.name || ""}
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all font-bold"
          />
        </div>

        {/* NEW: Company Name Field */}
        <div className="md:col-span-2">
          <label htmlFor="companyName" className="inline-flex gap-1 text-[12px] text-zGrey-3 font-black uppercase tracking-wide mb-2 block">
            Associated <span>Company</span>
          </label>
          <input
            type="text"
            id="companyName"
            name="companyName"
            defaultValue={initialClient.companyName || ""}
            placeholder="e.g. Acme Corp"
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
          />
        </div>

        {/* Contact email Field */}
        <div>
          <label htmlFor="email" className="inline-flex gap-1 text-[12px] text-zGrey-3 font-black uppercase tracking-wide mb-2 block">
            Direct <span>Email</span>
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            defaultValue={initialClient.contactEmail || ""}
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
          />
        </div>

        {/* phone Field */}
        <div>
          <label htmlFor="phone" className="inline-flex gap-1 text-[12px] text-zGrey-3 font-black uppercase tracking-wide mb-2 block">
            Phone <span>No.</span>
          </label>
          <input
            type="text"
            id="phone"
            name="phone"
            defaultValue={initialClient.phone || ""}
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
          />
        </div>

        {/* status Dropdown */}
        <div className="md:col-span-2">
          <label htmlFor="status" className="inline-flex gap-1 text-[12px] text-zGrey-3 font-black uppercase tracking-wide mb-2 block">
            Client <span>Status</span>
          </label>
          <select
            id="status"
            name="status"
            required
            defaultValue={initialClient.status}
            className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none cursor-pointer appearance-none"
          >
            {Object.values(ClientStatus).map((status) => (
              <option key={status} value={status} className="bg-zGrey-1">
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primaryRed font-black text-xs uppercase tracking-[0.2em] text-white py-4 px-6 rounded-xl
            hover:bg-red-700 hover:scale-[1.01] transition-all disabled:opacity-50 shadow-lg shadow-primaryRed/20"
      >
        {isPending ? "Saving Changes..." : "Update Client Info"}
      </button>
    </form>
  );
}