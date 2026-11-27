// src/app/dashboard/layout.tsx

import { auth } from '@/auth';
import { redirect } from 'next/navigation'; 
import Header from '../components/Header';   
import { UserRole } from '@prisma/client';
import prisma from '@/lib/prisma';
import DashboardContentWrapper from './components/DashboardContentWrapper';
import { getCachedValue } from '@/lib/perf-cache';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Server-side Protection & Cached Live Session Status Check
  const session = await auth();
  if (!session || !session.user?.id) {
    redirect('/login'); 
  }

  const userId = session.user.id;
  const dbUser = await getCachedValue(
    `user:sec:${userId}`,
    20_000,
    () =>
      prisma.user.findUnique({
        where: { id: userId },
        select: { isActive: true, mustChangePassword: true, role: true, name: true, email: true },
      })
  );

  if (!dbUser || !dbUser.isActive) {
    redirect('/login?error=deactivated');
  }
  
  const userName = dbUser.name || dbUser.email || session.user.name || session.user.email || ''; 
  const userRole = dbUser.role as UserRole;
  const mustChangePassword = dbUser.mustChangePassword;

  // 2. Dashboard Structure
  return (
    <div className="flex min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      <div className="flex flex-col flex-1">
        <Header userName={userName} userRole={userRole} userId={session.user.id} />
        
        <main className="flex-1 overflow-y-auto">
          <DashboardContentWrapper mustChangePassword={mustChangePassword} userRole={userRole}>
            {children}
          </DashboardContentWrapper>
        </main>
      </div>
    </div>
  );
}
