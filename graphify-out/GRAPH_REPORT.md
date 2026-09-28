# Graph Report - erp-system  (2026-09-28)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 965 nodes · 2410 edges · 53 communities (47 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `962ea130`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- gateway.actions.ts
- @prisma/client
- react
- react-hot-toast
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
- dashboard/loading.tsx
- audit.actions.ts
- project.actions.ts
- HeroSkeleton.tsx
- user.password.actions.ts
- user.actions.ts
- devDependencies
- [clientId]/page.tsx
- TaskCreateModeSwitcher.tsx
- recordAudit
- Header.tsx
- auth.ts
- DashboardClient.tsx
- core.ts
- compilerOptions
- ProfileForm.tsx
- EditClientForm.tsx
- MissionLog.tsx
- KanbanBoard.tsx
- clean-leads-contacts.mjs
- dropdown.tsx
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

## God Nodes (most connected - your core abstractions)
1. `auth` - 123 edges
2. `next` - 103 edges
3. `@prisma/client` - 95 edges
4. `react` - 82 edges
5. `react-hot-toast` - 32 edges
6. `recordAudit()` - 30 edges
7. `HeroSelect()` - 23 edges
8. `MaterialSymbolsArrowBackRounded()` - 18 edges
9. `requireAdmin()` - 16 edges
10. `framer-motion` - 14 edges

## Surprising Connections (you probably didn't know these)
- `EditUserPage()` --calls--> `auth`  [EXTRACTED]
  src/app/dashboard/admin/users/[userId]/edit/page.tsx → src/auth.ts
- `CategoryLeadsPage()` --calls--> `auth`  [EXTRACTED]
  src/app/dashboard/leads/categories/[categoryId]/page.tsx → src/auth.ts
- `EditTaskPage()` --calls--> `auth`  [EXTRACTED]
  src/app/dashboard/projects/[projectId]/[taskId]/edit/page.tsx → src/auth.ts
- `UsersListPage()` --calls--> `auth`  [EXTRACTED]
  src/app/dashboard/admin/users/page.tsx → src/auth.ts
- `UserProfileHubPage()` --calls--> `auth`  [EXTRACTED]
  src/app/dashboard/admin/users/[userId]/page.tsx → src/auth.ts

## Import Cycles
- None detected.

## Communities (53 total, 6 thin omitted)

### Community 0 - "gateway.actions.ts"
Cohesion: 0.05
Nodes (61): ref_crypto, createClientApiKey(), createModalEndpoint(), deleteClientApiKey(), deleteModalEndpoint(), deleteModelPricing(), getClientApiKeys(), getGatewayDashboardStats() (+53 more)

### Community 1 - "@prisma/client"
Cohesion: 0.06
Nodes (52): bcryptjs, @heroui/react, @internationalized/date, @prisma/client, checkManagerAuth(), createCampaign(), deleteCampaign(), getCampaigns() (+44 more)

### Community 2 - "react"
Cohesion: 0.05
Nodes (49): echarts, react, checkManagerAuth(), createCategory(), deleteCategory(), getCategories(), updateCategory(), AkarIconsEdit() (+41 more)

### Community 3 - "react-hot-toast"
Cohesion: 0.07
Nodes (46): react-hot-toast, checkBillingAuth(), createInvoice(), CreateInvoiceInput, deleteInvoice(), generateInvoiceNumber(), getAllInvoices(), getAvailableTasksForInvoice() (+38 more)

### Community 4 - "outreach.actions.ts"
Cohesion: 0.09
Nodes (46): pusher, pusher-js, checkManagerAuth(), importLeadsFromCsv(), previewCsvData(), checkManagerAuth(), getDailyOutreachStats(), getLeadMessages() (+38 more)

### Community 5 - "wa-client.ts"
Cohesion: 0.09
Nodes (26): ref_hapi_boom, ref_http, pino, qrcode, ref_url, @whiskeysockets/baileys, getPostgresAuthState(), prisma (+18 more)

### Community 6 - "dependencies"
Cohesion: 0.07
Nodes (29): dependencies, @auth/prisma-adapter, bcryptjs, echarts, framer-motion, @hello-pangea/dnd, @heroui/react, @heroui/styles (+21 more)

### Community 7 - "app/layout.tsx"
Cohesion: 0.09
Nodes (19): next-auth, AuthProvider(), AuthProviderProps, NavigationLoadingContext, NavigationLoadingContextType, NavigationProgressBarProvider(), useNavigationLoading(), DashboardContentWrapper() (+11 more)

### Community 8 - "auth"
Cohesion: 0.14
Nodes (19): addAttachment(), AttachmentResult, deleteAttachment(), getTaskFormInitData(), AttachmentData, AttachmentManager(), AttachmentManagerProps, MaterialSymbolsArrowBackRounded() (+11 more)

