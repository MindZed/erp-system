import type { UserRole } from "@prisma/client";
import type { Prisma, PrismaClient } from "@prisma/client";
import { schema, validate, type Plan } from "./plan";

export class InputError extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new InputError(message);
}
const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? "";
const date = (value: string) => (value ? new Date(value) : null);

export async function access(
  db: Prisma.TransactionClient,
  userId: string,
  targetId: string | null,
  workspace?: UserRole,
) {
  check(
    targetId === null || (typeof targetId === "string" && targetId.length > 0),
    "Invalid project.",
  );
  const user = await db.user.findFirst({
    where: { id: userId, isActive: true },
    select: { role: true },
  });
  check(
    user && ["ADMIN", "MANAGER"].includes(user.role),
    "Admin or project manager access required.",
  );
  const role = workspace ?? user.role;
  check(
    role === user.role || (user.role === "ADMIN" && role === "MANAGER"),
    "Workspace unavailable.",
  );
  const project = targetId
    ? await db.project.findFirst({
        where: {
          id: targetId,
          isArchived: false,
          status: { notIn: ["COMPLETED", "CANCELLED"] },
          ...(role === "MANAGER" ? { managerId: userId } : {}),
        },
        select: {
          name: true,
          description: true,
          clientId: true,
          managerId: true,
          priority: true,
          startDate: true,
          endDate: true,
          currency: true,
          executionBudget: true,
          tasks: {
            where: { isArchived: false },
            select: { name: true, plannedAmount: true },
          },
        },
      })
    : null;
  check(!targetId || project, "Project unavailable or read-only.");
  const fixed = project && {
    name: project.name,
    description: project.description ?? "",
    clientId: project.clientId,
    managerId: project.managerId,
    priority: project.priority,
    start: day(project.startDate),
    end: day(project.endDate),
    currency: project.currency,
    budget:
      project.executionBudget === null
        ? null
        : Math.max(
            0,
            project.executionBudget -
              project.tasks.reduce((sum, t) => sum + (t.plannedAmount ?? 0), 0),
          ),
  };
  return {
    role,
    fixed,
    existing: project?.tasks.map((t) => t.name) ?? [],
  };
}

export async function eligibility(
  db: Prisma.TransactionClient,
  userId: string,
  targetId: string | null,
  p: Plan,
  workspace?: UserRole,
) {
  const ctx = await access(db, userId, targetId, workspace);
  if (ctx.fixed) {
    check(
      ctx.fixed.managerId === p.managerId &&
        ctx.fixed.clientId === p.clientId &&
        ctx.fixed.currency === p.currency,
      "Project details changed. Reload the assistant.",
    );
    Object.assign(p, ctx.fixed);
  } else {
    check(
      ctx.role === "ADMIN" || userId === p.managerId,
      "Managers must manage their own projects.",
    );
    check(
      await db.client.count({
        where: { id: p.clientId, status: "ACTIVE", isArchived: false },
      }),
      "Select an active client.",
    );
  }
  const staff = await db.user.findMany({
    where: { id: { in: [...p.team, p.managerId] }, isActive: true },
    select: { id: true, role: true, department: true, designation: true },
  });
  check(
    staff.some((u) => u.id === p.managerId && u.role !== "EMPLOYEE"),
    "Select an active manager.",
  );
  check(
    p.team.every((id) =>
      staff.some(
        (u) => u.id === id && (u.role !== "MANAGER" || u.id === p.managerId),
      ),
    ),
    "Reselect eligible staff.",
  );
  return { ...ctx, staff };
}

export async function approve(
  db: PrismaClient,
  userId: string,
  id: string,
  revision: number,
  workspace?: UserRole,
) {
  return db.$transaction(
    async (tx) => {
      const draft = await tx.aIProjectDraft.findFirst({
        where: { id, userId },
      });
      check(draft, "Draft unavailable.");
      if (draft.approvedProjectId)
        return { projectId: draft.approvedProjectId, notifications: [] };
      const locked = await tx.aIProjectDraft.updateMany({
        where: { id, userId, revision, approvedProjectId: null },
        data: { revision: { increment: 1 } },
      });
      check(locked.count, "Draft changed. Reload before approving.");
      if (draft.targetId) await tx.$queryRaw`SELECT id FROM "Project" WHERE id = ${draft.targetId} FOR UPDATE`;
      const p = schema.parse(draft.plan);
      const { role, existing } = await eligibility(
        tx,
        userId,
        draft.targetId,
        p,
        workspace,
      );
      const errors = validate(p, existing);
      check(!errors.length, errors.join(" "));
      const projectId =
        draft.targetId ??
        (
          await tx.project.create({
            data: {
              name: p.name,
              description: p.description,
              managerId: p.managerId,
              clientId: p.clientId,
              priority: p.priority,
              startDate: date(p.start),
              endDate: date(p.end),
              currency: p.currency,
              budgetAmount: p.agreedPrice ?? null,
              quoteDiscount: p.quoteDiscount ?? 0,
              executionBudget: p.budget,
              createdById: userId,
            },
          })
        ).id;
      const ids = p.tasks.map(() => crypto.randomUUID());
      const stages = new Map<string, string>();
      for (const name of new Set(p.tasks.map((t) => t.milestone))) {
        const m = await tx.projectMilestone.upsert({
          where: { projectId_name: { projectId, name } },
          update: {},
          create: { projectId, name },
        });
        stages.set(name, m.id);
      }
      await tx.task.createMany({
        data: p.tasks.map((t, i) => ({
          id: ids[i],
          projectId,
          name: t.name,
          description:
            t.description + "\n\nAcceptance criteria: " + t.acceptance,
          startDate: date(t.start),
          endDate: date(t.end),
          estimatedHours: t.hours,
          plannedAmount: t.allocation,
          price: t.price ?? null,
          createdById: userId,
          milestoneId: stages.get(t.milestone),
        })),
      });
      const members = p.tasks.flatMap((t, i) =>
        [...new Set([t.owner, ...t.subtasks.map((s) => s.owner)])].map(
          (owner) => ({ taskId: ids[i], userId: owner }),
        ),
      );
      await tx.taskMember.createMany({ data: members });
      await tx.taskDependency.createMany({
        data: p.tasks.flatMap((t, i) =>
          [...new Set(t.after)].map((n) => ({
            taskId: ids[i],
            prerequisiteId: ids[n - 1],
          })),
        ),
      });
      await tx.subtask.createMany({
        data: p.tasks.flatMap((t, i) =>
          t.subtasks.map((s) => ({
            taskId: ids[i],
            name: s.name,
            description: s.description,
            startDate: date(s.start),
            endDate: date(s.end),
            createdById: userId,
            assignedById: userId,
            assignedToId: s.owner,
          })),
        ),
      });
      await tx.auditLog.create({
        data: {
          userId,
          userRole: role,
          targetId: projectId,
          action: "AI_PLAN_APPROVED",
          details: JSON.stringify({ draft: id, tasks: ids, prices: p.tasks.map(t => t.price ?? null) }),
        },
      });
      await tx.aIProjectDraft.update({
        where: { id },
        data: { approvedProjectId: projectId },
      });
      const recipients = [
        ...new Set([...members.map((m) => m.userId), p.managerId]),
      ].filter((u) => u !== userId);
      const notifications = await tx.notification.createManyAndReturn({
        data: recipients.map((uid) => ({
          userId: uid,
          title: "New project work",
          message: "Review your assignments for " + p.name,
          link: "/dashboard/projects/" + projectId,
        })),
      });
      return { projectId, notifications };
    },
    { isolationLevel: "Serializable", timeout: 30000 },
  );
}
