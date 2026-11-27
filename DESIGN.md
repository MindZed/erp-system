---
name: "MindZed Infinity ERP"
version: "2.0.0"
description: "High-craft dark enterprise ERP design system fusing mindzed.tech editorial crimson-obsidian-alabaster brand identity with Linear, Attio, and Stripe-grade B2B operational clarity."
theme: "dark"

colors:
  background: "#060010"
  background-alt: "#0A0A0A"
  surface: "#0F0D18"
  surface-variant: "#141220"
  surface-elevated: "#1B1829"
  surface-inverted: "#E7E7E7"
  on-surface: "#FFFFFF"
  on-surface-secondary: "#B8B8C2"
  on-surface-muted: "#7A7889"
  on-inverted: "#0A0A0A"
  primary: "#B33030"
  primary-bright: "#E40014"
  primary-hover: "#FB2C36"
  primary-dark: "#7F1D1D"
  border: "rgba(255, 255, 255, 0.08)"
  border-strong: "rgba(255, 255, 255, 0.16)"
  border-accent: "rgba(179, 48, 48, 0.45)"
  success: "#00D294"
  warning: "#FCBB00"
  danger: "#FB2C36"
  info: "#54A2FF"

typography:
  display:
    fontFamily: "Clash Display, sans-serif"
    weights: [600, 700]
  body:
    fontFamily: "Satoshi, Inter, sans-serif"
    weights: [400, 500, 600]
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontFeatureSettings: "'tnum' on, 'lnum' on"

spacing:
  base: "4px"
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"

rounded:
  badge: "6px"
  input: "8px"
  button: "8px"
  card: "12px"
  bento: "14px"
  modal: "14px"
  pill: "9999px"

components:
  sidebarWidthExpanded: "248px"
  sidebarWidthCollapsed: "68px"
  headerHeight: "56px"
  drawerWidth: "560px"
---

## 1. Overview

**MindZed Infinity** is the internal Enterprise Resource Planning, CRM, Multi-Currency Finance, AI Gateway, and Field Operations platform built by **MindZed Technologies** (`mindzed.tech`).

The visual direction merges two distinct pillars into one cohesive product language:
1. **The MindZed Brand Editorial Identity (`mindzed.tech`):** Deep obsidian black canvases (`#060010` / `#0A0A0A`), signature crimson structural accents (`#B33030` primary crimson, `#E40014` crisp action red), and dramatic high-contrast warm alabaster white (`#E7E7E7` / `#FFFFFF`) typography and editorial document moments. Key brand signatures from `mindzed.tech`—including `Clash Display` headlines, clean `Satoshi` UI copy, `2px–4px` crimson top structural card accents, and pill dividers—anchor the software directly to MindZed's flagship web presence.
2. **Modern Enterprise Utility (Linear, Attio, Stripe, Raycast):** Enterprise users work in an ERP for hours a day. The interface eliminates generic "glassmorphic blob" clutter (oversized `40px` rounded boxes, pervasive all-caps bold micro-text, stacked heavy blur shadows) in favor of razor-sharp `1px` hairline borders, calibrated dark luminance tiers, calm tabular numbers, persistent sidebar navigation, global `Ctrl+K` command search, faceted filter pills, and right-hand slide-over inspection drawers.

---

## 2. Colors & Surface Philosophy

Never use flat black `#000000` everywhere with glaring pure white `#FFFFFF` borders. Depth in dark mode is engineered through deliberate **surface luminance steps** paired with MindZed's crimson and alabaster contrast system.

### Surface & Background Hierarchy
- **Base App Canvas (`#060010` / `#0A0A0A`):** Deep cosmic obsidian black (`bg-zBlack` from `mindzed.tech`) frames the persistent shell, subtle ambient backdrop, and top chrome.
- **Primary Panels & Sidebar (`#0F0D18`):** Docked left sidebar navigation rail and main table containers sit one subtle tonal step above the base canvas.
- **Interactive Cards & Bento Modules (`#141220`):** KPI bento tiles, Kanban cards, and input wells rest cleanly on top of panels with a `1px solid rgba(255,255,255,0.08)` border.
- **Elevated Drawers, Popovers & Modals (`#1B1829`):** Slide-over record inspectors, dropdown menus, `Ctrl+K` Command Palette, and confirmation modals sit at the highest dark luminance tier, backed by `rgba(6, 0, 16, 0.72)` dimmed backdrops.
- **Inverted Architectural Surface (`#E7E7E7`):** Derived directly from `mindzed.tech`'s `bg-zWhite` contrast sections. Reserved purposefully for high-impact contrast elements: print-ready client Invoice previews, primary brand stamp/seal blocks, and active toggle states requiring crisp dark-on-light contrast (`#0A0A0A` ink on `#E7E7E7`).

