// src/actions/attachment.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { UserRole, AttachmentType } from "@prisma/client";
import { revalidatePath } from "next/cache";

interface AttachmentResult {
  success: boolean;
  message: string;
}

// ====================================================
// ADD ATTACHMENT / URL LINK
// ====================================================
export async function addAttachment(
  projectId: string,
  formData: FormData
): Promise<AttachmentResult> {
  try {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Authentication required." };

    const userId = session.user.id;
    const userRole = (session.user as any).role as UserRole;

    const name = formData.get("name") as string;
    const url = formData.get("url") as string;
    const type = formData.get("type") as AttachmentType;
    const taskId = formData.get("taskId") as string | null;
    const subtaskId = formData.get("subtaskId") as string | null;

    if (!name || !url || !type) {
      return { success: false, message: "Error: Name, URL, and Type are required." };
    }

    if (!taskId && !subtaskId) {
      return { success: false, message: "Error: Must attach to a Task or Subtask." };
    }

    // Security Gate: Ensure the URL is vaguely valid
    let validUrl = url.trim();
    if (!validUrl.startsWith("http://") && !validUrl.startsWith("https://")) {
      validUrl = `https://${validUrl}`;
    }

    // RBAC: Only Managers/Admins can add RESOURCES. 
    // Employees can add DELIVERABLES (proof of work).
    if (type === AttachmentType.RESOURCE && userRole === UserRole.EMPLOYEE) {
      return { success: false, message: "Error: Only Management can upload Resources." };
    }

    await prisma.attachment.create({
      data: {
        name: name.trim(),
        url: validUrl,
        type,
        taskId: taskId || null,
        subtaskId: subtaskId || null,
        uploadedById: userId,
      },
    });

    // Wipe the cache to instantly update the UI
    revalidatePath(`/dashboard/projects/${projectId}`);
    if (taskId) revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);

    return { success: true, message: "Link attached successfully." };
  } catch (error) {
    console.error("ADD_ATTACHMENT_ERROR:", error);
    return { success: false, message: "System Error: Could not save attachment." };
  }
}

// ====================================================
// DELETE ATTACHMENT
// ====================================================
export async function deleteAttachment(
  attachmentId: string,
  projectId: string,
  taskId?: string | null
): Promise<AttachmentResult> {
  try {
    const session = await auth();
    if (!session?.user) return { success: false, message: "Authentication required." };

    const userId = session.user.id;
    const userRole = (session.user as any).role as UserRole;

    const attachment = await prisma.attachment.findUnique({
      where: { id: attachmentId },
    });

    if (!attachment) return { success: false, message: "Error: Attachment not found." };

    // RBAC: You can only delete it if you are an Admin, Manager, or the person who uploaded it.
    if (
      userRole !== UserRole.ADMIN &&
      userRole !== UserRole.MANAGER &&
      attachment.uploadedById !== userId
    ) {
      return { success: false, message: "Error: Unauthorized to delete this record." };
    }

    await prisma.attachment.delete({
      where: { id: attachmentId },
    });

    revalidatePath(`/dashboard/projects/${projectId}`);
    if (taskId) revalidatePath(`/dashboard/projects/${projectId}/${taskId}`);

    return { success: true, message: "Attachment permanently removed." };
  } catch (error) {
    console.error("DELETE_ATTACHMENT_ERROR:", error);
    return { success: false, message: "System Error: Could not delete attachment." };
  }
}