// src/app/dashboard/admin/users/[userId]/edit/page.tsx

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import Link from "next/link";
import EditUserForm from "../../components/EditUserForm";

export default async function EditUserPage(props: any) {
  const params = await props.params;
  const userId = params.userId;

  const session = await auth();
  if (session?.user?.role !== UserRole.ADMIN) {
    redirect("/dashboard");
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
    },
  });

  if (!user) notFound();

  return (
    <div className="w-full px-6 py-8 min-h-[calc(100vh-56px)] flex flex-col items-center">
      {/* Header */}
      <div className="w-full max-w-xl mb-8 flex justify-between items-end border-b border-border-subtle pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Edit Staff Member
          </h1>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-xs text-text-secondary mt-1">
            Editing profile and authorizations for <span className="text-white font-medium">{user.name}</span>
          </p>
        </div>

        <Link
          href="/dashboard/admin/users"
          className="text-xs text-text-secondary hover:text-white transition-colors"
        >
          ← Back to Staff Directory
        </Link>
      </div>

      <EditUserForm initialUser={user} />
    </div>
  );
}
