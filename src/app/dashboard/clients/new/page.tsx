"use client";

import { useActionState } from "react";
import { createClient } from "@/actions/client/client.actions";
import { ClientStatus } from "@prisma/client";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

const initialState = {
  message: "",
};

export default function NewClientPage() {
  const [state, formAction, isPending] = useActionState(createClient, initialState);

  return (
    <div className="p-8 min-h-screen bg-zBlack flex flex-col items-center">
      {/* Header Container */}
      <div className="flex justify-between items-center mb-8 w-full max-w-2xl">
        <div>
          <h1 className="inline-flex gap-2 text-3xl font-black uppercase text-white">
            Register <span className="text-primaryRed">Client</span>
          </h1>
          <p className="text-zGrey-3 text-[10px] font-black uppercase tracking-widest mt-1">
            Fast Entry Registration
          </p>
        </div>
        <Link
          href="/dashboard/clients"
          className="flex items-center gap-1 text-zGrey-3 hover:text-primaryRed transition-all text-xs font-bold uppercase tracking-widest"
        >
          <MaterialSymbolsArrowBackRounded className="h-4" />
          Back to List
        </Link>
      </div>

      {/* Notification Message */}
      {state.message && (
        <div className={`w-full max-w-2xl mb-6 p-4 rounded-xl border font-bold text-xs uppercase tracking-widest ${state.message.toLowerCase().includes("error")
          ? "bg-red-500/10 border-red-500/50 text-red-500"
          : "bg-green-500/10 border-green-500/50 text-green-500"
          }`}>
          {state.message}
        </div>
      )}

      {/* Fast Entry Form */}
      <form
        action={formAction}
        className="space-y-6 w-full max-w-2xl bg-zGrey-1 p-8 rounded-2xl border border-zGrey-2 shadow-2xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Person Name (Primary Identity) */}
          <div className="md:col-span-2">
            <label htmlFor="name" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block">
              Contact Person Name <span className="text-primaryRed">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              placeholder="e.g., John Doe"
              className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3/50"
            />
          </div>

          {/* Company Name (Organizational Association) */}
          <div className="md:col-span-2">
            <label htmlFor="companyName" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block">
              Associated Company Name
            </label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              placeholder="e.g., MindZed Solutions"
              className="bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white w-full focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3/50"
            />
          </div>

          {/* Contact Email Field */}
          <div>
            <label htmlFor="contactEmail" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block">
              Direct Email
            </label>
            <input
              type="email"
              id="contactEmail"
              name="contactEmail"
              placeholder="john@company.com"
              className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3/50"
            />
          </div>

          {/* Contact Number Field */}
          <div>
            <label htmlFor="phone" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              placeholder="+91 XXXXX XXXXX"
              className="w-full bg-zBlack border border-zGrey-2 rounded-xl p-4 text-sm text-white focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3/50"
            />
          </div>

          {/* Status Field */}
          <div className="md:col-span-2">
            <label htmlFor="status" className="text-[12px] text-zGrey-3 font-black uppercase tracking-widest mb-2 block">
              Initial Status
            </label>
            <select
              id="status"
              name="status"
              required
              defaultValue={ClientStatus.ACTIVE}
              className="mt-2 block w-full pl-5 pr-14 py-4 border border-zGrey-2 rounded-xl text-white bg-zBlack focus:border-primaryRed outline-none transition-all placeholder:text-zGrey-3 selection:bg-primaryRed"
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
          className="w-full bg-primaryRed text-white font-black uppercase text-xs tracking-[0.2em] py-4 px-6 rounded-xl hover:bg-red-700 hover:scale-[1.01] transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-lg shadow-primaryRed/20"
        >
          {isPending ? "Initializing Profile..." : "Register Contact"}
        </button>
      </form>
    </div>
  );
}