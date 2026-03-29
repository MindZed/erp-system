"use client";

import { useActionState } from "react";
import { Client, ClientStatus } from "@prisma/client";
import { updateClientDetails } from "@/actions/client/client.profile.actions";

interface ClientProfileFormProps {
  client: Client;
}

const initialState = {
  message: "",
  isSuccess: false,
};

export default function ClientProfileForm({ client }: ClientProfileFormProps) {
  const [state, formAction, isPending] = useActionState(updateClientDetails, initialState);

  return (
    <div className="bg-zGrey-1 p-8 rounded-2xl border border-zGrey-2 shadow-xl">
      <form action={formAction} className="space-y-8">
        {/* Hidden Client ID */}
        <input type="hidden" name="clientId" value={client.id} />

        {/* --- SECTION 1: PERSONAL IDENTITY --- */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Contact Identity
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Person's Name (The primary "Client") */}
            <div className="flex flex-col space-y-2 md:col-span-1">
              <label htmlFor="name" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">
                Contact Person Name <span className="text-primaryRed">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                defaultValue={client.name}
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white font-bold focus:border-primaryRed outline-none transition-all"
              />
            </div>

            {/* Client Status */}
            <div className="flex flex-col space-y-2 md:col-span-1">
              <label htmlFor="status" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">
                Account Status
              </label>
              <select
                id="status"
                name="status"
                defaultValue={client.status}
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none appearance-none cursor-pointer transition-all"
              >
                {Object.values(ClientStatus).map((status) => (
                  <option key={status} value={status} className="bg-zGrey-1">
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* --- SECTION 2: CORPORATE ASSOCIATION --- */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Corporate Association
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* NEW: Company Name (The organization they work for) */}
            <div className="flex flex-col space-y-2 md:col-span-2">
              <label htmlFor="companyName" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">
                Associated Company Name
              </label>
              <input
                id="companyName"
                name="companyName"
                type="text"
                defaultValue={client.companyName || ""}
                placeholder="e.g. Acme Corporation"
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
              />
            </div>

            <div className="flex flex-col space-y-2">
              <label htmlFor="industry" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">Industry</label>
              <input
                id="industry"
                name="industry"
                type="text"
                defaultValue={client.industry || ""}
                placeholder="e.g. Technology, Manufacturing"
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
              />
            </div>
            
            <div className="flex flex-col space-y-2">
              <label htmlFor="gstId" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">Tax / GST ID</label>
              <input
                id="gstId"
                name="gstId"
                type="text"
                defaultValue={client.gstId || ""}
                placeholder="Registration Number"
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all uppercase"
              />
            </div>
          </div>
        </div>

        {/* --- SECTION 3: DIGITAL & STAKEHOLDERS --- */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-[0.2em] text-primaryRed mb-6 border-b border-zGrey-2 pb-2">
            Digital & Presence
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col space-y-2">
              <label htmlFor="website" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">Website</label>
              <input
                id="website"
                name="website"
                type="url"
                defaultValue={client.website || ""}
                placeholder="https://example.com"
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
              />
            </div>
            <div className="flex flex-col space-y-2">
              <label htmlFor="companySize" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest">Company Size</label>
              <select
                id="companySize"
                name="companySize"
                defaultValue={client.companySize || ""}
                className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all"
              >
                <option value="">Select Size</option>
                <option value="1-10">1-10 Employees</option>
                <option value="11-50">11-50 Employees</option>
                <option value="51-200">51-200 Employees</option>
                <option value="201+">201+ Employees</option>
              </select>
            </div>
          </div>
        </div>

        {/* STATUS MESSAGES */}
        {state.message && (
          <div className={`p-4 rounded-xl border font-bold text-xs uppercase tracking-widest ${
            state.isSuccess 
              ? "bg-green-500/10 border-green-500/50 text-green-500" 
              : "bg-primaryRed/10 border-primaryRed/50 text-primaryRed"
          }`}>
            {state.message}
          </div>
        )}

        <div className="pt-4">
          <button
            type="submit"
            disabled={isPending}
            className="w-full md:w-auto px-10 py-4 bg-primaryRed text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 shadow-lg shadow-primaryRed/20"
          >
            {isPending ? "Synchronizing..." : "Update Full Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}