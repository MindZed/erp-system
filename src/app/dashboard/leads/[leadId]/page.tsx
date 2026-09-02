import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getLeadById } from "@/actions/leads/lead.actions";
import LeadDetailClient from "./components/LeadDetailClient";

export default async function LeadDetailPage({ params }: { params: Promise<{ leadId: string }> }) {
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

  return <LeadDetailClient lead={lead} userRole={user.role} />;
}
