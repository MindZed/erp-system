// src/app/unauthorized/page.tsx

import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-[#000000] flex items-center justify-center p-4">
      {/* Tactical Glassmorphism Container */}
      <div className="max-w-md w-full bg-[#111]/80 backdrop-blur-md border border-white/10 rounded-[2rem] p-8 text-center shadow-2xl">
        
        {/* Warning Icon/Header */}
        <div className="mb-6">
          <div className="inline-block p-4 rounded-full bg-[#ed1c24]/10 border border-[#ed1c24]/20 mb-4">
            <svg 
              className="w-12 h-12 text-[#ed1c24]" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 14c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-white uppercase tracking-widest">
            Access Denied
          </h1>
          <p className="text-[12px] text-[#ffffff] uppercase tracking-widest mt-2">
            Security Clearance Level Insufficient
          </p>
        </div>

        <div className="space-y-4">
          <p className="text-[#ffffff] text-sm leading-relaxed">
            YOU ARE ATTEMPTING TO ACCESS A RESTRICTED AREA OF THE MINDZED ERP SYSTEM.
          </p>
          <p>
            THIS INCIDENT HAS BEEN LOGGED.
          </p>
          
          <div className="pt-6">
            <Link 
              href="/dashboard"
              className="inline-block w-full py-4 bg-[#ed1c24] text-white font-black uppercase tracking-widest text-xs rounded-xl hover:bg-[#c1171d] transition-colors shadow-lg shadow-[#ed1c24]/20"
            >
              Return to Base (Dashboard)
            </Link>
          </div>
        </div>

        {/* System ID Tag */}
        <div className="mt-8 pt-6 border-t border-white/5">
          <span className="text-[8px] text-[#ffffff] uppercase tracking-[0.3em]">
            MindZed Tactical // Security_Protocol_v4.0
          </span>
        </div>
      </div>
    </div>
  );
}