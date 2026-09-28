# 🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE
## Product Architecture, Strategy & Implementation Plan

> **Codename:** `FieldRecon` (Ground Intelligence & Audit Suite)  
> **Target Clusters:** Park Street, Ripon St, Park Circus 7-Point Cluster & Greater Kolkata  
> **Target Industries:** Café / F&B (v1), Salons & Spas (v2), Gyms & Fitness (v2), Retail Boutiques (v3)

---

## 1. Executive Strategy: The "Consultative Trojan Horse"

### Why Direct Sales Pitches Fail
* **The Wall:** Sales reps walking in saying *"We sell POS / QR ordering / WhatsApp software"* face immediate rejection: *"Owner not here"*, *"We already use Petpooja"*, or *"Leave your brochure."*
* **The Resistance:** Cafe managers feel pressured, guarded, and defensive.

### The Breakthrough: The Benchmark Audit
* **The Approach:** Field agents introduce themselves as researchers conducting the **"MINDZED Hospitality Tech & Operational Benchmark Study (Park Street & Ripon St Cluster)"**.
* **The Psychology:** 
  1. **Low Friction:** Only asking for 2 minutes of multiple-choice opinions.
  2. **Ego & Authority:** Managers love sharing their operational headaches (Swiggy cuts, kitchen chaos, weekend no-shows).
  3. **Self-Diagnosis:** Answering questions about 30% commission cuts and paper KOT lags forces them to acknowledge their own operational bleeding.
  4. **Instant Quid-Pro-Quo:** The moment the survey ends, the rep sends an executive **Digital Audit Scorecard** to their WhatsApp with quantified ₹ savings.

---

## 2. Best-of-Both Synthesis (Opus + MindZed Blueprint)

We combine the best elements from both designs into a unified engine:

| Feature | Source | Purpose & Implementation |
| :--- | :--- | :--- |
| **Consultative GTM & Script** | MindZed | Door-to-door conversational flow that builds trust without sales resistance |
| **Instant WhatsApp Scorecard** | MindZed | Real-time calculation of ₹ monthly leakage sent to manager's WhatsApp in 10s |
| **Auto-Lead & Pipeline Linkage** | MindZed | Directly maps to `Lead`, `LeadCategory`, `LeadActivity`, and calendar follow-up |
| **Mobile Swipeable Cards (SEC 1-5)** | Opus | Framer Motion step-by-step swipe cards optimized for 1-hand mobile use |
| **Storefront Photo Capture** | Opus | Quick camera / UploadThing upload of cafe exterior & signage |
| **GPS Auto-Tagging** | Opus | Geolocation coordinates auto-saved for cluster mapping & heatmaps |
| **Multi-Industry Registry** | Both | Extensible schema for Cafés, Salons, Gyms, and Retail Boutiques |
| **Recon Hub & Manager Dashboard** | Opus | Desktop/tablet view for managers to review surveys, heatmaps, and rep stats |

---

## 3. System Architecture & Data Flow

```mermaid
graph TD
    A["Field Agent on Mobile<br/>(/dashboard/recon)"] -->|"Step-by-Step Swipe Cards"| B["Mobile Audit Form<br/>(SEC 1 → SEC 5)"]
    B -->|"GPS + Camera"| C["Storefront Photo + Geo-Coordinates"]
    B -->|"Real-Time Calculation HUD"| D["Loss-Aversion Scoring Engine"]
    
    D --> E["• Tech Readiness Score (0-100)<br/>• Revenue Leakage (₹/mo)<br/>• Opportunity Rating (🔥 Hot)<br/>• Recommended MindZed Module"]
    
    B -->|"Submit Audit"| F["Prisma: FieldRecon Record"]
    F -->|"Auto-Sync"| G["Prisma: Lead Created / Updated"]
    G -->|"Auto-Tagging"| H["#park-street, #petpooja, #swiggy-bleed"]
    G -->|"Schedule"| I["Follow-up Demo Task in ERP"]
    
    F -->|"1-Tap WhatsApp Trigger"| J["WhatsApp Gateway (wa-client.ts)"]
    J -->|"Instant Delivery"| K["Manager Receives Scorecard PDF/Link"]
```

---

## 4. Prisma Database Schema Design

A **Hybrid High-Performance Schema** that combines strong relational integrity (for users, leads, statuses, and clusters) with typed JSON payloads (for lightning-fast mobile rendering and zero-migration template additions):

