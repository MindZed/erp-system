// src/app/dashboard/admin/security/page.tsx

import { getSecurityTrails } from "@/actions/admin/audit.actions";
import Link from "next/link";
import SecuritySearchFilter from "./components/SecuritySearchFilter";
import SyncButton from "./components/SyncButton";
import ClearLogsButton from "../logs/components/ClearLogsButton";

export default async function SecurityTrailsPage(props: any) {
  const searchParams = await props.searchParams;
  const currentType = searchParams?.type || "ALL";
  const currentAction = searchParams?.action || "ALL";
  const currentSearch = searchParams?.query || "";

  const logs = await getSecurityTrails(currentType, currentAction, currentSearch);

  const tabs = [
    { label: "Full Perimeter", value: "ALL" },
    { label: "Auth Logs", value: "AUTH_" },
    { label: "Breach Alerts", value: "SECURITY_" },
    { label: "Credentials", value: "PASSWORD_" },
  ];

  const getSecurityStyle = (action: string) => {
    const act = action.toUpperCase();
    if (act.includes("SECURITY") || act.includes("FAILURE")) 
      return "bg-red-900/30 text-red-500 border-red-900/50";
    if (act.includes("PASSWORD")) 
      return "bg-orange-900/30 text-orange-400 border-orange-900/50";
    return "bg-blue-900/30 text-blue-400 border-blue-900/50";
  };

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-tight">Security Center</h1>
          <p className="text-gray-300 text-md mt-1">Surveillance & Authentication Lifecycle</p>
        </div>
        <div className="flex gap-3 pt-2">
          <SyncButton />
          {/* ✅ UPDATED: Passing logType="SECURITY" */}
          <ClearLogsButton logType="SECURITY" />
        </div>
      </div>

      <div className="flex gap-1 mb-6 border-b border-zGrey-2 pb-px">
        {tabs.map((tab) => (
          <Link
            key={tab.value}
            href={`/dashboard/admin/security?type=${tab.value}&action=${currentAction}&query=${currentSearch}`}
            className={`px-6 py-3 text-[10px] font-black uppercase tracking-widest transition-all border-b-2 ${
              currentType === tab.value ? "border-primaryRed text-white bg-zGrey-1" : "border-transparent text-gray-500 hover:text-gray-300"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <SecuritySearchFilter currentAction={currentAction} currentSearch={currentSearch} />

      <div className="bg-zGrey-1 rounded-2xl border border-zGrey-2 overflow-hidden shadow-2xl mt-6">
        <table className="min-w-full divide-y divide-zGrey-2">
          <thead className="bg-zGrey-2 text-[12px] uppercase font-black tracking-widest text-gray-500">
            <tr>
              <th className="px-6 py-5 text-left">Time / Date</th>
              <th className="px-6 py-5 text-left">Initiator</th>
              <th className="px-6 py-5 text-left">Event</th>
              <th className="px-6 py-5 text-left">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zGrey-2/50">
            {logs.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-20 text-center text-gray-600 italic">No security incidents found.</td></tr>
            ) : (
              logs.map((log: any) => (
                <tr key={log.id} className="hover:bg-zGrey-2/20 transition-all group">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-300 font-mono">{new Date(log.timestamp).toLocaleDateString("en-GB")}</div>
                    <div className="text-[12px] text-gray-500 uppercase font-black">{new Date(log.timestamp).toLocaleTimeString("en-GB")}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-md group-hover:text-primaryRed transition-colors uppercase">{log.user?.name || "SYSTEM"}</div>
                    <div className="text-[11px] text-gray-300 uppercase font-black opacity-80">{log.userRole}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-[12px] font-black border tracking-wider rounded-md uppercase ${getSecurityStyle(log.action)}`}>
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400 max-w-md truncate">{log.details}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}