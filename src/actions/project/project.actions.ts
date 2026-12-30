// src/actions/project.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { redirect } from "next/navigation";
import { isManagerOrAdmin } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import {
  UserRole,
  ProjectStatus,
  TaskStatus,
  Priority,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { pusherServer } from "@/lib/pusher";
// ✅ IMPORT THE NEW NOTIFICATION ACTION
import { createNotification } from "@/actions/project/notification.actions";

interface ActionState {
  message: string;
}

type BulkParsedTask = {
  name: string;
  startDate: Date | null;
  endDate: Date | null;
};

interface DeleteActionResult {
  success: boolean;
  message: string;
}

interface SubtaskFormState {
  message: string;
}

interface DeleteResult {
  success: boolean;
  message: string;
}

const cleanString = (value: FormDataEntryValue | null): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const splitBulkTaskLine = (line: string): string[] => {
  const delimiter = line.includes("|") ? "|" : line.includes(",") ? "," : null;
  if (!delimiter) return [line.trim()];
  return line
    .split(delimiter)
    .map((p) => p.trim())
    .filter(Boolean);
};

const normalizeBulkTaskName = (value: string): string => {
  return value
    .trim()
    .replace(/^\s*[-*•]\s+/, "")
    .replace(/^\s*\d+\s*[.)]\s+/, "");
};

const parseFlexibleDate = (raw: string): Date | null => {
  const trimmed = raw.trim();
  const dmyMatch = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1]!, 10);
    const month = parseInt(dmyMatch[2]!, 10);
    const year = parseInt(dmyMatch[3]!, 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return dt;
    }
    return null;
  }
  const ymdMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1]!, 10);
    const month = parseInt(ymdMatch[2]!, 10);
    const day = parseInt(ymdMatch[3]!, 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day
    ) {
      return dt;
    }
    return null;
  }
  return null;
};

const parseBulkTasks = (raw: string): { tasks: BulkParsedTask[]; error: string | null } => {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { tasks: [], error: "Error: Provide at least one task line." };
  if (lines.length > 75) return { tasks: [], error: "Error: Bulk initializer supports up to 75 tasks at once." };

  const tasks: BulkParsedTask[] = [];

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const parts = splitBulkTaskLine(lines[i] ?? "");

    const nameRaw = parts[0] ?? "";
    const name = normalizeBulkTaskName(nameRaw);
    if (!name) return { tasks: [], error: `Error: Line ${lineNumber} is missing a task name.` };

    const startRaw = parts.length >= 3 ? parts[1] : null;
    const endRaw = parts.length >= 3 ? parts[2] : parts.length === 2 ? parts[1] : null;

    const startDate = startRaw ? parseFlexibleDate(startRaw) : null;
    const endDate = endRaw ? parseFlexibleDate(endRaw) : null;

    if (startRaw && !startDate) {
      return { tasks: [], error: `Error: Line ${lineNumber} has an invalid start date. Use DD-MM-YYYY.` };
    }
    if (endRaw && !endDate) {
      return { tasks: [], error: `Error: Line ${lineNumber} has an invalid end date. Use DD-MM-YYYY.` };
    }
    if (startDate && endDate && endDate < startDate) {
      return { tasks: [], error: `Error: Line ${lineNumber} end date cannot be earlier than start date.` };
    }

    tasks.push({ name, startDate, endDate });
  }

  return { tasks, error: null };
};

// ====================================================
// 0. RBAC CHECK
// ====================================================
const checkAuth = async () => {
  const session = await auth();
  const user = session?.user;
  const role = user?.role;

  if (!user || !role || !isManagerOrAdmin(role)) {
    if (user?.id) {
      await recordAudit(
        user.id,
        role || "UNKNOWN",
        "SECURITY_UNAUTHORIZED_ACCESS",
        "SYSTEM_GATE",
        `User attempted to bypass UI gates to access Project Management Sectors.`
      );
    }
    redirect("/unauthorized");
  }

  return { 
    id: user.id!, 
    role: role as UserRole 
  };
};

async function getCurrentUser() {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    throw new Error("Not authenticated.");
  }

  return user as { id: string; role: UserRole };
}

