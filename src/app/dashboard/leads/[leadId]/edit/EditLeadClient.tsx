"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { updateLead } from "@/actions/leads/lead.actions";
import { LeadPriority, LeadSource, LeadStatus } from "@prisma/client";
import HeroSelect from "@/app/components/ui/HeroSelect";

export default function EditLeadClient({ 
  lead,
  categories 
}: { 
  lead: any,
  categories: any[] 
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    const data = {
      firstName: formData.get("firstName") as string,
      lastName: formData.get("lastName") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      companyName: formData.get("companyName") as string,
      categoryId: formData.get("categoryId") as string,
      source: formData.get("source") as LeadSource,
      priority: formData.get("priority") as LeadPriority,
      status: formData.get("status") as LeadStatus,
      notes: formData.get("notes") as string,
    };

    try {
      await updateLead(lead.id, data);
      toast.success("Lead updated successfully");
      router.push(`/dashboard/leads/${lead.id}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to update lead");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] max-w-4xl mx-auto pb-16">
      <div className="mb-8 flex items-center gap-4">
        <Link 
          href={`/dashboard/leads/${lead.id}`}
          className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </Link>
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">Edit Lead</h1>
          <p className="text-white/40 text-sm mt-1">Update details for {lead.firstName} {lead.lastName}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-2xl p-6 md:p-8 space-y-8">
        
        {/* Contact Info */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-white/60 uppercase mb-2">First Name *</label>
              <input required defaultValue={lead.firstName} name="firstName" type="text" className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50" />
            </div>
            <div>
              <label className="block text-xs font-bold text-white/60 uppercase mb-2">Last Name</label>
              <input defaultValue={lead.lastName || ""} name="lastName" type="text" className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50" />
            </div>
            <div>
              <label className="block text-xs font-bold text-white/60 uppercase mb-2">Email Address</label>
              <input defaultValue={lead.email || ""} name="email" type="email" className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50" />
            </div>
            <div>
              <label className="block text-xs font-bold text-white/60 uppercase mb-2">Phone Number</label>
              <input defaultValue={lead.phone || ""} name="phone" type="tel" className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50" />
            </div>
          </div>
        </div>

        {/* Business Info */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Business Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-white/60 uppercase mb-2">Company Name</label>
              <input defaultValue={lead.companyName || ""} name="companyName" type="text" className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50" />
            </div>
            <div>
              <HeroSelect
                name="categoryId"
                label="Industry Category"
                isRequired
                placeholder="Select Category"
                defaultValue={lead.categoryId || ""}
                options={categories.map(c => ({ value: c.id, label: c.name }))}
              />
            </div>
          </div>
        </div>

        {/* System Info */}
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 border-b border-white/10 pb-2">Tracking & Classification</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <HeroSelect
                name="source"
                label="Lead Source"
                defaultValue={lead.source}
                options={[
                  { value: "MANUAL", label: "Manual Entry" },
                  { value: "WEBSITE", label: "Website" },
                  { value: "REFERRAL", label: "Referral" },
                  { value: "SOCIAL_MEDIA", label: "Social Media" },
                  { value: "OTHER", label: "Other" },
                ]}
              />
            </div>
            <div>
              <HeroSelect
                name="priority"
                label="Priority"
                defaultValue={lead.priority}
                options={[
                  { value: "LOW", label: "Low" },
                  { value: "MEDIUM", label: "Medium" },
                  { value: "HIGH", label: "High" },
                  { value: "HOT", label: "Hot 🔥" },
                ]}
              />
            </div>
            <div>
              <HeroSelect
                name="status"
                label="Status"
                defaultValue={lead.status}
                options={Object.values(LeadStatus).map(status => ({ value: status, label: status }))}
              />
            </div>
          </div>
        </div>
        
        <div>
          <label className="block text-xs font-bold text-white/60 uppercase mb-2">Notes</label>
          <textarea defaultValue={lead.notes || ""} name="notes" rows={4} className="w-full bg-[#1a1a1a] border border-white/10 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-red-500/50 resize-none" placeholder="Update background information..."></textarea>
        </div>

        <div className="pt-4 flex justify-end">
          <button 
            type="submit" 
            disabled={isSubmitting}
            className="px-8 py-3 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-sm font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20"
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
        
      </form>
    </div>
  );
}