### Brand Crimson Deployment Budget
- **Signature Crimson (`#B33030`):** Structural identity accent—used for `2px` top card accent rules (`border-t-2 border-[#B33030]`), `40px × 3px` section header underline pills, active sidebar item left-rail bars, and subtle focus rings.
- **Action Red (`#E40014` hover `#FB2C36`):** Reserved strictly for **at most 1 primary CTA button per screen view** (e.g., `+ Create Invoice`, `+ Initialize Project`, `Confirm Offboard`), active progress fill indicators, and urgent notifications.
- **Auto-Hiding Scrollbar Accent (`#FF0000`):** Custom thin `6px` scrollbars remain transparent while idle, illuminate in crisp glowing red (`#FF0000`) during active scrolling, and turn pure white (`#FFFFFF`) on pointer hover.

### Semantic Status Tokens (Subtle-Tint Dark Calibration)
Never fill entire status badges or table rows with neon colors. Pair `12%` translucent fills with `25%` borders, crisp `6px` micro-dots, and high-legibility foreground text:
- **Success / Paid / Active / Won:** Fill `rgba(0, 210, 148, 0.12)` • Border `rgba(0, 210, 148, 0.28)` • Text `#00D294`
- **Warning / Pending / Partially Paid / On Hold:** Fill `rgba(252, 187, 0, 0.12)` • Border `rgba(252, 187, 0, 0.28)` • Text `#FCBB00`
- **Danger / Overdue / Critical / Lost / Offboarded:** Fill `rgba(251, 44, 54, 0.12)` • Border `rgba(251, 44, 54, 0.30)` • Text `#FF6568`
- **Info / In Progress / Qualified / Sent:** Fill `rgba(84, 162, 255, 0.12)` • Border `rgba(84, 162, 255, 0.28)` • Text `#54A2FF`
- **Neutral / Draft / Archived:** Fill `rgba(255, 255, 255, 0.06)` • Border `rgba(255, 255, 255, 0.12)` • Text `#B8B8C2`

---

## 3. Typography & Data Legibility

The previous UI failed visually because `Clash Display` and `uppercase font-black` were applied indiscriminately to body labels, table cells, and paragraphs. Matching `mindzed.tech` means pairing expressive display type strictly with ultra-clean, calm operational typography.

- **Display Font (`Clash Display`):**
  - Used exclusively for **Page H1 Titles** (`28px–36px`, `font-semibold` 600, tight tracking `-0.02em`, crisp mixed case or editorial title case—such as `System Control` where `Control` sits in `#B33030`/`#E40014` or crisp contrast), **Modal Titles**, and **Hero KPI Numerals** (`32px–40px`, `font-semibold`, `tabular-nums`).
  - Never set multi-word sentences, table cells, or dense metadata in `Clash Display`.
- **UI & Body Font (`Satoshi`):**
  - Governs all navigation links (`13px` weight `500`), table headers (`11px` uppercase subtle `tracking-wider` `#7A7889`), table cell values (`13px–14px` regular/medium `#FFFFFF` & `#B8B8C2`), form labels (`12px` medium `#B8B8C2`), buttons (`13px` semibold), and descriptions (`14px` regular `#B8B8C2`, line-height `1.5`).
  - Use **Title Case / Sentence Case** inside tables, forms, drawers, and Kanban cards to maximize scanning speed. Limit uppercase styling strictly to `10px–11px` table column headers, eyebrow tags, and `2–3` word pill labels.
- **Monospace & Numerical Alignment (`JetBrains Mono` / `ui-monospace`):**
  - Mandatory `font-variant-numeric: tabular-nums` on every financial figure (`₹1,42,500`, `$2,400.00`), invoice identifier (`MZ-INV-2026-0042`), FX conversion rate (`1 USD = ₹84.50`), date (`DD-MM-YYYY`), and audit timestamp.
  - Right-align all currency and numerical columns inside tables so decimal points lock vertically.

---

## 4. Layout & Application Shell Architecture

