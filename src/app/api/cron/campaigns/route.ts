import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { processPendingCampaignSteps } from "@/lib/leads/campaign-runner";
import { recordAudit } from "@/lib/audit";

function verifyCronSecret(req: NextRequest): boolean {
  const configured = process.env.CRON_SECRET?.trim();
  if (!configured) return false;

  const authHeader = req.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const headerSecret = req.headers.get("x-cron-secret")?.trim() || "";
  const candidate = bearer || headerSecret;

  if (!candidate) return false;

  const a = Buffer.from(candidate);
  const b = Buffer.from(configured);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function handleRun(req: NextRequest) {
  const isCronAuthorized = verifyCronSecret(req);
  let triggeredByUserId: string | null = null;
  let triggeredByRole: UserRole | null = null;

  if (!isCronAuthorized) {
    const session = await auth();
    const user = session?.user as { id?: string; role?: UserRole } | undefined;
    if (!user?.id || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    triggeredByUserId = user.id;
    triggeredByRole = user.role;
  }

  const summary = await processPendingCampaignSteps(triggeredByUserId);

  if (triggeredByUserId && triggeredByRole) {
    await recordAudit(
      triggeredByUserId,
      triggeredByRole,
      "CAMPAIGN_RUNNER_TRIGGERED",
      "campaign-runner",
      `Processed ${summary.processed} queued leads: ${summary.sent} sent, ${summary.completed} completed, ${summary.skippedQuota} skipped (quota).`
    );
  }

  return NextResponse.json({ ok: true, ...summary });
}

export async function GET(req: NextRequest) {
  return handleRun(req);
}

export async function POST(req: NextRequest) {
  return handleRun(req);
}
