// src/actions/project/notification.actions.ts

"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { pusherServer } from "@/lib/pusher";
import { getCachedValue, invalidateNotificationCache } from "@/lib/perf-cache";

/**
 * FETCH UNREAD NOTIFICATIONS FOR CURRENT USER
 */
export async function getUnreadNotifications() {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, data: [] };

    const userId = session.user.id;
    const notifications = await getCachedValue(`notif:unread:${userId}`, 15_000, () =>
      prisma.notification.findMany({
        where: {
          userId,
          isRead: false,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      })
    );

    return { success: true, data: notifications };
  } catch (error) {
    console.error("GET_NOTIFICATIONS_ERROR", error);
    return { success: false, data: [] };
  }
}

/**
 * MARK A SINGLE NOTIFICATION AS READ
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false };

    await prisma.notification.update({
      where: {
        id: notificationId,
        userId: session.user.id,
      },
      data: { isRead: true },
    });

    invalidateNotificationCache(session.user.id);
    return { success: true };
  } catch (error) {
    console.error("MARK_READ_ERROR", error);
    return { success: false };
  }
}

/**
 * MARK ALL NOTIFICATIONS AS READ
 */
export async function markAllNotificationsAsRead() {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false };

    await prisma.notification.updateMany({
      where: {
        userId: session.user.id,
        isRead: false,
      },
      data: { isRead: true },
    });

    invalidateNotificationCache(session.user.id);
    return { success: true };
  } catch (error) {
    console.error("MARK_ALL_READ_ERROR", error);
    return { success: false };
  }
}

/**
 * INTERNAL UTILITY: CREATE & TRIGGER NOTIFICATION
 * (To be called from other server actions, not directly by UI)
 */
export async function createNotification(
  userId: string,
  title: string,
  message: string,
  link?: string
) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        link,
      },
    });

    invalidateNotificationCache(userId);

    // 🔥 TRIGGER REAL-TIME EVENT FOR THIS SPECIFIC USER
    await pusherServer.trigger(
      `user-${userId}-notifications`,
      "new-notification",
      notification
    );

    return { success: true };
  } catch (error) {
    console.error("CREATE_NOTIFICATION_ERROR", error);
    return { success: false };
  }
}