// src/app/dashboard/recon/[reconId]/page.tsx

import { notFound } from "next/navigation";
import { getFieldReconById, generateWhatsAppScorecard, getReconWhatsAppStatus } from "@/actions/recon/recon.actions";
import ReconScoreCard from "../components/ReconScoreCard";

export const metadata = {
  title: "Audit Scorecard • Field Recon | MindZed ERP",
};

interface ReconScoreCardPageProps {
  params: Promise<{ reconId: string }>;
}

export default async function ReconScoreCardPage({ params }: ReconScoreCardPageProps) {
  const { reconId } = await params;
  const [recon, waStatus] = await Promise.all([
    getFieldReconById(reconId),
    getReconWhatsAppStatus().catch(() => ({ connected: false, phoneNumber: null })),
  ]);

  if (!recon) {
    notFound();
  }

  let whatsappData: any = null;
  try {
    whatsappData = await generateWhatsAppScorecard(recon.id);
  } catch (err) {
    console.warn("Could not generate WhatsApp scorecard:", err);
  }

  return (
    <div className="min-h-screen bg-zBlack text-white py-6">
      <ReconScoreCard recon={recon} whatsappData={whatsappData} waStatus={waStatus} />
    </div>
  );
}
