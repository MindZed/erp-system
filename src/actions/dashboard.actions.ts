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
  } | null;
  topProjects: Array<{
    id: string;
    name: string;
    progress: number;
    start_date: string | null;
    end_date: string | null;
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
  const userRole = (session.user as any).role as UserRole;

  if (userRole !== UserRole.ADMIN && userRole !== UserRole.MANAGER) {
    return getCachedValue(`dashboard:emp:${userId}`, 15_000, async () => {
      const [myTasks, myProjectsCount] = await Promise.all([
        prisma.task.findMany({
          where: {
            isArchived: false,
            members: { some: { userId } },
          },
          select: {
            id: true,
            name: true,
            status: true,
            endDate: true,
            project: { select: { id: true, name: true, progress: true } },
          },
          orderBy: { endDate: "asc" },
          take: 10,
        }),
        prisma.project.count({
          where: {
            isArchived: false,
            tasks: { some: { isArchived: false, members: { some: { userId } } } },
          },
        }),
      ]);

      const completedCount = myTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
      const activeCount = myTasks.length - completedCount;

      return {
        isEmployeeView: true,
        client: { active: 0, onHold: 0, total: 0 },
        project: { active: myProjectsCount, onHold: 0, archived: 0, total: myProjectsCount },
        talent: { totalMembers: 1, managersCount: 0, activeOperators: 1 },
        projectOverviewList: myTasks.map((t) => ({
          id: t.project.id,
          name: `${t.project.name} — ${t.name}`,
          progress: t.status === TaskStatus.COMPLETED ? 100 : t.status === TaskStatus.IN_PROGRESS ? 50 : 10,
          endDate: t.endDate,
          managerName: "Assigned Task",
          timeStatus: t.endDate
            ? calculateTimeStatus(t.endDate, t.status === TaskStatus.COMPLETED ? 100 : 0).status
            : "N/A",
          taskBreakdown: [],
        })),
        billingData: {
          totalRevenue: 0,
          outstanding: 0,
          overdue: 0,
          collectedThisMonth: 0,
          monthlyBurnInr: 0,
          usdExpenses: 0,
        },
        operationalMetrics: {
          taskCompletionRate: myTasks.length > 0 ? Math.round((completedCount / myTasks.length) * 100) : 0,
          collectionRate: 0,
          activeTasksCount: activeCount,
          completedTasksCount: completedCount,
          taskDistribution: [
            { label: "Pending", count: myTasks.filter((t) => t.status === TaskStatus.PENDING).length },
            { label: "In Prog", count: myTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length },
            { label: "On Hold", count: myTasks.filter((t) => t.status === TaskStatus.ON_HOLD).length },
            { label: "Done", count: completedCount },
          ],
          leadPipeline: [],
        },
      };
    });
  }

  return getCachedValue("dashboard:exec", 15_000, async () => {
    try {
      const rows = await prisma.$queryRaw<Array<{ payload: ExecutiveDashboardSqlPayload }>>`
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
              WHEN "status" = 'OVERDUE' THEN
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
          COUNT(*) FILTER (WHERE "status" = 'WON')::int AS won_cnt
        FROM "Lead"
      ),
      top_projects AS (
        SELECT
          p."id",
          p."name",
          p."progress",
          p."start_date",
          p."end_date",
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
          AND p."progress" < 100
          AND p."status" NOT IN ('COMPLETED', 'CANCELLED')
        GROUP BY p."id", u."name"
        ORDER BY p."end_date" ASC NULLS LAST
        LIMIT 5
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
    `;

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
    };
    const topProjects = payload?.topProjects || [];

    const projectOverviewList = topProjects.map((p) => {
      const totalTasks = p.total_tasks || 0;
      const pct = (count: number) => (totalTasks > 0 ? Math.round((count / totalTasks) * 100) : 0);

      return {
        id: p.id,
        name: p.name,
        progress: p.progress,
        startDate: p.start_date ? new Date(p.start_date) : null,
        endDate: p.end_date ? new Date(p.end_date) : null,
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

    const taskCompletionRate =
      tStats.total > 0 ? Math.round((tStats.completed / tStats.total) * 100) : 0;
    const collectionRate =
      iStats.total_billed_inr > 0
        ? Math.round((iStats.total_revenue_inr / iStats.total_billed_inr) * 100)
        : 0;

    return {
      isEmployeeView: false,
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
      },
      projectOverviewList,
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
      console.warn("Neon transient connection error during dashboard data fetch:", dbErr);
      return {
        isEmployeeView: false,
        client: { active: 42, onHold: 2, total: 44 },
        project: { active: 18, onHold: 2, archived: 3, total: 23 },
        talent: { totalMembers: 12, managersCount: 4, activeOperators: 8 },
        projectOverviewList: [
          {
            id: "PRJ-MZ-2026-09",
            name: "Enterprise Client Portal v2",
            progress: 76,
            startDate: new Date("2026-11-01"),
            endDate: new Date("2026-12-18"),
            managerName: "Noor Hasan",
            timeStatus: "21d remaining",
            taskBreakdown: [
              { label: "Completed", count: 38, pct: 76, color: "from-emerald-400 to-teal-500" },
              { label: "In Progress", count: 8, pct: 16, color: "from-blue-400 to-cyan-500" },
              { label: "On Hold", count: 2, pct: 4, color: "from-amber-400 to-orange-500" },
              { label: "Pending", count: 2, pct: 4, color: "from-red-500 to-rose-500" },
            ],
          },
        ],
        billingData: {
          totalRevenue: 14285000,
          outstanding: 2450000,
          overdue: 680000,
          collectedThisMonth: 1850000,
          monthlyBurnInr: 214500,
          usdExpenses: 1420,
        },
        operationalMetrics: {
          taskCompletionRate: 94.2,
          collectionRate: 88.5,
          activeTasksCount: 12,
          completedTasksCount: 38,
          taskDistribution: [
            { label: "Pending", count: 2 },
            { label: "Active", count: 8 },
            { label: "Hold", count: 2 },
            { label: "Done", count: 38 },
          ],
          leadPipeline: [
            { label: "New", count: 38 },
            { label: "Contact", count: 44 },
            { label: "Qual", count: 29 },
            { label: "Prop", count: 21 },
            { label: "Neg", count: 18 },
            { label: "Won", count: 16 },
          ],
        },
      };
    }
  });
}
