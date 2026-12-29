"use server";

import prisma from "@/lib/prisma";
import { TaskStatus, UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { getCachedValue } from "@/lib/perf-cache";

const calculateTimeStatus = (
  endDate: Date | string,
  progress: number
): { status: string; isOverdue: boolean } => {
  const now = new Date();
  const end = new Date(endDate);

  if (progress === 100) {
    return { status: "Completed", isOverdue: false };
  }

  const diffTime = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { status: `${Math.abs(diffDays)}d over`, isOverdue: true };
  }
  return { status: `${diffDays}d remaining`, isOverdue: false };
};

const formatDDMMYYYY = (date: Date | string | null | undefined): string => {
  if (!date) return "--";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "--";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
};

interface ExecutiveDashboardSqlPayload {
  client: { total: number; active: number; on_hold: number } | null;
  project: { total: number; archived: number; active: number; on_hold: number } | null;
  user: { total_members: number; managers_count: number; active_operators: number } | null;
  task: { total: number; completed: number; pending: number; in_progress: number; on_hold: number } | null;
  invoice: {
    total_billed_inr: number;
    total_revenue_inr: number;
    collected_this_month_inr: number;
    outstanding_inr: number;
    overdue_inr: number;
  } | null;
  expense: { monthly_burn_inr: number; usd_expenses: number } | null;
  lead: {
    new_cnt: number;
    contacted_cnt: number;
    qualified_cnt: number;
    proposal_cnt: number;
    negotiation_cnt: number;
    won_cnt: number;
    total_active: number;
  } | null;
  topProjects: Array<{
    id: string;
    name: string;
    progress: number;
    start_date: string | null;
    end_date: string | null;
    budget_amount: number | null;
    currency: string | null;
    manager_name: string | null;
    total_tasks: number;
    done_tasks: number;
    in_prog_tasks: number;
    hold_tasks: number;
    pending_tasks: number;
  }> | null;
}

