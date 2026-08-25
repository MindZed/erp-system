"use client";

import React from "react";
import Link from "next/link";
import { JamMenu } from "@/app/components/Svgs/svgs"; // Fallback icon

export default function GatewayDashboardClient({ stats }: { stats: any }) {
  return (
    <div className="p-4 md:p-8 min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
        <div>
          <h1 className="text-5xl md:text-6xl font-black uppercase tracking-tighter">
            API <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-600 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">Gateway</span>
          </h1>
          <p className="text-white/40 text-[10px] md:text-xs font-black uppercase tracking-[0.3em] mt-2">
            Centralized AI Routing & Billing
          </p>
        </div>
        <div className="flex gap-4">
          <Link href="/dashboard/admin/gateway/pricing" className="text-xs text-white/70 py-3 px-6 rounded-xl hover:bg-white/5 border border-white/10 transition-all font-black uppercase tracking-[0.2em]">
            GPU Pricing
          </Link>
          <Link href="/dashboard/admin/gateway/endpoints" className="text-xs text-white/70 py-3 px-6 rounded-xl hover:bg-white/5 border border-white/10 transition-all font-black uppercase tracking-[0.2em]">
            Manage Endpoints
          </Link>
          <Link href="/dashboard/admin/gateway/keys" className="bg-gradient-to-r from-red-600 to-rose-600 text-xs text-white py-3 px-6 rounded-xl hover:from-red-500 hover:to-rose-500 transition-all font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(239,68,68,0.4)]">
            Manage Keys
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem]">
          <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">Active Keys</h3>
          <p className="text-4xl font-extrabold tracking-tighter mt-4 text-white">{stats.activeKeys} <span className="text-xl text-white/30">/ {stats.totalKeys}</span></p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem]">
          <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">Active Endpoints</h3>
          <p className="text-4xl font-extrabold tracking-tighter mt-4 text-emerald-400">{stats.activeEndpoints} <span className="text-xl text-white/30">/ {stats.totalEndpoints}</span></p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem]">
          <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">Tokens Used</h3>
          <p className="text-4xl font-extrabold tracking-tighter mt-4 text-amber-400">{stats.totalTokensUsed.toLocaleString()}</p>
        </div>
        <div className="bg-[#131313]/80 backdrop-blur-xl border border-white/5 p-6 rounded-[2rem]">
          <h3 className="text-white/40 text-[10px] uppercase font-black tracking-[0.2em]">Total Revenue</h3>
          <p className="text-4xl font-extrabold tracking-tighter mt-4 text-white">${stats.totalCostIncurred.toFixed(4)}</p>
        </div>
      </div>

      <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-6">Recent Traffic</h3>
      
      <div className="bg-[#131313]/80 backdrop-blur-xl shadow-2xl overflow-hidden rounded-[2rem] border border-white/5">
        <table className="min-w-full divide-y divide-white/5">
          <thead className="bg-black/40 text-white/40 uppercase tracking-[0.2em] text-[10px] font-black">
            <tr>
              <th className="px-6 py-5 text-left">Timestamp</th>
              <th className="px-6 py-5 text-left">Key / Client</th>
              <th className="px-6 py-5 text-left">Model</th>
              <th className="px-6 py-5 text-left">Tokens</th>
              <th className="px-6 py-5 text-left">Cost</th>
              <th className="px-6 py-5 text-left">Endpoint</th>
              <th className="px-6 py-5 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {stats.recentLogs.map((log: any) => (
              <tr key={log.id} className="hover:bg-white/5 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-xs text-white/60">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-white">
                  {log.clientApiKey.name} <br/>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest">{log.clientApiKey.client?.companyName || log.clientApiKey.ownerType}</span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-white/60">
                  {log.model}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-white/60">
                  {log.totalTokens}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-amber-400">
                  ${log.cost.toFixed(4)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-white/60">
                  {log.endpointUsed}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <span className={`text-[10px] font-black uppercase px-2 py-1 rounded border ${log.statusCode === 200 ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' : 'text-red-400 border-red-500/30 bg-red-500/10'}`}>
                    {log.statusCode}
                  </span>
                </td>
              </tr>
            ))}
            {stats.recentLogs.length === 0 && (
              <tr><td colSpan={7} className="px-6 py-8 text-center text-xs text-white/40 italic">No usage logs recorded yet.</td></tr>
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        {stats.totalPages > 1 && (
          <div className="flex justify-between items-center px-6 py-4 border-t border-white/5 bg-black/20">
            <div className="text-xs text-white/40 font-bold uppercase tracking-widest">
              Page {stats.currentPage} of {stats.totalPages}
            </div>
            <div className="flex gap-2">
              {stats.currentPage > 1 && (
                <Link
                  href={`/dashboard/admin/gateway?page=${stats.currentPage - 1}`}
                  className="px-4 py-2 border border-white/10 hover:border-white/30 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-colors"
                >
                  Previous
                </Link>
              )}
              {stats.currentPage < stats.totalPages && (
                <Link
                  href={`/dashboard/admin/gateway?page=${stats.currentPage + 1}`}
                  className="px-4 py-2 border border-white/10 hover:border-white/30 text-white text-[10px] font-black uppercase tracking-widest rounded-lg transition-colors"
                >
                  Next
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
