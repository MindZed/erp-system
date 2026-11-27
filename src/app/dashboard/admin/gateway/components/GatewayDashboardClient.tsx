// src/app/dashboard/admin/gateway/components/GatewayDashboardClient.tsx
"use client";

import React from "react";
import Link from "next/link";

export default function GatewayDashboardClient({ stats }: { stats: any }) {
  const formatIsoDate = (d: string | Date | undefined) => {
    if (!d) return "--";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "--";
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    const hours = String(dateObj.getHours()).padStart(2, "0");
    const minutes = String(dateObj.getMinutes()).padStart(2, "0");
    return `${day}-${month}-${year} ${hours}:${minutes}`;
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-1 border-b border-border-subtle pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[10px] text-text-muted tracking-wider uppercase">
              ID: MZ-AI-GW-01
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
            <span className="font-mono text-[11px] text-status-success">GPU TELEMETRY: ONLINE</span>
          </div>
          <h1 className="font-display text-[32px] font-bold text-white tracking-tight leading-tight">
            AI Gateway & Model Routing
          </h1>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-[14px] text-text-secondary mt-2 max-w-2xl">
            Centralized LLM model routing, GPU pricing catalogs, endpoint health, and per-token enterprise billing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/dashboard/admin/gateway/pricing"
            className="h-9 px-3.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white text-xs font-semibold transition-all flex items-center"
          >
            GPU Pricing
          </Link>
          <Link
            href="/dashboard/admin/gateway/endpoints"
            className="h-9 px-3.5 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white text-xs font-semibold transition-all flex items-center"
          >
            Manage Endpoints
          </Link>
          <Link
            href="/dashboard/admin/gateway/keys"
            className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold transition-all flex items-center gap-2 shadow-sm"
          >
            + Manage Keys
          </Link>
        </div>
      </div>

      {/* 4-Metric KPI Strip */}
      <div className="bg-surface-card rounded-xl p-5 border border-border-subtle shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
          <div className="flex flex-col px-0 lg:px-6 first:pl-0">
            <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              Active Keys
            </span>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                {stats?.activeKeys ?? 0}
              </span>
              <span className="font-mono text-xs text-text-muted">/ {stats?.totalKeys ?? 0} keys</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Authorized client API keys</span>
          </div>

          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              Active Endpoints
            </span>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-status-success tracking-tight">
                {stats?.activeEndpoints ?? 0}
              </span>
              <span className="font-mono text-xs text-text-muted">/ {stats?.totalEndpoints ?? 0} active</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Provider inference backends</span>
          </div>

          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              Total Tokens Incurred
            </span>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-status-warning tracking-tight">
                {(stats?.totalTokensUsed ?? 0).toLocaleString()}
              </span>
              <span className="font-mono text-xs text-text-muted">tokens</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Cumulative prompt & completion tokens</span>
          </div>

          <div className="flex flex-col px-0 lg:px-6 last:pr-0 lg:border-l lg:border-border-subtle">
            <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              Total Incurred Cost
            </span>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[26px] font-bold text-white tracking-tight">
                ${(stats?.totalCostIncurred ?? 0).toFixed(4)}
              </span>
              <span className="font-mono text-xs text-action-red font-semibold">USD</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Billed at current model pricing</span>
          </div>
        </div>
      </div>

      {/* Recent Traffic Table */}
      <div className="bg-surface-panel rounded-xl border border-border-subtle overflow-hidden shadow-sm flex flex-col">
        <div className="h-12 px-5 bg-surface-panel flex items-center justify-between border-b border-border-subtle">
          <span className="font-display text-sm font-semibold text-white">Recent Gateway Traffic</span>
          <span className="font-mono text-xs text-text-muted">LIVE INFERENCE LOGS</span>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-[#0A0A0A] border-b border-border-subtle text-text-muted font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-5">Timestamp</th>
                <th className="py-3 px-5">Key / Client</th>
                <th className="py-3 px-5">Model</th>
                <th className="py-3 px-5 font-mono">Tokens</th>
                <th className="py-3 px-5 font-mono">Cost</th>
                <th className="py-3 px-5">Endpoint</th>
                <th className="py-3 px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/40 text-xs font-mono">
              {(stats?.recentLogs || []).map((log: any) => (
                <tr key={log.id} className="bg-surface-panel hover:bg-surface-card transition-colors">
                  <td className="py-3 px-5 text-text-secondary whitespace-nowrap">
                    {formatIsoDate(log.createdAt)}
                  </td>
                  <td className="py-3 px-5 text-white">
                    <span className="font-semibold block">{log.clientApiKey?.name}</span>
                    <span className="text-[10px] text-text-muted">
                      {log.clientApiKey?.client?.companyName || log.clientApiKey?.ownerType}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-text-secondary font-mono">{log.model}</td>
                  <td className="py-3 px-5 text-text-secondary font-mono">{log.totalTokens}</td>
                  <td className="py-3 px-5 text-status-warning font-mono">${log.cost.toFixed(4)}</td>
                  <td className="py-3 px-5 text-text-muted font-mono">{log.endpointUsed}</td>
                  <td className="py-3 px-5 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                        log.statusCode === 200
                          ? "bg-status-success/15 text-status-success border border-status-success/30"
                          : "bg-status-danger/15 text-status-danger border border-status-danger/30"
                      }`}
                    >
                      {log.statusCode}
                    </span>
                  </td>
                </tr>
              ))}
              {(!stats?.recentLogs || stats.recentLogs.length === 0) && (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-text-muted text-xs font-mono">
                    No gateway inference calls recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {stats.totalPages > 1 && (
          <div className="flex justify-between items-center px-5 py-3 border-t border-border-subtle bg-[#0A0A0A] text-xs text-text-muted">
            <span className="font-mono text-[11px]">
              PAGE {stats.currentPage} OF {stats.totalPages}
            </span>
            <div className="flex gap-2">
              {stats.currentPage > 1 && (
                <Link
                  href={`/dashboard/admin/gateway?page=${stats.currentPage - 1}`}
                  className="px-3 py-1 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-white text-xs font-medium transition-colors"
                >
                  Previous
                </Link>
              )}
              {stats.currentPage < stats.totalPages && (
                <Link
                  href={`/dashboard/admin/gateway?page=${stats.currentPage + 1}`}
                  className="px-3 py-1 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-white text-xs font-medium transition-colors"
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
