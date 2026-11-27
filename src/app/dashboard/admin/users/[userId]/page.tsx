// src/app/dashboard/admin/users/[userId]/page.tsx
// READ ONLY PROFILE VIEW FOR ADMINS & MANAGERS

import { auth } from "@/auth";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { UserRole, AuditLog } from "@prisma/client";
import Link from "next/link";

interface PageProps {
  params: Promise<{ userId: string }>;
}

export default async function UserProfileHubPage({ params }: PageProps) {
  const session = await auth();
  const { userId } = await params;

  // RBAC: Only Admins/Managers can view other staff records
  if (session?.user?.role === UserRole.EMPLOYEE && session.user.id !== userId) {
    redirect("/dashboard/profile");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      auditLogs: {
        orderBy: { timestamp: "desc" },
        take: 10,
      },
    },
  });

  if (!user) notFound();

  const renderSkills = () => {
    const skillsData = user.skills as string | string[] | null;
    if (!skillsData) {
      return (
        <span className="text-xs text-text-muted italic">
          No skills registered.
        </span>
      );
    }

    let skillsArray: string[] = [];
    if (typeof skillsData === "string") {
      skillsArray = skillsData.split(",").filter((s: string) => s.trim() !== "");
    } else if (Array.isArray(skillsData)) {
      skillsArray = skillsData;
    }

    if (skillsArray.length === 0) {
      return (
        <span className="text-xs text-text-muted italic">
          No skills registered.
        </span>
      );
    }

    return skillsArray.map((skill: string, index: number) => (
      <span
        key={`${skill}-${index}`}
        className="px-3 py-1 bg-surface-elevated border border-border-subtle rounded-md text-xs font-mono text-white"
      >
        {skill.trim()}
      </span>
    ));
  };

  const nameParts = (user.name || "System User").split(" ");
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(" ");

  const formatIsoDate = (d: string | Date | undefined) => {
    if (!d) return "--";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "--";
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1400px] mx-auto">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border-subtle pb-5">
        <div>
          <Link
            href="/dashboard/admin/users"
            className="flex items-center gap-1.5 text-xs text-text-secondary hover:text-white transition-colors mb-3 w-fit"
          >
            ← Back to Staff Directory
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-bold text-white tracking-tight">
              {firstName} <span className="text-action-red">{lastName}</span>
            </h1>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                user.role === UserRole.ADMIN
                  ? "bg-action-red/15 text-action-red border border-action-red/30"
                  : user.role === UserRole.MANAGER
                  ? "bg-status-info/15 text-status-info border border-status-info/30"
                  : "bg-surface-elevated text-text-secondary border border-border-subtle"
              }`}
            >
              {user.role}
            </span>
          </div>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-xs text-text-secondary mt-1">
            Personnel Record ID: {user.id.slice(-8).toUpperCase()} • {user.department || "MindZed Operations"}
          </p>
        </div>

        {session?.user?.role === UserRole.ADMIN && (
          <Link
            href={`/dashboard/admin/users/${user.id}/edit`}
            className="h-9 px-4 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle text-white text-xs font-semibold transition-colors flex items-center gap-2"
          >
            <span>Edit Profile & Role</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: IDENTITY CARD (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-surface-panel p-6 rounded-xl border border-border-subtle flex flex-col items-center text-center shadow-lg relative">
            {/* Avatar */}
            <div className="relative mb-5">
              <div className="w-28 h-28 bg-surface-card rounded-full border-2 border-border-strong flex items-center justify-center overflow-hidden">
                {user.image ? (
                  <img
                    src={user.image}
                    alt={user.name || "User"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-display font-bold text-text-secondary">
                    {user.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                )}
              </div>
              <div
                className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-surface-panel ${
                  user.isActive !== false ? "bg-status-success" : "bg-status-danger"
                }`}
                title={user.isActive !== false ? "Active Account" : "Offboarded"}
              />
            </div>

            <h2 className="text-xl font-bold text-white font-display">
              {user.name}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {user.designation || "Core Specialist"}
            </p>

            <div className="w-full h-px bg-border-subtle my-5" />

            {/* Metadata list */}
            <div className="w-full space-y-3.5 text-left text-xs">
              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Official Email
                </span>
                <span className="text-white font-mono break-all mt-0.5 block">
                  {user.email}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Contact Mobile
                </span>
                <span className="text-white font-mono mt-0.5 block">
                  {user.mobile || "Not registered"}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Department
                </span>
                <span className="text-white mt-0.5 block">
                  {user.department || "Operations & Delivery"}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Joined Date
                </span>
                <span className="text-white font-mono mt-0.5 block">
                  {formatIsoDate(user.joinedAt || user.createdAt)}
                </span>
              </div>
            </div>

            {user.cvUrl && (
              <a
                href={user.cvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full mt-6 py-2.5 bg-surface-card hover:bg-surface-elevated border border-border-subtle rounded-lg text-xs font-semibold text-white text-center transition-colors block"
              >
                View Professional CV / Resume ↗
              </a>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: BIO, SKILLS & ACTIVITY (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-surface-panel p-6 rounded-xl border border-border-subtle shadow-sm space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-action-red">
              Staff Biography & Notes
            </h3>
            <p className="text-sm text-text-secondary leading-relaxed">
              {user.bio || "No biographical information provided."}
            </p>
          </div>

          <div className="bg-surface-panel p-6 rounded-xl border border-border-subtle shadow-sm space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-action-red">
              Skills & Competencies
            </h3>
            <div className="flex flex-wrap gap-2 pt-1">{renderSkills()}</div>
          </div>

          <div className="bg-surface-panel p-6 rounded-xl border border-border-subtle shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Recent Audit Trail
              </h3>
              <span className="text-[11px] font-mono text-text-muted">
                Last 10 Actions
              </span>
            </div>

            <div className="space-y-2.5">
              {user.auditLogs?.length === 0 ? (
                <div className="text-xs text-text-muted italic py-4">
                  No activity logged for this member.
                </div>
              ) : (
                user.auditLogs?.map((log: AuditLog) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between p-3 bg-surface-card rounded-lg border border-border-subtle/50 text-xs"
                  >
                    <div>
                      <span className="font-mono text-action-red font-semibold uppercase text-[10px] block">
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <p className="text-text-secondary mt-0.5">{log.details}</p>
                    </div>
                    <span className="text-[11px] font-mono text-text-muted shrink-0 ml-3">
                      {formatIsoDate(log.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
