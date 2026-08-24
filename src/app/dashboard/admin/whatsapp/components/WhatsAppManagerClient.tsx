"use client";

import { useEffect, useState } from "react";

export default function WhatsAppManagerClient() {
  const [status, setStatus] = useState<{ connected: boolean; phoneNumber: string | null; qrCode: string | null } | null>(null);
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
    
    // Poll fast (3s) if disconnected or showing QR, slow (30s) if connected to keep Heroku logs clean
    const intervalTime = status?.connected ? 30000 : 3000;
    
    const interval = setInterval(fetchStatus, intervalTime);
    return () => clearInterval(interval);
  }, [status?.connected]);

  const handleAction = async (action: string) => {
    setLoading(true);
    await fetch("/api/whatsapp/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action })
    });
    await fetchStatus();
  };

  return (
    <div className="bg-[#131313]/80 backdrop-blur-xl rounded-[2rem] border border-white/5 shadow-2xl p-6 md:p-10 flex flex-col items-center">
      <h2 className="text-xl font-black uppercase tracking-widest text-white/70 mb-8 w-full border-b border-white/10 pb-4">
        Connection Status
      </h2>

      {loading && !status ? (
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-64 h-64 bg-white/5 rounded-2xl mb-4"></div>
          <div className="h-4 bg-white/5 w-32 rounded"></div>
        </div>
      ) : (
        <div className="flex flex-col items-center w-full">
          {status?.connected ? (
            <div className="flex flex-col items-center text-center">
              <div className="w-32 h-32 rounded-full border-4 border-emerald-500/30 flex items-center justify-center bg-emerald-500/10 mb-6 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                <svg className="w-12 h-12 text-emerald-400" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] px-3 py-1.5 rounded-full border text-emerald-400 border-emerald-500/30 bg-emerald-500/10 mb-4">
                Connected
              </span>
              <p className="text-white/60 font-mono text-lg">{status.phoneNumber}</p>
            </div>
          ) : status?.qrCode ? (
            <div className="flex flex-col items-center">
              <div className="bg-white p-4 rounded-3xl mb-6 shadow-2xl">
                <img src={status.qrCode} alt="WhatsApp QR Code" className="w-64 h-64 object-contain" />
              </div>
              <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-2 text-center max-w-[250px]">
                Open WhatsApp &gt; Linked Devices &gt; Link a Device
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-32 h-32 rounded-full border-4 border-red-500/30 flex items-center justify-center bg-red-500/10 mb-6 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
                <span className="text-4xl font-black text-red-500">!</span>
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] px-3 py-1.5 rounded-full border text-red-400 border-red-500/30 bg-red-500/10 mb-4">
                Disconnected
              </span>
              <p className="text-white/40 text-xs mb-4">Service is offline.</p>
              <button 
                onClick={() => handleAction("start")}
                className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors shadow-lg shadow-red-500/30"
              >
                Start Service
              </button>
            </div>
          )}

          <div className="mt-12 flex gap-4 w-full border-t border-white/5 pt-8">
            <button
              onClick={() => handleAction("restart")}
              disabled={loading}
              className="flex-1 bg-white/5 hover:bg-white/10 text-white/70 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-white/10 disabled:opacity-50"
            >
              Restart
            </button>
            <button
              onClick={() => handleAction("logout")}
              disabled={loading || !status?.qrCode && !status?.connected}
              className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-colors border border-red-500/30 disabled:opacity-50"
            >
              Logout / Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