### Community 9 - "20251116162659_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 10 - "20260114095927_init/migration.sql"
Cohesion: 0.16
Nodes (24): "Account", Account_provider_providerAccountId_key, "Client", Client_name_key, "Project", Project_created_by_id_idx, Project_name_key, "Session" (+16 more)

### Community 11 - "svgs.tsx"
Cohesion: 0.13
Nodes (18): isVisible(), Sidebar(), sidebarItems, SidebarProps, JamMenu(), MaterialSymbolsDashboard2Rounded(), MaterialSymbolsPersonOutline(), MindzedSvg() (+10 more)

### Community 12 - "users/page.tsx"
Cohesion: 0.11
Nodes (15): ClientNotificationBar(), NotificationProps, FilterOption, MindzedTableControls(), TableControlsProps, BasilRefreshOutline(), MaterialSymbolsSearchRounded(), RiBuilding2Fill() (+7 more)

### Community 13 - "package.json"
Cohesion: 0.09
Nodes (21): name, private, version, @auth/prisma-adapter, @heroui/styles, react-aria, react-aria-components, @react-aria/i18n (+13 more)

### Community 14 - "DeleteTargetButton.tsx"
Cohesion: 0.15
Nodes (17): framer-motion, react-dom, deleteUser(), checkAuth(), deleteProject(), deleteSubtask(), deleteTask(), getArchivedProjects() (+9 more)

### Community 15 - "ProjectForm.tsx"
Cohesion: 0.13
Nodes (17): getProjectFormInitData(), updateProject(), MindzedCalendarIcon(), formatEnum(), initialState, ProjectForm(), ProjectFormData, ProjectFormProps (+9 more)

### Community 16 - "next"
Cohesion: 0.17
Nodes (9): nextConfig, next, checkAuth(), ClientFormState, Clientslayout(), NewProjectLayout(), ProjectEditLayout(), ALLOWED_MANAGER_ROLES (+1 more)

### Community 18 - "audit.actions.ts"
Cohesion: 0.23
Nodes (11): checkAdminAuth(), clearAllAuditLogs(), getAuditLogs(), getSecurityTrails(), AuditSearchFilter(), AuditSearchFilterProps, ClearLogsButton(), ClearLogsButtonProps (+3 more)

### Community 19 - "project.actions.ts"
Cohesion: 0.21
Nodes (16): createNotification(), ActionState, bulkCreateTasks(), BulkParsedTask, cleanString(), createProject(), createSubtask(), createTask() (+8 more)

### Community 20 - "HeroSkeleton.tsx"
Cohesion: 0.16
Nodes (3): HeroCardGridSkeleton(), HeroSkeletonProps, HeroTableSkeleton()

### Community 21 - "user.password.actions.ts"
Cohesion: 0.20
Nodes (11): requestPasswordReset(), resetPasswordWithOtp(), AuthForm(), AuthFormProps, ForgotPasswordModal(), ForgotPasswordModalProps, RiCheckboxCircleFill(), RiCloseLine() (+3 more)

### Community 22 - "user.actions.ts"
Cohesion: 0.19
Nodes (12): resend, checkAuth(), createUser(), DeleteActionResult, updateUser(), UserFormState, MindzedEyeClosed(), MindzedEyeOpen() (+4 more)

### Community 23 - "devDependencies"
Cohesion: 0.14
Nodes (14): devDependencies, eslint, eslint-config-next, prisma, tailwindcss, @tailwindcss/postcss, ts-node, @types/bcryptjs (+6 more)

### Community 24 - "[clientId]/page.tsx"
Cohesion: 0.21
Nodes (10): updateClientDetails(), ClientProfileForm(), ClientProfileFormProps, initialState, ClientDetailPage(), PageProps, ClientBillingTab(), ClientBillingTabProps (+2 more)

### Community 25 - "TaskCreateModeSwitcher.tsx"
Cohesion: 0.16
Nodes (11): Assignee, BulkTaskCreatePanel(), BulkTaskCreatePanelProps, initialState, Assignee, Mode, TaskCreateModeSwitcher(), TaskCreateModeSwitcherProps (+3 more)

### Community 26 - "recordAudit"
Cohesion: 0.28
Nodes (9): checkAuth(), ClientFormState, createClient(), DeleteActionResult, deleteClient(), AdminLayout(), initialState, NewClientPage() (+1 more)

### Community 27 - "Header.tsx"
Cohesion: 0.24
Nodes (11): getUnreadNotifications(), markAllNotificationsAsRead(), markNotificationAsRead(), Header(), HeaderProps, isLinkVisible(), navItems, Fa7SolidHandBackFist() (+3 more)

