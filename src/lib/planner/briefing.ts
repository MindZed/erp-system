import type { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";

export async function dailyBriefing(db: PrismaClient, now = new Date()) {
  const day = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const today = new Date(day).getTime();
  const tasks = await db.task.findMany({
    where: {
      isArchived: false,
      status: { not: "COMPLETED" },
      project: {
        isArchived: false,
        status: { notIn: ["CANCELLED", "COMPLETED"] },
      },
    },
    select: {
      endDate: true,
      project: { select: { managerId: true } },
      members: { select: { userId: true } },
    },
  });
  const people = await db.user.findMany({
    where: { isActive: true },
    select: { id: true, role: true },
  });
  const rows = people.flatMap((person) => {
    const work = tasks.filter(
      (t) =>
        person.role === "ADMIN" ||
        person.id === t.project.managerId ||
        t.members.some((m) => m.userId === person.id),
    );
    const overdue = work.filter(
      (t) => t.endDate && t.endDate.getTime() < today,
    ).length;
    const soon = work.filter(
      (t) =>
        t.endDate &&
        t.endDate.getTime() >= today &&
        t.endDate.getTime() < today + 2 * 86400000,
    ).length;
    if (!work.length || (person.role === "EMPLOYEE" && !soon && !overdue))
      return [];
    return [
      {
        id: createHash("sha256")
          .update("project-brief:" + day + ":" + person.id)
          .digest("hex"),
        userId: person.id,
        title:
          person.role === "EMPLOYEE"
            ? "Task deadlines"
            : "Daily project summary",
        message:
          work.length +
          " open tasks · " +
          overdue +
          " overdue · " +
          soon +
          " due today or tomorrow",
        link: "/dashboard/projects",
      },
    ];
  });
  return db.notification.createManyAndReturn({
    data: rows,
    skipDuplicates: true,
  });
}
