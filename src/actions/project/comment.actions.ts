// src/actions/project/comment.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { pusherServer } from "@/lib/pusher";
import { UserRole } from "@prisma/client";
import { createNotification } from "@/actions/project/notification.actions";

export async function addComment(prevState: { message: string }, formData: FormData) {
  try {
    const session = await auth();
    if (!session?.user) return { message: "Error: Not authenticated." };

    const content = formData.get("content") as string;
    const taskId = formData.get("taskId") as string;
    const projectId = formData.get("projectId") as string;

    if (!content || !content.trim()) return { message: "Error: Content empty." };

    const newComment = await prisma.comment.create({
      data: {
        content: content.trim(),
        taskId,
        authorId: session.user.id,
      },
      include: {
        author: { select: { name: true, role: true } }
      }
    });

    // 🔥 TRIGGER REAL-TIME EVENT FOR CHAT UI
    await pusherServer.trigger(`task-${taskId}`, 'new-comment', newComment);

    // ✅ FETCH TASK MEMBERS, PROJECT MANAGER, & PREVIOUS PARTICIPANTS
    const [task, previousComments] = await Promise.all([
      prisma.task.findUnique({
        where: { id: taskId },
        select: { 
          name: true, 
          members: { select: { userId: true } },
          project: { select: { managerId: true } } // <-- FETCH THE MANAGER
        }
      }),
      prisma.comment.findMany({
        where: { taskId },
        select: { authorId: true },
        distinct: ['authorId'] 
      })
    ]);

    // ✅ DISPATCH NOTIFICATIONS
    if (task) {
      const authorName = newComment.author.name || "An operator";
      
      // ✅ Combine Assigned Operators + Project Manager + Active Participants
      const usersToNotify = new Set([
        ...task.members.map(m => m.userId),
        task.project.managerId, // 🌟 Guarantees the Manager ALWAYS gets pinged
        ...previousComments.map(c => c.authorId)
      ]);

      for (const uid of usersToNotify) {
        if (uid !== session.user.id) { // Don't notify the person sending the message
          await createNotification(
            uid,
            "New Mission Transmission",
            `${authorName} left a message in: ${task.name}`,
            `/dashboard/projects/${projectId}/${taskId}`
          );
        }
      }
    }

    revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);
    return { message: "Success" };
  } catch (error) {
    return { message: "Error: Failed to send." };
  }
}

// ====================================================
// SOFT DELETE COMMENT (RECALL TRANSMISSION)
// ====================================================
export async function deleteComment(
  commentId: string,
  taskId: string,
  projectId: string
) {
  try {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Not authenticated." };

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { authorId: true },
    });

    if (!comment) return { success: false, message: "Transmission not found." };

    const role = (session.user as any).role as UserRole;
    if (comment.authorId !== session.user.id && role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
      return { success: false, message: "Unauthorized to recall this transmission." };
    }

    await prisma.comment.update({
      where: { id: commentId },
      data: { isDeleted: true },
    });

    await pusherServer.trigger(`task-${taskId}`, 'delete-comment', commentId);
    revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);
    return { success: true };
  } catch (error) {
    console.error("DELETE_COMMENT_ERROR", error);
    return { success: false, message: "Failed to recall transmission." };
  }
}

// ====================================================
// PURGE ENTIRE MISSION LOG (ADMIN ONLY - HARD DELETE)
// ====================================================
export async function purgeMissionLog(
  taskId: string,
  projectId: string
) {
  try {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Not authenticated." };

    const role = (session.user as any).role as UserRole;
    if (role !== UserRole.ADMIN) {
      return { success: false, message: "CRITICAL: Admin clearance required for database purge." };
    }

    await prisma.comment.deleteMany({
      where: { taskId: taskId },
    });

    await pusherServer.trigger(`task-${taskId}`, 'purge-log', true);
    revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);
    return { success: true, message: "Mission log purged successfully." };
  } catch (error) {
    console.error("PURGE_LOG_ERROR", error);
    return { success: false, message: "Failed to purge mission log." };
  }
}