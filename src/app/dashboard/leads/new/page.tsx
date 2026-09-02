import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import NewLeadClient from "./NewLeadClient";

export default async function NewLeadPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string }>;
}) {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    redirect("/unauthorized");
  }

  const { categoryId } = await searchParams;

  const categories = await prisma.leadCategory.findMany({
    orderBy: { name: "asc" }
  });

  return (
    <NewLeadClient 
      categories={categories} 
      defaultCategoryId={categoryId} 
    />
  );
}
