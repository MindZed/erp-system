// src/app/login/page.tsx

'use client';

import { useState } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AuthForm from '@/app/components/AuthForm';
import { RiShieldKeyholeLine, RiInformationLine } from '@/app/components/Svgs/svgs';

export default function LoginPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const target = e.target as typeof e.target & {
      email: { value: string };
      password: { value: string };
    };
    const email = target.email.value;
    const password = target.password.value;

    const result = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (result?.error) {
      setError('Authentication failed. Invalid clearance level.');
    } else if (result?.ok) {
      router.push('/dashboard');
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zBlack text-primaryRed">
      <div className="flex min-h-screen items-center justify-center bg-zBlack text-primaryRed">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-primaryRed"></div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] animate-pulse">Initializing System...</p>
        </div>
      </div>
    );
  }

  if (session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zBlack p-4">
        <div className="w-full max-w-sm rounded-[2rem] border border-white/10 bg-zGrey-1 p-8 text-center shadow-2xl">
      <div className="flex min-h-screen items-center justify-center bg-zBlack p-4">
        <div className="w-full max-w-sm rounded-[2rem] border border-white/10 bg-zGrey-1 p-8 text-center shadow-2xl">
          <div className="mb-6 flex justify-center text-primaryRed">
            <RiShieldKeyholeLine className="text-5xl" />
          </div>
          <h1 className="mb-2 text-xl font-black uppercase tracking-tight text-white">Active Session Detected</h1>
          <p className="mb-8 text-xs font-medium text-zGrey-3">Logged in as: {session.user?.email}</p>

          <div className="flex flex-col gap-3">
            <Link href="/dashboard" className="rounded-xl bg-white py-4 text-[10px] font-black uppercase tracking-widest text-zBlack transition-all hover:bg-gray-200">
            <Link href="/dashboard" className="rounded-xl bg-white py-4 text-[10px] font-black uppercase tracking-widest text-zBlack transition-all hover:bg-gray-200">
              Return to Command Center
            </Link>
            <button onClick={() => signOut()} className="text-[10px] font-black uppercase tracking-widest text-primaryRed opacity-70 hover:opacity-100">
              Terminate Session
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-zBlack px-4 overflow-hidden">
      {/* Dynamic Background Blurs - Now identical to Register page */}
      <div className="absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-primaryRed/5 blur-[120px]"></div>
    <div className="relative flex min-h-screen items-center justify-center bg-zBlack px-4 overflow-hidden">
      {/* Dynamic Background Blurs - Now identical to Register page */}
      <div className="absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-primaryRed/5 blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] h-[40%] w-[40%] rounded-full bg-blue-500/5 blur-[120px]"></div>

      <div className="z-10 w-full max-w-md">
        <div className="mb-10 text-center">
          <h2 className="text-4xl font-black tracking-wide text-white">
            Mind<span className="text-primaryRed">Zed</span>
          </h2>
          <div className="mt-2 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.4em] text-zGrey-3 italic">
            <span className="h-[1px] w-8 bg-white/10"></span>
            ERP Access Portal
            <span className="h-[1px] w-8 bg-white/10"></span>
          </div>
        </div>

        {/* Form Container - Consistent glassmorphism */}
        <div className="rounded-[2.5rem] border border-white/10 bg-white/[0.02] p-8 backdrop-blur-xl shadow-2xl">
        {/* Form Container - Consistent glassmorphism */}
        <div className="rounded-[2.5rem] border border-white/10 bg-white/[0.02] p-8 backdrop-blur-xl shadow-2xl">
          <AuthForm onSubmit={handleLogin} />

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-primaryRed/20 bg-primaryRed/10 p-3 text-[10px] font-bold uppercase text-primaryRed italic">
              <RiInformationLine width={18} height={18} />
              <RiInformationLine width={18} height={18} />
              {error}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between px-2">
            <button
              type="button"
              className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-zGrey-3 transition-colors hover:text-white"
              className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-zGrey-3 transition-colors hover:text-white"
            >
              Forgot Password?
            </button>
            {/*<Link href="/register" className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-zGrey-3 transition-colors hover:text-white">
            {/*<Link href="/register" className="cursor-pointer text-[10px] font-black uppercase tracking-widest text-zGrey-3 transition-colors hover:text-white">
              Request Access
            </Link>*/}
          </div>
        </div>

        <p className="mt-10 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-zGrey-3 opacity-50">
        <p className="mt-10 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-zGrey-3 opacity-50">
          Secured Tactical Environment &copy; 2026 MindZed Systems
        </p>
      </div>
    </div>
  );
}