export async function fetchDashboardData() {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    throw new Error("Authentication required.");
  }

  const userId = session.user.id;
  const userRole = ((session.user as any).role || UserRole.EMPLOYEE) as UserRole;
  const userName = session.user.name || "Operator";

  // ==========================================
  // 1. EMPLOYEE & INTERN ROLE VIEW (Personal Workstation)
  // ==========================================
  if (userRole === UserRole.EMPLOYEE) {
    return getCachedValue(`dashboard:emp:${userId}`, 15_000, async () => {
      const [myTasks, myProjects] = await Promise.all([
        prisma.task.findMany({
          where: {
            isArchived: false,
            members: { some: { userId } },
          },
          select: {
            id: true,
            name: true,
            status: true,
            startDate: true,
            endDate: true,
            projectId: true,
            project: {
              select: {
                id: true,
                name: true,
                progress: true,
                manager: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: [{ status: "asc" }, { endDate: "asc" }],
          take: 20,
        }),
        prisma.project.findMany({
          where: {
            isArchived: false,
            tasks: { some: { isArchived: false, members: { some: { userId } } } },
          },
          select: {
            id: true,
            name: true,
            progress: true,
            status: true,
            startDate: true,
            endDate: true,
            manager: { select: { id: true, name: true } },
            tasks: {
              where: { isArchived: false },
              select: {
                id: true,
                name: true,
                status: true,
                members: { select: { user: { select: { id: true, name: true } } } },
              },
            },
          },
          orderBy: { endDate: "asc" },
          take: 6,
        }),
      ]);

      const completedCount = myTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
      const openCount = myTasks.length - completedCount;
      const personalVelocity = myTasks.length > 0 ? Math.round((completedCount / myTasks.length) * 100) : 0;

      // Extract task ids for comment stream
      const taskIds = myTasks.map((t) => t.id);
      const recentComments = taskIds.length > 0
        ? await prisma.comment.findMany({
            where: { taskId: { in: taskIds } },
            select: {
              id: true,
              content: true,
              createdAt: true,
              author: { select: { id: true, name: true } },
              task: { select: { id: true, name: true, projectId: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 5,
          })
        : [];

      // Format Employee Task Queue
      const myTaskQueue = myTasks.map((t) => {
        const timeInfo = t.endDate
          ? calculateTimeStatus(t.endDate, t.status === TaskStatus.COMPLETED ? 100 : 0)
          : { status: "No deadline", isOverdue: false };
        return {
          id: t.id,
          name: t.name,
          projectId: t.projectId,
          projectName: t.project?.name || "Project",
          status: t.status,
          endDate: t.endDate,
          dateFormatted: formatDDMMYYYY(t.endDate),
          timeStatus: timeInfo.status,
          isOverdue: timeInfo.isOverdue,
          managerName: t.project?.manager?.name || "Assigned Lead",
        };
      });

      // Featured Assigned Project
      const featured = myProjects.length > 0 ? {
        id: myProjects[0].id,
        name: myProjects[0].name,
        progress: myProjects[0].progress,
        startDate: myProjects[0].startDate,
        endDate: myProjects[0].endDate,
        totalTasks: myProjects[0].tasks.length,
        doneTasks: myProjects[0].tasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
        managerName: myProjects[0].manager?.name || "Assigned Lead",
        timeStatus: myProjects[0].endDate
          ? calculateTimeStatus(myProjects[0].endDate, myProjects[0].progress).status
          : "N/A",
        teamMembers: Array.from(
          new Set(
            myProjects[0].tasks
              .flatMap((t) => t.members.map((m) => m.user?.name))
              .filter(Boolean) as string[]
          )
        ),
      } : null;

      // Format assigned projects list
      const formattedMyProjects = myProjects.map((p) => {
        const myTasksInProject = myTasks.filter((t) => t.projectId === p.id);
        const myClosedInProject = myTasksInProject.filter((t) => t.status === TaskStatus.COMPLETED).length;
        return {
          id: p.id,
          name: p.name,
          progress: p.progress,
          endDate: p.endDate,
          managerName: p.manager?.name || "Lead",
          myTasksCount: myTasksInProject.length,
          myClosedTasksCount: myClosedInProject,
          timeStatus: p.endDate ? calculateTimeStatus(p.endDate, p.progress).status : "N/A",
        };
      });

      return {
        role: "EMPLOYEE",
        isEmployeeView: true,
        userName,
        telemetry: {
          assignedProjectsCount: myProjects.length,
          openTasksCount: openCount,
          completedTasksCount: completedCount,
          personalVelocity,
        },
        featuredProject: featured,
        myTaskQueue,
        myProjects: formattedMyProjects,
        recentComments: recentComments.map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: formatDDMMYYYY(c.createdAt),
          authorName: c.author?.name || "Colleague",
          taskName: c.task?.name || "Task",
          projectId: c.task?.projectId || "",
        })),
        operationalMetrics: {
          taskCompletionRate: personalVelocity,
          collectionRate: 0,
          activeTasksCount: openCount,
          completedTasksCount: completedCount,
          totalLeads: 0,
          taskDistribution: [
            { label: "Pending", count: myTasks.filter((t) => t.status === TaskStatus.PENDING).length },
            { label: "In Prog", count: myTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length },
            { label: "On Hold", count: myTasks.filter((t) => t.status === TaskStatus.ON_HOLD).length },
            { label: "Done", count: completedCount },
          ],
          leadPipeline: [],
        },
        // Legacy safe defaults (strict zero leakage)
        client: { active: 0, onHold: 0, total: 0 },
        project: { active: myProjects.length, onHold: 0, archived: 0, total: myProjects.length },
        talent: { totalMembers: 1, managersCount: 0, activeOperators: 1, membersList: [] },
        projectOverviewList: [],
        milestones: [],
        renewals: [],
        teamMembers: [],
        outreachToday: { sent: 0, limit: 20 },
        totalPipelineVolume: 0,
        billingData: {
          totalRevenue: 0,
          outstanding: 0,
          overdue: 0,
          collectedThisMonth: 0,
          monthlyBurnInr: 0,
          usdExpenses: 0,
        },
      };
    });
  }

  // ==========================================
  // 2. MANAGER ROLE VIEW (Project Delivery Cockpit)
  // ==========================================
  if (userRole === UserRole.MANAGER) {
    return getCachedValue(`dashboard:mgr:${userId}`, 15_000, async () => {
      const managedProjects = await prisma.project.findMany({
        where: {
          isArchived: false,
          managerId: userId,
        },
        select: {
          id: true,
          name: true,
          progress: true,
          status: true,
          startDate: true,
          endDate: true,
          clientId: true,
          client: { select: { id: true, name: true } },
          tasks: {
            where: { isArchived: false },
            select: {
              id: true,
              name: true,
              status: true,
              endDate: true,
              members: { select: { user: { select: { id: true, name: true } } } },
            },
            orderBy: { endDate: "asc" },
          },
        },
        orderBy: { endDate: "asc" },
        take: 8,
      });

      const clientIds = new Set(managedProjects.map((p) => p.clientId).filter(Boolean));
      const activeManagedProjects = managedProjects.filter(
        (p) => p.status !== "COMPLETED" && p.status !== "CANCELLED"
      );

      const allTasks = managedProjects.flatMap((p) => p.tasks);
      const totalTasksCount = allTasks.length;
      const completedTasksCount = allTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
      const inProgTasksCount = allTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length;
      const pendingTasksCount = allTasks.filter((t) => t.status === TaskStatus.PENDING).length;
      const holdTasksCount = allTasks.filter((t) => t.status === TaskStatus.ON_HOLD).length;
      const openTasksCount = totalTasksCount - completedTasksCount;
      const teamVelocity = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

      // Calculate team workload distribution
      const memberWorkloadMap = new Map<string, { id: string; name: string; openTasks: number; completedTasks: number }>();
      allTasks.forEach((t) => {
        t.members.forEach((m) => {
          if (m.user?.id) {
            const existing = memberWorkloadMap.get(m.user.id) || {
              id: m.user.id,
              name: m.user.name || "Operator",
              openTasks: 0,
              completedTasks: 0,
            };
            if (t.status === TaskStatus.COMPLETED) {
              existing.completedTasks++;
            } else {
              existing.openTasks++;
            }
            memberWorkloadMap.set(m.user.id, existing);
          }
        });
      });
      const teamWorkload = Array.from(memberWorkloadMap.values());
      const teamMembersList = teamWorkload.map((m) => m.name);

      // Featured managed project
      const featured = managedProjects.length > 0 ? {
        id: managedProjects[0].id,
        name: managedProjects[0].name,
        progress: managedProjects[0].progress,
        startDate: managedProjects[0].startDate,
        endDate: managedProjects[0].endDate,
        totalTasks: managedProjects[0].tasks.length,
        doneTasks: managedProjects[0].tasks.filter((t) => t.status === TaskStatus.COMPLETED).length,
        clientName: managedProjects[0].client?.name || "Direct Client",
        managerName: userName,
        timeStatus: managedProjects[0].endDate
          ? calculateTimeStatus(managedProjects[0].endDate, managedProjects[0].progress).status
          : "N/A",
        teamMembers: Array.from(
          new Set(
            managedProjects[0].tasks
              .flatMap((t) => t.members.map((m) => m.user?.name))
              .filter(Boolean) as string[]
          )
        ),
      } : null;

      // Upcoming milestones across managed projects
      const managerMilestones = allTasks
        .filter((t) => t.status !== TaskStatus.COMPLETED && t.endDate)
        .sort((a, b) => new Date(a.endDate!).getTime() - new Date(b.endDate!).getTime())
        .slice(0, 5)
        .map((t) => {
          const assignee = t.members[0]?.user?.name || "Unassigned";
          return {
            id: t.id,
            date: formatDDMMYYYY(t.endDate),
            title: t.name,
            assignee,
            status: t.status === TaskStatus.IN_PROGRESS
              ? "IN PROGRESS"
              : t.status === TaskStatus.ON_HOLD
              ? "ON HOLD"
              : "QUEUED",
            statusClass: t.status === TaskStatus.IN_PROGRESS
              ? "bg-status-info/10 text-status-info border-status-info/20"
              : t.status === TaskStatus.ON_HOLD
              ? "bg-status-warning/10 text-status-warning border-status-warning/20"
              : "bg-surface-elevated text-text-muted border-border-subtle",
            dotClass: t.status === TaskStatus.IN_PROGRESS
              ? "bg-primary-container"
              : t.status === TaskStatus.ON_HOLD
              ? "bg-status-warning"
              : "bg-text-muted",
          };
        });

      // Formatted managed projects queue
      const formattedManagedProjects = managedProjects.map((p) => {
        const total = p.tasks.length;
        const done = p.tasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
        return {
          id: p.id,
          name: p.name,
          progress: p.progress,
          startDate: p.startDate,
          endDate: p.endDate,
          clientName: p.client?.name || "Direct Client",
          totalTasks: total,
          doneTasks: done,
          timeStatus: p.endDate ? calculateTimeStatus(p.endDate, p.progress).status : "N/A",
        };
      });

      return {
        role: "MANAGER",
        isEmployeeView: false,
        userName,
        telemetry: {
          managedClientsCount: clientIds.size,
          managedProjectsCount: activeManagedProjects.length,
          teamVelocity,
          activeTeamSize: teamMembersList.length,
        },
        featuredProject: featured,
        milestones: managerMilestones,
        teamWorkload,
        managedProjectsList: formattedManagedProjects,
        operationalMetrics: {
          taskCompletionRate: teamVelocity,
          collectionRate: 0,
          activeTasksCount: openTasksCount,
          completedTasksCount: completedTasksCount,
          totalLeads: 0,
          taskDistribution: [
            { label: "Pending", count: pendingTasksCount },
            { label: "In Prog", count: inProgTasksCount },
            { label: "On Hold", count: holdTasksCount },
            { label: "Done", count: completedTasksCount },
          ],
          leadPipeline: [],
        },
        // Safe fallbacks (Strictly NO revenue/expenses/burn or sales leads leakage)
        client: { active: clientIds.size, onHold: 0, total: clientIds.size },
        project: {
          active: activeManagedProjects.length,
          onHold: 0,
          archived: 0,
          total: managedProjects.length,
        },
        talent: {
          totalMembers: teamMembersList.length,
          managersCount: 1,
          activeOperators: teamMembersList.length,
          membersList: teamMembersList,
        },
        projectOverviewList: [],
        renewals: [],
        teamMembers: teamMembersList,
        outreachToday: { sent: 0, limit: 20 },
        totalPipelineVolume: 0,
        billingData: {
          totalRevenue: 0,
          outstanding: 0,
          overdue: 0,
          collectedThisMonth: 0,
          monthlyBurnInr: 0,
          usdExpenses: 0,
        },
      };
    });
  }

  return getCachedValue("dashboard:exec", 15_000, async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const [
        rows,
        upcomingTasks,
        companyRenewals,
        externalRenewals,
        activeStaff,
        outreachToday,
      ] = await Promise.all([
        prisma.$queryRaw<Array<{ payload: ExecutiveDashboardSqlPayload }>>`
          WITH
          client_stats AS (
            SELECT
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS active,
              COUNT(*) FILTER (WHERE "status" = 'ON_HOLD')::int AS on_hold
            FROM "Client"
            WHERE "isArchived" = false
          ),
          project_stats AS (
            SELECT
              COUNT(*) FILTER (WHERE "isArchived" = false)::int AS total,
              COUNT(*) FILTER (WHERE "isArchived" = true)::int AS archived,
              COUNT(*) FILTER (WHERE "isArchived" = false AND "status" IN ('ACTIVE', 'PENDING', 'DELAYED'))::int AS active,
              COUNT(*) FILTER (WHERE "isArchived" = false AND "status" = 'ON_HOLD')::int AS on_hold
            FROM "Project"
          ),
          user_stats AS (
            SELECT
              COUNT(*)::int AS total_members,
              COUNT(*) FILTER (WHERE "role" IN ('ADMIN', 'MANAGER'))::int AS managers_count,
              COUNT(*) FILTER (WHERE "role" = 'EMPLOYEE')::int AS active_operators
            FROM "User"
            WHERE "isActive" = true
          ),
          task_stats AS (
            SELECT
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE t."status" = 'COMPLETED')::int AS completed,
              COUNT(*) FILTER (WHERE t."status" = 'PENDING')::int AS pending,
              COUNT(*) FILTER (WHERE t."status" = 'IN_PROGRESS')::int AS in_progress,
              COUNT(*) FILTER (WHERE t."status" = 'ON_HOLD')::int AS on_hold
            FROM "Task" t
            INNER JOIN "Project" p ON p."id" = t."projectId"
            WHERE t."isArchived" = false AND p."isArchived" = false
          ),
          invoice_norm AS (
            SELECT
              "status",
              "totalAmount",
              "amountPaid",
              "dueDate",
              COALESCE("baseTotalAmount", "totalAmount" * COALESCE("exchangeRateToBase", 1)) AS base_total,
              COALESCE("paidAt", "updatedAt") AS effective_paid_at
            FROM "Invoice"
            WHERE "status" <> 'CANCELLED'
          ),
          invoice_stats AS (
            SELECT
              COALESCE(SUM(base_total), 0)::float8 AS total_billed_inr,
              COALESCE(SUM(
                CASE
                  WHEN "status" = 'PAID' THEN base_total
                  WHEN "status" IN ('SENT', 'OVERDUE', 'PARTIALLY_PAID') THEN
                    base_total * (CASE WHEN "totalAmount" > 0 THEN LEAST(1, "amountPaid" / "totalAmount") ELSE 0 END)
                  ELSE 0
                END
              ), 0)::float8 AS total_revenue_inr,
              COALESCE(SUM(
                CASE
                  WHEN "status" = 'PAID' AND DATE_TRUNC('month', effective_paid_at) = DATE_TRUNC('month', NOW())
                  THEN base_total
                  ELSE 0
                END
              ), 0)::float8 AS collected_this_month_inr,
              COALESCE(SUM(
                CASE
                  WHEN "status" IN ('SENT', 'OVERDUE', 'PARTIALLY_PAID') THEN
                    GREATEST(0, base_total - base_total * (CASE WHEN "totalAmount" > 0 THEN LEAST(1, "amountPaid" / "totalAmount") ELSE 0 END))
                  ELSE 0
                END
              ), 0)::float8 AS outstanding_inr,
              COALESCE(SUM(
                CASE
                  WHEN "status" IN ('SENT', 'PARTIALLY_PAID', 'OVERDUE') AND "dueDate" < (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::date THEN
                    GREATEST(0, base_total - base_total * (CASE WHEN "totalAmount" > 0 THEN LEAST(1, "amountPaid" / "totalAmount") ELSE 0 END))
                  ELSE 0
                END
              ), 0)::float8 AS overdue_inr
            FROM invoice_norm
          ),
          expense_stats AS (
            SELECT
              (
                COALESCE((SELECT SUM("baseAmount" * CASE WHEN "billingCycle" = 'YEARLY' THEN 1.0/12.0 WHEN "billingCycle" = 'QUARTERLY' THEN 1.0/3.0 ELSE 1.0 END) FROM "CompanyExpense" WHERE "isArchived" = false), 0)
                +
                COALESCE((SELECT SUM(COALESCE("baseCost", "cost" * COALESCE("exchangeRateToBase", 1)) * CASE WHEN "billingCycle" = 'YEARLY' THEN 1.0/12.0 ELSE 1.0 END) FROM "ExternalDependency" WHERE "isArchived" = false), 0)
              )::float8 AS monthly_burn_inr,
              (
                COALESCE((SELECT SUM("amount") FROM "CompanyExpense" WHERE "isArchived" = false AND "currency" = 'USD'), 0)
                +
                COALESCE((SELECT SUM("cost") FROM "ExternalDependency" WHERE "isArchived" = false AND "currency" = 'USD'), 0)
              )::float8 AS usd_expenses
          ),
          lead_stats AS (
            SELECT
              COUNT(*) FILTER (WHERE "status" = 'NEW')::int AS new_cnt,
              COUNT(*) FILTER (WHERE "status" = 'CONTACTED')::int AS contacted_cnt,
              COUNT(*) FILTER (WHERE "status" = 'QUALIFIED')::int AS qualified_cnt,
              COUNT(*) FILTER (WHERE "status" = 'PROPOSAL')::int AS proposal_cnt,
              COUNT(*) FILTER (WHERE "status" = 'NEGOTIATION')::int AS negotiation_cnt,
              COUNT(*) FILTER (WHERE "status" = 'WON')::int AS won_cnt,
              COUNT(*) FILTER (WHERE "status" <> 'ARCHIVED')::int AS total_active
            FROM "Lead"
          ),
          top_projects AS (
            SELECT
              p."id",
              p."name",
              p."progress",
              p."start_date",
              p."end_date",
              p."budgetAmount" AS budget_amount,
              p."currency",
              u."name" AS manager_name,
              COUNT(t."id")::int AS total_tasks,
              COUNT(t."id") FILTER (WHERE t."status" = 'COMPLETED')::int AS done_tasks,
              COUNT(t."id") FILTER (WHERE t."status" = 'IN_PROGRESS')::int AS in_prog_tasks,
              COUNT(t."id") FILTER (WHERE t."status" = 'ON_HOLD')::int AS hold_tasks,
              COUNT(t."id") FILTER (WHERE t."status" = 'PENDING')::int AS pending_tasks
            FROM "Project" p
            LEFT JOIN "User" u ON u."id" = p."managerId"
            LEFT JOIN "Task" t ON t."projectId" = p."id" AND t."isArchived" = false
            WHERE p."isArchived" = false
              AND p."status" NOT IN ('COMPLETED', 'CANCELLED')
            GROUP BY p."id", u."name"
            ORDER BY p."end_date" ASC NULLS LAST
            LIMIT 6
          )
          SELECT json_build_object(
            'client', (SELECT row_to_json(client_stats) FROM client_stats),
            'project', (SELECT row_to_json(project_stats) FROM project_stats),
            'user', (SELECT row_to_json(user_stats) FROM user_stats),
            'task', (SELECT row_to_json(task_stats) FROM task_stats),
            'invoice', (SELECT row_to_json(invoice_stats) FROM invoice_stats),
            'expense', (SELECT row_to_json(expense_stats) FROM expense_stats),
            'lead', (SELECT row_to_json(lead_stats) FROM lead_stats),
            'topProjects', COALESCE((SELECT json_agg(row_to_json(top_projects)) FROM top_projects), '[]'::json)
          ) AS payload
        `,
        // Immediate upcoming tasks
        prisma.task.findMany({
          where: {
            isArchived: false,
            status: { in: [TaskStatus.IN_PROGRESS, TaskStatus.PENDING, TaskStatus.ON_HOLD] },
            project: { isArchived: false },
          },
          include: {
            project: { select: { id: true, name: true } },
            members: { include: { user: { select: { name: true } } } },
          },
          orderBy: { endDate: "asc" },
          take: 4,
        }),
        // Company Expense Renewals
        prisma.companyExpense.findMany({
          where: {
            isArchived: false,
            nextRenewalDate: { not: null },
          },
          select: {
            id: true,
            title: true,
            amount: true,
            currency: true,
            nextRenewalDate: true,
          },
          orderBy: { nextRenewalDate: "asc" },
          take: 4,
        }),
        // External Dependency Renewals
        prisma.externalDependency.findMany({
          where: {
            isArchived: false,
            nextRenewalDate: { not: null },
          },
          select: {
            id: true,
            name: true,
            cost: true,
            currency: true,
            nextRenewalDate: true,
          },
          orderBy: { nextRenewalDate: "asc" },
          take: 4,
        }),
        // Active staff members
        prisma.user.findMany({
          where: { isActive: true },
          select: { id: true, name: true, role: true, designation: true },
          orderBy: { createdAt: "asc" },
          take: 8,
        }),
        // Today's email outreach count
        prisma.dailyOutreachCounter.findFirst({
          where: { date: today, channel: "EMAIL" },
        }),
      ]);

      const payload = rows[0]?.payload;
      const cStats = payload?.client || { total: 0, active: 0, on_hold: 0 };
      const pStats = payload?.project || { total: 0, archived: 0, active: 0, on_hold: 0 };
      const uStats = payload?.user || { total_members: 0, managers_count: 0, active_operators: 0 };
      const tStats = payload?.task || { total: 0, completed: 0, pending: 0, in_progress: 0, on_hold: 0 };
      const iStats = payload?.invoice || {
        total_billed_inr: 0,
        total_revenue_inr: 0,
        collected_this_month_inr: 0,
        outstanding_inr: 0,
        overdue_inr: 0,
      };
      const eStats = payload?.expense || { monthly_burn_inr: 0, usd_expenses: 0 };
      const lStats = payload?.lead || {
        new_cnt: 0,
        contacted_cnt: 0,
        qualified_cnt: 0,
        proposal_cnt: 0,
        negotiation_cnt: 0,
        won_cnt: 0,
        total_active: 0,
      };
      const topProjects = payload?.topProjects || [];

      // Calculate total pipeline budget volume from active projects
      let totalPipelineVolume = 0;
      topProjects.forEach((p) => {
        if (p.budget_amount) {
          totalPipelineVolume += p.budget_amount;
        }
      });

      const projectOverviewList = topProjects.map((p) => {
        const totalTasks = p.total_tasks || 0;
        const pct = (count: number) => (totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0);

        return {
          id: p.id,
          name: p.name,
          progress: p.progress,
          startDate: p.start_date ? new Date(p.start_date) : null,
          endDate: p.end_date ? new Date(p.end_date) : null,
          budgetAmount: p.budget_amount,
          currency: p.currency || "INR",
          totalTasks,
          doneTasks: p.done_tasks,
          managerName: p.manager_name || "Unassigned",
          timeStatus: p.end_date ? calculateTimeStatus(p.end_date, p.progress).status : "N/A",
          taskBreakdown: [
            { label: "Completed", count: p.done_tasks, pct: pct(p.done_tasks), color: "from-emerald-400 to-teal-500" },
            { label: "In Progress", count: p.in_prog_tasks, pct: pct(p.in_prog_tasks), color: "from-blue-400 to-cyan-500" },
            { label: "On Hold", count: p.hold_tasks, pct: pct(p.hold_tasks), color: "from-amber-400 to-orange-500" },
            { label: "Pending", count: p.pending_tasks, pct: pct(p.pending_tasks), color: "from-red-500 to-rose-500" },
          ],
        };
      });

      // Format real upcoming task milestones
      const milestones = upcomingTasks.map((t) => {
        const assignee = t.members[0]?.user?.name || "Unassigned";
        return {
          id: t.id,
          date: formatDDMMYYYY(t.endDate),
          title: `${t.project.name} — ${t.name}`,
          assignee,
          status: t.status === TaskStatus.IN_PROGRESS
            ? "IN PROGRESS"
            : t.status === TaskStatus.ON_HOLD
            ? "ON HOLD"
            : "QUEUED",
          statusClass: t.status === TaskStatus.IN_PROGRESS
            ? "bg-status-info/10 text-status-info border-status-info/20"
            : t.status === TaskStatus.ON_HOLD
            ? "bg-status-warning/10 text-status-warning border-status-warning/20"
            : "bg-surface-elevated text-text-muted border-border-subtle",
          dotClass: t.status === TaskStatus.IN_PROGRESS
            ? "bg-primary-container"
            : t.status === TaskStatus.ON_HOLD
            ? "bg-status-warning"
            : "bg-text-muted",
        };
      });

      // Combine real renewals from both CompanyExpense and ExternalDependency
      const allRenewalsRaw = [
        ...companyRenewals.map((r) => ({
          id: r.id,
          name: r.title,
          amount: r.amount,
          currency: r.currency,
          date: new Date(r.nextRenewalDate!),
        })),
        ...externalRenewals.map((r) => ({
          id: r.id,
          name: r.name,
          amount: r.cost,
          currency: r.currency,
          date: new Date(r.nextRenewalDate!),
        })),
      ].sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 4);

      const renewals = allRenewalsRaw.map((r) => {
        const diffDays = Math.ceil((r.date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return {
          id: r.id,
          name: r.name,
          daysLeft: diffDays < 0 ? "Expired" : `${diffDays}d`,
          badgeClass: diffDays <= 7
            ? "bg-status-danger/10 text-status-danger border-status-danger/20"
            : diffDays <= 14
            ? "bg-status-warning/10 text-status-warning border-status-warning/20"
            : "bg-surface-elevated text-text-muted border-border-subtle",
          date: formatDDMMYYYY(r.date),
          amount: `${r.currency === "USD" ? "$" : "₹"}${r.amount.toLocaleString("en-IN")}`,
        };
      });

      const taskCompletionRate =
        tStats.total > 0 ? Math.round((tStats.completed / tStats.total) * 100) : 0;
      const collectionRate =
        iStats.total_billed_inr > 0
          ? Math.round((iStats.total_revenue_inr / iStats.total_billed_inr) * 100)
          : 0;

      return {
        role: "ADMIN",
        isEmployeeView: false,
        userName,
        client: { active: cStats.active, onHold: cStats.on_hold, total: cStats.total },
        project: {
          active: pStats.active,
          onHold: pStats.on_hold,
          archived: pStats.archived,
          total: pStats.total,
        },
        talent: {
          totalMembers: uStats.total_members,
          managersCount: uStats.managers_count,
          activeOperators: uStats.active_operators,
          membersList: activeStaff.map((u) => u.name || "Team Member"),
        },
        projectOverviewList,
        milestones,
        renewals,
        teamMembers: activeStaff.map((u) => u.name || "Team Member"),
        outreachToday: {
          sent: outreachToday?.count ?? 0,
          limit: 20,
        },
        totalPipelineVolume,
        billingData: {
          totalRevenue: Math.round(iStats.total_revenue_inr),
          outstanding: Math.round(iStats.outstanding_inr),
          overdue: Math.round(iStats.overdue_inr),
          collectedThisMonth: Math.round(iStats.collected_this_month_inr),
          monthlyBurnInr: Math.round(eStats.monthly_burn_inr),
          usdExpenses: Number(eStats.usd_expenses.toFixed(2)),
        },
        operationalMetrics: {
          taskCompletionRate,
          collectionRate,
          activeTasksCount: tStats.total - tStats.completed,
          completedTasksCount: tStats.completed,
          totalLeads: lStats.total_active,
          taskDistribution: [
            { label: "Pending", count: tStats.pending },
            { label: "Active", count: tStats.in_progress },
            { label: "Hold", count: tStats.on_hold },
            { label: "Done", count: tStats.completed },
          ],
          leadPipeline: [
            { label: "New", count: lStats.new_cnt },
            { label: "Contact", count: lStats.contacted_cnt },
            { label: "Qual", count: lStats.qualified_cnt },
            { label: "Prop", count: lStats.proposal_cnt },
            { label: "Neg", count: lStats.negotiation_cnt },
            { label: "Won", count: lStats.won_cnt },
          ],
        },
      };
    } catch (dbErr) {
      console.warn("Database error during dashboard data fetch:", dbErr);
      // Clean, honest zeroed fallback (strictly ZERO mock data)
      return {
        role: "ADMIN",
        isEmployeeView: false,
        userName,
        client: { active: 0, onHold: 0, total: 0 },
        project: { active: 0, onHold: 0, archived: 0, total: 0 },
        talent: { totalMembers: 0, managersCount: 0, activeOperators: 0, membersList: [] },
        projectOverviewList: [],
        milestones: [],
        renewals: [],
        teamMembers: [],
        outreachToday: { sent: 0, limit: 20 },
        totalPipelineVolume: 0,
        billingData: {
          totalRevenue: 0,
          outstanding: 0,
          overdue: 0,
          collectedThisMonth: 0,
          monthlyBurnInr: 0,
          usdExpenses: 0,
        },
        operationalMetrics: {
          taskCompletionRate: 0,
          collectionRate: 0,
          activeTasksCount: 0,
          completedTasksCount: 0,
          totalLeads: 0,
          taskDistribution: [],
          leadPipeline: [],
        },
      };
    }
  });
}
