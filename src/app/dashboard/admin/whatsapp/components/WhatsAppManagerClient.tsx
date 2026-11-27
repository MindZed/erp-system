// src/app/dashboard/admin/whatsapp/components/WhatsAppManagerClient.tsx
"use client";

import { useEffect, useState } from "react";

export default function WhatsAppManagerClient() {
  const [status, setStatus] = useState<{
    connected: boolean;
    phoneNumber: string | null;
    qrCode: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await fetch("/api/whatsapp/status");
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (e) {
      console.error("Failed to fetch WA status", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const intervalTime = status?.connected ? 30000 : 3000;
    const interval = setInterval(fetchStatus, intervalTime);
    return () => clearInterval(interval);
  }, [status?.connected]);

  const handleAction = async (action: string) => {
    setLoading(true);
    await fetch("/api/whatsapp/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await fetchStatus();
  };

  return (
    <div className="bg-surface-panel rounded-xl border border-border-subtle p-6 flex flex-col items-center shadow-sm">
      <div className="w-full border-b border-border-subtle pb-4 mb-6 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-white font-display">
          Session Connection Status
        </h2>
        <span className="font-mono text-[11px] text-text-muted">POLL: 3S</span>
      </div>

      {loading && !status ? (
        <div className="animate-pulse flex flex-col items-center py-10">
          <div className="w-48 h-48 bg-surface-card rounded-xl mb-4"></div>
          <div className="h-4 bg-surface-card w-32 rounded"></div>
        </div>
      ) : (
        <div className="flex flex-col items-center w-full py-4">
          {status?.connected ? (
            <div className="flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-full border-2 border-status-success/40 flex items-center justify-center bg-status-success/10 mb-5">
                <span className="text-3xl text-status-success">✓</span>
              </div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider px-3 py-1 rounded-full border text-status-success border-status-success/30 bg-status-success/10 mb-3">
                ONLINE &amp; PAIRED
              </span>
              <p className="text-white font-mono text-base">{status.phoneNumber}</p>
            </div>
          ) : status?.qrCode ? (
            <div className="flex flex-col items-center">
              <div className="bg-white p-3 rounded-xl mb-5 shadow-lg">
                <img
                  src={status.qrCode}
                  alt="WhatsApp QR Code"
                  className="w-56 h-56 object-contain"
                />
              </div>
              <p className="text-text-secondary text-xs mb-2 text-center max-w-[260px]">
                Open WhatsApp &gt; Linked Devices &gt; Link a Device to scan
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-24 h-24 rounded-full border-2 border-action-red/40 flex items-center justify-center bg-action-red/10 mb-5">
                <span className="text-2xl font-bold text-action-red">!</span>
              </div>
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider px-3 py-1 rounded-full border text-action-red border-action-red/30 bg-action-red/10 mb-3">
                DISCONNECTED
              </span>
              <p className="text-text-muted text-xs mb-4">WhatsApp socket gateway is offline.</p>
              <button
                onClick={() => handleAction("start")}
                className="h-9 px-5 bg-action-red hover:bg-action-red-hover text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
              >
                Start Gateway Service
              </button>
            </div>
          )}

          <div className="mt-8 flex gap-3 w-full border-t border-border-subtle pt-6">
            <button
              onClick={() => handleAction("restart")}
              disabled={loading}
              className="flex-1 h-9 bg-surface-card hover:bg-surface-elevated text-text-secondary hover:text-white px-4 rounded-lg text-xs font-medium transition-colors border border-border-subtle disabled:opacity-50"
            >
              Restart Session
            </button>
            <button
              onClick={() => handleAction("logout")}
              disabled={loading || !status?.connected}
              className="flex-1 h-9 bg-surface-card hover:bg-action-red/20 text-text-secondary hover:text-action-red px-4 rounded-lg text-xs font-medium transition-colors border border-border-subtle disabled:opacity-50"
            >
              Unpair Device
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