Move away from floating hamburger-only navigation with wide empty margins. Every authenticated `/dashboard/*` route shares one cohesive, persistent **App Shell**:

### Persistent Left Sidebar Navigation (`248px` expanded / `68px` collapsed)
- Anchored on `#0F0D18` with a crisp `1px solid rgba(255,255,255,0.08)` right border. Mobile collapses cleanly into a slide-over drawer.
- **Top Brand Lockup:** Displays `/logos/MindZedLogo.png` + `Infinity ERP` badge (`v2.0`) and a collapse toggle button.
- **Organized Role-Aware Sections (separated by `1px` dividers & `10px` muted section eyebrows):**
  - **Workspace:** `Dashboard` (`/dashboard`), `Field Recon` (`/dashboard/recon`)
  - **Operations & CRM:** `Projects` (`/dashboard/projects` + quick sub-link `Archive`), `Clients` (`/dashboard/clients`), `Leads & Pipeline` (`/dashboard/leads`), `Campaigns` (`/dashboard/leads/campaigns`)
  - **Finance (Multi-Currency):** `Invoices & Billing` (`/dashboard/billing`), `Company Expenses` (`/dashboard/billing/expenses`)
  - **Administration (Admin Only):** `Staff Directory` (`/dashboard/admin/users`), `Audit Trail` (`/dashboard/admin/logs`), `Security Center` (`/dashboard/admin/security`), `AI Gateway` (`/dashboard/admin/gateway`), `WhatsApp Manager` (`/dashboard/admin/whatsapp`) + `AI Demos` (`/dashboard/admin/whatsapp/demos`)
- **Active Route Indicator:** Subtle `#1B1829` pill highlight, crisp white label, and a `3px` vertical crimson bar (`#E40014`) on the left edge.

### Sticky Top Utility Header (`56px` height)
- Background `rgba(6, 0, 16, 0.85)` with crisp `backdrop-blur-md` and `1px` bottom hairline border.
- **Left:** Contextual Breadcrumb trail (e.g., `Projects / Enterprise Portal / Tasks`) + current workspace status pill.
- **Center / Right:**
  - Sleek **Spotlight Command Trigger (`Search modules, clients, invoices... Ctrl+K`)** pill (`#141220`, `1px` border).
  - **Live Alerts Bell** dropdown showing real-time Pusher unread notifications with 1-click "Clear All" and mark-as-read links.
  - **User Identity Pill** displaying avatar monogram, name, role badge, and dropdown menu: **My Profile** (`/dashboard/profile`), **Update Password** (`/dashboard/profile#update-password`), and **Log Out**.

### Main Workspace Grid (`max-w-[1600px]`, `24px`–`32px` page padding)
- **Page Header Band:** Clean horizontal split—left side shows Display Title (`Clash Display`) with subtle crimson `40px × 3px` accent rule + 1-line subtitle (`Satoshi`); right side houses segmented view switches (`List | Kanban`), secondary ghost actions (`Export CSV`, `View Archive`), and **at most 1 crisp Crimson Primary CTA**.
- **Dashboard Bento Grid (12 Columns, `16px`–`20px` gap):** Engineered asymmetric sizing combining compact KPI tiles, multi-currency financial snapshots, priority project progress rails, CRM pipeline bar charts, and renewal alerts.
- **Security Banner Slot (Conditional):** If `mustChangePassword` is active on a newly provisioned staff account, render a sleek top crimson alert strip locking navigation cleanly to `/dashboard/profile#update-password`.

---

## 5. Elevation, Borders & Architectural Motifs

- **Hairline Structural Delineation:** Replace heavy blurred shadows with `1px solid rgba(255,255,255,0.08)` borders. Interactive cards shift border color smoothly on hover (`rgba(255,255,255,0.18)` or `rgba(179,48,48,0.45)` for featured cards) without jarring layout jumps.
- **`mindzed.tech` Signature Crimson Header Rule:** Key command cards, feature panels, and modals carry a subtle `2px` top crimson accent (`border-t-2 border-t-[#B33030]`), creating unmistakable brand continuity without overwhelming the user.
- **Fine Architectural Backdrop Grid:** Login showcase panels and empty-state graphics feature an ultra-faint `24px × 24px` dot/hairline grid (`rgba(255,255,255,0.03)`) with a restrained crimson radial vignette (`rgba(179,48,48,0.12)`).
- **No Bloat Blur:** Limit `backdrop-blur` strictly to the sticky header, floating command palette (`Ctrl+K`), slide-over drawer backdrops, and batch action docks. Standard cards use crisp opaque dark surfaces (`#141220`) for instant 60fps scrolling.

