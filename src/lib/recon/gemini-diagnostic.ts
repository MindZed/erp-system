// src/lib/recon/gemini-diagnostic.ts

import { ReconAiDiagnostic } from "./types";

interface BusinessContext {
  businessName: string;
  cluster?: string | null;
  businessArea?: string | null;
  industry?: string;
  managerName?: string | null;
  managerWishlist?: string | null;
  answers: Record<string, any>;
  calculation?: any;
}

/**
 * Generates an executive, psychological operational diagnostic using Gemini Flash.
 * Cascade order: gemini-3.8-flash -> gemini-3.7-flash -> gemini-3.6-flash -> gemini-3.5-flash -> gemini-flash-latest -> deterministic fallback.
 * Strictly adheres to rule: NO software product names, NO sales pitches, 100% problem and leak exposure.
 */
export async function generateReconGeminiDiagnostic(
  context: BusinessContext
): Promise<ReconAiDiagnostic> {
  const apiKey =
    process.env.GEMINI_API_KEY ||
    "AQ.Ab8RN6Lr1ymXHXI4uxu_uFh8QncBx73hXZG_E4qjVeD5aaDJwQ";

  const prompt = `You are a Senior Operational and Financial Benchmark Auditor at MindZed Technologies.
Analyze this food & beverage / retail establishment's ground audit survey data:

OUTLET NAME: ${context.businessName}
INDUSTRY: ${context.industry || "Hospitality & Dining"}
LOCATION / CLUSTER: ${context.cluster || "Kolkata Hub"} ${context.businessArea ? `(${context.businessArea})` : ""}
DECISION MAKER / MANAGER: ${context.managerName || "Management Team"}
MANAGER'S DIRECT EXPRESSION / WISHLIST: ${context.managerWishlist || "None documented"}

RECORDED SURVEY RESPONSES:
${JSON.stringify(context.answers, null, 2)}

TASK:
Produce an incisive, clinical, and psychologically impactful operational diagnostic report.
CRITICAL MANDATES:
1. STRICTLY NO PRODUCT PITCHES OR SOFTWARE RECOMMENDATIONS. DO NOT name any software products or tools (STRICTLY NO 'MindZed POS', NO 'CRM', NO 'Cloud Software', NO vendor brand names).
2. EXPOSE THEIR PROBLEMS BRUTALLY, CLINICALLY & AUTHENTICALLY:
   - Margin Bleed (e.g. paying 25-30% aggregator commission on heavy delivery volume without owning customer contact data)
   - 100% Walk-in Customer Attrition (no customer data collected, zero automated re-engagement, complete reliance on random footfall)
   - Table Turnover Choke Point (handwritten paper KOTs, kitchen communication delay, manual bill splitting capping peak-hour seating)
   - Vulnerable Reputation (passive verbal review requests leaving public rating exposed to unaddressed negative diner sentiment)
3. The tone must feel like a genuine, high-level business audit that makes the business owner realize: "We have serious, fixable operational leaks that are costing us daily money and customer retention."
4. Return ONLY valid JSON matching this exact schema:
{
  "executiveDiagnosis": "A sharp 2-3 sentence clinical diagnosis highlighting their primary operational failure points and margin leaks based on their exact setup.",
  "frictionPillars": [
    {
      "title": "Title of the operational problem (e.g., 'Severe Margin Bleed & Aggregator Dependency')",
      "severity": "CRITICAL" | "HIGH" | "ELEVATED",
      "impact": "Quantified business consequence (e.g., '75% of sales subjected to 25-30%+ margin erosion with zero direct retention')",
      "diagnosis": "2-3 sentences explaining exactly why their current manual or fragmented workflow creates this vulnerability."
    }
  ],
  "exposureMatrix": {
    "marginLeakage": "Short summary of commission or profit leakage",
    "customerDataLoss": "Short summary of customer attrition rate",
    "turnaroundDelay": "Short summary of floor-to-kitchen latency",
    "reputationRisk": "Short summary of public review vulnerability"
  },
  "strategicTakeaway": "A concise closing statement emphasizing the strategic necessity of a workflow intervention to plug these profit leaks, without naming any software."
}`;

  const models = [
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-flash-latest",
  ];

  if (apiKey) {
    for (const model of models) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.3,
              },
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsed = JSON.parse(text) as ReconAiDiagnostic;
            parsed.generatedByModel = model;
            return parsed;
          }
        } else {
          const errData = await response.json().catch(() => ({}));
          console.warn(`[Gemini-Diagnostic] Model ${model} failed (${response.status}):`, errData?.error?.message);
        }
      } catch (err: any) {
        console.warn(`[Gemini-Diagnostic] Fetch error with ${model}:`, err.message);
      }
    }
  }

  // High-fidelity deterministic fallback if API is unavailable
  return generateDeterministicDiagnostic(context);
}