```prisma
// ==========================================
// FIELD RECON & GROUND AUDIT MODULE
// ==========================================

enum ReconStatus {
  DRAFT              // In progress on agent mobile
  SUBMITTED          // Completed & scored
  CONTACTED          // WhatsApp audit sent
  DEMO_SCHEDULED     // Follow-up demo fixed
  PROPOSAL_SENT      // Formal MindZed quote shared
  WON                // Converted to client
  LOST               // Disqualified / not interested
}

enum ReconIndustry {
  CAFE_RESTAURANT
  SALON_SPA
  GYM_FITNESS
  RETAIL_BOUTIQUE
}

enum ReconAuditMode {
  EXPRESS            // 90-sec fast check (5-6 high-impact core questions)
  DEEP               // 3-min deep diagnostic (full operational audit)
}

model FieldRecon {
  id                  String         @id @default(cuid())
  
  // Audit Classification
  industry            ReconIndustry  @default(CAFE_RESTAURANT)
  auditMode           ReconAuditMode @default(DEEP)
  formId              String         @default("MZT-SURV-2026-CC1") // Form reference code
  cluster             String         // "Park Street & Ripon St", "Park Circus 7-Point", etc.
  
  // Business & Contact Details
  businessName        String
  businessArea        String?
  address             String?        @db.Text
  managerName         String?
  contactPhone        String?
  contactWhatsapp     String?
  timeSlot            String?        // "Peak Lunch", "Afternoon Lull", "Evening Rush"
  
  // Geolocation & Media
  latitude            Float?
  longitude           Float?
  storefrontPhoto     String?        // URL from uploadthing or local
  
  // Quantitative Intelligence & Scoring (Calculated)
  techReadinessScore  Int            @default(0) // 0-100 (Higher = more digitized)
  revenueLeakScore    Int            @default(0) // 0-100 (Higher = more money bleeding)
  overallOpportunity  Int            @default(0) // 0-100 (Composite score)
  isHotOpportunity    Boolean        @default(false) // Score >= 75
  estimatedMonthlyLeak Float         @default(0) // Projected INR/month lost to commissions/delays
  
  // Pitch & Recommendations
  primaryHook         String?        // "DIRECT_ORDERING_PORTAL", "QR_TABLE_KOT", "WAITLIST_ENGINE", etc.
  recommendedServices String[]       // ["Direct Ordering Web Engine", "Smart Queue & Seating Engine", "WhatsApp Billing"]
  
  // Survey Payload (Full structured Q&A response tree)
  surveyData          String         @db.Text // JSON: { responses: {...}, calculatedLeaks: {...} }
  
  // Operational Wishlist & Notes
  managerWishlist     String?        @db.Text // Manager's exact spoken words
  surveyorNotes       String?        @db.Text // Rep's internal qualification notes
  
  // Follow-Up & Workflow
  followUpDate        DateTime?      @db.Date
  followUpNotes       String?        @db.Text
  status              ReconStatus    @default(SUBMITTED)
  
  // CRM Linkage
  leadId              String?        @unique
  lead                Lead?          @relation("ReconLead", fields: [leadId], references: [id], onDelete: SetNull)
  
  // Field Agent Assignment
  conductedById       String
  conductedBy         User           @relation("ConductedRecons", fields: [conductedById], references: [id])
  
  // Manager Review
  reviewedById        String?
  reviewedBy          User?          @relation("ReviewedRecons", fields: [reviewedById], references: [id], onDelete: SetNull)
  reviewedAt          DateTime?
  
  createdAt           DateTime       @default(now())
  updatedAt           DateTime       @updatedAt
  
  @@index([conductedById])
  @@index([cluster])
  @@index([industry])
  @@index([status])
  @@index([isHotOpportunity])
  @@index([createdAt])
  @@map("FieldRecon")
}
```

### Updates to Existing Models in `prisma/schema.prisma`
1. **`User` Model:**
   ```prisma
   conductedRecons    FieldRecon[]  @relation("ConductedRecons")
   reviewedRecons     FieldRecon[]  @relation("ReviewedRecons")
   ```
2. **`Lead` Model:**
   ```prisma
   recon              FieldRecon?   @relation("ReconLead")
   ```

---

## 5. High-Impact Question Suite & Software Setup

These questions directly pinpoint cash leaks and set up specific MindZed software solutions:

| Operational Area | Diagnostic Question | What It Sets Up (MindZed Module) |
| :--- | :--- | :--- |
| **1. Waitlist & Turnover** | *"During peak weekend rushes (7–11 PM), roughly how many walk-in groups turn away due to queue congestion?"*<br>`[<5 groups]` `[5–15 groups]` `[15+ groups lost per night]` | **MindZed Smart Waitlist & SMS/WhatsApp Queue Pager** |
| **2. Event & Cover Passes** | *"For weekend DJ nights or live screening events, how do you collect cover charges and minimum-spend commitments?"*<br>`[Manual cash/UPI at door]` `[3rd-party ticketing apps losing 10%]` `[No cover taken]` | **MindZed Event Pass, Hookah Commitments & QR Door Scanner** |
| **3. Theft & Reconciliation** | *"At day-end closing, how long does the manager take to match card swipes & UPI transactions against POS bills?"*<br>`[<15 mins]` `[30–60 mins (frequent mismatches)]`<br>+ *"How do you track cancelled KOTs & complimentary discounts?"* | **MindZed Cloud RMS Audit Logs & Anti-Theft Void Alerts** |
| **4. Digital Signage & TV** | *"How do you switch promotional displays (Happy Hours, Combos) across your outlet's TVs?"*<br>`[Manual USB pendrives]` `[HDMI laptop cable]` `[Don't utilize TVs]` | **MindZed Cloud TV Signage CMS & Live Combo Scheduler** |
| **5. Multi-Channel Aggregators** | *"How many separate merchant tablets or phones does your cashier run for Swiggy, Zomato, and dine-in?"*<br>`[1 unified screen]` `[2–3 separate tablets beeping]` | **MindZed Unified Aggregator Hub (1 Screen for All)** |

