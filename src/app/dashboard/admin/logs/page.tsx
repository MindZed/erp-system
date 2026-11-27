// src/app/dashboard/admin/logs/page.tsx

import { getAuditLogs, getAuditLogsCount } from "@/actions/admin/audit.actions";
import Link from "next/link";
import AuditSearchFilter from "./components/AuditSearchFilter";
import ClearLogsButton from "./components/ClearLogsButton";

export default async function GlobalAuditPage(props: any) {
  const searchParams = await props.searchParams;
  const currentCategory = searchParams?.type || "ALL";
  const currentAction = searchParams?.action || "ALL";
  const currentSearch = searchParams?.query || "";
  const currentPage = Math.max(1, parseInt(searchParams?.page || "1", 10) || 1);
  const pageSize = 50;

  const [logs, totalCount] = await Promise.all([
    getAuditLogs(currentCategory, currentAction, currentSearch, currentPage, pageSize),
    getAuditLogsCount(currentCategory, currentAction, currentSearch),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const tabs = [
    { label: "All Activity", value: "ALL" },
    { label: "Projects", value: "PROJECT_" },
    { label: "Clients", value: "CLIENT_" },
    { label: "Users", value: "USER_" },
  ];

  const getActionStyle = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("DELETE")) return "bg-red-900/30 text-red-500 border-red-900/50";
    if (act.includes("RESTORE") || act.includes("CREATE")) return "bg-green-900/30 text-green-500 border-green-900/50";
    if (act.includes("ARCHIVE") || act.includes("UPDATE")) return "bg-orange-900/30 text-orange-400 border-orange-900/50";
    return "bg-zGrey-2 text-blue-400 border-zGrey-3";
  };

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white selection:bg-red-500/30">
      {/* HEADER SECTION */}
      <div className="mb-12 flex justify-between items-end border-b border-white/10 pb-8">
        <div className="flex flex-col border-l-4 border-red-500 pl-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
          <h1 className="inline-flex gap-4 text-5xl font-black uppercase tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
            System <span className="text-red-500 bg-none text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-500">Audit Trail</span>
          </h1>
          <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.4em] mt-4">
            Monitor all administrative and lifecycle actions
          </p>
        </div>

        {/* ✅ CLEAR LOGS BUTTON (Top Right) - FIXED PROP */}
        <div className="pt-2">
          <ClearLogsButton logType="AUDIT" />
        </div>
      </div>

      {/* CATEGORY TABS */}
      <div className="flex gap-1 mb-6 border-b border-white/10 pb-px">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/dashboard/admin/logs?type=${tab.value}&action=${currentAction}&query=${currentSearch}`}
            className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${currentCategory === tab.value
              ? "border-red-500 text-white bg-white/5 drop-shadow-[0_0_10px_rgba(239,68,68,0.3)]"
              : "border-transparent text-white/40 hover:text-white/70 hover:bg-white/5"
              }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* SEARCH & ACTION FILTER BAR */}
      <AuditSearchFilter
        currentAction={currentAction}
        currentSearch={currentSearch}
        currentCategory={currentCategory}
      />

      {/* LOGS TABLE */}
      <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2.5rem] border border-white/5 overflow-hidden shadow-2xl mt-6 transition-all hover:border-white/10">
        <table className="min-w-full divide-y divide-white/5">
          {/* ✅ Table Head added for clarity */}
          <thead className="bg-black/40 text-[10px] uppercase font-black tracking-[0.2em] text-white/40">
            <tr>
              <th className="px-8 py-6 text-left">Time / Date</th>
              <th className="px-8 py-6 text-left">Initiator</th>
              <th className="px-8 py-6 text-left">Action Taken</th>
              <th className="px-8 py-6 text-left">Details & Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-8 py-24 text-center text-white/20 italic font-black uppercase tracking-widest text-[10px]">
                  No records match your filters.
                </td>
              </tr>
            ) : (
              logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-white/5 transition-all group">
                  <td className="px-8 py-6 whitespace-nowrap">
                    <div className="text-sm text-white font-medium">
                      {new Date(log.timestamp).toLocaleDateString("en-GB")}
                    </div>
                    <div className="text-[12px] text-white/40 uppercase font-black mt-1">
                      {new Date(log.timestamp).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap">
                    <div
                      className="text-md text-white group-hover:text-red-500 transition-colors drop-shadow-[0_0_10px_rgba(255,255,255,0.2)] group-hover:drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]"
                    >
                      {log.user?.name || "Unknown"}
                    </div>

                    <div className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-black mt-1">
                      {log.userRole}
                    </div>
                  </td>
                  <td className="px-8 py-6 whitespace-nowrap">
                    <span
                      className={`px-3 py-1.5 text-[10px] font-black border rounded-lg uppercase tracking-[0.2em] ${getActionStyle(
                        log.action
                      )}`}
                    >
                      {log.action.replace(/_/g, " ")}
                    </span>

                  </td>
                  <td
                    className="px-8 py-6 text-sm text-white/60 leading-relaxed italic max-w-md truncate"
                    title={log.details}
                  >
                    {log.details}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 px-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/40">
            Page {currentPage} of {totalPages} ({totalCount} Total Entries)
          </p>
          <div className="flex items-center gap-3">
            {currentPage > 1 && (
              <Link
                href={`/dashboard/admin/logs?type=${currentCategory}&action=${currentAction}&query=${currentSearch}&page=${currentPage - 1}`}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white"
              >
                Previous
              </Link>
            )}
            {currentPage < totalPages && (
              <Link
                href={`/dashboard/admin/logs?type=${currentCategory}&action=${currentAction}&query=${currentSearch}&page=${currentPage + 1}`}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}