---

## 6. Shapes & Geometry

Enforce strict corner-radius harmony across every screen—banning oversized `32px–40px` rounded pills around dense rectangular enterprise tables:
- **Micro Badges, Status Tags, Keyboard Hints (`6px`):** `rounded-md`
- **Form Inputs, Select Controls, Toolbar Buttons (`10px`):** `rounded-lg` / `rounded-[10px]`
- **Table Shells, Dropdown Panels, Kanban Cards, Modals (`12px–14px`):** `rounded-xl`
- **Bento Showcase Cards & Login Feature Card (`16px`):** `rounded-2xl`
- **Pills, Avatars, Operator Bubbles, Segmented Switchers (`9999px`):** `rounded-full`

---

## 7. Components & Enterprise UI Patterns

### 7.1 High-Density Data Tables (Attio / Stripe Pattern)
- **Toolbar Dock:** Unified bar directly above the table frame (`rounded-t-xl`) containing search input, faceted pill filters (`Status`, `Currency`, `Priority`, `Role`), Active vs. Archived view toggle tabs, and result count (`tabular-nums`).
- **Table Styling:** Sticky `#0F0D18` table header (`11px` Satoshi medium `#7A7889`), hairline `1px` bottom row dividers (`rgba(255,255,255,0.06)`), subtle row hover (`rgba(255,255,255,0.03)`), generous clickable row hit areas (`48px–56px` row height), and right-aligned SVG icon action clusters (`View`, `Edit`, `Archive`/`Restore`).
- **Floating Multi-Select Batch Dock:** Selecting checkboxes slides up a sleek bottom-center floating toolbar (`#1B1829` + crimson accent border + count badge) offering bulk status update, bulk outreach, or bulk archive.

### 7.2 Right-Hand Slide-Over Drawers & Multi-Mode Modals
- Quick record inspections, project edits, agency FX settings, and payment logs open smoothly in a right-hand **Slide-Over Drawer** (`520px–600px` wide) or crisp centered modal (`max-w-lg`) so the parent table/board stays visible underneath.
- **Zero-Hard-Delete Confirmation Modals:** Archiving a client, voiding an invoice, or offboarding staff opens a dedicated crimson-accented custom confirmation modal capturing a **mandatory audit reason** textarea and displaying an explicit note confirming historical projects/invoices/logs remain intact. Restore/Reactivate triggers an emerald-accented custom confirmation dialog.

### 7.3 Specialized Input Controls (Built for MindZed ERP)
- **Operator Oval Bubble Selector (Task Create / Bulk Create / Edit):** Replace legacy multi-select dropdowns with interactive wrapping **oval pill bubbles (`rounded-full`)**. Clicking an unassigned operator pill highlights it in crimson (`bg-[#B33030]/20 border-[#E40014] text-white`) with an inline `×` remove button cleanly inside selected bubbles.
- **Date Format Discipline (`DD-MM-YYYY`):** All visible dates, placeholders, helper text, and bulk CSV/line task parsers strictly enforce `DD-MM-YYYY` formatting with tabular monospace clarity.
- **Dynamic Multi-Currency Selector:** Paired currency badge (`INR ₹`, `USD $`, `EUR €`, `GBP £`, `AED`) with live FX rate snapshot preview (`≈ ₹... INR Base`).

### 7.4 `Ctrl+K` Global Spotlight Command Palette
- Centered `#141220` spotlight modal (`max-w-2xl`) with hairline border, instant search input (`Satoshi`), category badges (`Client`, `Project`, `Task`, `Invoice`, `Lead`, `Expense`, `Module`), keyboard arrow highlights, and footer shortcut legend (`↑↓ Navigate • Enter Open • Esc Close`).

---

## 8. Screen-by-Screen Architecture Blueprint

All ERP pages share consistent navigation chrome, spacing, and typography while adapting layout structure to each module's workflow:

