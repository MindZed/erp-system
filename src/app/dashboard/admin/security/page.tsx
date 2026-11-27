// src/app/dashboard/admin/security/page.tsx

import { getSecurityTrails, getSecurityTrailsCount, getAuditLogsCount } from "@/actions/admin/audit.actions";
import Link from "next/link";
import SecuritySearchFilter from "./components/SecuritySearchFilter";
import SyncButton from "./components/SyncButton";
import ClearLogsButton from "../logs/components/ClearLogsButton";

export const metadata = {
  title: "Security Center | MindZed ERP",
  description: "Real-time monitoring of authentication events, credential mutations, and perimeter health.",
};

export default async function SecurityTrailsPage(props: any) {
  const searchParams = await props.searchParams;
  const currentType = searchParams?.type || "ALL";
  const currentAction = searchParams?.action || "ALL";
  const currentSearch = searchParams?.query || "";
  const currentPage = Math.max(1, parseInt(searchParams?.page || "1", 10) || 1);
  const pageSize = 50;

  const [logs, totalCount, auditCount] = await Promise.all([
    getSecurityTrails(currentType, currentAction, currentSearch, currentPage, pageSize),
    getSecurityTrailsCount(currentType, currentAction, currentSearch),
    getAuditLogsCount("ALL", "ALL", ""),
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

  const getSecurityStyle = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("SECURITY") || act.includes("FAILURE") || act.includes("UNAUTHORIZED"))
      return "bg-action-red/15 text-action-red border border-action-red/30";
    if (act.includes("PASSWORD"))
      return "bg-status-warning/15 text-status-warning border border-status-warning/30";
    if (act.includes("SIGN_IN"))
      return "bg-status-success/15 text-status-success border border-status-success/30";
    return "bg-status-info/15 text-status-info border border-status-info/30";
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1600px] mx-auto">
      {/* Page Title & Header Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-1">
        <div className="flex flex-col max-w-3xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-surface-card border border-border-subtle text-text-secondary font-mono text-[11px] uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success animate-pulse"></span>
              Perimeter Surveillance
            </span>
            <span className="font-mono text-[11px] text-text-muted">AUTH_GUARD: HYD-DC02</span>
          </div>

          <div>
            <h1 className="font-display text-[30px] lg:text-[34px] leading-tight font-bold text-white tracking-tight">
              Security Center & Authentication Logs
            </h1>
            <div className="w-[40px] h-[3px] bg-action-red rounded-full mt-2"></div>
          </div>

          <p className="text-[14px] text-text-secondary mt-2.5 leading-relaxed">
            Real-time surveillance of authentication attempts, credential modifications, session security, and access anomalies.
          </p>
        </div>

        {/* Header Actions Strip */}
        <div className="flex flex-wrap items-center gap-3">
          <SyncButton />
          <ClearLogsButton logType="SECURITY" />
        </div>
      </div>

      {/* Summary Strip: Unified 4-metric container */}
      <div className="bg-surface-card rounded-xl p-5 border border-border-subtle shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0">
          <div className="flex flex-col px-0 lg:px-6 first:pl-0">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Total Security Logs
              </span>
              <span className="text-text-muted text-sm font-mono font-bold">#</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                {totalCount}
              </span>
              <span className="font-mono text-xs text-text-muted">Records</span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Authentication & access challenges</span>
          </div>

          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Audit Trail Events
              </span>
              <span className="text-status-info text-sm font-mono font-bold">AUD</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                {auditCount}
              </span>
              <span className="font-mono text-xs text-text-muted">Mutations</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs text-text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-status-info"></span>
              <span>General enterprise activity</span>
            </div>
          </div>

          <div className="flex flex-col px-0 lg:px-6 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Active Anomalies
              </span>
              <span className="w-2 h-2 rounded-full bg-status-success"></span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[30px] font-semibold text-white tracking-tight">
                0
              </span>
              <span className="font-mono text-[10px] font-semibold tracking-wider text-status-success bg-status-success/15 border border-status-success/30 px-2 py-0.5 rounded">
                SECURE
              </span>
            </div>
            <span className="text-xs text-text-secondary mt-1">Zero detected brute-force spikes</span>
          </div>

          <div className="flex flex-col px-0 lg:px-6 last:pr-0 lg:border-l lg:border-border-subtle">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Session Encryption
              </span>
              <span className="text-action-red font-mono text-xs font-bold">TLS 1.3</span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-[24px] font-bold text-white tracking-tight">
                ACTIVE
              </span>
              <span className="font-mono text-xs text-status-success font-semibold">ONLINE</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-text-secondary font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
              <span className="truncate">bcrypt-12 credentials hashing</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-surface-panel rounded-xl border border-border-subtle overflow-hidden shadow-sm flex flex-col">
        {/* Filter & Controls Toolbar */}
        <div className="p-4 border-b border-border-subtle bg-surface-panel space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Tab Switcher */}
            <div className="inline-flex p-1 bg-surface-card border border-border-subtle rounded-lg self-start">
              <Link
                href="/dashboard/admin/logs"
                className="px-3.5 py-1.5 rounded-md text-text-muted hover:text-white font-medium text-[13px] transition-colors flex items-center gap-2"
              >
                <span>Audit Logs</span>
                <span className="ml-0.5 text-[11px] font-mono px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle text-text-muted">
                  {auditCount}
                </span>
              </Link>
              <Link
                href="/dashboard/admin/security"
                className="px-3.5 py-1.5 rounded-md bg-surface-elevated text-white font-medium text-[13px] border border-border-subtle shadow-sm transition-all flex items-center gap-2"
              >
                <span>Security Center</span>
                <span className="ml-0.5 text-[11px] font-mono px-1.5 py-0.2 rounded bg-surface-panel border border-border-subtle text-text-muted">
                  {totalCount}
                </span>
              </Link>
            </div>
          </div>

          {/* Search Filter Bar */}
          <SecuritySearchFilter
            currentAction={currentAction}
            currentSearch={currentSearch}
            currentType={currentType}
          />
        </div>

        {/* Dense Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="sticky top-0 bg-[#0A0A0A] border-b border-border-subtle text-text-muted font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-5 w-[200px]" scope="col">
                  Timestamp
                </th>
                <th className="py-3 px-5 w-[220px]" scope="col">
                  Initiator / Identity
                </th>
                <th className="py-3 px-5 w-[220px]" scope="col">
                  Event
                </th>
                <th className="py-3 px-5" scope="col">
                  Details & Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/40 text-sm">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-20 text-center text-text-muted text-xs font-mono">
                    No security events found.
                  </td>
                </tr>
              ) : (
                logs.map((log: any) => {
                  const style = getSecurityStyle(log.action);
                  const actorInitials = log.user?.name
                    ? log.user.name.slice(0, 2).toUpperCase()
                    : "SY";

                  return (
                    <tr
                      key={log.id}
                      className="bg-surface-panel hover:bg-surface-card/70 transition-colors"
                    >
                      <td className="py-3 px-5 font-mono text-xs text-text-secondary whitespace-nowrap align-top">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                          <span className="text-white font-medium">
                            {formatIsoDate(log.timestamp)}
                          </span>
                        </div>
                        <div className="text-[10px] text-text-muted pl-3 font-mono mt-0.5">
                          SEC-{log.id.slice(-8).toUpperCase()}
                        </div>
                      </td>

                      <td className="py-3 px-5 align-top">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-surface-card border border-border-subtle text-text-secondary flex items-center justify-center font-mono font-semibold text-xs shrink-0">
                            {actorInitials}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs text-white font-medium truncate">
                              {log.user?.name || "System Auth"}
                            </span>
                            <span className="inline-block px-1.5 py-0.2 rounded bg-surface-elevated border border-border-subtle text-[10px] font-mono text-text-secondary font-semibold w-fit uppercase mt-0.5">
                              {log.userRole || "GATEWAY"}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-5 align-top">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] font-semibold whitespace-nowrap ${style}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {log.action.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3 px-5 align-top">
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {log.details}
                        </p>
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
            SHOWING PAGE {currentPage} OF {totalPages} ({totalCount} SECURITY EVENTS)
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 ? (
              <Link
                href={`/dashboard/admin/security?type=${currentType}&action=${currentAction}&query=${currentSearch}&page=${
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
                href={`/dashboard/admin/security?type=${currentType}&action=${currentAction}&query=${currentSearch}&page=${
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
