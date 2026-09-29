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

export interface ReconClusterItem {
  id: string;
  name: string;
  description?: string | null;
  city?: string | null;
  isActive: boolean;
}

export interface ReconCalculation {
  techReadinessScore: number; // 0-100 (Digital Adoption Score)
  revenueLeakScore: number;   // 0-100 (Pain / Friction index)
  overallOpportunity: number; // Composite priority score
  isHotOpportunity: boolean;  // High urgency for transformation
  estimatedMonthlyLeak: number; // Legacy compat (defaults to 0)
  flaggedBottlenecks: string[];
  recommendedServices: string[];
  primaryHook: string;
  breakdown?: Record<string, any>;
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

export interface ReconFrictionPillar {
  title: string;
  severity: "CRITICAL" | "HIGH" | "ELEVATED";
  impact: string;
  diagnosis: string;
}

export interface ReconExposureMatrix {
  marginLeakage: string;
  customerDataLoss: string;
  turnaroundDelay: string;
  reputationRisk: string;
}

export interface ReconAiDiagnostic {
  executiveDiagnosis: string;
  frictionPillars: ReconFrictionPillar[];
  exposureMatrix: ReconExposureMatrix;
  strategicTakeaway: string;
  generatedByModel?: string;
}
