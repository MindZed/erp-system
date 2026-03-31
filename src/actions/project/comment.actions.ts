// src/actions/project/comment.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { pusherServer } from "@/lib/pusher";
import { UserRole } from "@prisma/client";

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

    // 🔥 TRIGGER REAL-TIME EVENT
    await pusherServer.trigger(`task-${taskId}`, 'new-comment', newComment);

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

    // 1. Find the comment
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { authorId: true },
    });

    if (!comment) return { success: false, message: "Transmission not found." };

    // 2. Security Check: Only the author, or an Admin/Manager can delete it
    const role = (session.user as any).role as UserRole;
    if (comment.authorId !== session.user.id && role !== UserRole.ADMIN && role !== UserRole.MANAGER) {
      return { success: false, message: "Unauthorized to recall this transmission." };
    }

    // 3. 🔥 Soft Delete in Database (Flag Update)
    await prisma.comment.update({
      where: { id: commentId },
      data: { isDeleted: true },
    });

    // 4. 🔥 TRIGGER REAL-TIME DELETE EVENT VIA PUSHER
    await pusherServer.trigger(`task-${taskId}`, 'delete-comment', commentId);

    // 5. Clean cache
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

    // 🔥 Hard delete all comments for this specific task
    await prisma.comment.deleteMany({
      where: { taskId: taskId },
    });

    // 🔥 Trigger real-time purge event so active clients wipe their screens
    await pusherServer.trigger(`task-${taskId}`, 'purge-log', true);

    revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);
    return { success: true, message: "Mission log purged successfully." };
  } catch (error) {
    console.error("PURGE_LOG_ERROR", error);
    return { success: false, message: "Failed to purge mission log." };
  }
}