/**
 * Deterministic fallback engine modeled on the same clinical psychological audit principles
 */
function generateDeterministicDiagnostic(context: BusinessContext): ReconAiDiagnostic {
  const answers = context.answers || {};
  const ansStr = JSON.stringify(answers).toLowerCase();

  const isHeavyDelivery = ansStr.includes("above 50%") || ansStr.includes("75") || ansStr.includes("50");
  const isHighCommission = ansStr.includes("25–30%") || ansStr.includes("high commission") || ansStr.includes("25-30%");
  const hasNoData = ansStr.includes("don't collect") || ansStr.includes("not collect") || ansStr.includes("never");
  const hasPaperKot = ansStr.includes("handwritten") || ansStr.includes("paper kot");
  const hasRushDelay = ansStr.includes("seating") || ansStr.includes("table turnover") || ansStr.includes("kitchen order");

  const frictionPillars: ReconAiDiagnostic["frictionPillars"] = [];

  if (isHeavyDelivery || isHighCommission) {
    frictionPillars.push({
      title: "Severe Margin Bleed & Aggregator Dependency",
      severity: "CRITICAL",
      impact: "Up to 25-30%+ margin surrendered on third-party orders with zero customer retention.",
      diagnosis:
        "Relying heavily on delivery aggregators without a direct digital ordering channel forces the outlet to subsidize third-party platforms. Every order pays a steep commission while the aggregator retains total ownership of the diner relationship.",
    });
  }

  if (hasNoData) {
    frictionPillars.push({
      title: "Complete Customer Lifecycle Leakage",
      severity: "CRITICAL",
      impact: "100% walk-in diner attrition with zero direct re-engagement capability.",
      diagnosis:
        "Failing to capture diner contact details during checkout transforms every transaction into a dead end. Without automated re-engagement or milestone invitations, the outlet remains dependent on unpredictable random footfall.",
    });
  }

  if (hasPaperKot || hasRushDelay) {
    frictionPillars.push({
      title: "Analogue Floor Latency & Table Turnover Choke Point",
      severity: "HIGH",
      impact: "Estimated 12-16 minutes lost per table cycle during peak revenue windows.",
      diagnosis:
        "Handwritten paper KOTs and manual payment splitting create an operational drag between floor staff and kitchen. This bottleneck caps maximum weekend seating capacity when throughput velocity is most profitable.",
    });
  }

  frictionPillars.push({
    title: "Vulnerable & Passive Reputation Profile",
    severity: "ELEVATED",
    impact: "Unprotected public search rankings dependent on informal, verbal staff requests.",
    diagnosis:
      "Relying on verbal requests for online reviews results in low review volume and leaves public profiles exposed. Unhappy diners leave in silence and vent publicly, while satisfied guests walk out without leaving high-value 5-star ratings.",
  });

  return {
    executiveDiagnosis: `${context.businessName} operates with strong culinary fundamentals but experiences structural margin erosion through high aggregator dependency, manual floor latency, and zero direct diner retention. This setup forces the business to continuously re-acquire customers at peak cost.`,
    frictionPillars,
    exposureMatrix: {
      marginLeakage: isHighCommission ? "Severe (25-30%+ commission on delivery volume)" : "Moderate (15-20% margin slippage)",
      customerDataLoss: "100% customer attrition with zero digital asset creation",
      turnaroundDelay: "12-16 minutes latent friction per table cycle",
      reputationRisk: "Unprotected public review buffer against negative sentiment",
    },
    strategicTakeaway: `To halt ongoing profit erosion and relieve management burnout, ${context.businessName} requires a structured workflow intervention to eliminate manual floor bottlenecks, reclaim third-party commission bleed, and establish direct diner relationship ownership.`,
    generatedByModel: "mindzed-diagnostic-engine",
  };
}
