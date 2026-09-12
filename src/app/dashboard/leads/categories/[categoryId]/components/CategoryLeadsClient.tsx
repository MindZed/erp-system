"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { deleteLead } from "@/actions/leads/lead.actions";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import HeroSelect from "@/app/components/ui/HeroSelect";

const leadStatusColorMap: Record<string, HeroChipColor> = {
  NEW: "accent",
  CONTACTED: "warning",
  QUALIFIED: "accent",
  PROPOSAL: "warning",
  NEGOTIATION: "warning",
  WON: "success",
  LOST: "danger",
  ARCHIVED: "default",
};
import { LeadStatus } from "@prisma/client";

export default function CategoryLeadsClient({ category, leads }: { category: any, leads: any[] }) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "ALL">("ALL");

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.firstName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.lastName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      lead.email?.toLowerCase().includes(search.toLowerCase());
      
    const matchesStatus = statusFilter === "ALL" || lead.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "NEW": return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "CONTACTED": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "QUALIFIED": return "bg-purple-500/20 text-purple-400 border-purple-500/30";
      case "PROPOSAL": return "bg-orange-500/20 text-orange-400 border-orange-500/30";
      case "NEGOTIATION": return "bg-pink-500/20 text-pink-400 border-pink-500/30";
      case "WON": return "bg-green-500/20 text-green-400 border-green-500/30";
      case "LOST": return "bg-red-500/20 text-red-400 border-red-500/30";
      case "ARCHIVED": return "bg-gray-500/20 text-gray-400 border-gray-500/30";
      default: return "bg-white/10 text-white/70 border-white/20";
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Link href="/dashboard/leads" className="text-white/40 hover:text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <span className="text-white/20">/</span>
            <span className="text-sm font-bold uppercase tracking-wider" style={{ color: category.color }}>{category.name}</span>
          </div>
          <h1 className="text-2xl font-black text-white uppercase tracking-wider">Leads in {category.name}</h1>
        </div>
        
        <div className="flex items-center gap-3">
          <Link href={`/dashboard/leads/new?categoryId=${category.id}`} className="px-5 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-red-500/20">
            + New Lead
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/5 border border-white/10 p-4 rounded-2xl mb-6 flex flex-col md:flex-row gap-4">
        <input 
          type="text" 
          placeholder="Search by name, email, company..." 
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:border-red-500/50"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        
        <div className="w-full sm:w-64">
          <HeroSelect 
            value={statusFilter}
            onChange={(val: any) => setStatusFilter((typeof val === "string" ? val : val?.target?.value) as LeadStatus | "ALL")}
            options={[
              { value: "ALL", label: "All Statuses" },
              ...Object.values(LeadStatus).map(status => ({ value: status, label: status }))
            ]}
          />
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 text-white/40 text-[10px] font-black uppercase tracking-widest border-b border-white/10">
                <th className="p-4">Contact</th>
                <th className="p-4">Company</th>
                <th className="p-4">Status</th>
                <th className="p-4">Score</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLeads.length > 0 ? (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white font-bold shrink-0">
                          {lead.firstName.charAt(0)}{lead.lastName?.charAt(0) || ""}
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm">{lead.firstName} {lead.lastName}</p>
                          <p className="text-white/40 text-xs mt-0.5">{lead.email || lead.phone || "No contact info"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-white text-sm font-medium">{lead.companyName || "-"}</p>
                    </td>
                    <td className="p-4">
                      <HeroChip
                        color={leadStatusColorMap[lead.status] || "default"}
                        variant="soft"
                      >
                        {lead.status}
                      </HeroChip>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="text-white font-mono text-sm">{lead.score}</span>
                        {lead.score >= 50 && <span title="Hot Lead">🔥</span>}
                      </div>
                    </td>
                    <td className="p-4">
                      <Link 
                        href={`/dashboard/leads/${lead.id}`}
                        className="opacity-0 group-hover:opacity-100 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded transition-all"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-white/40 text-sm">
                    No leads found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
