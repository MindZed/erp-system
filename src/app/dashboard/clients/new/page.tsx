"use client";

import { useActionState } from "react";
import { createClient } from "@/actions/client/client.actions";
import { ClientStatus } from "@prisma/client";
import Link from "next/link";
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";
import HeroSelect from "@/app/components/ui/HeroSelect";
import { CURRENCY_OPTIONS } from "@/lib/currency";

const initialState = {
  message: "",
};

export default function NewClientPage() {
  const [state, formAction, isPending] = useActionState(createClient, initialState);

  return (
    <div className="w-full px-6 py-6 min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto pb-16 text-white bg-transparent flex flex-col items-center selection:bg-red-500/30">
      {/* Header Container */}
      <div className="flex justify-between items-center mb-8 w-full max-w-2xl">
        <div>
          <h1 className="inline-flex gap-2 text-4xl font-black uppercase tracking-tighter text-white">
            Register <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Client</span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.3em] mt-1">
            Fast Entry Registration
          </p>
        </div>
        <Link
          href="/dashboard/clients"
          className="flex items-center gap-2 text-white/40 hover:text-red-500 transition-all text-xs font-black uppercase tracking-widest group"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 group-hover:-translate-x-1 transition-transform" />
          Back to List
        </Link>
      </div>

      {/* Notification Message */}
      {state.message && (
        <div className={`w-full max-w-2xl mb-6 p-4 rounded-xl border font-bold text-xs uppercase tracking-widest ${state.message.toLowerCase().includes("error")
          ? "bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
          : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
          }`}>
          {state.message}
        </div>
      )}

      {/* Fast Entry Form */}
      <form
        action={formAction}
        className="space-y-6 w-full max-w-2xl bg-[#131313]/80 backdrop-blur-xl p-8 rounded-[2rem] border border-white/5 shadow-2xl transition-all duration-300 hover:border-white/10"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Person Name (Primary Identity) */}
          <div className="md:col-span-2">
            <label htmlFor="name" className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
              Contact Person Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              placeholder="e.g., John Doe"
              className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
            />
          </div>

          {/* Company Name (Organizational Association) */}
          <div className="md:col-span-2">
            <label htmlFor="companyName" className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
              Associated Company Name
            </label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              placeholder="e.g., MindZed Solutions"
              className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
            />
          </div>

          {/* Contact Email Field */}
          <div>
            <label htmlFor="contactEmail" className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
              Direct Email
            </label>
            <input
              type="email"
              id="contactEmail"
              name="contactEmail"
              placeholder="john@company.com"
              className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
            />
          </div>

          {/* Contact Number Field */}
          <div>
            <label htmlFor="phone" className="text-[10px] text-white/40 font-black uppercase tracking-widest mb-2 block">
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              placeholder="+91 XXXXX XXXXX"
              className="w-full bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-sm text-white focus:border-red-500 outline-none transition-all placeholder:text-white/20 hover:border-white/20 focus:bg-white/5 focus:shadow-[0_0_15px_rgba(239,68,68,0.2)] font-bold"
            />
          </div>

          {/* Status Field */}
          <div>
            <HeroSelect
              id="status"
              name="status"
              label="Initial Status"
              isRequired
              defaultValue={ClientStatus.ACTIVE}
              options={Object.values(ClientStatus).map((status) => ({
                value: status,
                label: status,
              }))}
            />
          </div>

          {/* Preferred Billing Currency */}
          <div>
            <HeroSelect
              id="preferredCurrency"
              name="preferredCurrency"
              label="Billing Currency"
              isRequired
              defaultValue="INR"
              options={CURRENCY_OPTIONS}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="mt-4 w-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-black uppercase text-xs tracking-[0.2em] py-5 px-6 rounded-2xl hover:from-red-500 hover:to-rose-500 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:hover:translate-y-0 shadow-[0_0_20px_rgba(239,68,68,0.4)] hover:shadow-[0_0_30px_rgba(239,68,68,0.6)] cursor-pointer"
        >
          {isPending ? "Initializing Profile..." : "Register Contact"}
        </button>
      </form>
    </div>
  );
}