### Dual Survey Modes on Mobile:
1. **⚡ Express Audit Mode (90 Seconds)**:
   - POS system & KOT transmission (Paper vs Tab)
   - Swiggy/Zomato delivery split %
   - **Walk-in groups lost to weekend waitlist** *(Top Money Leaker #1)*
   - **Day-end reconciliation time & void tracking** *(Top Money Leaker #2)*
   - Customer data capture & WhatsApp billing
   - Manager's #1 daily hassle
2. **🔬 Deep Diagnostic Mode (3 Minutes)**:
   - Full 12-question audit covering Event/Cover charges, TV signage pendrives, multi-tablet chaos, and party booking deposits.

---

## 6. Scoring & Loss-Aversion Calculation Engine

When the field agent checks options, pure TypeScript functions instantly compute the metric in real-time:

### A. Tech Readiness Score (0 to 100)
* Base: 100 points
* Deductions:
  - Thermal Machine / Manual POS: **-25**
  - Offline Local Software: **-15**
  - Handwritten KOT Slip: **-20**
  - Waiter walks to central cashier: **-10**
  - 2-3 separate aggregator tablets beeping: **-10**
  - 30-60 mins day-end reconciliation: **-15**
  - Voided bills checked only at day-end / trust-based: **-15**
  - No customer data capture: **-20**
  - Paper waitlist / verbal calling: **-15**
  - No active review system: **-15**
  - Verbal hold / No party deposit: **-15**
  - Manual USB pendrives for TV displays: **-10**

### B. Estimated Monthly Revenue Leakage (in ₹ INR)
1. **Aggregator Commission Bleed:**
   $$\text{Commission Leak} = (\text{Est. Monthly Delivery Volume}) \times (\text{Swiggy/Zomato \%}) \times 0.28$$
   *(Default benchmark volume: ₹2,00,000/mo = ~₹35,000–₹50,000/mo lost to 28% commissions).*
2. **Waitlist & Queue Abandonment Loss:**
   - 5–15 groups lost per weekend night $\times$ ₹1,200 avg ticket $\times$ 8 peak weekend nights = **~₹48,000 – ₹96,000 / month** in completely vanished walk-in revenue!
3. **Weekend Table Delay Leak:**
   - Paper KOT + Billing Delay: ~₹12,000/mo in lost table turnover during Friday–Sunday peak hours.
4. **Party & Lounge No-Show Loss:**
   - No advance deposit: ~₹15,000/mo in reserved lounge tables left empty.
5. **Reconciliation & Internal Shrinkage Risk:**
   - 30–60 mins nightly reconciliation mismatch + untracked voids: ~₹10,000/mo in admin overtime and unmonitored discount leakage.

### C. Opportunity Rating
$$\text{Opportunity} = (100 - \text{TechReadiness}) \times 0.4 + (\text{RevenueLeakScore}) \times 0.6$$
* **Score $\ge 75$**: Auto-flagged as **🔥 HOT LEAD** with priority alert to management.

---

## 7. Mobile UX & Feature Specification

### Screen Layout: `/dashboard/recon/new`
1. **Top HUD Banner (Persistent):**
   - Mode Toggle: `[ ⚡ Express 90s ] [ 🔬 Deep Audit ]`
   - Industry Selector: `[ ☕ Café & Restro ] [ ✂️ Salon ] [ 🏋️ Gym ] [ 🛍️ Retail ]`
   - Cluster Badge: `📍 Park Street & Ripon St`
   - Live Diagnostic Meter: `Tech Score: 38/100 | Est. Leak: ₹78,500/mo | 🔥 Hot`
2. **Swipeable Card Carousel (5 Cards):**
   - **Card 0: Business Info & Storefront Photo** (Name, Manager, WhatsApp, GPS capture, camera snap)
   - **Card 1: SEC 1 — Billing, Reconciliation & Multi-Orders** (POS system, day-end reconciliation time, multi-tablet clutter)
   - **Card 2: SEC 2 — Kitchen KOT, Speed & Waitlist** (KOT transmission, peak bottleneck, walk-in groups lost to waitlist)
   - **Card 3: SEC 3 — Delivery, Margins & TV Promos** (Swiggy % slider, zero-commission portal, TV display updates)
   - **Card 4: SEC 4 — Customer Data, Reviews & Party/Events** (WhatsApp bill, Google review drive, cover charge/no-show deposit)
   - **Card 5: Internal Qualification & Dispatch** (Primary hook, follow-up demo date, 1-tap WhatsApp send)
3. **Bottom Navigation Addition:**
   - In mobile view: Add **"Recon"** tab with quick "+ New Audit" floating action button.

---

## 8. Multi-Industry Roadmap (Extensibility)

| Industry | Primary Leaks Tracked | MindZed Hero Product |
| :--- | :--- | :--- |
| **☕ Café & Restaurant (v1)** | 30% Swiggy cut, waitlist turnaways, paper KOT, day-end reconciliation | Zero-Commission Ordering, Smart Waitlist & QR KDS Engine |
| **✂️ Salon, Spa & Aesthetic Clinic (v2)** | Dead chair hours, Fresha commission, no re-booking, stylist commissions | WhatsApp Stylist Booking & 30-Day Re-visit Engine |
| **🏋️ Gym & Fitness Center (v2)** | Membership churn, manual UPI tracking, fingerprint failure, trainer slots | WhatsApp Automated Renewals & Access Pass |
| **🛍️ Retail & Fashion Boutique (v3)** | Dead stock, lack of VIP loyalty, static Instagram DMs, barcode mismatches | WhatsApp Interactive Catalog & VIP Rewards Club |

---

## 9. Implementation Steps & File Breakdown

### Step 1: Database Migration
- Update `prisma/schema.prisma` with `FieldRecon`, `ReconStatus`, `ReconIndustry`, `ReconAuditMode`, and relations on `User` & `Lead`.
- Run `npx prisma db push` and `npx prisma generate`.

### Step 2: Core Scoring & Template Logic
- `src/lib/recon/types.ts`: TypeScript interfaces for survey sections, questions, and responses.
- `src/lib/recon/cafe-template.ts`: Exact questions, options, weights, and Express vs Deep tags.
- `src/lib/recon/scoring-engine.ts`: Pure calculation functions for Tech Readiness, Revenue Leakage (Delivery + Waitlist + Reconciliation), and Recommendations.

### Step 3: Server Actions
- `src/actions/recon/recon.actions.ts`:
  - `createFieldRecon(data)`: Saves audit, auto-creates/updates `Lead`, logs `recordAudit`.
  - `getFieldReconList(filters)`: List with cluster, industry, and hot lead filters.
  - `getFieldReconById(id)`: Full detail with computed scorecard.
  - `sendAuditWhatsApp(reconId)`: Dispatches the WhatsApp scorecard directly to the manager.

### Step 4: Mobile & Desktop UI Components
- `src/app/dashboard/recon/page.tsx`: Recon Dashboard (metrics, list of audits, cluster filters).
- `src/app/dashboard/recon/new/page.tsx`: Mobile-first swipeable audit form with Express/Deep mode toggle.
- `src/app/dashboard/recon/[reconId]/page.tsx`: Digital Scorecard & Manager Review view.
- `src/app/dashboard/recon/components/ReconSurveyForm.tsx`: Framer-motion swipeable card carousel.
- `src/app/dashboard/recon/components/ReconScoreCard.tsx`: Visual audit scorecard with leak breakdown.
- `src/app/components/Sidebar.tsx` & `Header.tsx`: Navigation link for Recon with radar/survey icon.

---

## 10. Verification & Testing Checklist

- [ ] Schema applies cleanly with `prisma db push`.
- [ ] Mobile audit form operates smoothly with 1-thumb interaction on mobile viewport.
- [ ] Express 90s vs Deep 3-min toggle dynamically adjusts card questions.
- [ ] Score engine reacts live to checkbox toggles, factoring in waitlist abandonment & reconciliation overhead.
- [ ] Submitting an audit automatically creates a corresponding `Lead` under the "Cafe & Restaurant" category.
- [ ] Storefront photo upload and GPS coordinate capture work seamlessly.
- [ ] WhatsApp message preview generates with customized cafe name, score, and leakage estimates.

