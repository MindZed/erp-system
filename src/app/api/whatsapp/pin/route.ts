import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";
import { WAPinManager } from "@/lib/whatsapp/pin-manager";

export async function POST() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.ADMIN) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pin = WAPinManager.generatePin();
  
  return NextResponse.json({ pin });
}
