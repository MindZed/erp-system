"use client";

import React from "react";
import Link from "next/link";
import { InvoiceStatus } from "@prisma/client";

interface InvoiceTableProps {
  invoices: any[];
}

export default function InvoiceTable({ invoices }: InvoiceTableProps) {
  const statusStyles: Record<string, string> = {
    DRAFT: "bg-white/10 text-white/60 border-white/20",
    SENT: "bg-blue-500/10 text-blue-400 border-blue-500/30",
    PAID: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    OVERDUE: "bg-red-500/10 text-red-500 border-red-500/30",
    CANCELLED: "bg-black text-white/30 border-white/10",
  };

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 shadow-2xl overflow-hidden rounded-[2rem]">
      {invoices.length === 0 ? (
        <div className="p-12 text-center text-white/40 text-[10px] font-black uppercase tracking-widest italic">
          No invoices generated yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/5">
            <thead className="bg-black/40 text-[10px] text-white/40 uppercase font-black tracking-widest border-b border-white/10">
              <tr>
                <th className="px-6 py-5 text-left">Invoice No.</th>
                <th className="px-6 py-5 text-left">Client</th>
                <th className="px-6 py-5 text-left">Project</th>
                <th className="px-6 py-5 text-left">Date / Due</th>
                <th className="px-6 py-5 text-left">Status</th>
                <th className="px-6 py-5 text-right">Amount (₹)</th>
                <th className="px-6 py-5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-5 text-xs font-bold text-white tracking-wider font-mono">
                    {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-5 text-xs font-bold text-white/80">
                    {inv.client?.name || "Unknown"}
                  </td>
                  <td className="px-6 py-5 text-xs font-bold text-white/80 max-w-[200px] truncate">
                    {inv.project?.name || "Unknown"}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] text-white/60 font-mono">
                        {new Date(inv.issueDate).toLocaleDateString("en-GB")}
                      </span>
                      {inv.dueDate && (
                        <span className="text-[9px] text-white/40 font-mono">
                          Due: {new Date(inv.dueDate).toLocaleDateString("en-GB")}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-widest rounded border ${statusStyles[inv.status]}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right font-mono text-sm font-bold text-white">
                    ₹{inv.totalAmount.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-center">
                    <Link
                      href={`/dashboard/billing/${inv.id}`}
                      className="px-4 py-2 bg-black/40 border border-white/10 text-[9px] font-black uppercase tracking-widest text-white/60 rounded-lg hover:text-white hover:border-white/30 transition-all"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
