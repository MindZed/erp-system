import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import { getCategories } from "@/actions/leads/category.actions";
import LeadDashboardClient from "./components/LeadDashboardClient";

export default async function LeadsPage() {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    redirect("/unauthorized");
  }

  const categories = await getCategories();

  return <LeadDashboardClient categories={categories} />;
}
