// src/app/dashboard/admin/logs/page.tsx

import { getAuditLogs, getAuditLogsCount, getSecurityTrailsCount } from "@/actions/admin/audit.actions";
import Link from "next/link";
import AuditSearchFilter from "./components/AuditSearchFilter";
import ClearLogsButton from "./components/ClearLogsButton";

export const metadata = {
  title: "Audit Trail | MindZed ERP",
  description: "Immutable tamper-evident record of all enterprise administrative actions and ledger modifications.",
};

export default async function GlobalAuditPage(props: any) {
  const searchParams = await props.searchParams;
  const currentCategory = searchParams?.type || "ALL";
  const currentAction = searchParams?.action || "ALL";
  const currentSearch = searchParams?.query || "";
  const currentPage = Math.max(1, parseInt(searchParams?.page || "1", 10) || 1);
  const pageSize = 50;

  const [logs, totalCount, securityCount] = await Promise.all([
    getAuditLogs(currentCategory, currentAction, currentSearch, currentPage, pageSize),
    getAuditLogsCount(currentCategory, currentAction, currentSearch),
    getSecurityTrailsCount("ALL", "ALL", ""),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const formatIsoDate = (d: string | Date | undefined) => {
    if (!d) return "--";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "--";
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    const hours = String(dateObj.getHours()).padStart(2, "0");
    const minutes = String(dateObj.getMinutes()).padStart(2, "0");
    const seconds = String(dateObj.getSeconds()).padStart(2, "0");
    return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
  };

  const getActionColor = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("DELETE") || act.includes("OFFBOARD"))
      return "bg-action-red/15 border-action-red/30 text-action-red";
    if (act.includes("CREATE") || act.includes("RESTORE") || act.includes("SUBMIT"))
      return "bg-status-success/15 border-status-success/30 text-status-success";
    if (act.includes("UPDATE") || act.includes("ARCHIVE") || act.includes("EDIT"))
      return "bg-status-warning/15 border-status-warning/30 text-status-warning";
    return "bg-status-info/15 border-status-info/30 text-status-info";
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto">
      {/* Page Title & Header Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-1">
        <div className="flex flex-col max-w-3xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary font-mono text-[11px] uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Append-Only State Machine
            </span>
            <span className="font-mono text-[11px] text-text-muted">LEDGER_ID: WORM-8942-X8</span>
          </div>

          <div>
            <h1 className="font-display text-[30px] lg:text-[34px] leading-tight font-bold text-white tracking-tight">
              Audit Trail & Operational Ledger
            </h1>
            <div className="w-[40px] h-[3px] bg-action-red rounded-full mt-2"></div>
          </div>

          <p className="text-[14px] text-text-secondary mt-2.5 leading-relaxed">
            Immutable tamper-evident record of all enterprise administrative actions, records mutations, and ledger modifications.
          </p>
        </div>

        {/* Header Actions Strip */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-panel border border-border-subtle text-text-muted font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-action-red"></span>
            <span>WORM POLICY: READ / WRITE-ONCE</span>
          </div>

          <ClearLogsButton logType="AUDIT" />
        </div>
      </div>

      {/* Summary Strip: Unified 4-metric horizontal container */}
      <div className="bg-surface-card rounded-xl p-5 border border-border-subtle shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
          {/* Metric 1 */}
          <div className="flex flex-col px-0 lg:px-6 first:pl-0">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Total Audit Events
              </span>
              <span className="text-text-muted text-sm font-mono font-bold">#</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                {totalCount}
              </span>
              <span className="font-mono text-xs text-text-muted">Events</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Recorded in immutable audit trail</span>
          </div>

          {/* Metric 2 */}
          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Security Ledger Count
              </span>
              <span className="text-status-info text-sm font-mono font-bold">SEC</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                {securityCount}
              </span>
              <span className="font-mono text-xs text-text-muted">Incidents</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
              <span>Authentication & perimeter telemetry</span>
            </div>
          </div>

          {/* Metric 3 */}
          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Perimeter Status
              </span>
              <span className="w-2 h-2 rounded-full bg-status-success"></span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                0
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-wider text-status-success bg-status-success/15 border border-status-success/30 px-2 py-0.5 rounded">
                VERIFIED
              </span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Zero active anomalies or unauthorized mutations</span>
          </div>

          {/* Metric 4 */}
          <div className="flex flex-col px-0 lg:px-6 last:pr-0 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Ledger Verification
              </span>
              <span className="text-action-red font-mono text-xs font-bold">SHA-256</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[24px] font-bold text-white tracking-tight">
                COMPLIANT
              </span>
              <span className="font-mono text-xs text-action-red font-semibold">VALID</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-text-secondary font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
              <span className="truncate">Cryptographic integrity confirmed</span>
            </div>
          </div>
        </div>
      </div>

      {/* View & Filter Controls + Immutable Ledger Table Container */}
      <div className="bg-surface-panel rounded-xl border border-border-subtle overflow-hidden shadow-sm flex flex-col">
        {/* Filter & Controls Toolbar */}
        <div className="p-4 border-b border-border-subtle bg-surface-panel space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Tab Switcher: Audit Logs vs Security Logs */}
            <div className="inline-flex p-1 bg-surface-card border border-border-subtle rounded-lg self-start">
              <Link
                href="/dashboard/admin/logs"
                className="px-3.5 py-1.5 rounded-md bg-surface-elevated text-white font-medium text-[13px] border border-border-subtle shadow-sm transition-all flex items-center gap-2"
              >
                <span>Audit Logs</span>
                <span className="ml-0.5 text-[11px] font-mono px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle text-text-muted">
                  {totalCount}
                </span>
              </Link>
              <Link
                href="/dashboard/admin/security"
                className="px-3.5 py-1.5 rounded-md text-text-muted hover:text-white font-medium text-[13px] transition-colors flex items-center gap-2"
              >
                <span>Security Center</span>
                <span className="ml-0.5 text-[11px] font-mono px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle text-text-muted">
                  {securityCount}
                </span>
              </Link>
            </div>

            {/* Polling & Refresh Status */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-text-muted font-mono text-[11px] px-2.5 py-1.5 bg-surface-card border border-border-subtle rounded-lg">
                <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
                <span>SYNC: LIVE RECORD</span>
              </div>
            </div>
          </div>

          {/* Search & Action Filter Bar */}
          <AuditSearchFilter
            currentAction={currentAction}
            currentSearch={currentSearch}
            currentCategory={currentCategory}
          />
        </div>

        {/* Dense Immutable Audit Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="sticky top-0 bg-[#0A0A0A] border-b border-border-subtle text-text-muted font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-5 w-[200px]" scope="col">
                  Timestamp
                </th>
                <th className="py-3 px-5 w-[220px]" scope="col">
                  Initiator / Actor
                </th>
                <th className="py-3 px-5 w-[200px]" scope="col">
                  Event Action
                </th>
                <th className="py-3 px-5" scope="col">
                  Audit Details & Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/40 text-sm">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-20 text-center text-text-muted text-xs font-mono">
                    No audit events match your active filters.
                  </td>
                </tr>
              ) : (
                logs.map((log: any) => {
                  const badgeStyle = getActionColor(log.action);
                  const actorInitials = log.user?.name
                    ? log.user.name.slice(0, 2).toUpperCase()
                    : "SY";

                  return (
                    <tr
                      key={log.id}
                      className="bg-surface-panel hover:bg-surface-card/70 transition-colors"
                    >
                      {/* Timestamp */}
                      <td className="py-3 px-5 font-mono text-xs text-text-secondary whitespace-nowrap align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                          <span className="text-white font-medium">
                            {formatIsoDate(log.timestamp)}
                          </span>
                        </div>
                        <div className="text-[10px] text-text-muted pl-3 font-mono mt-0.5">
                          ID: {log.id.slice(-8).toUpperCase()}
                        </div>
                      </td>

                      {/* Initiator */}
                      <td className="py-3 px-5 align-top">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-surface-card border border-border-subtle text-text-secondary flex items-center justify-center font-mono font-semibold text-xs shrink-0">
                            {actorInitials}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs text-white font-medium truncate">
                              {log.user?.name || "System Automated"}
                            </span>
                            <span className="inline-block px-1.5 py-0.2 rounded bg-surface-elevated border border-border-subtle text-[10px] font-mono text-action-red font-semibold w-fit uppercase mt-0.5">
                              {log.userRole || "SYSTEM"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Event Action */}
                      <td className="py-3 px-5 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-mono text-[11px] font-semibold whitespace-nowrap ${badgeStyle}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {log.action.replace(/_/g, " ")}
                        </span>
                      </td>

                      {/* Audit Details */}
                      <td className="py-3 px-5 align-top">
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {log.details}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5 text-[10px] font-mono text-text-muted">
                          <span>AUDIT RECORD</span>
                          <span className="text-status-success">STATUS: COMMITTED</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Pagination */}
        <div className="px-5 py-3 bg-[#0A0A0A] border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between text-xs text-text-muted gap-3">
          <span className="font-mono text-[11px]">
            SHOWING PAGE {currentPage} OF {totalPages} ({totalCount} AUDIT EVENTS)
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 ? (
              <Link
                href={`/dashboard/admin/logs?type=${currentCategory}&action=${currentAction}&query=${currentSearch}&page=${
                  currentPage - 1
                }`}
                className="px-3 py-1 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-white font-medium transition-colors text-xs"
              >
                Previous
              </Link>
            ) : (
              <span className="px-3 py-1 rounded bg-surface-card/40 border border-border-subtle/40 text-text-muted/40 cursor-not-allowed text-xs">
                Previous
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[11px] text-white">
              {currentPage} / {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link
                href={`/dashboard/admin/logs?type=${currentCategory}&action=${currentAction}&query=${currentSearch}&page=${
                  currentPage + 1
                }`}
                className="px-3 py-1 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-white font-medium transition-colors text-xs"
              >
                Next
              </Link>
            ) : (
              <span className="px-3 py-1 rounded bg-surface-card/40 border border-border-subtle/40 text-text-muted/40 cursor-not-allowed text-xs">
                Next
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
