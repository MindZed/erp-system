// src/app/dashboard/admin/logs/components/ClearLogsButton.tsx
"use client";

import { useState } from "react";
import { exportAuditLogsCsv } from "@/actions/admin/audit.actions";
import toast from "react-hot-toast";

interface ExportLogsButtonProps {
  logType?: "AUDIT" | "SECURITY";
}

/**
 * Compliance Audit Log Exporter (Replaces destructive wipe in production ERP).
 */
export default function ClearLogsButton({ logType = "AUDIT" }: ExportLogsButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await exportAuditLogsCsv(logType);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      a.download = `mindzed-${logType.toLowerCase()}-logs-${dateStr}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Audit trail exported to CSV.");
    } catch {
      toast.error("Failed to export audit logs.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all disabled:opacity-50"
    >
      {exporting ? "Exporting..." : `Export ${logType === "SECURITY" ? "Security" : "Audit"} CSV`}
    </button>
  );
}
