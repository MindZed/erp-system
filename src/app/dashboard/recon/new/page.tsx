// src/app/dashboard/recon/new/page.tsx

import { getReconTemplates, getReconClusters } from "@/actions/recon/recon.actions";
import { parseSurveyMarkdown } from "@/lib/recon/markdown-parser";
import { DEFAULT_CAFE_AUDIT_MARKDOWN } from "@/lib/recon/default-templates";
import ReconSurveyForm from "../components/ReconSurveyForm";

export const metadata = {
  title: "New Ground Audit • Field Recon | MindZed ERP",
  description: "Mobile-first 2-minute in-field operational survey form.",
};

interface NewReconPageProps {
  searchParams: Promise<{ templateId?: string }>;
}

export default async function NewReconPage({ searchParams }: NewReconPageProps) {
  const { templateId } = await searchParams;
  const [templates, clusters] = await Promise.all([
    getReconTemplates(),
    getReconClusters(),
  ]);

  // Find requested template or fallback to first
  const selectedTemplate = templates.find((t) => t.id === templateId) || templates[0];
  const parsedTemplate = selectedTemplate?.parsedJson
    ? JSON.parse(selectedTemplate.parsedJson)
    : parseSurveyMarkdown(selectedTemplate?.rawMarkdown || DEFAULT_CAFE_AUDIT_MARKDOWN);

  return (
    <div className="min-h-screen bg-zBlack text-white">
      <ReconSurveyForm
        initialTemplate={parsedTemplate}
        templateId={selectedTemplate?.id}
        allTemplates={templates}
        clusters={clusters}
      />
    </div>
  );
}

