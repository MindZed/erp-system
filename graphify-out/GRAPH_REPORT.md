# Graph Report - erp-system  (2026-09-30)

## Corpus Check
- 245 files · ~129,525 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 4, .toml 1, .prisma 1)

## Summary
- 1206 nodes · 2799 edges · 83 communities (71 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f2a542ca`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gateway.actions.ts
- PREMIUM SALON & LUXURY SPA OPERATIONAL AUDIT
- CategoryModal.tsx
- HeroSelect.tsx
- outreach.actions.ts
- wa-client.ts
- dependencies
- NavigationProgressBar.tsx
- [taskId]/page.tsx
- 20251116162659_init/migration.sql
- 20260114095927_init/migration.sql
- svgs.tsx
- users/page.tsx
- package.json
- recordAudit
- ProjectForm.tsx
- auth
- recon.actions.ts
- CAFÉ TECH & OPERATIONAL AUDIT SURVEY
- project.actions.ts
- HeroSkeleton.tsx
- user.password.actions.ts
- @prisma/client
- devDependencies
- [clientId]/page.tsx
- TaskCreateModeSwitcher.tsx
- client.actions.ts
- react
- auth.ts
- DashboardClient.tsx
- core.ts
- compilerOptions
- dashboard/loading.tsx
- What You Must Do When Invoked
- CategoryLeadsClient.tsx
- MindZed ERP System Documentation
- clean-leads-contacts.mjs
- ProjectGanttChart.tsx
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
- TaskForm.tsx
- LeadDetailClient.tsx
- HeroUI v3 React Development Guide
- Header.tsx
- 🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE
- next-auth.d.ts
- ProjectTableClient.tsx
- graphify reference: extra exports and benchmark
- KanbanBoard.tsx
- next
- 9. Implementation Steps & File Breakdown
- graphify reference: query, path, explain
- MissionLog.tsx
- EditUserForm.tsx
- graphify reference: add a URL and watch a folder
- graphify reference: commit hook and native CLAUDE.md integration
- graphify reference: incremental update and cluster-only
- 6. Scoring & Loss-Aversion Calculation Engine
- DeleteTargetButton.tsx
- dropdown.tsx
- app/layout.tsx
- archive/page.tsx
- graphify reference: GitHub clone and cross-repo merge
- graphify reference: transcribe video and audio
- 1. Executive Strategy: The "Consultative Trojan Horse"
- rules/graphify.md
- extraction-spec.md
- workflows/graphify.md
- MindzedSvg

## God Nodes (most connected - your core abstractions)
1. `auth` - 125 edges
2. `next` - 109 edges
3. `@prisma/client` - 95 edges
4. `react` - 87 edges
5. `react-hot-toast` - 37 edges
6. `recordAudit()` - 36 edges
7. `HeroSelect()` - 23 edges
8. `getAuthUser()` - 18 edges
9. `MaterialSymbolsArrowBackRounded()` - 18 edges
10. `requireAdmin()` - 16 edges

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

## Communities (83 total, 12 thin omitted)

### Community 0 - "gateway.actions.ts"
Cohesion: 0.05
Nodes (60): ref_crypto, createClientApiKey(), createModalEndpoint(), deleteClientApiKey(), deleteModalEndpoint(), deleteModelPricing(), getClientApiKeys(), getGatewayDashboardStats() (+52 more)

### Community 1 - "PREMIUM SALON & LUXURY SPA OPERATIONAL AUDIT"
Cohesion: 0.10
Nodes (20): 10. Which software is currently running at your front desk for daily billing?, 11. Can the owner / director view live sales, stylist attendance, and chair occupancy from their phone in real time?, 12. At day-end closing, how long does the front-desk manager take to balance cash, card swipes, UPI, and staff tips?, 13. If you could solve ONE major operational headache in this salon by tomorrow, what would it be?, 1. How do clients currently book appointments at your salon?, 2. What happens when a client books a high-ticket service (Keratin, Balayage, Bridal, Spa) and doesn't show up?, 3. How do you manage chair and room allocation during peak weekend rushes?, 4. How are stylist commissions & daily service performance calculated? (+12 more)

### Community 2 - "CategoryModal.tsx"
Cohesion: 0.22
Nodes (14): checkManagerAuth(), createCategory(), deleteCategory(), getCategories(), updateCategory(), AVAILABLE_ICONS, CategoryIcon(), CategoryIconProps (+6 more)

### Community 3 - "HeroSelect.tsx"
Cohesion: 0.06
Nodes (48): @heroui/react, checkBillingAuth(), createInvoice(), CreateInvoiceInput, deleteInvoice(), generateInvoiceNumber(), getAllInvoices(), getAvailableTasksForInvoice() (+40 more)

### Community 4 - "outreach.actions.ts"
Cohesion: 0.08
Nodes (47): pusher, pusher-js, resend, checkManagerAuth(), importLeadsFromCsv(), previewCsvData(), checkManagerAuth(), getDailyOutreachStats() (+39 more)

### Community 5 - "wa-client.ts"
Cohesion: 0.10
Nodes (23): ref_hapi_boom, ref_http, pino, ref_url, @whiskeysockets/baileys, getPostgresAuthState(), prisma, sendWhatsAppNotification() (+15 more)

### Community 6 - "dependencies"
Cohesion: 0.06
Nodes (31): dependencies, @auth/prisma-adapter, bcryptjs, echarts, framer-motion, @hello-pangea/dnd, @heroui/react, @heroui/styles (+23 more)

### Community 7 - "NavigationProgressBar.tsx"
Cohesion: 0.27
Nodes (6): NavigationLoadingContext, NavigationLoadingContextType, NavigationProgressBarProvider(), useNavigationLoading(), DashboardContentWrapper(), DashboardLayout()

### Community 8 - "[taskId]/page.tsx"
Cohesion: 0.14
Nodes (14): addAttachment(), AttachmentResult, deleteAttachment(), AttachmentData, AttachmentManager(), AttachmentManagerProps, SubtaskForm(), metadata (+6 more)

### Community 9 - "20251116162659_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 10 - "20260114095927_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 11 - "svgs.tsx"
Cohesion: 0.14
Nodes (19): isVisible(), Sidebar(), sidebarItems, SidebarProps, JamMenu(), MaterialSymbolsDashboard2Rounded(), MaterialSymbolsPersonOutline(), RiBuilding4Line() (+11 more)

### Community 12 - "users/page.tsx"
Cohesion: 0.13
Nodes (12): ClientNotificationBar(), NotificationProps, FilterOption, MindzedTableControls(), TableControlsProps, BasilRefreshOutline(), MaterialSymbolsSearchRounded(), UserTableClient() (+4 more)

### Community 13 - "package.json"
Cohesion: 0.08
Nodes (23): name, private, version, @auth/prisma-adapter, @heroui/styles, html2pdf.js, marked, react-aria (+15 more)

### Community 14 - "recordAudit"
Cohesion: 0.25
Nodes (12): checkAuth(), createUser(), DeleteActionResult, deleteUser(), updateUser(), UserFormState, handleSignOut(), SignOutButton() (+4 more)

### Community 15 - "ProjectForm.tsx"
Cohesion: 0.13
Nodes (18): createProject(), getProjectFormInitData(), updateProject(), MindzedCalendarIcon(), formatEnum(), initialState, ProjectForm(), ProjectFormData (+10 more)

### Community 16 - "auth"
Cohesion: 0.27
Nodes (10): checkAuth(), ClientFormState, checkAuth(), Clientslayout(), ProjectsLayout(), NewProjectLayout(), ProjectEditLayout(), auth (+2 more)

### Community 17 - "recon.actions.ts"
Cohesion: 0.08
Nodes (53): qrcode, react-hot-toast, createReconCluster(), createReconTemplate(), deleteFieldRecon(), deleteReconCluster(), deleteReconTemplate(), generateWhatsAppScorecard() (+45 more)

### Community 18 - "CAFÉ TECH & OPERATIONAL AUDIT SURVEY"
Cohesion: 0.09
Nodes (22): 10. During peak weekend rushes (7 PM – 11 PM), roughly how many walk-in groups turn away because the wait time is too long or unmanaged?, 11. For weekend DJ nights, festive parties, or live screening events, how do you handle cover charges and guest entry passes?, 12. At day-end closing, how long does the manager take to match UPI, cash, card swipes, and aggregator payouts against POS bills?, 13. How do you update promotional combos, happy hours, or festival menus on your outlet's TV displays?, 14. How many separate tablets/devices are running at your billing counter for Swiggy, Zomato, Dineout, and POS?, 15. If you could solve ONE operational headache in this café by tomorrow, what would it be?, 1. Which POS / RMS system is currently running for daily billing & orders?, 2. How does an order transmit from table to kitchen during rush hours? (+14 more)

### Community 19 - "project.actions.ts"
Cohesion: 0.21
Nodes (14): ActionState, bulkCreateTasks(), BulkParsedTask, cleanString(), createSubtask(), DeleteActionResult, DeleteResult, getCurrentUser() (+6 more)

### Community 20 - "HeroSkeleton.tsx"
Cohesion: 0.16
Nodes (3): HeroCardGridSkeleton(), HeroSkeletonProps, HeroTableSkeleton()

### Community 21 - "user.password.actions.ts"
Cohesion: 0.20
Nodes (11): requestPasswordReset(), resetPasswordWithOtp(), AuthForm(), AuthFormProps, ForgotPasswordModal(), ForgotPasswordModalProps, RiCheckboxCircleFill(), RiCloseLine() (+3 more)

### Community 22 - "@prisma/client"
Cohesion: 0.21
Nodes (11): @prisma/client, updatePassword(), ProfileFormState, updateProfileDetails(), ProfileForm(), ProfileFormProps, MindzedEyeClosed(), MindzedEyeOpen() (+3 more)

### Community 23 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, prisma, tailwindcss, @tailwindcss/postcss, ts-node, @types/bcryptjs (+6 more)

### Community 24 - "[clientId]/page.tsx"
Cohesion: 0.21
Nodes (10): updateClientDetails(), ClientProfileForm(), ClientProfileFormProps, initialState, ClientDetailPage(), PageProps, ClientBillingTab(), ClientBillingTabProps (+2 more)

### Community 25 - "TaskCreateModeSwitcher.tsx"
Cohesion: 0.22
Nodes (8): Assignee, BulkTaskCreatePanel(), BulkTaskCreatePanelProps, initialState, Assignee, Mode, TaskCreateModeSwitcherProps, TaskForm()

### Community 26 - "client.actions.ts"
Cohesion: 0.20
Nodes (12): checkAuth(), ClientFormState, createClient(), DeleteActionResult, deleteClient(), updateClient(), ClientData, EditClientForm() (+4 more)

### Community 27 - "react"
Cohesion: 0.17
Nodes (8): react, ProjectNotificationBar(), ProjectNotificationBarProps, rowVariants, subtaskVariants, TaskRowClient(), taskStatusColorMap, ProjectDetailPage()

### Community 28 - "auth.ts"
Cohesion: 0.10
Nodes (17): bcryptjs, MaterialSymbolsArrowBackRounded(), PageProps, UserProfileHubPage(), NewInvoicePage(), PageProps, CategoryLeadsClient(), CategoryLeadsPage() (+9 more)

### Community 29 - "DashboardClient.tsx"
Cohesion: 0.23
Nodes (6): calculateTimeStatus(), fetchDashboardData(), DashboardClient(), KPICardProps, springTransition, DashboardPage()

### Community 30 - "core.ts"
Cohesion: 0.24
Nodes (8): uploadthing, @uploadthing/react, f, OurFileRouter, GET, POST, UploadButton, UploadDropzone

### Community 31 - "compilerOptions"
Cohesion: 0.22
Nodes (8): ./tsconfig.json, compilerOptions, module, moduleResolution, noEmit, outDir, extends, include

### Community 33 - "What You Must Do When Invoked"
Cohesion: 0.07
Nodes (26): For /graphify add and --watch, For /graphify query, For the commit hook and native CLAUDE.md integration, For --update and --cluster-only, /graphify, Honesty Rules, Interpreter guard for subcommands, Part A - Structural extraction for code files (+18 more)

### Community 34 - "CategoryLeadsClient.tsx"
Cohesion: 0.21
Nodes (10): HeroChip(), HeroChipColor, HeroChipProps, HeroChipVariant, invoiceStatusColorMap, InvoiceTableProps, leadStatusColorMap, BillingOverviewPanel() (+2 more)

### Community 35 - "MindZed ERP System Documentation"
Cohesion: 0.12
Nodes (16): 🚀 1. Core Technologies, 🏗️ 2. System Architecture, 🔐 3. Role-Based Access Control (RBAC), 🔄 4. Core Workflows, 📁 6. Project Directory Structure, 🛠️ 7. Local Development Setup, 📝 8. Coding Standards & Guidelines, A. The Project Lifecycle (+8 more)

### Community 36 - "clean-leads-contacts.mjs"
Cohesion: 0.43
Nodes (7): extractEmailAddresses(), extractPhoneNumbers(), formatDisplayMobile(), isIndianMobile(), main(), prisma, toIndianE164()

### Community 37 - "ProjectGanttChart.tsx"
Cohesion: 0.38
Nodes (6): echarts, formatDate(), GanttTask, ProjectGanttChart(), ProjectGanttChartProps, toTime()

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

### Community 53 - "TaskForm.tsx"
Cohesion: 0.24
Nodes (8): @internationalized/date, createTask(), updateTask(), HeroDateRangePicker(), HeroDateRangePickerProps, initialState, TaskFormProps, UserData

### Community 54 - "LeadDetailClient.tsx"
Cohesion: 0.17
Nodes (19): assignLead(), checkManagerAuth(), convertLeadToClient(), createLead(), deleteLead(), getLeadById(), getLeads(), updateLead() (+11 more)

### Community 55 - "HeroUI v3 React Development Guide"
Cohesion: 0.12
Nodes (15): Accessing Documentation & Component Information, Component Patterns, Core Principles, CORRECT (v3 patterns), Critical Setup Requirements, CRITICAL: v3 Only - Ignore v2 Knowledge, Direct MDX URLs, Framework Setup (Next.js App Router - Recommended) (+7 more)

### Community 56 - "Header.tsx"
Cohesion: 0.24
Nodes (11): getUnreadNotifications(), markAllNotificationsAsRead(), markNotificationAsRead(), Header(), HeaderProps, isLinkVisible(), navItems, Fa7SolidHandBackFist() (+3 more)

### Community 57 - "🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE"
Cohesion: 0.18
Nodes (10): 10. Verification & Testing Checklist, 2. Best-of-Both Synthesis (Opus + MindZed Blueprint), 3. System Architecture & Data Flow, 5. High-Impact Question Suite & Software Setup, 7. Mobile UX & Feature Specification, 8. Multi-Industry Roadmap (Extensibility), Dual Survey Modes on Mobile:, 🚀 MINDZED FIELD RECON & GROUND AUDIT ENGINE (+2 more)

### Community 58 - "next-auth.d.ts"
Cohesion: 0.33
Nodes (5): *.css, JWT, next-auth, next-auth/jwt, Session

### Community 59 - "ProjectTableClient.tsx"
Cohesion: 0.25
Nodes (7): priorityColorMap, ProjectTableClient(), rowVariants, statusColorMap, tableVariants, ProjectListPage(), ProjectListPageProps

### Community 60 - "graphify reference: extra exports and benchmark"
Cohesion: 0.22
Nodes (8): graphify reference: extra exports and benchmark, Step 6b - Wiki (only if --wiki flag), Step 7 - Neo4j export (only if --neo4j or --neo4j-push flag), Step 7a - FalkorDB export (only if --falkordb or --falkordb-push flag), Step 7b - SVG export (only if --svg flag), Step 7c - GraphML export (only if --graphml flag), Step 7d - MCP server (only if --mcp flag), Step 8 - Token reduction benchmark (only if total_words > 5000)

### Community 61 - "KanbanBoard.tsx"
Cohesion: 0.24
Nodes (9): 🗄️ 5. Database Schema Overview, @hello-pangea/dnd, updateBulkSubtaskStatus(), COLUMNS, formatEnum(), KanbanBoard(), KanbanBoardProps, Subtask (+1 more)

### Community 62 - "next"
Cohesion: 0.11
Nodes (22): nextConfig, next, checkAdminAuth(), clearAllAuditLogs(), getAuditLogs(), getSecurityTrails(), checkManagerAuth(), createCampaign() (+14 more)

### Community 63 - "9. Implementation Steps & File Breakdown"
Cohesion: 0.25
Nodes (8): 4. Prisma Database Schema Design, 9. Implementation Steps & File Breakdown, Step 1: Database Migration, Step 2: Core Scoring & Template Logic, Step 3: Server Actions, Step 4: Mobile & Desktop UI Components, Updates to Existing Models in `prisma/schema.prisma`, User

### Community 64 - "graphify reference: query, path, explain"
Cohesion: 0.33
Nodes (5): For /graphify explain, For /graphify path, graphify reference: query, path, explain, Step 0 — Constrained query expansion (REQUIRED before traversal), Step 1 — Traversal

### Community 65 - "MissionLog.tsx"
Cohesion: 0.36
Nodes (7): addComment(), deleteComment(), purgeMissionLog(), createNotification(), CommentData, MissionLog(), MissionLogProps

### Community 66 - "EditUserForm.tsx"
Cohesion: 0.29
Nodes (6): ActionState, EditUserForm(), EditUserFormProps, initialState, UserData, EditUserPage()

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

### Community 71 - "DeleteTargetButton.tsx"
Cohesion: 0.18
Nodes (13): framer-motion, deleteProject(), deleteSubtask(), deleteTask(), DeleteTargetButton(), DeleteTargetButtonProps, AkarIconsEdit(), RiBuilding2Fill() (+5 more)

### Community 72 - "dropdown.tsx"
Cohesion: 0.29
Nodes (4): DropdownButton(), Props, Down(), Up()

### Community 73 - "app/layout.tsx"
Cohesion: 0.22
Nodes (7): next-auth, AuthProvider(), AuthProviderProps, src_app_globals, clashDisplay, metadata, sora

### Community 74 - "archive/page.tsx"
Cohesion: 0.23
Nodes (9): react-dom, getArchivedProjects(), restoreProject(), RestoreProjectButton(), ArchivePageProps, ProjectArchivePage(), ArchiveTableClient(), rowVariants (+1 more)

### Community 77 - "1. Executive Strategy: The "Consultative Trojan Horse""
Cohesion: 0.67
Nodes (3): 1. Executive Strategy: The "Consultative Trojan Horse", The Breakthrough: The Benchmark Audit, Why Direct Sales Pitches Fail

### Community 82 - "MindzedSvg"
Cohesion: 0.33
Nodes (3): MindzedSvg(), MindZedAuditPdfDocument(), MindZedAuditPdfDocumentProps

## Knowledge Gaps
- **363 isolated node(s):** `FALLBACK_THEME`, `eslintConfig`, `nextConfig`, `name`, `version` (+358 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 438 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `gateway.actions.ts`, `CategoryModal.tsx`, `HeroSelect.tsx`, `outreach.actions.ts`, `NavigationProgressBar.tsx`, `[taskId]/page.tsx`, `svgs.tsx`, `users/page.tsx`, `package.json`, `recordAudit`, `ProjectForm.tsx`, `auth`, `recon.actions.ts`, `HeroSkeleton.tsx`, `user.password.actions.ts`, `@prisma/client`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `client.actions.ts`, `DashboardClient.tsx`, `CategoryLeadsClient.tsx`, `ProjectGanttChart.tsx`, `TaskForm.tsx`, `LeadDetailClient.tsx`, `Header.tsx`, `ProjectTableClient.tsx`, `KanbanBoard.tsx`, `next`, `MissionLog.tsx`, `EditUserForm.tsx`, `DeleteTargetButton.tsx`, `dropdown.tsx`, `archive/page.tsx`?**
  _High betweenness centrality (0.156) - this node is a cross-community bridge._
- **Why does `next` connect `next` to `gateway.actions.ts`, `CategoryModal.tsx`, `HeroSelect.tsx`, `outreach.actions.ts`, `wa-client.ts`, `NavigationProgressBar.tsx`, `[taskId]/page.tsx`, `svgs.tsx`, `users/page.tsx`, `package.json`, `recordAudit`, `ProjectForm.tsx`, `auth`, `recon.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `@prisma/client`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `client.actions.ts`, `react`, `auth.ts`, `DashboardClient.tsx`, `CategoryLeadsClient.tsx`, `LeadDetailClient.tsx`, `Header.tsx`, `ProjectTableClient.tsx`, `KanbanBoard.tsx`, `MissionLog.tsx`, `EditUserForm.tsx`, `DeleteTargetButton.tsx`, `app/layout.tsx`, `archive/page.tsx`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Why does `@prisma/client` connect `@prisma/client` to `gateway.actions.ts`, `CategoryModal.tsx`, `HeroSelect.tsx`, `outreach.actions.ts`, `wa-client.ts`, `NavigationProgressBar.tsx`, `[taskId]/page.tsx`, `svgs.tsx`, `users/page.tsx`, `package.json`, `recordAudit`, `ProjectForm.tsx`, `auth`, `recon.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `[clientId]/page.tsx`, `client.actions.ts`, `react`, `auth.ts`, `DashboardClient.tsx`, `CategoryLeadsClient.tsx`, `clean-leads-contacts.mjs`, `ProjectGanttChart.tsx`, `TaskForm.tsx`, `LeadDetailClient.tsx`, `Header.tsx`, `next-auth.d.ts`, `ProjectTableClient.tsx`, `KanbanBoard.tsx`, `next`, `MissionLog.tsx`, `EditUserForm.tsx`, `DeleteTargetButton.tsx`, `archive/page.tsx`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._
- **What connects `FALLBACK_THEME`, `eslintConfig`, `nextConfig` to the rest of the system?**
  _363 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `gateway.actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05421686746987952 - nodes in this community are weakly interconnected._
- **Should `PREMIUM SALON & LUXURY SPA OPERATIONAL AUDIT` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Should `HeroSelect.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06293706293706294 - nodes in this community are weakly interconnected._