### 1. Authentication (`/login`, `/unauthorized`)
- **Clean Centered Internal Login (No SaaS Feature Marketing):** Full-viewport `#060010` obsidian canvas with a subtle architectural grid backdrop—no marketing feature cards, no public pricing/product pitches, and no signup links. Centered `MindZedLogo.png` lockup sits above a compact `420px` `#141220` card (`border-t-2 border-t-[#B33030]`, `1px` hairline border): crisp `#FFFFFF` Clash Display heading (`Sign In`), quiet `Satoshi` subtitle (`MindZed Technologies Internal Portal`), dark `#0A0A0A` Email and Password inputs with clear white text, a solid `#E40014` primary button (`#FFFFFF` label `Sign In`), `Forgot password?` link for 6-digit OTP reset, and a subtle one-line footer (`Authorized MindZed staff only`).

### 2. Command Dashboard (`/dashboard`)
- **Asymmetric Enterprise Command Layout (Admins/Managers):**
  - Top **Unified Telemetry Strip** (`1px` bordered horizontal container split by hairline vertical dividers into 4 compact metrics: `Active Clients`, `Active Projects`, `Active Personnel`, `Collected Revenue INR Base` + `Monthly Infra Burn` USD/INR chip)—never 4 disconnected floating neon cards.
  - Primary Split Row: **Priority Active Mission** wide surface (`col-span-8`) featuring horizontal progress rail, inline task status breakdown, lead manager, and deadline tag + **Operational Health** panel (`col-span-4`) with minimal SVG rings (`Tasks Done %`, `Collection Rate %`) and quick actions.
  - Bottom Analytical Row: **CRM Lead Pipeline Chart** (`col-span-5`) + **Active Mission Queue** (`col-span-4`) + **Upcoming Renewals Radar** (`col-span-3`) highlighting expiring domains, hosting, and VPN tools.
- **Employee View:** Cleanly scoped to `My Active Projects`, `Assigned Tasks`, `Task Breakdown`, and `Personal Priority Queue`—zero financial/admin clutter.

### 3. Client Accounts (`/dashboard/clients`, `/clients/new`, `/clients/[clientId]`, `/clients/[clientId]/edit`)
- **Directory (`/clients`):** Segmented `Active Accounts | Archived Clients` tabs, faceted Status & Currency filters (`INR`, `USD`, `EUR`, etc.), clean corporate rows (avatar badge, legal name, company, industry, currency chip, status pill, quick actions).
- **Client Detail Workspace (`/clients/[clientId]`):** Header profile banner with GST ID / POC / currency preference badge + 4 clean horizontal workspace tabs: `Overview`, `Linked Projects`, `Multi-Currency Billing` (INR base lifetime value + per-invoice currency list), and `API Keys`.

### 4. Projects, Tasks, Subtasks & Archive (`/dashboard/projects`, `/projects/archive`, `/projects/[projectId]`, `/projects/[projectId]/new`, `/projects/[projectId]/[taskId]`)
- **Projects Hub (`/projects`):** High-contrast table + status/priority filters showing project name, deadline pill, client & manager, progress bar (`tabular-nums`), and quoted vs. billed amount formatted dynamically in each project's currency.
- **Archive Vault (`/projects/archive`):** Dedicated crimson/amber recovery workspace showing archived projects with `Archived At`, `Archived By`, `Archive Reason`, and custom-confirmed `Restore` action (zero permanent hard deletion).
- **Inside Project Workspace (`/projects/[projectId]`):**
  - Top mission header with Status, Priority, Progress gauge, Currency badge, and Edit/Initialize Task actions.
  - **Expandable Gantt / Timeline Bar Card** + **Billing Overview Panel** (quoted vs. billed vs. unbilled tasks) + **External Dependencies Panel** (project hosting/domains/assets with FX base cost).
  - **Interactive Task & Expandable Subtask Table:** Accordion rows revealing child subtasks inline with quick status chips, assigned operator bubbles, author, last sync timestamp, and currency price.
- **Initialize Task (`/projects/[projectId]/new`):** Tabbed switcher (`Single Task | Bulk Initialization`), featuring clickable **Operator Oval Bubbles**, `DD-MM-YYYY` date pickers, and bulk `Name | DD-MM-YYYY | DD-MM-YYYY | Price` live syntax guide.
- **Task Detail (`/projects/[projectId]/[taskId]`):** Clean 2-column layout—left pane for Subtask checklist, resource/deliverable attachments (`UploadThing`), and rich comment thread; right sidebar for task metadata, operator bubbles, billing status, and quick archive action.

