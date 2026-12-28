# MindZed ERP System Documentation

Welcome to the MindZed ERP System repository. This document serves as the central hub for understanding the architecture, workflows, roles, and setup of the application. If you are a new developer joining the project, this guide will provide you with a complete end-to-end understanding of how the system operates.

---

## 🚀 1. Core Technologies

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router paradigm)
- **UI & Styling**: React 19, Tailwind CSS 4, Framer Motion, ECharts
- **Database & ORM**: PostgreSQL managed via [Prisma ORM](https://www.prisma.io/)
- **Authentication**: [NextAuth.js v5](https://next-auth.js.org/) (Credentials Provider with encrypted passwords using bcrypt)
- **Real-time WebSockets**: [Pusher](https://pusher.com/) for live notifications and updates
- **File Storage**: [UploadThing](https://uploadthing.com/) for evidence and attachments
- **Email Delivery**: [Resend](https://resend.com/)

---

## 🏗️ 2. System Architecture

The application is structured as a full-stack Next.js application utilizing the App Router.

1. **Frontend (Client/Server Components)**:
   - Most UI components are Server Components fetching data directly via Prisma to ensure performance and security.
   - Interactive components (Kanban boards, forms, dynamic tables) use `"use client"` and communicate with the server via **Next.js Server Actions**.
2. **Backend (Server Actions & API Routes)**:
   - Business logic, data mutation, and RBAC validation occur securely inside `/src/actions`.
   - API Routes (`/api`) are reserved for external webhooks (like UploadThing) or core NextAuth endpoints.
3. **Database (Prisma & PostgreSQL)**:
   - Prisma acts as the single source of truth for the database schema, generating fully typed TypeScript clients.

---

## 🔐 3. Role-Based Access Control (RBAC)

### Switching workspaces

Admins can open the profile menu and choose **Admin**, **Manager** or **Employee**. Save edits first. Switching returns all tabs sharing the login to the dashboard. Fresh sign-ins start in the account's permanent role. Regular managers and employees keep their existing permissions.

An admin can lead a project, assign tasks to themselves or other admins, and use Employee mode to see personal assignments. Manual and AI planning use the same account IDs. For example, switch to Manager to create a project, assign yourself a task, then switch to Employee to open it from your task queue.

The server checks the permanent account role before accepting a workspace. Session permissions follow the active workspace. Changes are logged as `WORKSPACE_SWITCH`. The switch does not create a separate identity for approvals. Notifications and scheduled summaries stay attached to the account.

The system enforces strict RBAC at both the UI rendering level and the Server Action (mutation) level. The `isManagerOrAdmin()` utility found in `/src/lib/rbac.ts` is a critical gatekeeper.

### **ADMIN**

- **Capabilities**: Total control. Can manage Users (Create/Edit/Deactivate), oversee all Projects, view system Audit Logs, and permanently delete/wipe records.

### **MANAGER**

- **Capabilities**: Can create new Projects (assigned to themselves), manage Tasks and Subtasks, and assign work to Employees. Managers *cannot* see system-wide Audit Logs, create new Users, or manage global Security settings.

### **EMPLOYEE**

- **Capabilities**: Can view Projects they are assigned to, create and manage Subtasks for themselves, upload Deliverables (Attachments), and interact via Mission Logs (Comments). They *cannot* create Projects or top-level Tasks.

---

## 🔄 4. Core Workflows

### A. The Project Lifecycle

1. **Creation**: An `ADMIN` or `MANAGER` creates a new Project, assigning it to a specific Client and Manager.
2. **Task Delegation**: The Manager breaks the Project down into **Tasks** and assigns `EMPLOYEE`s to them.
3. **Subtask Granularity**: Employees (or Managers) create **Subtasks** under those Tasks to track granular progress (e.g., in a Kanban board).
4. **Execution & Evidence**: As work is completed, Employees upload **Attachments** (marked as `DELIVERABLE`) using UploadThing.
5. **Completion**: Tasks are moved to `COMPLETED`. Once all Tasks are completed, the Manager can mark the entire Project as `COMPLETED`.

### B. Real-Time Collaboration (Mission Logs & Notifications)

- **Comments**: Users communicate contextively on Tasks/Subtasks via the `Comment` model.
- **Pusher Notifications**: When a user is assigned to a Task/Subtask, a Server Action fires an event to Pusher. The user's UI instantly shows a notification toast and updates their notification bell in the Header.

### C. Archiving vs. Deletion

- **Soft Deletion**: Managers/Admins "Archive" projects. This sets `isArchived = true` and `deletedAt`. Archiving retains all data but hides it from active dashboards.
- **Permanent Deletion**: ONLY an `ADMIN` can permanently delete an already archived project.
- **Audit Logs**: Every major CRUD operation (Create Project, Archive, Restore, Delete) generates an immutable `AuditLog` entry for security tracking.

---

## 🗄️ 5. Database Schema Overview

The database is defined in `prisma/schema.prisma`. Key models include:

- `User`: Team members (Admins, Managers, Employees). Includes profile data (skills, bio).
- `Client`: External entities that Projects are built for. Includes corporate metrics (GST, CEO name, POCs).
- `Project`: The top-level container for work. Relates to a Client and a Manager.
- `Task`: A major phase of a Project. Can have multiple `TaskMember`s (Users assigned to it).
- `Subtask`: Granular actionable items. Assigned to a specific User. Features a drag-and-drop Kanban status.
- `Comment`: Tied to a Task or Subtask, representing team dialogue.
- `Attachment`: S3-backed URLs representing either `RESOURCE` (instructions) or `DELIVERABLE` (completed work).
- `AuditLog`: Immutable ledger of administrative and managerial actions.

---

## 📁 6. Project Directory Structure

```text
📁 erp/
 ├── 📁 prisma/               # Database schema and migration history
 │    └── schema.prisma       # Single source of truth for DB models
 ├── 📁 src/
 │    ├── 📁 actions/         # Server Actions (Mutations & DB writes)
 │    │    ├── admin/         # Audit & User management actions
 │    │    ├── project/       # Project, Task, Subtask, Comments CRUD
 │    │    └── auth/          # Password management, logout
 │    ├── 📁 app/             # Next.js App Router (Pages & Layouts)
 │    │    ├── (auth)/        # Login/Register UI
 │    │    ├── api/           # Webhooks and NextAuth routes
 │    │    ├── components/    # Reusable UI components (Modals, Tables, Forms)
 │    │    └── dashboard/     # The core application UI (Protected routes)
 │    ├── 📁 lib/             # Utilities (Prisma client, Pusher, Resend, RBAC config)
 │    └── 📁 utils/           # UploadThing helpers
 ├── .env.local               # Environment variables (not committed)
 ├── next.config.ts           # Next.js configuration
 └── package.json             # Dependencies & Scripts
```

---

## 🛠️ 7. Local Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- PostgreSQL Database instance (Local or Cloud like Neon/Supabase)

### Installation Steps

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Environment Variables**
   Create a `.env.local` file at the root. You will need access keys for third-party services:

   ```env
   # Database Connection
   DATABASE_URL="postgresql://user:password@host:port/database"

   # NextAuth Setup
   AUTH_SECRET="generate-a-random-secure-string"
   NEXTAUTH_URL="http://localhost:3000"
   AUTH_TRUST_HOST="true"

   # File Uploads (UploadThing)
   UPLOADTHING_TOKEN="your_uploadthing_token"

   # Realtime WebSockets (Pusher)
   NEXT_PUBLIC_PUSHER_KEY="your_pusher_key"
   NEXT_PUBLIC_PUSHER_CLUSTER="your_pusher_cluster"
   PUSHER_APP_ID="your_pusher_app_id"
   PUSHER_SECRET="your_pusher_secret"

   # Emails (Resend)
   RESEND_API_KEY="your_resend_api_key"
   ```

3. **Database Initialization**
   Generate the Prisma Client and push the schema to your database:

   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

4. **Run the Development Server**

   ```bash
   npm run dev
   ```

   Navigate to [http://localhost:3000](http://localhost:3000) to view the application.

---

## 📝 8. Coding Standards & Guidelines

- **Server Actions over API Routes**: Always use Server Actions in `/src/actions` for data mutations to take advantage of Next.js caching and revalidation features.
- **Security First**: Every Server Action MUST verify the user session and check `isManagerOrAdmin()` if the action is restricted.
- **Revalidate Aggressively**: After any mutation (Create, Update, Delete), call `revalidatePath()` to ensure the UI updates seamlessly without requiring a hard refresh.
- **Error Handling**: Server actions should return standardized objects, e.g., `{ success: boolean, message: string }`, which the client handles (often displaying via `react-hot-toast`).
