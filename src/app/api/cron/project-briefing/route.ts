import { timingSafeEqual } from "node:crypto";
import prisma from "@/lib/prisma";
import { dailyBriefing } from "@/lib/planner/briefing";
import { pusherServer } from "@/lib/pusher";
import { invalidateNotificationCache } from "@/lib/perf-cache";

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (
    !secret ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await dailyBriefing(prisma);
  await Promise.allSettled(
    rows.map(async (n) => {
      invalidateNotificationCache(n.userId);
      await pusherServer.trigger(
        "user-" + n.userId + "-notifications",
        "new-notification",
        n,
      );
    }),
  );
  return Response.json({ created: rows.length });
}