// ====================================================
// 1. PROJECT FORM INIT DATA
// ====================================================
export async function getProjectFormInitData() {
  const { id: currentUserId, role: currentUserRole } = await checkAuth();

  const [clients, managers] = await Promise.all([
    prisma.client.findMany({
      where: { status: "ACTIVE", isArchived: false },
      select: { id: true, name: true, preferredCurrency: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: { in: ["MANAGER","ADMIN"] }, isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    clients,
    managers,
    currentUser: { id: currentUserId, role: currentUserRole },
  };
}

// ====================================================
// 3. PROJECT CRUD
// ====================================================

export async function createProject(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const { id: currentUserId, role: currentUserRole } =
      await getProjectFormInitData().then((data) => data.currentUser);

    const name = formData.get("name") as string;
    const description = (formData.get("description") as string) || "";
    const clientId = formData.get("clientId") as string;
    let managerId = formData.get("managerId") as string;
    const startDate = formData.get("startDate") as string;
    const endDate = formData.get("endDate") as string;
    const priority = formData.get("priority") as Priority;
    const budgetAmountRaw = formData.get("budgetAmount") as string;
    const budgetAmount = budgetAmountRaw ? Number(budgetAmountRaw) : null;
    const quoteDiscount = Number(formData.get("quoteDiscount") || 0);
    const executionBudget = formData.get("executionBudget") ? Number(formData.get("executionBudget")) : null;
    if ([budgetAmount,quoteDiscount,executionBudget].some(v => v !== null && (!Number.isFinite(v) || v < 0 || v > 1e12 || v !== Number(v.toFixed(2)))) ||
      (quoteDiscount && budgetAmount === null) || (budgetAmount !== null && (executionBudget ?? 0) > budgetAmount))
      return {message:"Error: Check amounts. Execution budget cannot exceed the agreed price."};
    const currencyRaw = (formData.get("currency") as string) || "";

    if (!name || !clientId || !priority) {
      return { message: "Error: Project Name, Client, and Priority are required." };
    }

    if (currentUserRole === UserRole.MANAGER) {
      managerId = currentUserId;
    }

    if (!managerId) {
      return { message: "Error: A Project Manager is required." };
    }

    const [manager, client] = await Promise.all([
      prisma.user.findUnique({ where: { id: managerId }, select: { role: true, isActive: true } }),
      prisma.client.findUnique({ where: { id: clientId }, select: { preferredCurrency: true } }),
    ]);

    if (!manager || (manager.role !== UserRole.MANAGER && manager.role !== UserRole.ADMIN) || !manager.isActive) {
      return { message: "Error: Choose an active manager or admin." };
    }

    const currency = currencyRaw || client?.preferredCurrency || "INR";

    const project = await prisma.$transaction(async (tx) => {
      const p = await tx.project.create({
        data: {
          name: name.trim(),
          description: description.trim() || null,
          clientId,
          managerId,
          createdById: currentUserId,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          priority,
          progress: 0,
          status: ProjectStatus.PENDING,
          statusReason: null,
          budgetAmount, quoteDiscount, executionBudget,
          currency,
        },
      });
      await tx.auditLog.create({
        data: {
          userId: currentUserId,
          userRole: currentUserRole,
          action: "PROJECT_CREATE",
          targetId: p.id,
          details: `Created project "${name}" for Client ID: ${clientId} (${currency})`,
        },
      });
      return p;
    });

    if (managerId !== currentUserId) {
      await createNotification(
        managerId,
        "New Mission Assigned",
        `You have been assigned as the Manager for project: ${name}`,
        `/dashboard/projects/${project.id}`
      );
    }

    revalidatePath("/dashboard/projects");
    return { message: `Project "${name}" created successfully!` };
  } catch (error: any) {
    console.error("CREATE_PROJECT_ERROR", error);
    if (error.code === "P2002") return { message: "Error: Duplicate project name." };
    return { message: "Error: Unexpected error creating project." };
  }
}

export async function updateProject(
  projectId: string,
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const { id: currentUserId, role: currentUserRole } =
      await getProjectFormInitData().then((data) => data.currentUser);

    const name = formData.get("name") as string;
    const description = (formData.get("description") as string) || "";
    const clientId = formData.get("clientId") as string;
    const managerId = formData.get("managerId") as string;
    const startDate = formData.get("startDate") as string;
    const endDate = formData.get("endDate") as string;
    const priority = formData.get("priority") as Priority;
    const status = formData.get("status") as ProjectStatus;
    const statusReason = (formData.get("statusReason") as string) || "";
    const progress = parseInt(formData.get("progress") as string);
    const budgetAmountRaw = formData.get("budgetAmount") as string;
    const budgetAmount = budgetAmountRaw ? Number(budgetAmountRaw) : null;
    const quoteDiscount = Number(formData.get("quoteDiscount") || 0);
    const executionBudget = formData.get("executionBudget") ? Number(formData.get("executionBudget")) : null;
    if ([budgetAmount,quoteDiscount,executionBudget].some(v => v !== null && (!Number.isFinite(v) || v < 0 || v > 1e12 || v !== Number(v.toFixed(2)))) ||
      (quoteDiscount && budgetAmount === null) || (budgetAmount !== null && (executionBudget ?? 0) > budgetAmount))
      return {message:"Error: Check amounts. Execution budget cannot exceed the agreed price."};
    const currency = (formData.get("currency") as string) || "INR";

    if (!name || !clientId || !managerId || !status || !priority) {
      return { message: "Error: Missing required fields for update." };
    }

    const existingProject = await prisma.project.findUnique({
      where: { id: projectId },
      select: { managerId: true, name: true, executionBudget: true, tasks: {where:{isArchived:false}, select:{plannedAmount:true}} },
    });

    if (!existingProject) return { message: "Error: Project not found." };

    if (existingProject.executionBudget !== executionBudget && Math.round((executionBudget ?? 0)*100) < existingProject.tasks.reduce((n,t)=>n+Math.round((t.plannedAmount??0)*100),0))
      return {message:"Error: Execution budget cannot be below existing allocations."};
    if (currentUserRole === UserRole.MANAGER && existingProject.managerId !== currentUserId) {
      return { message: "Error: Unauthorized update." };
    }

    if (!(await prisma.user.count({ where: {
      id: managerId, isActive: true, role: { in: [UserRole.MANAGER, UserRole.ADMIN] },
    } }))) return { message: "Error: Choose an active manager or admin." };

    if (status === ProjectStatus.COMPLETED) {
      const pendingTasks = await prisma.task.count({
        where: {
          projectId: projectId,
          isArchived: false,
          status: { not: TaskStatus.COMPLETED }
        }
      });

      if (pendingTasks > 0) {
        return { 
          message: `Error: Cannot complete mission. ${pendingTasks} tasks are still active.` 
        };
      }
    }

    await prisma.$transaction([
      prisma.project.update({
        where: { id: projectId },
        data: {
          name: name.trim(),
          description: description.trim() || null,
          clientId,
          managerId,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          priority,
          status,
          statusReason: statusReason.trim() || null,
          progress: isNaN(progress) ? 0 : Math.max(0, Math.min(100, progress)),
          budgetAmount, quoteDiscount, executionBudget,
          currency,
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: currentUserId,
          userRole: currentUserRole,
          action: "PROJECT_UPDATE",
          targetId: projectId,
          details: `Updated project details for "${name}". Status: ${status}, Progress: ${progress}%`,
        },
      }),
    ]);

    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/projects/${projectId}`);
    return { message: `Project "${name}" updated successfully!` };
  } catch (error) {
    console.error("UPDATE_PROJECT_ERROR", error);
    return { message: "Error: Failed to update project." };
  }
}

export async function deleteProject(
  projectId: string,
  reason: string,
  isPermanent: boolean = false
): Promise<DeleteActionResult> {
  try {
    const { id: currentUserId, role: currentUserRole } = await checkAuth();

    if (isPermanent) {
      return {
        success: false,
        message: "Zero Hard-Delete Policy: Projects cannot be permanently deleted to protect billing & audit records.",
      };
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { name: true, isArchived: true, status: true },
    });

    if (!project) return { success: false, message: "Error: Project not found." };

    if (project.status === ProjectStatus.COMPLETED && currentUserRole !== UserRole.ADMIN) {
      return { success: false, message: "Error: Completed projects can only be archived by an Admin." };
    }

    await prisma.$transaction([
      prisma.auditLog.create({
        data: {
          userId: currentUserId,
          userRole: currentUserRole,
          action: "PROJECT_ARCHIVE",
          targetId: projectId,
          details: `ARCHIVED: "${project.name}". Reason: ${reason}`,
        },
      }),
      prisma.project.update({
        where: { id: projectId },
        data: {
          isArchived: true,
          deletedAt: new Date(),
          deletedBy: currentUserId,
          deleteReason: reason,
        },
      }),
    ]);

    revalidatePath("/dashboard/projects");
    return { success: true, message: `Project "${project.name}" archived successfully.` };
  } catch (error) {
    console.error("DELETE_PROJECT_ERROR", error);
    return { success: false, message: "Error: An unexpected error occurred." };
  }
}

export async function getArchivedProjects(filters?: { search?: string }) {
  await checkAuth(); 
  
  const { search } = filters || {};

  const whereClause: any = {
    isArchived: true,
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { deleteReason: { contains: search, mode: 'insensitive' } },
        { client: { name: { contains: search, mode: 'insensitive' } } },
      ]
    })
  };

  try {
    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        client: { select: { name: true } },
        manager: { select: { id: true, name: true } },
      },
      orderBy: { deletedAt: "desc" },
    });

    return projects;
  } catch (error) {
    console.error("GET_ARCHIVED_PROJECTS_ERROR", error);
    return [];
  }
}

export async function restoreProject(projectId: string): Promise<DeleteActionResult> {
  try {
    const { id: currentUserId, role: currentUserRole } = await checkAuth();

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { name: true, isArchived: true },
    });

    if (!project) return { success: false, message: "Error: Project not found." };
    if (!project.isArchived) return { success: false, message: "Error: Project is already active." };

    await prisma.$transaction([
      prisma.auditLog.create({
        data: {
          userId: currentUserId,
          userRole: currentUserRole,
          action: "PROJECT_RESTORE",
          targetId: projectId,
          details: `RESTORED: Project "${project.name}" moved back to active list.`,
        },
      }),
      prisma.project.update({
        where: { id: projectId },
        data: {
          isArchived: false,
          deletedAt: null,
          deletedBy: null,
          deleteReason: null,
        },
      }),
    ]);

    revalidatePath("/dashboard/projects");
    revalidatePath("/dashboard/projects/archive");
    
    return { success: true, message: `Project "${project.name}" restored successfully.` };
  } catch (error) {
    console.error("RESTORE_PROJECT_ERROR", error);
    return { success: false, message: "Error: Failed to restore project." };
  }
}

// ====================================================
// 2. TASK FORM INIT DATA
// ====================================================
export async function getTaskFormInitData(projectId: string) {
  const session = await auth();
  const role = (session?.user as any)?.role as UserRole;

  if (
    !session?.user ||
    (role !== UserRole.MANAGER && role !== UserRole.EMPLOYEE)
  ) {
    throw new Error("Not Authorized");
  }

  const currentUserId = session.user.id;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { managerId: true },
  });

  if (!project) {
    throw new Error("Project not found");
  }

  const assignableUsers = await prisma.user.findMany({
    where: {
      isActive: true,
      OR: [
        { role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } },
        { id: project.managerId },
      ],
    },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return { assignableUsers, currentUserId };
}

// ====================================================
// 4. TASK CRUD
// ====================================================

export async function createTask(
  projectId: string,
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role as UserRole;

    if (!session?.user || (role !== UserRole.ADMIN && role !== UserRole.MANAGER)) {
      return { message: "Error: Only Admin or Manager can create tasks." };
    }

    const currentUserId = session.user.id;
    const name = formData.get("name") as string;
    const description = cleanString(formData.get("description"));
    const startDateRaw = cleanString(formData.get("startDate"));
    const endDateRaw = cleanString(formData.get("endDate"));

    const startDate = startDateRaw ? new Date(startDateRaw) : null;
    const endDate = endDateRaw ? new Date(endDateRaw) : null;

    const assignedUserIds = formData.getAll("assignedUserIds") as string[];
    const priceRaw = formData.get("price") as string;
    const price = priceRaw ? parseFloat(priceRaw) : null;

    if (!name) return { message: "Error: Task Name is required." };

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { managerId: true, startDate: true, endDate: true }, 
    });

    if (!project) return { message: "Error: Project not found." };

    if (project) {
      const pStart = project.startDate ? new Date(project.startDate).setHours(0,0,0,0) : null;
      const pEnd = project.endDate ? new Date(project.endDate).setHours(0,0,0,0) : null;
      const tStart = startDate ? new Date(startDate).setHours(0,0,0,0) : null;
      const tEnd = endDate ? new Date(endDate).setHours(0,0,0,0) : null;

      if (tStart && pStart && tStart < pStart) return { message: `Error: Task cannot start before Project start date.` };
      if (tStart && pEnd && tStart > pEnd) return { message: `Error: Task cannot start after Project deadline.` };
      if (tEnd && pEnd && tEnd > pEnd) return { message: `Error: Task deadline cannot exceed Project deadline.` };
      if (tEnd && pStart && tEnd < pStart) return { message: `Error: Task deadline cannot be before Project start date.` };
      if (tStart && tEnd && tEnd < tStart) return { message: `Error: Task deadline cannot be earlier than its commencement date.` };
    }

    if (assignedUserIds.length > 0) {
      const allowedUsers = await prisma.user.findMany({
        where: { isActive: true, OR: [{ role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } }, { id: project.managerId }] },
        select: { id: true },
      });
      const allowedIds = new Set(allowedUsers.map((u) => u.id));
      for (const uid of assignedUserIds) {
        if (!allowedIds.has(uid)) return { message: "Error: Invalid or inactive assignee selected." };
      }
    }

    const task = await prisma.task.create({
      data: {
        name: name.trim(),
        description,
        projectId,
        createdById: currentUserId,
        startDate,
        endDate,
        status: TaskStatus.PENDING,
        statusReason: null,
        price,
      },
    });

    if (assignedUserIds.length > 0) {
      await prisma.taskMember.createMany({
        data: assignedUserIds.map((uid) => ({ taskId: task.id, userId: uid })),
        skipDuplicates: true,
      });

      // ✅ TRIGGER NOTIFICATIONS FOR ALL ASSIGNED MEMBERS
      for (const uid of assignedUserIds) {
        if (uid !== currentUserId) { // Don't notify the person creating it
          await createNotification(
            uid,
            "Mission Assigned",
            `You have been assigned to an active operation: ${name}`,
            `/dashboard/projects/${projectId}/${task.id}`
          );
        }
      }
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    return { message: `Task "${name}" created successfully!` };

  } catch (error) {
    console.error("CREATE_TASK_ERROR", error);
    return { message: "Error creating task." };
  }
}

export async function updateTask(
  taskId: string,
  projectId: string,
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role as UserRole;

    if (!session?.user || (role !== UserRole.ADMIN && role !== UserRole.MANAGER)) {
      return { message: "Error: Only Admin or Manager can update tasks." };
    }

    const name = formData.get("name") as string;
    const description = cleanString(formData.get("description"));
    const status = formData.get("status") as TaskStatus;
    const statusReason = cleanString(formData.get("statusReason"));
    const startDateRaw = cleanString(formData.get("startDate"));
    const endDateRaw = cleanString(formData.get("endDate"));

    const startDate = startDateRaw ? new Date(startDateRaw) : null;
    const endDate = endDateRaw ? new Date(endDateRaw) : null;

    const assignedUserIds = formData.getAll("assignedUserIds") as string[];
    const priceRaw = formData.get("price") as string;
    const price = priceRaw ? parseFloat(priceRaw) : null;

    if (!name || !status) return { message: "Error: Missing required fields." };

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { startDate: true, endDate: true, managerId: true },
    });

    if (!project || !(await prisma.task.count({ where: { id: taskId, projectId } })))
      return { message: "Error: Task not found in this project." };
    const eligible = await prisma.user.count({ where: {
      id: { in: assignedUserIds }, isActive: true,
      OR: [{ role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } }, { id: project.managerId }],
    } });
    if (eligible !== new Set(assignedUserIds).size)
      return { message: "Error: Select active team members." };

    if (project) {
      const pStart = project.startDate ? new Date(project.startDate).setHours(0,0,0,0) : null;
      const pEnd = project.endDate ? new Date(project.endDate).setHours(0,0,0,0) : null;
      const tStart = startDate ? new Date(startDate).setHours(0,0,0,0) : null;
      const tEnd = endDate ? new Date(endDate).setHours(0,0,0,0) : null;

      if (tStart && pStart && tStart < pStart) return { message: `Error: Task cannot start before Project start date.` };
      if (tStart && pEnd && tStart > pEnd) return { message: `Error: Task cannot start after Project deadline.` };
      if (tEnd && pEnd && tEnd > pEnd) return { message: `Error: Task deadline cannot exceed Project deadline.` };
      if (tEnd && pStart && tEnd < pStart) return { message: `Error: Task deadline cannot be before Project start date.` };
      if (tStart && tEnd && tEnd < tStart) return { message: `Error: Task deadline cannot be earlier than its commencement date.` };
    }

    if (status === TaskStatus.COMPLETED) {
      const pendingSubtasks = await prisma.subtask.count({
        where: {
          taskId: taskId,
          status: { not: TaskStatus.COMPLETED }
        }
      });

      if (pendingSubtasks > 0) {
        return { 
          message: `Error: Cannot close node. ${pendingSubtasks} sub-operations are still active.` 
        };
      }
    }

    await prisma.task.update({
      where: { id: taskId },
      data: { name: name.trim(), description, startDate, endDate, status, statusReason, price },
    });

    await prisma.taskMember.deleteMany({ where: { taskId } });

    if (assignedUserIds.length > 0) {
      await prisma.taskMember.createMany({
        data: assignedUserIds.map((uid) => ({ taskId, userId: uid })),
        skipDuplicates: true,
      });
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    return { message: `Task "${name}" updated successfully!` };

  } catch (error) {
    console.error("UPDATE_TASK_ERROR", error);
    return { message: "Error updating task." };
  }
}

export async function deleteTask(
  taskId: string,
  projectId: string
): Promise<DeleteActionResult> {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role as UserRole;

    if (!session?.user || (role !== UserRole.ADMIN && role !== UserRole.MANAGER)) {
      return { success: false, message: "Error: Only Admin or Manager can archive tasks." };
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      select: { name: true, isArchived: true },
    });

    if (!task) return { success: false, message: "Error: Task not found." };

    await prisma.$transaction([
      prisma.task.update({
        where: { id: taskId },
        data: {
          isArchived: true,
          archivedAt: new Date(),
          archivedBy: session.user.id,
          archiveReason: "Archived by Management",
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: session.user.id,
          userRole: role,
          action: "TASK_ARCHIVE",
          targetId: taskId,
          details: `ARCHIVED (Zero Hard Delete): Task "${task.name}" moved to archive.`,
        },
      }),
    ]);

    revalidatePath(`/dashboard/projects/${projectId}`);

    return {
      success: true,
      message: `Task "${task.name}" archived successfully.`,
    };
  } catch (error) {
    console.error("ARCHIVE_TASK_ERROR", error);
    return { success: false, message: "Error archiving task." };
  }
}

// ====================================================
// CREATE SUBTASK
// ====================================================
export async function createSubtask(
  prevState: SubtaskFormState,
  formData: FormData
): Promise<SubtaskFormState> {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    return { message: "Error: Not authorized to create subtasks." };
  }

  const taskId = formData.get("taskId") as string;
  const name = formData.get("name") as string;
  const assignedToId = cleanString(formData.get("assignedToId"));
  const description = cleanString(formData.get("description"));
  const endDateRaw = cleanString(formData.get("endDate"));
  const endDate = endDateRaw ? new Date(endDateRaw) : null;

  if (!taskId || !name || !assignedToId) return { message: "Error: Missing required fields." };

  const parentTask = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true, startDate: true, endDate: true, members: { select: { userId: true } } },
  });

  if (!parentTask) return { message: "Error: Parent task not found." };

  if (parentTask) {
    const tStart = parentTask.startDate ? new Date(parentTask.startDate).setHours(0,0,0,0) : null;
    const tEnd = parentTask.endDate ? new Date(parentTask.endDate).setHours(0,0,0,0) : null;
    const stEnd = endDate ? new Date(endDate).setHours(0,0,0,0) : null;

    if (stEnd) {
      if (tEnd && stEnd > tEnd) return { message: `Error: Subtask deadline cannot exceed the Task deadline.` };
      if (tStart && stEnd < tStart) return { message: `Error: Subtask deadline cannot be earlier than the Task commencement date.` };
    }
  }

  const isMember = parentTask.members.some((m) => m.userId === assignedToId);

  if (user.role === UserRole.EMPLOYEE && assignedToId !== user.id) {
    return { message: "Error: Employees can only assign subtasks to themselves." };
  }
  if (user.role === UserRole.MANAGER && !isMember) {
    return { message: "Error: Selected user is not a member of this task." };
  }

  await prisma.subtask.create({
    data: {
      taskId, name: name.trim(), description, endDate,
      status: TaskStatus.PENDING, createdById: user.id,
      assignedToId, assignedById: user.id,
    },
  });

  // ✅ TRIGGER NOTIFICATION FOR ASSIGNEE
  if (assignedToId !== user.id) {
    await createNotification(
      assignedToId,
      "Sub-Operation Assigned",
      `You have been assigned to a new node: ${name}`,
      `/dashboard/projects/${parentTask.projectId}/${taskId}`
    );
  }

  revalidatePath(`/dashboard/projects/${parentTask.projectId}`);
  return { message: "Success: Subtask initialized." };
}

// ====================================================
// UPDATE SUBTASK 
// ====================================================
export async function updateSubtask(
  prevState: SubtaskFormState,
  formData: FormData
): Promise<SubtaskFormState> {
  let user;
  try {
    user = await getCurrentUser();
  } catch {
    return { message: "Error: Not authorized to update subtasks." };
  }

  const subtaskId = formData.get("id") as string;
  const taskId = formData.get("taskId") as string;
  const projectId = formData.get("projectId") as string;

  const name = formData.get("name") as string;
  const status = formData.get("status") as TaskStatus;
  const assignedToId = cleanString(formData.get("assignedToId"));
  const description = cleanString(formData.get("description"));
  const statusReason = cleanString(formData.get("statusReason"));
  const endDateRaw = cleanString(formData.get("endDate"));
  const endDate = endDateRaw ? new Date(endDateRaw) : null;

  if (!subtaskId || !name || !status || !assignedToId) return { message: "Error: Missing required fields." };

  const existing = await prisma.subtask.findUnique({
    where: { id: subtaskId },
    select: { createdById: true, assignedToId: true, taskId: true },
  });

  if (!existing) return { message: "Error: Subtask not found." };

  if (status === TaskStatus.COMPLETED) {
    const proofCount = await prisma.attachment.count({
      where: { 
        subtaskId: subtaskId, 
        type: "DELIVERABLE"
      },
    });

    if (proofCount === 0) {
      return { message: "System Locked: Proof of work (Deliverable link) is required to close this node." };
    }
  }

  const parentTask = await prisma.task.findUnique({
    where: { id: taskId },
    select: { startDate: true, endDate: true, members: { select: { userId: true } } },
  });

  if (parentTask) {
    const tStart = parentTask.startDate ? new Date(parentTask.startDate).setHours(0,0,0,0) : null;
    const tEnd = parentTask.endDate ? new Date(parentTask.endDate).setHours(0,0,0,0) : null;
    const stEnd = endDate ? new Date(endDate).setHours(0,0,0,0) : null;

    if (stEnd) {
      if (tEnd && stEnd > tEnd) return { message: `Error: Subtask deadline cannot exceed the Task deadline.` };
      if (tStart && stEnd < tStart) return { message: `Error: Subtask deadline cannot be earlier than the Task commencement date.` };
    }
  }

  const isMember = parentTask?.members.some((m) => m.userId === assignedToId);
  const isAdmin = user.role === UserRole.ADMIN;
  const isManager = user.role === UserRole.MANAGER;
  const isEmployee = user.role === UserRole.EMPLOYEE;
  const isCreator = existing.createdById === user.id;
  const isAssignee = existing.assignedToId === user.id;

  if (isEmployee && !(isCreator || isAssignee)) return { message: "Error: Employees can edit only their own subtasks." };
  if (isManager && !isMember) return { message: "Error: Selected user is not a member of this task." };

  const updateData: any = { status, description, endDate, statusReason };
  if (isAdmin || isManager || isCreator) {
    updateData.name = name.trim(); updateData.assignedToId = assignedToId; updateData.assignedById = user.id;
  }

  await prisma.subtask.update({ where: { id: subtaskId }, data: updateData });

  revalidatePath(`/dashboard/projects/${projectId}`);
  return { message: "Success: Subtask parameters updated." };
}

// ====================================================
// DELETE SUBTASK
// ====================================================
export async function deleteSubtask(subtaskId: string): Promise<DeleteResult> {
  let user;

  try {
    user = await getCurrentUser();
  } catch {
    return { success: false, message: "Error: Not authorized." };
  }

  if (!subtaskId) return { success: false, message: "Error: Invalid subtask ID." };

  try {
    const existing = await prisma.subtask.findUnique({
      where: { id: subtaskId },
      select: {
        createdById: true,
        assignedToId: true,
        taskId: true,
        name: true,
      },
    });

    if (!existing) return { success: false, message: "Error: Subtask not found." };

    const isAdmin = user.role === UserRole.ADMIN;
    const isManager = user.role === UserRole.MANAGER;
    const isCreator = existing.createdById === user.id;
    const isAssignedToUser = existing.assignedToId === user.id;

    if (!isAdmin && !isManager && !(isCreator || isAssignedToUser)) {
      return {
        success: false,
        message: "Error: You can delete a subtask only if you created it or it is assigned to you.",
      };
    }

    await prisma.$transaction([
      prisma.subtask.update({
        where: { id: subtaskId },
        data: {
          isArchived: true,
          archivedAt: new Date(),
          archivedBy: user.id,
          archiveReason: "Archived by User",
        },
      }),
      prisma.auditLog.create({
        data: {
          userId: user.id,
          userRole: user.role,
          action: "SUBTASK_ARCHIVE",
          targetId: subtaskId,
          details: `ARCHIVED (Zero Hard Delete): Subtask "${existing.name}" archived.`,
        },
      }),
    ]);

    const parentTask = await prisma.task.findUnique({
      where: { id: existing.taskId },
      select: { projectId: true },
    });

    if (parentTask) {
      revalidatePath(`/dashboard/projects/${parentTask.projectId}`);
    }

    return {
      success: true,
      message: `Subtask "${existing.name}" archived successfully.`,
    };
  } catch (err) {
    console.error("ARCHIVE_SUBTASK_ERROR", err);
    return { success: false, message: "Error: Failed to archive subtask." };
  }
}

// ====================================================
// BULK UPDATE SUBTASK STATUSES (KANBAN DEPLOYMENT)
// ====================================================
export async function updateBulkSubtaskStatus(
  projectId: string,
  taskId: string,
  updates: { id: string; status: TaskStatus }[]
) {
  try {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Authentication required." };

    for (const update of updates) {
      if (update.status === TaskStatus.COMPLETED) {
        const proofCount = await prisma.attachment.count({
          where: { subtaskId: update.id, type: "DELIVERABLE" },
        });
        
        if (proofCount === 0) {
          return { 
            success: false, 
            message: "Deployment Denied: One or more nodes lack mandatory Deliverable evidence." 
          };
        }
      }
    }

    const transactions = updates.map((update) =>
      prisma.subtask.update({
        where: { id: update.id },
        data: { status: update.status },
      })
    );

    await prisma.$transaction(transactions);

    await pusherServer.trigger(`task-${taskId}`, 'board-updated', {});

    revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);

    return { success: true, message: "Configurations deployed successfully." };
  } catch (error) {
    console.error("BULK_UPDATE_ERROR:", error);
    return { success: false, message: "System failure: Could not deploy configurations." };
  }
}

export async function bulkCreateTasks(
  projectId: string,
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const session = await auth();
    const role = (session?.user as any)?.role as UserRole;

    if (!session?.user || (role !== UserRole.ADMIN && role !== UserRole.MANAGER)) {
      return { message: "Error: Only Admin or Manager can bulk initialize tasks." };
    }

    const currentUserId = session.user.id;
    const raw = cleanString(formData.get("bulkTasks"));
    const assignedUserIds = formData.getAll("assignedUserIds") as string[];

    if (!raw) return { message: "Error: Provide at least one task line." };
    if (assignedUserIds.length === 0) return { message: "Error: Select at least one operator for bulk initialization." };

    const { tasks, error } = parseBulkTasks(raw);
    if (error) return { message: error };

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { managerId: true, startDate: true, endDate: true, name: true },
    });

    if (!project) return { message: "Error: Project not found." };

    const allowedUsers = await prisma.user.findMany({
      where: { isActive: true, OR: [{ role: { in: [UserRole.EMPLOYEE, UserRole.ADMIN] } }, { id: project.managerId }] },
      select: { id: true },
    });
    const allowedIds = new Set(allowedUsers.map((u) => u.id));
    for (const uid of assignedUserIds) {
      if (!allowedIds.has(uid)) return { message: "Error: Invalid or inactive operator selected." };
    }

    const pStart = project.startDate ? new Date(project.startDate).setHours(0, 0, 0, 0) : null;
    const pEnd = project.endDate ? new Date(project.endDate).setHours(0, 0, 0, 0) : null;

    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i]!;
      const lineNumber = i + 1;
      const tStart = t.startDate ? new Date(t.startDate).setHours(0, 0, 0, 0) : null;
      const tEnd = t.endDate ? new Date(t.endDate).setHours(0, 0, 0, 0) : null;

      if (tStart && pStart && tStart < pStart) return { message: `Error: Line ${lineNumber} cannot start before Project start date.` };
      if (tStart && pEnd && tStart > pEnd) return { message: `Error: Line ${lineNumber} cannot start after Project deadline.` };
      if (tEnd && pEnd && tEnd > pEnd) return { message: `Error: Line ${lineNumber} deadline cannot exceed Project deadline.` };
      if (tEnd && pStart && tEnd < pStart) return { message: `Error: Line ${lineNumber} deadline cannot be before Project start date.` };
      if (tStart && tEnd && tEnd < tStart) return { message: `Error: Line ${lineNumber} deadline cannot be earlier than its commencement date.` };
    }

    const createdTaskIds: string[] = [];

    await prisma.$transaction(async (tx) => {
      for (const t of tasks) {
        const created = await tx.task.create({
          data: {
            name: t.name.trim(),
            description: null,
            projectId,
            createdById: currentUserId,
            startDate: t.startDate,
            endDate: t.endDate,
            status: TaskStatus.PENDING,
            statusReason: null,
          },
          select: { id: true },
        });

        createdTaskIds.push(created.id);

        await tx.taskMember.createMany({
          data: assignedUserIds.map((uid) => ({ taskId: created.id, userId: uid })),
          skipDuplicates: true,
        });
      }
    });

    // ✅ SINGLE SUMMARY NOTIFICATION PER USER (prevents spam)
    const uniqueAssignees = Array.from(new Set(assignedUserIds));
    for (const uid of uniqueAssignees) {
      if (uid === currentUserId) continue;
      await createNotification(
        uid,
        "Mission Batch Assigned",
        `You have been assigned to ${tasks.length} newly initialized tasks in: ${project.name}`,
        `/dashboard/projects/${projectId}`
      );
    }

    revalidatePath(`/dashboard/projects/${projectId}`);
    return { message: `Success: Initialized ${createdTaskIds.length} tasks.` };
  } catch (error) {
    console.error("BULK_CREATE_TASKS_ERROR", error);
    return { message: "Error: Unexpected error during bulk task initialization." };
  }
}