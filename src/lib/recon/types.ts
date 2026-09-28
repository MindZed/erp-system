// src/lib/recon/types.ts

export type QuestionType = 
  | "SINGLE_CHOICE" 
  | "MULTI_CHOICE" 
  | "PERCENTAGE_SPLIT" 
  | "TEXT" 
  | "TEXTAREA" 
  | "NUMBER";

export interface SurveyOption {
  id: string;
  label: string;
  painScore: number; // 0 (good/digitized) to 10 (high pain/manual)
}

export interface SurveyQuestion {
  id: string;
  order: number;
  label: string;
  type: QuestionType;
  options: SurveyOption[];
  splitLabels?: [string, string]; // e.g. ["Swiggy / Zomato", "Direct / Phone"]
  placeholder?: string;
  isRequired?: boolean;
  isInternal?: boolean; // For surveyor-only qualification sections
  isExpress?: boolean;  // Included in 90-second rapid audit
}

export interface SurveySection {
  id: string;
  order: number;
  title: string;
  subtitle?: string;
  icon?: string;
  questions: SurveyQuestion[];
}

export interface ParsedSurveyTemplate {
  title: string;
  subtitle?: string;
  clusterBadge?: string;
  sections: SurveySection[];
}

export interface ReconCalculation {
  techReadinessScore: number; // 0-100 (Higher = more digitized)
  revenueLeakScore: number;   // 0-100 (Higher = more cash bleeding)
  overallOpportunity: number; // 0-100 (Composite score)
  isHotOpportunity: boolean;  // >= 70
  estimatedMonthlyLeak: number; // In ₹ INR
  breakdown: {
    aggregatorBleed: number;
    waitlistLoss: number;
    tableTurnoverLag: number;
    partyNoShowLoss: number;
    reconciliationTheftRisk: number;
  };
  primaryHook: string;
  recommendedServices: string[];
}

export interface FieldReconSubmissionPayload {
  templateId?: string;
  businessName: string;
  businessArea?: string;
  cluster: string;
  address?: string;
  managerName?: string;
  contactPhone?: string;
  contactWhatsapp?: string;
  contactEmail?: string;
  industry: string;
  latitude?: number;
  longitude?: number;
  storefrontPhoto?: string;
  rawMarkdown?: string;
  auditMode: "EXPRESS" | "DEEP";
  answers: Record<string, any>; // questionId -> answer
  managerWishlist?: string;
  surveyorNotes?: string;
  followUpDate?: string;
}
