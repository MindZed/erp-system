"use server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import {
  invalidateNotificationCache,
  invalidateDashboardCache,
} from "@/lib/perf-cache";
import { pusherServer } from "@/lib/pusher";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { schema, type Draft, type Plan } from "@/lib/planner/plan";
import {
  access,
  approve,
  check,
  eligibility,
  InputError,
} from "@/lib/planner/store";
import { generate, PlannerError } from "@/lib/planner/gemini";

async function run<T>(
  fn: (uid: string, workspace: "ADMIN" | "MANAGER") => Promise<T>,
) {
  try {
    const user = (await auth())?.user;
    const uid = user?.id;
    check(
      uid && user && (user.role === "ADMIN" || user.role === "MANAGER"),
      "Manager or admin workspace required.",
    );
    return { ok: true as const, data: await fn(uid, user.role) };
  } catch (e) {
    const message =
      e instanceof InputError || e instanceof PlannerError
        ? e.message
        : e instanceof z.ZodError
          ? e.issues[0].path.join(".") + " — " + e.issues[0].message
          : e instanceof Error && "code" in e && e.code === "P2002"
            ? "This name already exists. Choose a different name."
            : "Could not complete this operation. Check setup or reload the latest draft.";
    return { ok: false as const, message };
  }
}

export async function plannerOptions(targetId: string | null) {
  return run(async (uid, workspace) => {
    const ctx = await access(prisma, uid, targetId, workspace);
    const [clients, people, templates, drafts] = await Promise.all([
      prisma.client.findMany({
        where: { status: "ACTIVE", isArchived: false },
        select: { id: true, name: true, preferredCurrency: true },
      }),
      prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, name: true, designation: true, role: true },
      }),
      prisma.projectTemplate.findMany({ where: { userId: uid } }),
      prisma.aIProjectDraft.findMany({
        where: { userId: uid, targetId, approvedProjectId: null },
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    return {
      ...ctx,
      uid,
      clients,
      people,
      templates,
      drafts: drafts.map((d) => ({
        id: d.id,
        revision: d.revision,
        plan: schema.parse(d.plan),
      })),
    };
  });
}
export async function saveTemplate(name: string, brief: string) {
  return run(async (uid, workspace) => {
    await access(prisma, uid, null, workspace);
    const data = {
      userId: uid,
      name: z.string().trim().min(1).max(80).parse(name),
      brief: z.string().trim().min(1).max(20000).parse(brief),
    };
    return prisma.projectTemplate.upsert({
      where: { userId_name: { userId: uid, name: data.name } },
      create: data,
      update: { brief: data.brief },
    });
  });
}

async function persist(
  uid: string,
  targetId: string | null,
  plan: Plan,
  source?: Draft,
): Promise<Draft> {
  const data = { userId: uid, targetId, plan };
  if (!source) {
    const { id, revision } = await prisma.aIProjectDraft.create({ data });
    return { id, revision, plan };
  }
  const { id, revision } = z
    .object({ id: z.string(), revision: z.number().int() })
    .parse(source);
  const result = await prisma.aIProjectDraft.updateMany({
    where: { id, userId: uid, targetId, revision, approvedProjectId: null },
    data: { plan, revision: { increment: 1 } },
  });
  check(result.count, "Stale draft. Reload to see the latest version.");
  return { id, revision: revision + 1, plan };
}

export async function saveProjectDraft(targetId: string | null, draft: Draft) {
  return run(async (uid, workspace) => {
    const plan = schema.parse(draft.plan);
    await eligibility(prisma, uid, targetId, plan, workspace);
    return persist(uid, targetId, plan, draft);
  });
}

export async function generateProjectPlan(
  targetId: string | null,
  form: FormData,
  source?: Draft,
) {
  return run(async (uid, workspace) => {
    const brief = z.string().trim().max(20000).parse(form.get("brief"));
    const file = form.get("file");
    check(
      brief || (file instanceof File && file.size),
      "Enter requirements or attach a file.",
    );
    const base = schema
      .omit({ tasks: true })
      .parse(JSON.parse(String(form.get("base"))));
    const prior = source && schema.parse(source.plan);
    const { staff, existing, fixed } = await eligibility(
      prisma,
      uid,
      targetId,
      { ...base, tasks: [] },
      workspace,
    );
    const team = base.team;
    const counts = await prisma.taskMember.groupBy({
      by: ["userId"],
      where: {
        userId: { in: team },
        task: { isArchived: false, status: { not: "COMPLETED" } },
      },
      _count: true,
    });
    const alias = (id: string) => "P" + (team.indexOf(id) + 1);
    const convert = <T extends { owner: string }>(w: T) => ({
      ...w,
      owner: alias(w.owner),
    });
    const candidate = await generate(
      uid,
      {
        today: new Date().toLocaleDateString("en-CA", {
          timeZone: "Asia/Kolkata",
        }),
        brief,
        project: {
          name: targetId || prior ? base.name : undefined,
          start: base.start,
          end: base.end,
          budget: fixed ? fixed.budget : base.budget,
          currency: base.currency,
        },
        existingTasks: existing,
        appendOnly: !!fixed,
        team: team.map((id) => {
          const u = staff.find((u) => u.id === id)!;
          return {
            alias: alias(id),
            designation: u.designation,
            department: u.department,
            openTasks: counts.find((c) => c.userId === id)?._count ?? 0,
          };
        }),
        previous: prior && {
          name: prior.name,
          description: prior.description,
          priority: prior.priority,
          tasks: prior.tasks.map((t) => ({
            ...convert(t),
            price: undefined,
            subtasks: t.subtasks.map(convert),
          })),
        },
      },
      file instanceof File ? file : undefined,
    );
    for (const t of candidate.tasks)
      for (const w of [t, ...t.subtasks]) {
        w.owner = team.find((id) => alias(id) === w.owner) ?? "unassigned";
      }
    let plan = schema.parse({
      ...base,
      ...candidate,
      start: base.start || candidate.start,
      end: base.end || candidate.end,
      budget: base.budget,
      ...fixed,
    });
    if (form.has("section")) {
      const index = z.coerce.number().int().min(0).parse(form.get("section"));
      check(
        prior &&
          prior.tasks[index] &&
          candidate.tasks.length === prior.tasks.length,
        "Could not isolate that task. Try a full refinement.",
      );
      plan = {
        ...prior,
        tasks: prior.tasks.map((t, i) =>
          i === index ? candidate.tasks[i] : t,
        ),
      };
    }
    // Never carry a quote onto a different task after AI changes the scope.
    for (const task of plan.tasks) {
      const original = prior?.tasks.find(t => t.name === task.name);
      if (original?.price != null) task.price = original.price;
    }
    if (plan.budget === null) {
      for (const task of plan.tasks) task.allocation = null;
    }
    return persist(uid, targetId, plan, source);
  });
}

export async function discardProjectDraft(id: string, revision: number) {
  return run(async (uid, workspace) => {
    await access(prisma, uid, null, workspace);
    const d = await prisma.aIProjectDraft.deleteMany({
      where: {
        id: z.string().parse(id),
        revision: z.number().parse(revision),
        userId: uid,
        approvedProjectId: null,
      },
    });
    check(d.count, "Draft changed. Reload first.");
  });
}

export async function approveProjectPlan(id: string, revision: number) {
  return run(async (uid, workspace) => {
    await access(prisma, uid, null, workspace);
    const { projectId, notifications } = await approve(
      prisma,
      uid,
      z.string().parse(id),
      z.number().int().parse(revision),
      workspace,
    );
    invalidateDashboardCache();
    revalidatePath("/dashboard/projects", "layout");
    await Promise.allSettled(
      notifications.map(async (n) => {
        invalidateNotificationCache(n.userId);
        await pusherServer.trigger(
          "user-" + n.userId + "-notifications",
          "new-notification",
          n,
        );
      }),
    );
    return projectId;
  });
}