### 5. Multi-Currency Billing & Expenses (`/dashboard/billing`, `/billing/new`, `/billing/[invoiceId]`, `/billing/expenses`)
- **Billing Dashboard (`/billing`):** Unified financial summary strip (`Total Revenue INR Base`, `Collected This Month`, `Outstanding`, `Overdue`, `Monthly Burn`), `Agency & FX Settings` slide-over trigger, and filterable Invoice Ledger showing native invoice currency (`₹` / `$` / `€`) alongside INR equivalent snapshot.
- **Invoice Wizard (`/billing/new` & `/[invoiceId]/edit`):** Split layout—left side lets managers select Client, Project, Currency, FX Override, Unbilled Project Tasks, Custom Line Items, Discount, and Indian GST (`CGST+SGST` / `IGST`) vs. International Zero-Tax Export (`NONE`); right side shows live sticky Invoice Totals & Balance calculation.
- **Invoice Detail (`/billing/[invoiceId]`):** Internal controls bar (`Record Manual Payment`, `Mark Sent`, `Download PDF`, `Void Invoice` with mandatory reason) positioned above an **editorial high-contrast `#E7E7E7` printable invoice paper sheet** crisp-inked with `mindzedStampCircular.png` and MindZed bank/international wire details. **Zero client payment gateway widgets.**
- **Company Expenses & Renewal Radar (`/billing/expenses`):** Unified burn bar (`Monthly Base INR`, `USD SaaS Spend`, `INR Recurring`), filterable expense ledger (`VPN`, `Vercel Blob`, `Domains`, `AI Compute`, `Contractors`) with cycle badges (`MONTHLY`, `YEARLY`, `QUARTERLY`, `ONE_TIME`) and 30-day **Upcoming Renewals Radar** strip.

