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
    }
  });

  if (!user) notFound();

  // Split name for branded coloring
  const nameParts = (user.name || "System User").split(" ");
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  return (
    <div className="p-8 bg-zBlack min-h-screen text-white flex flex-col items-center">
      {/* --- BRANDED HEADER --- */}
      <div className="w-full max-w-2xl mb-12 flex justify-between items-end border-b border-zGrey-2/30 pb-8">
        <div className="flex flex-col border-l-4 border-primaryRed pl-6">
          <h1 className="inline-flex gap-3 text-5xl font-black uppercase tracking-wide leading-none">
            Modify <span className="text-primaryRed">Access</span>
          </h1>
          <p className="text-white text-[12px] font-black uppercase tracking-[0.4em] mt-4 opacity-80">
            Current Subject: {firstName} {lastName}
          </p>
        </div>

        <Link
          href="/dashboard/admin/users"
          className="flex items-center gap-2 text-zGrey-3 hover:text-primaryRed transition-all text-[10px] font-black uppercase tracking-widest group pb-1"
        >
          <MaterialSymbolsArrowBackRounded className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
          Back to List
        </Link>
      </div>
      
      <EditUserForm initialUser={user} />
    </div>
  );
}