### Community 28 - "auth.ts"
Cohesion: 0.24
Nodes (7): handleSignOut(), SignOutButton(), ProjectsLayout(), authOptions, handlers, signIn, signOut

### Community 29 - "DashboardClient.tsx"
Cohesion: 0.23
Nodes (6): calculateTimeStatus(), fetchDashboardData(), DashboardClient(), KPICardProps, springTransition, DashboardPage()

### Community 30 - "core.ts"
Cohesion: 0.24
Nodes (8): uploadthing, @uploadthing/react, f, OurFileRouter, GET, POST, UploadButton, UploadDropzone

### Community 31 - "compilerOptions"
Cohesion: 0.22
Nodes (8): ./tsconfig.json, compilerOptions, module, moduleResolution, noEmit, outDir, extends, include

### Community 32 - "ProfileForm.tsx"
Cohesion: 0.33
Nodes (6): updatePassword(), ProfileFormState, updateProfileDetails(), ProfileForm(), ProfileFormProps, ProfilePage()

### Community 33 - "EditClientForm.tsx"
Cohesion: 0.28
Nodes (6): updateClient(), PageProps, ClientData, EditClientForm(), EditClientFormProps, initialState

### Community 34 - "MissionLog.tsx"
Cohesion: 0.39
Nodes (6): addComment(), deleteComment(), purgeMissionLog(), CommentData, MissionLog(), MissionLogProps

### Community 35 - "KanbanBoard.tsx"
Cohesion: 0.32
Nodes (7): @hello-pangea/dnd, updateBulkSubtaskStatus(), COLUMNS, formatEnum(), KanbanBoard(), KanbanBoardProps, Subtask

### Community 36 - "clean-leads-contacts.mjs"
Cohesion: 0.43
Nodes (7): extractEmailAddresses(), extractPhoneNumbers(), formatDisplayMobile(), isIndianMobile(), main(), prisma, toIndianE164()

### Community 37 - "dropdown.tsx"
Cohesion: 0.29
Nodes (4): DropdownButton(), Props, Down(), Up()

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

## Knowledge Gaps
- **244 isolated node(s):** `HeroConfirmModalProps`, `DeleteFormClientProps`, `HeroDateRangePickerProps`, `HeroSelectOption`, `HeroSelectProps` (+239 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 303 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `gateway.actions.ts`, `@prisma/client`, `react`, `react-hot-toast`, `outreach.actions.ts`, `wa-client.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `audit.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `recordAudit`, `Header.tsx`, `auth.ts`, `DashboardClient.tsx`, `ProfileForm.tsx`, `EditClientForm.tsx`, `MissionLog.tsx`, `KanbanBoard.tsx`?**
  _High betweenness centrality (0.174) - this node is a cross-community bridge._
- **Why does `react` connect `react` to `gateway.actions.ts`, `@prisma/client`, `react-hot-toast`, `outreach.actions.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `next`, `audit.actions.ts`, `HeroSkeleton.tsx`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `recordAudit`, `Header.tsx`, `auth.ts`, `DashboardClient.tsx`, `ProfileForm.tsx`, `EditClientForm.tsx`, `MissionLog.tsx`, `KanbanBoard.tsx`, `dropdown.tsx`?**
  _High betweenness centrality (0.171) - this node is a cross-community bridge._
- **Why does `@prisma/client` connect `@prisma/client` to `gateway.actions.ts`, `react`, `react-hot-toast`, `outreach.actions.ts`, `wa-client.ts`, `app/layout.tsx`, `auth`, `svgs.tsx`, `users/page.tsx`, `package.json`, `DeleteTargetButton.tsx`, `ProjectForm.tsx`, `next`, `audit.actions.ts`, `project.actions.ts`, `user.password.actions.ts`, `user.actions.ts`, `[clientId]/page.tsx`, `TaskCreateModeSwitcher.tsx`, `recordAudit`, `Header.tsx`, `auth.ts`, `DashboardClient.tsx`, `ProfileForm.tsx`, `EditClientForm.tsx`, `MissionLog.tsx`, `KanbanBoard.tsx`, `clean-leads-contacts.mjs`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **What connects `HeroConfirmModalProps`, `DeleteFormClientProps`, `HeroDateRangePickerProps` to the rest of the system?**
  _244 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `gateway.actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.052659716653301256 - nodes in this community are weakly interconnected._
- **Should `@prisma/client` be split into smaller, more focused modules?**
  _Cohesion score 0.058738738738738736 - nodes in this community are weakly interconnected._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.0504828797190518 - nodes in this community are weakly interconnected._