// src/lib/recon/scoring-engine.ts

import { ReconCalculation, ParsedSurveyTemplate } from "./types";

/**
 * Pure diagnostic analysis engine:
 * Evaluates operational readiness, flags bottlenecks, and recommends targeted MindZed solutions.
 * (No arbitrary or confusing revenue bleed numbers)
 */
export function calculateReconScores(
  answers: Record<string, any>,
  template?: ParsedSurveyTemplate
): ReconCalculation {
  let readinessPoints = 70; // Baseline readiness
  const flaggedBottlenecksSet = new Set<string>();
  const recommendedSet = new Set<string>();
  let primaryHook = "Direct Web & WhatsApp Ordering";

  // Scan answers
  for (const [key, value] of Object.entries(answers)) {
    if (!value) continue;

    const textVal = String(value).toLowerCase();

    // 1. POS / RMS system (only trigger for POS/billing, not generic 'manual' in other answers)
    if (
      textVal.includes("thermal") ||
      (textVal.includes("manual") &&
        (textVal.includes("machine") ||
          textVal.includes("billing") ||
          textVal.includes("rms") ||
          key.toLowerCase().includes("pos") ||
          key.includes("1")))
    ) {
      readinessPoints -= 25;
      flaggedBottlenecksSet.add("Manual / Thermal Billing (No cloud RMS sync)");
      recommendedSet.add("Cloud POS & Billing Engine");
      primaryHook = "Cloud POS & Automated Billing";
    } else if (textVal.includes("offline") || textVal.includes("local")) {
      readinessPoints -= 15;
      flaggedBottlenecksSet.add("Offline Legacy Billing Software");
      recommendedSet.add("Cloud RMS with Multi-Terminal Sync");
    } else if (textVal.includes("petpooja") || textVal.includes("posist")) {
      readinessPoints += 10;
    }

    // 2. Order Transmission (KOT)
    if (textVal.includes("handwritten") || (textVal.includes("paper") && textVal.includes("kot"))) {
      readinessPoints -= 20;
      flaggedBottlenecksSet.add("Handwritten Paper KOT Kitchen Transmission Lag");
      recommendedSet.add("Captain Handheld Tab & Kitchen Display System (KDS)");
      primaryHook = "Digital KDS & Waiter Tabs";
    } else if (textVal.includes("walks to central cashier")) {
      readinessPoints -= 10;
      flaggedBottlenecksSet.add("Waiter walks to cashier for KOT punching");
      recommendedSet.add("Waiter Mobile Ordering Tab");
    } else if (textVal.includes("handheld tab")) {
      readinessPoints += 15;
    }

    // 3. Weekend Rush Bottleneck
    if (textVal.includes("kitchen order dispatch")) {
      flaggedBottlenecksSet.add("Kitchen Order Dispatch Lag during Peak Rushes");
      recommendedSet.add("Smart Kitchen Display System (KDS) & Order Timer");
    } else if (textVal.includes("bill splitting")) {
      flaggedBottlenecksSet.add("Bill Splitting & Delayed Payment Settlement");
      recommendedSet.add("QR Pay at Table & Multi-Mode Bill Splitter");
    } else if (textVal.includes("seating & table turnover")) {
      flaggedBottlenecksSet.add("Seating & Table Turnover Delay");
      recommendedSet.add("Table Floor Management & Waitlist Queue Tracker");
    }

    // 4. Swiggy/Zomato Dependency & Commission
    if (textVal.includes("above 50%")) {
      flaggedBottlenecksSet.add("Heavy Aggregator Dependency (>50% on Swiggy/Zomato)");
      recommendedSet.add("Direct Dine & Takeaway Web Engine (0% Commission)");
      primaryHook = "Zero-Commission Direct Ordering";
    }
    if (textVal.includes("high commission") || textVal.includes("25–30%") || textVal.includes("25-30%")) {
      flaggedBottlenecksSet.add("Aggregator Commission Drain (25–30%+ cut)");
      recommendedSet.add("Zero-Commission WhatsApp & Web Ordering Portal");
      primaryHook = "0% Commission Direct Ordering";
    }
    if (textVal.includes("zero access to customer data")) {
      flaggedBottlenecksSet.add("Zero Diner Phone Numbers / Data Access on 3rd-party apps");
      recommendedSet.add("Automated Diner Contact Capture & WhatsApp CRM");
    }

    // 5. Customer Data & Retention
    if (textVal.includes("don't collect") || textVal.includes("not collect")) {
      readinessPoints -= 15;
      flaggedBottlenecksSet.add("No Customer Contact Data Captured");
      recommendedSet.add("Automated WhatsApp e-Bill with 1-Tap CRM Registration");
    } else if (textVal.includes("paper slips") || textVal.includes("booklet")) {
      readinessPoints -= 8;
      flaggedBottlenecksSet.add("Manual Paper Feedback Booklet (Unusable digital CRM)");
      recommendedSet.add("Digital Feedback & WhatsApp Loyalty Engine");
    }

    if (textVal.includes("never") && key.includes("offer")) {
      flaggedBottlenecksSet.add("No Automated Re-engagement or Birthday Marketing");
      recommendedSet.add("Automated WhatsApp Loyalty & Birthday Broadcasts");
    }

    // 6. Google Reviews
    if (textVal.includes("no active") || textVal.includes("verbally")) {
      flaggedBottlenecksSet.add("No Active Review Booster (Missing out on 5-Star SEO)");
      recommendedSet.add("Smart NFC/QR Table Review Booster");
    }

    // 7. Waitlist Turnaways
    if (textVal.includes("15+ groups")) {
      readinessPoints -= 15;
      flaggedBottlenecksSet.add("Severe Walk-in Abandonment (15+ groups lost/night)");
      recommendedSet.add("Smart Waitlist & WhatsApp Live Queue Pager");
      primaryHook = "Smart Queue Pager & Waitlist Engine";
    } else if (textVal.includes("5–15 groups") || textVal.includes("5-15 groups")) {
      readinessPoints -= 10;
      flaggedBottlenecksSet.add("Unmanaged Waiting Queue (5–15 groups lost/night)");
      recommendedSet.add("Smart Waitlist & SMS/WhatsApp Queue Pager");
    }

    // 8. Event Entry & Cover Passes
    if (textVal.includes("manual cash/upi") || textVal.includes("manual cash")) {
      flaggedBottlenecksSet.add("Manual Cash/UPI Gate Collection at Events");
      recommendedSet.add("Digital Event Pass & Door QR Scanner");
    } else if (textVal.includes("third-party ticketing") || textVal.includes("losing 8–10%")) {
      flaggedBottlenecksSet.add("Third-party ticketing platforms taking 8–10% per ticket");
      recommendedSet.add("Self-Hosted Event Pass & Cover Charge Module");
    }

    // 9. Day-end reconciliation
    if (textVal.includes("30–60 mins") || textVal.includes("30-60 mins")) {
      readinessPoints -= 12;
      flaggedBottlenecksSet.add("Nightly Reconciliation Mismatches (30–60 mins lost)");
      recommendedSet.add("Automated UPI, Card & Cash Day-End Reconciliation");
    } else if (textVal.includes("untracked") || textVal.includes("trust-based")) {
      readinessPoints -= 20;
      flaggedBottlenecksSet.add("Untracked Day-End Financial Reconciliation");
      recommendedSet.add("Real-time Cash Drawer & Anti-Theft Audit Tracker");
    }

    // 10. TV Displays
    if (textVal.includes("pen drive") || textVal.includes("usb")) {
      flaggedBottlenecksSet.add("Manual USB Pen Drives for TV Promotions");
      recommendedSet.add("Cloud TV Digital Signage & Dynamic Menu Scheduler");
    }

    // 11. Multi-device Counter Clutter
    if (textVal.includes("2–3 separate") || textVal.includes("2-3 separate")) {
      flaggedBottlenecksSet.add("Counter Clutter: 2–3 separate tablets beeping");
      recommendedSet.add("Unified Aggregator Hub (1 Screen for All Orders)");
    } else if (textVal.includes("4+ separate") || textVal.includes("utter chaos")) {
      readinessPoints -= 15;
      flaggedBottlenecksSet.add("Counter Chaos: 4+ hardware devices for orders");
      recommendedSet.add("Unified Aggregator Hub (1 Screen for All Orders)");
    }
  }

  const flaggedBottlenecks = Array.from(flaggedBottlenecksSet);

  // Bound score between 15 and 95
  const techReadinessScore = Math.max(15, Math.min(95, readinessPoints));
  const isHotOpportunity = flaggedBottlenecks.length >= 3 || techReadinessScore <= 55;
  const overallOpportunity = Math.min(100, Math.round((100 - techReadinessScore) * 0.7 + flaggedBottlenecks.length * 6));

  // Ensure default recommendations if none flagged
  if (recommendedSet.size === 0) {
    recommendedSet.add("Direct Dine & Takeaway Web Engine (0% Commission)");
    recommendedSet.add("Automated WhatsApp e-Bill & Diner CRM");
  }

  return {
    techReadinessScore,
    revenueLeakScore: 100 - techReadinessScore,
    overallOpportunity,
    isHotOpportunity,
    estimatedMonthlyLeak: 0, // No arbitrary bleed
    flaggedBottlenecks,
    recommendedServices: Array.from(recommendedSet),
    primaryHook,
    breakdown: {},
  };
}

