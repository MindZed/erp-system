// src/lib/recon/scoring-engine.ts

import { ReconCalculation, ParsedSurveyTemplate } from "./types";

/**
 * Calculates operational risk score, revenue leakage in ₹ INR, and suggested MindZed modules
 */
export function calculateReconScores(
  answers: Record<string, any>,
  template?: ParsedSurveyTemplate
): ReconCalculation {
  let deductions = 0;
  let painSum = 0;
  let totalEvaluated = 0;

  // Breakdown metrics
  let aggregatorBleed = 0;
  let waitlistLoss = 0;
  let tableTurnoverLag = 0;
  let partyNoShowLoss = 0;
  let reconciliationTheftRisk = 0;

  const recommendedSet = new Set<string>();
  let primaryHook = "DIRECT_ORDERING_PORTAL";

  // Scan answers
  for (const [key, value] of Object.entries(answers)) {
    if (!value) continue;

    // Handle string option values
    const textVal = String(value).toLowerCase();

    // 1. POS / RMS system
    if (textVal.includes("thermal") || textVal.includes("manual")) {
      deductions += 25;
      painSum += 10;
      totalEvaluated++;
      recommendedSet.add("Full Cloud POS & Kitchen Engine");
    } else if (textVal.includes("offline") || textVal.includes("local")) {
      deductions += 15;
      painSum += 7;
      totalEvaluated++;
      recommendedSet.add("Cloud RMS with Live Multi-Device Sync");
    }

    // 2. KOT Flow
    if (textVal.includes("handwritten") || textVal.includes("paper")) {
      deductions += 20;
      painSum += 9;
      totalEvaluated++;
      tableTurnoverLag += 14000;
      recommendedSet.add("Smart QR Table Ordering & Kitchen Display (KDS)");
      primaryHook = "QR Table Ordering & KDS";
    }

    // 3. Multi-tablet clutter
    if (textVal.includes("2–3") || textVal.includes("2-3") || textVal.includes("separate")) {
      deductions += 12;
      painSum += 7;
      totalEvaluated++;
      recommendedSet.add("Unified Aggregator Hub (1 Screen for Swiggy/Zomato/Dine-in)");
    }

    // 4. Day-end reconciliation & voids
    if (textVal.includes("30–60 mins") || textVal.includes("30-60 mins") || textVal.includes("over 1 hour")) {
      deductions += 15;
      painSum += 8;
      totalEvaluated++;
      reconciliationTheftRisk += 12000;
      recommendedSet.add("Automated UPI/Card Day-End Reconciliation");
    }
    if (textVal.includes("trust-based") || textVal.includes("only at end of day")) {
      deductions += 15;
      painSum += 8;
      totalEvaluated++;
      reconciliationTheftRisk += 8000;
      recommendedSet.add("Real-time Anti-Theft Void & Discount Alerts");
    }

    // 5. Waitlist turnaways (Top high-impact money leaker)
    if (textVal.includes("15+ groups")) {
      deductions += 20;
      painSum += 10;
      totalEvaluated++;
      waitlistLoss += 96000; // 15 groups * ₹1,200 avg * 8 peak nights / mo
      recommendedSet.add("Smart Waitlist & SMS/WhatsApp Queue Pager");
      primaryHook = "Smart Waitlist & WhatsApp Queue Pager";
    } else if (textVal.includes("5–15 groups") || textVal.includes("5-15 groups")) {
      deductions += 15;
      painSum += 8;
      totalEvaluated++;
      waitlistLoss += 57600; // 6 groups * ₹1,200 * 8 nights
      recommendedSet.add("Smart Waitlist & SMS/WhatsApp Queue Pager");
    }

    // 6. Direct zero-commission ordering
    if (textVal.includes("relying only on 3rd parties") || textVal.includes("lose 25-30%")) {
      deductions += 20;
      painSum += 9;
      totalEvaluated++;
      recommendedSet.add("Direct Dine & Takeaway Web Engine (0% Commission)");
      primaryHook = "Direct Web Ordering (Zero Commission)";
    }

    // 7. Customer contact capture
    if (textVal.includes("not capturing")) {
      deductions += 20;
      painSum += 9;
      totalEvaluated++;
      recommendedSet.add("Automated WhatsApp e-Bill & Diner CRM");
    }

    // 8. Google Reviews
    if (textVal.includes("no active") || textVal.includes("verbally")) {
      deductions += 10;
      painSum += 6;
      totalEvaluated++;
      recommendedSet.add("Automated 5-Star Google Review Booster");
    }

    // 9. Party deposits & no-shows
    if (textVal.includes("no advance") || textVal.includes("verbal hold")) {
      deductions += 15;
      painSum += 8;
      totalEvaluated++;
      partyNoShowLoss += 18000;
      recommendedSet.add("Party & Lounge Reservation Engine with UPI Deposit");
    }

    // 10. TV Digital Signage
    if (textVal.includes("pendrive") || textVal.includes("hdmi") || textVal.includes("don't utilize")) {
      deductions += 10;
      painSum += 5;
      totalEvaluated++;
      recommendedSet.add("Cloud TV Digital Signage & Combo Scheduler");
    }
  }

  // Handle Percentage Split (Delivery Swiggy vs Direct)
  const deliverySplit = answers["deliverySplit"] || answers["q-8"];
  if (typeof deliverySplit === "number" || typeof deliverySplit === "string") {
    const swiggyPct = Number(deliverySplit) || 70;
    // Default estimated monthly delivery GMV for mid-size Kolkata café = ₹2,00,000
    aggregatorBleed = Math.round(200000 * (swiggyPct / 100) * 0.28);
  } else {
    // Default estimate if not filled
    aggregatorBleed = 39200; // 70% of 2L at 28%
  }

  // Calculate Tech Readiness Score (0 to 100, higher is better)
  const techReadinessScore = Math.max(12, Math.min(100, 100 - deductions));

  // Calculate Revenue Leak Score (0 to 100, higher means more money bleeding)
  const avgPain = totalEvaluated > 0 ? (painSum / totalEvaluated) * 10 : 65;
  const revenueLeakScore = Math.max(20, Math.min(100, Math.round(avgPain)));

  // Calculate Total Estimated Monthly Leak in ₹ INR
  const estimatedMonthlyLeak = aggregatorBleed + waitlistLoss + tableTurnoverLag + partyNoShowLoss + reconciliationTheftRisk;

  // Composite Opportunity Score
  const overallOpportunity = Math.round((100 - techReadinessScore) * 0.4 + revenueLeakScore * 0.6);
  const isHotOpportunity = overallOpportunity >= 68 || estimatedMonthlyLeak >= 60000;

  // Ensure at least 2 recommendations
  if (recommendedSet.size === 0) {
    recommendedSet.add("Direct Dine & Takeaway Web Engine (0% Commission)");
    recommendedSet.add("Automated WhatsApp e-Bill & Diner CRM");
  }

  return {
    techReadinessScore,
    revenueLeakScore,
    overallOpportunity,
    isHotOpportunity,
    estimatedMonthlyLeak,
    breakdown: {
      aggregatorBleed,
      waitlistLoss,
      tableTurnoverLag,
      partyNoShowLoss,
      reconciliationTheftRisk,
    },
    primaryHook,
    recommendedServices: Array.from(recommendedSet),
  };
}
