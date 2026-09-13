// src/app/dashboard/layout.tsx

import { auth } from '@/auth';
import { redirect } from 'next/navigation'; 
import Header from '../components/Header';   
import { UserRole } from '@prisma/client';
import DashboardContentWrapper from './components/DashboardContentWrapper';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 1. Server-side Protection (The Bouncer)
  const session = await auth();
  if (!session || !session.user) {
    redirect('/login'); 
  }
  
  // FIX: Provide a guaranteed string fallback ('')
  const userName = session.user.name || session.user.email || ''; 
  const userRole = (session.user as any).role as UserRole;

  // 2. Dashboard Structure
  return (
    <div className="flex min-h-screen text-white bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#1a1a1a] via-[#0a0a0a] to-black">
      
      {/* 4. Main Content Area */}
      <div className="flex flex-col flex-1">
        
        {/* The Header (userName is now guaranteed string) */}
        <Header userName={userName} userRole={userRole} userId={session.user.id} />
        
        {/* The main page content goes here */}
        <main className="flex-1 overflow-y-auto">
          <DashboardContentWrapper>
            {children}
          </DashboardContentWrapper>
        </main>
      </div>
    </div>
  );
}