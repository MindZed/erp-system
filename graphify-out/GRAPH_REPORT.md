# Graph Report - erp-system  (2026-09-29)

## Corpus Check
- 241 files · ~121,652 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 4, .toml 1, .prisma 1)

## Summary
- 1143 nodes · 2661 edges · 82 communities (71 shown, 11 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `461d1fa2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gateway.actions.ts
- LeadDetailClient.tsx
- CategoryModal.tsx
- invoice.actions.ts
- outreach.actions.ts
- wa-client.ts
- dependencies
- app/layout.tsx
- auth
- 20251116162659_init/migration.sql
- 20260114095927_init/migration.sql
- svgs.tsx
- users/page.tsx
- package.json
- DeleteTargetButton.tsx
- ProjectForm.tsx
- next
- recon.actions.ts
- audit.actions.ts
- project.actions.ts
- HeroSkeleton.tsx
- user.password.actions.ts
- user.actions.ts
- devDependencies
- [clientId]/page.tsx
- TaskCreateModeSwitcher.tsx
- client.actions.ts
- whatsapp.actions.ts
- auth.ts
- DashboardClient.tsx
- core.ts
- compilerOptions
- prisma.ts
- What You Must Do When Invoked
- @prisma/client
- KanbanBoard.tsx
- clean-leads-contacts.mjs
- react
- scripts
- get_component_docs.mjs
- get_theme.mjs
- get_docs.mjs
- get_source.mjs
- get_styles.mjs
- list_components.mjs
- eslint.config.mjs
- prisma.config.ts
- 20260118050456_add_project_archiving_and_audit_log/migration.sql
- postcss.config.mjs
- global.d.ts
- "Project"
- { GET, POST }
- react-hot-toast
- HeroSelect.tsx
- HeroUI v3 React Development Guide
- billing/page.tsx
- 🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE
- next-auth.d.ts
- ProjectTableClient.tsx
- graphify reference: extra exports and benchmark
- MindZed ERP System Documentation
- InvoiceWizardClient.tsx
- [projectId]/edit/page.tsx
- graphify reference: query, path, explain
- ExternalDependenciesPanel.tsx
- archive/page.tsx
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- 6. Scoring & Loss-Aversion Calculation Engine
- 9. Implementation Steps & File Breakdown
- 🔐 3. Role-Based Access Control (RBAC)
- 🔄 4. Core Workflows
- RestoreProjectButton.tsx
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- 1. Executive Strategy: The "Consultative Trojan Horse"
- rules/graphify.md
- extraction-spec.md
- workflows/graphify.md

## God Nodes (most connected - your core abstractions)
1. `auth` - 125 edges
2. `next` - 109 edges
3. `@prisma/client` - 95 edges
4. `react` - 86 edges
5. `react-hot-toast` - 35 edges
6. `recordAudit()` - 33 edges
7. `HeroSelect()` - 23 edges
8. `MaterialSymbolsArrowBackRounded()` - 18 edges
9. `requireAdmin()` - 16 edges
10. `framer-motion` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Step 3: Server Actions` --references--> `recordAudit()`  [INFERRED]
  plan.md → src/lib/audit.ts
- `📝 8. Coding Standards & Guidelines` --references--> `isManagerOrAdmin()`  [INFERRED]
  README.md → src/lib/rbac.ts
- `🔐 3. Role-Based Access Control (RBAC)` --references--> `isManagerOrAdmin()`  [INFERRED]
  README.md → src/lib/rbac.ts
- `🗄️ 5. Database Schema Overview` --references--> `User`  [INFERRED]
  README.md → src/types/next-auth.d.ts
- `🗄️ 5. Database Schema Overview` --references--> `Subtask`  [INFERRED]
  README.md → src/app/dashboard/projects/[projectId]/[taskId]/components/KanbanBoard.tsx

## Import Cycles
- None detected.

## Communities (82 total, 11 thin omitted)

### Community 0 - "gateway.actions.ts"
Cohesion: 0.09
Nodes (37): ref_crypto, createClientApiKey(), createModalEndpoint(), deleteClientApiKey(), deleteModalEndpoint(), deleteModelPricing(), getClientApiKeys(), getGatewayDashboardStats() (+29 more)

### Community 1 - "LeadDetailClient.tsx"
Cohesion: 0.23
Nodes (15): assignLead(), checkManagerAuth(), convertLeadToClient(), deleteLead(), getLeadById(), getLeads(), updateLead(), updateLeadStatus() (+7 more)

### Community 2 - "CategoryModal.tsx"
Cohesion: 0.13
Nodes (25): checkManagerAuth(), createCategory(), deleteCategory(), getCategories(), updateCategory(), checkManagerAuth(), importLeadsFromCsv(), previewCsvData() (+17 more)

### Community 3 - "invoice.actions.ts"
Cohesion: 0.21
Nodes (16): checkBillingAuth(), CreateInvoiceInput, deleteInvoice(), getAvailableTasksForInvoice(), getInvoiceById(), recordPayment(), updateInvoice(), UpdateInvoiceInput (+8 more)

### Community 4 - "outreach.actions.ts"
Cohesion: 0.09
Nodes (41): pusher, pusher-js, checkManagerAuth(), getDailyOutreachStats(), getLeadMessages(), getTodayDate(), incrementDailyOutreach(), logInboundEmailReply() (+33 more)

### Community 5 - "wa-client.ts"
Cohesion: 0.09
Nodes (26): ref_hapi_boom, ref_http, pino, qrcode, ref_url, @whiskeysockets/baileys, getPostgresAuthState(), prisma (+18 more)

### Community 6 - "dependencies"
Cohesion: 0.06
Nodes (31): dependencies, @auth/prisma-adapter, bcryptjs, echarts, framer-motion, @hello-pangea/dnd, @heroui/react, @heroui/styles (+23 more)

### Community 7 - "app/layout.tsx"
Cohesion: 0.13
Nodes (12): AuthProvider(), AuthProviderProps, NavigationLoadingContext, NavigationLoadingContextType, NavigationProgressBarProvider(), useNavigationLoading(), DashboardContentWrapper(), DashboardLayout() (+4 more)

### Community 8 - "auth"
Cohesion: 0.10
Nodes (25): addAttachment(), AttachmentResult, deleteAttachment(), AttachmentData, AttachmentManager(), AttachmentManagerProps, AkarIconsEdit(), MaterialSymbolsArrowBackRounded() (+17 more)

### Community 9 - "20251116162659_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 10 - "20260114095927_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 11 - "svgs.tsx"
Cohesion: 0.05
Nodes (35): getUnreadNotifications(), markAllNotificationsAsRead(), markNotificationAsRead(), DropdownButton(), Props, Header(), HeaderProps, isLinkVisible() (+27 more)

### Community 12 - "users/page.tsx"
Cohesion: 0.13
Nodes (12): ClientNotificationBar(), NotificationProps, FilterOption, MindzedTableControls(), TableControlsProps, BasilRefreshOutline(), MaterialSymbolsSearchRounded(), UserTableClient() (+4 more)

### Community 13 - "package.json"
Cohesion: 0.09
Nodes (22): name, private, version, @auth/prisma-adapter, @heroui/styles, marked, react-aria, react-aria-components (+14 more)

### Community 14 - "DeleteTargetButton.tsx"
Cohesion: 0.16
Nodes (14): framer-motion, deleteProject(), deleteSubtask(), deleteTask(), DeleteTargetButton(), DeleteTargetButtonProps, rowVariants, tableVariants (+6 more)

### Community 15 - "ProjectForm.tsx"
Cohesion: 0.22
Nodes (9): formatEnum(), initialState, ProjectForm(), ProjectFormData, ProjectFormProps, UserClientData, ProjectFormClientWrapper(), ProjectFormData (+1 more)

### Community 16 - "next"
Cohesion: 0.19
Nodes (7): nextConfig, next, Clientslayout(), NewProjectLayout(), ProjectEditLayout(), ALLOWED_MANAGER_ROLES, isManagerOrAdmin()

### Community 17 - "recon.actions.ts"
Cohesion: 0.09
Nodes (35): html2pdf.js, createReconTemplate(), generateWhatsAppScorecard(), getAuthUser(), getFieldReconById(), getFieldRecons(), getReconTemplates(), submitFieldRecon() (+27 more)

### Community 18 - "audit.actions.ts"
Cohesion: 0.24
Nodes (11): checkAdminAuth(), clearAllAuditLogs(), getAuditLogs(), getSecurityTrails(), AuditSearchFilter(), ClearLogsButton(), ClearLogsButtonProps, GlobalAuditPage() (+3 more)

### Community 19 - "project.actions.ts"
Cohesion: 0.19
Nodes (18): createNotification(), ActionState, bulkCreateTasks(), BulkParsedTask, cleanString(), createProject(), createSubtask(), createTask() (+10 more)

### Community 20 - "HeroSkeleton.tsx"
Cohesion: 0.16
Nodes (3): HeroCardGridSkeleton(), HeroSkeletonProps, HeroTableSkeleton()

### Community 21 - "user.password.actions.ts"
Cohesion: 0.13
Nodes (15): bcryptjs, next-auth, resend, requestPasswordReset(), resetPasswordWithOtp(), AuthForm(), AuthFormProps, ForgotPasswordModal() (+7 more)

### Community 22 - "user.actions.ts"
Cohesion: 0.23
Nodes (11): checkAuth(), createUser(), DeleteActionResult, deleteUser(), updateUser(), UserFormState, MindzedEyeClosed(), MindzedEyeOpen() (+3 more)

### Community 23 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, prisma, tailwindcss, @tailwindcss/postcss, ts-node, @types/bcryptjs (+6 more)

### Community 24 - "[clientId]/page.tsx"
Cohesion: 0.22
Nodes (9): ClientProfileForm(), ClientProfileFormProps, initialState, ClientDetailPage(), PageProps, ClientBillingTab(), ClientBillingTabProps, ClientTabs() (+1 more)

### Community 25 - "TaskCreateModeSwitcher.tsx"
Cohesion: 0.16
Nodes (11): Assignee, BulkTaskCreatePanel(), BulkTaskCreatePanelProps, initialState, Assignee, Mode, TaskCreateModeSwitcher(), TaskCreateModeSwitcherProps (+3 more)

### Community 26 - "client.actions.ts"
Cohesion: 0.16
Nodes (13): checkAuth(), ClientFormState, createClient(), DeleteActionResult, deleteClient(), updateClient(), PageProps, ClientData (+5 more)

### Community 27 - "whatsapp.actions.ts"
Cohesion: 0.10
Nodes (31): checkManagerAuth(), createCampaign(), deleteCampaign(), getCampaigns(), updateCampaignStatus(), activateDemoType(), addToWhitelist(), createDemoType() (+23 more)

### Community 28 - "auth.ts"
Cohesion: 0.22
Nodes (11): handleSignOut(), checkAuth(), ClientFormState, updateClientDetails(), SignOutButton(), AdminLayout(), authOptions, handlers (+3 more)

### Community 29 - "DashboardClient.tsx"
Cohesion: 0.23
Nodes (6): calculateTimeStatus(), fetchDashboardData(), DashboardClient(), KPICardProps, springTransition, DashboardPage()

### Community 30 - "core.ts"
Cohesion: 0.24
Nodes (8): uploadthing, @uploadthing/react, f, OurFileRouter, GET, POST, UploadButton, UploadDropzone

### Community 31 - "compilerOptions"
Cohesion: 0.22
Nodes (8): ./tsconfig.json, compilerOptions, module, moduleResolution, noEmit, outDir, extends, include

### Community 32 - "prisma.ts"
Cohesion: 0.31
Nodes (6): updatePassword(), ProfileFormState, updateProfileDetails(), ProfileForm(), ProfileFormProps, ProfilePage()

### Community 33 - "What You Must Do When Invoked"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 34 - "@prisma/client"
Cohesion: 0.14
Nodes (17): @prisma/client, RiUser3Fill(), HeroChip(), HeroChipColor, HeroChipProps, HeroChipVariant, roleColorMap, rowVariants (+9 more)

### Community 35 - "KanbanBoard.tsx"
Cohesion: 0.28
Nodes (8): 🗄️ 5. Database Schema Overview, @hello-pangea/dnd, updateBulkSubtaskStatus(), COLUMNS, formatEnum(), KanbanBoard(), KanbanBoardProps, Subtask

### Community 36 - "clean-leads-contacts.mjs"
Cohesion: 0.43
Nodes (7): extractEmailAddresses(), extractPhoneNumbers(), formatDisplayMobile(), isIndianMobile(), main(), prisma, toIndianE164()

### Community 37 - "react"
Cohesion: 0.13
Nodes (12): echarts, react, InvoiceSummaryCards(), InvoiceSummaryCardsProps, ProjectNotificationBar(), ProjectNotificationBarProps, formatDate(), GanttTask (+4 more)

### Community 38 - "scripts"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, postinstall, start

### Community 39 - "get_component_docs.mjs"
Cohesion: 0.70
Nodes (4): fetchApi(), fetchFallback(), main(), toKebabCase()

### Community 40 - "get_theme.mjs"
Cohesion: 0.60
Nodes (4): FALLBACK_THEME, fetchApi(), formatVariables(), main()

### Community 41 - "get_docs.mjs"
Cohesion: 0.83
Nodes (3): fetchApi(), fetchFallback(), main()

### Community 42 - "get_source.mjs"
Cohesion: 0.83
Nodes (3): fetchApi(), fetchGithubFallback(), main()

### Community 43 - "get_styles.mjs"
Cohesion: 0.83
Nodes (3): fetchApi(), fetchGithubFallback(), main()

### Community 44 - "list_components.mjs"
Cohesion: 0.83
Nodes (3): fetchApi(), fetchFallback(), main()

### Community 45 - "eslint.config.mjs"
Cohesion: 0.50
Nodes (3): eslintConfig, eslint, eslint-config-next

### Community 46 - "prisma.config.ts"
Cohesion: 0.50
Nodes (3): ref_dotenv, ref_path, prisma

### Community 47 - "20260118050456_add_project_archiving_and_audit_log/migration.sql"
Cohesion: 0.83
Nodes (3): "AuditLog", AuditLog_targetId_idx, AuditLog_userId_idx

### Community 53 - "react-hot-toast"
Cohesion: 0.13
Nodes (13): @heroui/react, @internationalized/date, react-hot-toast, MindzedCalendarIcon(), HeroDatePicker(), HeroDatePickerProps, HeroDateRangePicker(), HeroDateRangePickerProps (+5 more)

### Community 54 - "HeroSelect.tsx"
Cohesion: 0.14
Nodes (13): createLead(), HeroSelect(), HeroSelectOption, HeroSelectProps, AuditSearchFilterProps, SecurityToolbarProps, ActionState, EditUserFormProps (+5 more)

### Community 55 - "HeroUI v3 React Development Guide"
Cohesion: 0.12
Nodes (15): Accessing Documentation & Component Information, Component Patterns, Core Principles, CORRECT (v3 patterns), Critical Setup Requirements, CRITICAL: v3 Only - Ignore v2 Knowledge, Direct MDX URLs, Framework Setup (Next.js App Router - Recommended) (+7 more)

### Community 56 - "billing/page.tsx"
Cohesion: 0.21
Nodes (11): getAllInvoices(), getAgencySettings(), upsertAgencySettings(), BasilAdd(), AgencySettingsModal(), AgencySettingsModalProps, BillingHeaderActions(), BillingHeaderActionsProps (+3 more)

### Community 57 - "🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE"
Cohesion: 0.18
Nodes (10): 10. Verification & Testing Checklist, 2. Best-of-Both Synthesis (Opus + MindZed Blueprint), 3. System Architecture & Data Flow, 5. High-Impact Question Suite & Software Setup, 7. Mobile UX & Feature Specification, 8. Multi-Industry Roadmap (Extensibility), Dual Survey Modes on Mobile:, 🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE (+2 more)

### Community 58 - "next-auth.d.ts"
Cohesion: 0.20
Nodes (9): 4. Prisma Database Schema Design, Step 1: Database Migration, Updates to Existing Models in `prisma/schema.prisma`, *.css, JWT, next-auth, next-auth/jwt, Session (+1 more)

### Community 59 - "ProjectTableClient.tsx"
Cohesion: 0.22
Nodes (8): RiBuilding2Fill(), priorityColorMap, ProjectTableClient(), rowVariants, statusColorMap, tableVariants, ProjectListPage(), ProjectListPageProps

### Community 60 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 61 - "MindZed ERP System Documentation"
Cohesion: 0.22
Nodes (8): 🚀 1. Core Technologies, 🏗️ 2. System Architecture, 📁 6. Project Directory Structure, 🛠️ 7. Local Development Setup, 📝 8. Coding Standards & Guidelines, Installation Steps, MindZed ERP System Documentation, Prerequisites

### Community 62 - "InvoiceWizardClient.tsx"
Cohesion: 0.31
Nodes (7): createInvoice(), generateInvoiceNumber(), getUnbilledTasks(), CustomLineItem, InvoiceWizardClient(), InvoiceWizardClientProps, NewInvoicePage()

### Community 63 - "[projectId]/edit/page.tsx"
Cohesion: 0.28
Nodes (7): getProjectFormInitData(), updateProject(), dynamic, metadata, NewProjectPage(), EditProjectPage(), metadata

### Community 64 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 65 - "ExternalDependenciesPanel.tsx"
Cohesion: 0.60
Nodes (4): createDependency(), deleteDependency(), ExternalDependenciesPanel(), ExternalDependenciesPanelProps

### Community 66 - "archive/page.tsx"
Cohesion: 0.40
Nodes (5): checkAuth(), getArchivedProjects(), ArchivePageProps, ProjectArchivePage(), ArchiveTableClient()

### Community 67 - "graphify reference: add a URL and watch a folder"
Cohesion: 0.50
Nodes (3): For /graphify add, For --watch, graphify reference: add a URL and watch a folder

### Community 68 - "graphify reference: commit hook and native CLAUDE.md integration"
Cohesion: 0.50
Nodes (3): For git commit hook, For native CLAUDE.md integration, graphify reference: commit hook and native CLAUDE.md integration

### Community 69 - "graphify reference: incremental update and cluster-only"
Cohesion: 0.50
Nodes (3): For --cluster-only, For --update (incremental re-extraction), graphify reference: incremental update and cluster-only

### Community 70 - "6. Scoring & Loss-Aversion Calculation Engine"
Cohesion: 0.50
Nodes (4): 6. Scoring & Loss-Aversion Calculation Engine, A. Tech Readiness Score (0 to 100), B. Estimated Monthly Revenue Leakage (in ₹ INR), C. Opportunity Rating

### Community 71 - "9. Implementation Steps & File Breakdown"
Cohesion: 0.50
Nodes (4): 9. Implementation Steps & File Breakdown, Step 2: Core Scoring & Template Logic, Step 3: Server Actions, Step 4: Mobile & Desktop UI Components

### Community 72 - "🔐 3. Role-Based Access Control (RBAC)"
Cohesion: 0.50
Nodes (4): 🔐 3. Role-Based Access Control (RBAC), **ADMIN**, **EMPLOYEE**, **MANAGER**

### Community 73 - "🔄 4. Core Workflows"
Cohesion: 0.50
Nodes (4): 🔄 4. Core Workflows, A. The Project Lifecycle, B. Real-Time Collaboration (Mission Logs & Notifications), C. Archiving vs. Deletion

### Community 74 - "RestoreProjectButton.tsx"
Cohesion: 0.67
Nodes (3): react-dom, restoreProject(), RestoreProjectButton()

### Community 77 - "1. Executive Strategy: The "Consultative Trojan Horse""
Cohesion: 0.67
Nodes (3): 1. Executive Strategy: The "Consultative Trojan Horse", The Breakthrough: The Benchmark Audit, Why Direct Sales Pitches Fail

## Knowledge Gaps
- **333 isolated node(s):** `FALLBACK_THEME`, `eslintConfig`, `nextConfig`, `name`, `version` (+328 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 408 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `gateway.actions.ts`, `LeadDetailClient.tsx`, `CategoryModal.tsx`, `invoice.actions.ts`, `outreach.actions.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `next`, `recon.actions.ts`, `audit.actions.ts`, `HeroSkeleton.tsx`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `client.actions.ts`, `whatsapp.actions.ts`, `auth.ts`, `DashboardClient.tsx`, `prisma.ts`, `@prisma/client`, `KanbanBoard.tsx`, `react-hot-toast`, `HeroSelect.tsx`, `billing/page.tsx`, `ProjectTableClient.tsx`, `InvoiceWizardClient.tsx`, `ExternalDependenciesPanel.tsx`, `RestoreProjectButton.tsx`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **Why does `next` connect `next` to `gateway.actions.ts`, `LeadDetailClient.tsx`, `CategoryModal.tsx`, `invoice.actions.ts`, `outreach.actions.ts`, `wa-client.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `recon.actions.ts`, `audit.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `client.actions.ts`, `whatsapp.actions.ts`, `auth.ts`, `DashboardClient.tsx`, `prisma.ts`, `@prisma/client`, `KanbanBoard.tsx`, `react`, `HeroSelect.tsx`, `billing/page.tsx`, `ProjectTableClient.tsx`, `InvoiceWizardClient.tsx`, `[projectId]/edit/page.tsx`, `ExternalDependenciesPanel.tsx`, `archive/page.tsx`, `RestoreProjectButton.tsx`?**
  _High betweenness centrality (0.149) - this node is a cross-community bridge._
- **Why does `@prisma/client` connect `@prisma/client` to `gateway.actions.ts`, `LeadDetailClient.tsx`, `CategoryModal.tsx`, `invoice.actions.ts`, `outreach.actions.ts`, `wa-client.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `next`, `audit.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `client.actions.ts`, `whatsapp.actions.ts`, `auth.ts`, `DashboardClient.tsx`, `prisma.ts`, `KanbanBoard.tsx`, `clean-leads-contacts.mjs`, `react`, `react-hot-toast`, `HeroSelect.tsx`, `billing/page.tsx`, `next-auth.d.ts`, `ProjectTableClient.tsx`, `InvoiceWizardClient.tsx`, `ExternalDependenciesPanel.tsx`, `archive/page.tsx`?**
  _High betweenness centrality (0.146) - this node is a cross-community bridge._
- **What connects `FALLBACK_THEME`, `eslintConfig`, `nextConfig` to the rest of the system?**
  _333 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `gateway.actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08734693877551021 - nodes in this community are weakly interconnected._
- **Should `CategoryModal.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12878787878787878 - nodes in this community are weakly interconnected._
- **Should `outreach.actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09049773755656108 - nodes in this community are weakly interconnected._