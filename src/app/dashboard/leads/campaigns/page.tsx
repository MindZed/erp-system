import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getCampaigns } from "@/actions/leads/campaign.actions";
import CampaignsClient from "./components/CampaignsClient";

export default async function CampaignsPage() {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;

  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    redirect("/unauthorized");
  }

  const [campaigns, categories] = await Promise.all([
    getCampaigns(),
    prisma.leadCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return <CampaignsClient campaigns={campaigns} categories={categories} />;
}
