// src/app/dashboard/admin/users/[userId]/edit/page.tsx

import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect, notFound } from 'next/navigation';
import { UserRole } from '@prisma/client';
import Link from 'next/link';
import EditUserForm from '../../components/EditUserForm'; 
import { MaterialSymbolsArrowBackRounded } from "@/app/components/Svgs/svgs";

export default async function EditUserPage(props: any) {
  const params = await props.params;
  const userId = params.userId;

  const session = await auth();
  if (session?.user?.role !== UserRole.ADMIN) {
    redirect('/dashboard'); 
  }

  const user = await prisma.user.findUnique({
    where: { id: userId }, 
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      department: true,
      designation: true,
    }
  });

  if (!user) notFound();

  // Split name for branded coloring
  const nameParts = (user.name || "System User").split(" ");
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  return (
    <div className="p-4 md:p-8 bg-transparent min-h-screen text-white flex flex-col items-center selection:bg-red-500/30">
      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-2xl mb-12 flex justify-between items-end border-b border-white/10 pb-8">
        <div className="flex flex-col border-l-4 border-red-500 pl-6 drop-shadow-[0_0_15px_rgba(239,68,68,0.3)]">
          <h1 className="inline-flex gap-3 text-5xl font-black uppercase tracking-tight leading-none text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70">
            Modify <span className="text-red-500 bg-none text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-rose-500">Access</span>
          </h1>
          <p className="text-white/40 text-[12px] font-black uppercase tracking-[0.4em] mt-4">
            Current Subject: <span className="text-white">{firstName} {lastName}</span>
          </p>
        </div>

        <Link
          href="/dashboard/admin/users"
          className="flex items-center gap-2 text-white/40 hover:text-white transition-all text-[10px] font-black uppercase tracking-widest group pb-1"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to List
        </Link>
      </div>
      
      <EditUserForm initialUser={user} />
    </div>
  );
}