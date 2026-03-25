// src/app/dashboard/admin/logs/page.tsx

import { getAuditLogs } from "@/actions/admin/audit.actions";
import Link from "next/link";
import AuditSearchFilter from "./components/AuditSearchFilter";
import ClearLogsButton from "./components/ClearLogsButton";

export default async function GlobalAuditPage(props: any) {
  const searchParams = await props.searchParams;
  const currentCategory = searchParams?.type || "ALL";
  const currentAction = searchParams?.action || "ALL";
  const currentSearch = searchParams?.query || "";

  const logs = await getAuditLogs(currentCategory, currentAction, currentSearch);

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
    <div className="p-8 bg-zBlack min-h-screen text-white">
      {/* HEADER SECTION */}
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1
            className="text-3xl font-bold uppercase text-white"
            style={{ wordSpacing: "0.4rem" }}
          >
            System Audit Trail
          </h1>
          <p className="text-gray-400 text-md mt-1">Monitor all administrative and lifecycle actions.</p>
        </div>

        {/* ✅ CLEAR LOGS BUTTON (Top Right) - FIXED PROP */}
        <div className="pt-2">
          <ClearLogsButton logType="AUDIT" />
        </div>
      </div>

      {/* CATEGORY TABS */}
      <div className="flex gap-1 mb-6 border-b border-zGrey-2 pb-px">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/dashboard/admin/logs?type=${tab.value}&action=${currentAction}&query=${currentSearch}`}
            className={`px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${currentCategory === tab.value
              ? "border-primaryRed text-white bg-zGrey-1"
              : "border-transparent text-gray-500 hover:text-gray-300"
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
      <div className="bg-zGrey-1 rounded-2xl border border-zGrey-2 overflow-hidden shadow-2xl mt-6">
        <table className="min-w-full divide-y divide-zGrey-2">
          {/* ✅ Table Head added for clarity */}
          <thead className="bg-zGrey-2 text-[12px] uppercase font-black tracking-widest text-gray-500">
            <tr>
              <th className="px-6 py-5 text-left font-bold">Time / Date</th>
              <th className="px-6 py-5 text-left font-bold">Initiator</th>
              <th className="px-6 py-5 text-left font-bold">Action Taken</th>
              <th className="px-6 py-5 text-left font-bold">Details & Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zGrey-2">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-20 text-center text-gray-600 italic">
                  No records match your filters.
                </td>
              </tr>
            ) : (
              logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-zGrey-2/20 transition-all group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-300 font-medium">
                      {new Date(log.timestamp).toLocaleDateString("en-GB")}
                    </div>
                    <div className="text-[12px] text-gray-500 uppercase font-bold mt-0.5">
                      {new Date(log.timestamp).toLocaleTimeString("en-GB", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div
                      className="text-md group-hover:text-primaryRed transition-colors"
                      style={{ wordSpacing: "0.2em" }}
                    >
                      {log.user?.name || "Unknown"}
                    </div>

                    <div className="text-[10px] text-gray-500 uppercase tracking-tighter font-black">
                      {log.userRole}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 text-[12px] font-black border rounded-md uppercase tracking-widest ${getActionStyle(
                        log.action
                      )}`}
                      style={{ wordSpacing: "0.4em" }}
                    >
                      {log.action.replace(/_/g, " ")}
                    </span>

                  </td>
                  <td
                    className="px-6 py-4 text-sm text-gray-400 leading-relaxed italic max-w-md truncate"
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
    </div>
  );
}