### 6. CRM Leads, Pipeline Kanban & Campaigns (`/dashboard/leads`, `/leads/categories/[categoryId]`, `/leads/[leadId]`, `/leads/campaigns`)
- **Verticals Command Center (`/leads`):** Clean category directory per vertical (`Cafe & Restaurant`, etc.) with total leads, active outreach quota progress meters (`WhatsApp <= 20/day`, `Email <= 20/day`), and subtle color dot indicator.
- **Category Workspace (`/leads/categories/[categoryId]`):** Header segmented switcher toggling instantly between **Dense Table List** and **7-Column Drag-and-Drop Kanban Board** (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Won`, `Lost`) with priority badges (`HOT`, `HIGH`), lead scores, CSV import modal, and Bulk Outbound dock. Dropping onto `Won` triggers the clean **Convert to Client & Initialize Project** modal.
- **Lead 2-Way Communication Center (`/leads/[leadId]`):** Crisp split-pane console—left column displays contact profile, WhatsApp/Email outreach previews, lead score, and activity timeline; right column renders a live real-time WhatsApp & Email conversation thread with quick reply composer.
- **Campaign Sequencer (`/leads/campaigns`):** Active drip sequences table (`Multi-Channel`, `Email`, `WhatsApp`), step count pills, `+ Step` builder modal supporting `{{firstName}}` / `{{companyName}}` variables, `Enroll` button, and `Run Due Outreach` manual trigger alongside live daily safety cap meters.

### 7. Personnel, Profile & Security (`/dashboard/admin/users`, `/users/new`, `/users/[userId]`, `/dashboard/profile`)
- **Staff Directory (`/admin/users`):** Clean list highlighting active vs. `OFFBOARDED` staff, role chips (`Admin`, `Manager`, `Employee`), department/designation subtitles, non-destructive `Offboard` / `Reactivate` custom modals.
- **Add Member (`/admin/users/new`):** Admin-only provisioning form (`Full Name`, `Email`, `Role`, `Department`, `Designation`, cryptographic 12-char key generator) triggering welcome email with temp password instructions.
- **My Profile & Security (`/dashboard/profile`):** Identity editor (avatar, bio, mobile, skills tags) paired with dedicated `#update-password` anchor card (extra prominence when temporary password rotation is enforced).

### 8. Audit, Security, AI Gateway, WhatsApp & Field Recon (`/dashboard/admin/logs`, `/security`, `/gateway/*`, `/whatsapp/*`, `/recon/*`)
- **Audit Trail & Security Center (`/admin/logs`, `/admin/security`):** Tabbed event perimeter (`All`, `Auth`, `Breach Alerts`, `Credentials`), monochrome monospace timestamps, actor chips, color-coded event tags, 50-row server pagination, and `Export CSV` control (no destructive log deletion).
- **AI Gateway (`/admin/gateway/*`):** Developer-grade overview + dedicated tabs for Modal Endpoints, Client API Keys (masked secrets + RPM rate limits), Model Pricing tables, and Gateway usage/latency metrics.
- **WhatsApp Manager & AI Demos (`/admin/whatsapp`, `/whatsapp/demos`):** Live Baileys socket telemetry card (`Connected` / `QR Pairing` with scan box, reconnect attempts, last sync), whitelist manager, and interactive business persona configurator (`Salon`, `Restaurant`, custom greeting & FAQ editor).
- **Field Recon (`/recon/*`):** Cluster & template manager cards, dynamic field survey form builder, and field capture inspection view paired with Gemini AI technical diagnostics panel.

---

## 9. Anti-Slop Mandate & Human-Craft Guardrails

To ensure outputs feel intentionally engineered by a senior product design team rather than generated from generic AI SaaS templates:

### Visual Craft & Anti-Slop Rules
- **Quiet Chrome Over Visual Noise:** Keep the interface calm (`#060010` canvas, `#141220` surfaces, `1px` borders). Do **not** add neon box-glows, colored blur orbs behind KPI figures, gradient headline text (`bg-clip-text text-transparent`), or animated pulsing dots on static badges.
- **Plain Professional ERP Terminology (No Sci-Fi / Military Jargon):** Use straightforward business software language across all headings, buttons, and labels—never use inherited buzzwords like `System Control`, `Command Center`, `Mission`, `Initialize Mission`, `Mission Console`, `Task Designation`, `Operators`, `Security Protocol`, `Terminate Session`, `Extraction Complete`, `Global Mesh`, or `Breach Perimeter`. Use clear, authentic terms: `Dashboard`, `Projects`, `New Project`, `Featured Project`, `Tasks`, `Assignees` / `Team Members`, `Billing`, `Audit Logs`, `Security Logs`, `My Profile`, `Update Password`, and `Log Out`.
- **Zero Emojis in UI Chrome:** Never use emojis (`⚡`, `📥`, `🚀`, `💬`, `📊`, `👋`) inside buttons, sidebar items, tab labels, card headers, or empty states. Use crisp `1.5px` stroke monochrome SVG icons (Lucide / Heroicons style) exclusively.
- **Kill the "Cardocalypse" & Side-Stripe Cliché:** Never nest rounded cards inside rounded cards, and never attach thick colored left/top border stripes to every list item or stat card. Use flat structural `1px` hairlines (`divide-y` / `divide-x`) and whitespace rhythm instead.
- **Typographic Restraint:** Never set `font-black uppercase tracking-[0.2em]` on table data, names, descriptions, or form copy. Keep `Satoshi` in crisp Sentence/Title Case everywhere outside `11px` uppercase column headers, and reserve `Clash Display` solely for primary H1 page titles and top KPI numerals.
- **Break Template Symmetry:** Do not force every page into "4 identical stat cards + 1 line chart + 1 table". Adapt layout topology to each workflow: dense edge-to-edge ledgers, horizontal split-pane inspectors, slide-over drawers, and unified metric strips.
- **Realistic ERP Data & Edge States:** Populate tables and cards with realistic B2B entities (`₹1,85,000 INR`, `$3,200.00 USD`, `MZ-INV-2026-0042`, `27-11-2026`, `Vercel Pro`, `Cloudflare R2`), handle text truncation cleanly (`truncate`), and craft quiet, useful empty states without cartoon illustrations.

### Functional Domain Guardrails
- **DO** design every "Delete" workflow as a **Non-Destructive Archive / Offboard / Void** flow with a mandatory reason modal and visible "Archived / Offboarded" recovery badges.
- **DO** keep internal billing focused strictly on **bill/invoice generation and manual receipt recording**—never generate client checkout flows, Razorpay/Stripe payment buttons, or "Pay Now" gateways.
- **DO** enforce clickable oval bubbles for task operator selection, `DD-MM-YYYY` date formatting, and admin-only staff onboarding (no public signup screen).
- **DO** preserve the auto-hiding `6px` scrollbar behavior (hidden at rest, glowing `#FF0000` while scrolling, `#FFFFFF` on hover).
