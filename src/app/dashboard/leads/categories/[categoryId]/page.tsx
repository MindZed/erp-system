import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import CategoryLeadsClient from "./components/CategoryLeadsClient";

export default async function CategoryLeadsPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    redirect("/unauthorized");
  }

  const { categoryId } = await params;

  const category = await prisma.leadCategory.findUnique({
    where: { id: categoryId }
  });

  if (!category) {
    redirect("/dashboard/leads");
  }

  const leads = await prisma.lead.findMany({
    where: { categoryId: categoryId },
    orderBy: { createdAt: "desc" },
    include: {
      assignedTo: { select: { name: true } }
    }
  });

  return <CategoryLeadsClient category={category} leads={leads} />;
}
