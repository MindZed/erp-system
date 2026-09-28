// src/app/dashboard/recon/new/page.tsx

import { getReconTemplates } from "@/actions/recon/recon.actions";
import { parseSurveyMarkdown } from "@/lib/recon/markdown-parser";
import { DEFAULT_CAFE_AUDIT_MARKDOWN } from "@/lib/recon/default-templates";
import ReconSurveyForm from "../components/ReconSurveyForm";

export const metadata = {
  title: "New Ground Audit • Field Recon | MindZed ERP",
  description: "Mobile-first 2-minute in-field operational survey form.",
};

export default async function NewReconPage() {
  const templates = await getReconTemplates();

  // Active default template (Cafe)
  const defaultTemplate = templates[0];
  const parsedTemplate = defaultTemplate?.parsedJson
    ? JSON.parse(defaultTemplate.parsedJson)
    : parseSurveyMarkdown(DEFAULT_CAFE_AUDIT_MARKDOWN);

  return (
    <div className="min-h-screen bg-zBlack text-white">
      <ReconSurveyForm
        initialTemplate={parsedTemplate}
        templateId={defaultTemplate?.id}
        allTemplates={templates}
      />
    </div>
  );
}
