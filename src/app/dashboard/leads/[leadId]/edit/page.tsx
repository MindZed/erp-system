import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getLeadById } from "@/actions/leads/lead.actions";
import prisma from "@/lib/prisma";
import EditLeadClient from "./EditLeadClient";

export default async function EditLeadPage({ params }: { params: Promise<{ leadId: string }> }) {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    redirect("/unauthorized");
  }

  const { leadId } = await params;
  const lead = await getLeadById(leadId);

  if (!lead) {
    redirect("/dashboard/leads");
  }

  const categories = await prisma.leadCategory.findMany({
    orderBy: { name: "asc" }
  });

  return <EditLeadClient lead={lead} categories={categories} />;
}
