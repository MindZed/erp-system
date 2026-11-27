// src/app/dashboard/profile/page.tsx

import { auth } from "@/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import ProfileForm from "@/app/components/ProfileForm";

export const metadata = {
  title: "My Profile | MindZed ERP",
  description: "Personal and professional credentials, profile details, and security keys.",
};

export default async function ProfilePage() {
  const session = await auth();

  // 1. Authentication Check
  if (!session?.user?.id) {
    redirect("/login");
  }

  // 2. Fetch User Data
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      image: true,
      bio: true,
      mobile: true,
      cvUrl: true,
      skills: true,
      joinedAt: true,
      mustChangePassword: true,
      department: true,
      designation: true,
    },
  });

  if (!user) {
    redirect("/dashboard");
  }

  const currentUserRole = (session.user as { role: UserRole }).role;

  const formatIsoDate = (d: string | Date | undefined) => {
    if (!d) return "--";
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return "--";
    const day = String(dateObj.getDate()).padStart(2, "0");
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const year = dateObj.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getInitials = (name: string | null) => {
    if (!name) return "MZ";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <div className="w-full px-6 py-6 bg-[#060010] min-h-[calc(100vh-56px)] space-y-6 max-w-[1400px] mx-auto">
      {/* HEADER SECTION */}
      <div className="border-b border-border-subtle pb-5 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded bg-surface-card border border-border-subtle font-mono text-[10px] text-text-muted tracking-wider uppercase">
              ID: MZ-USER-{user.id.slice(-6).toUpperCase()}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
            <span className="font-mono text-[11px] text-status-success">SESSION VERIFIED</span>
          </div>
          <h1 className="font-display text-[32px] font-bold text-white tracking-tight leading-tight">
            My Profile & Settings
          </h1>
          <div className="w-10 h-[3px] bg-action-red rounded-full mt-2"></div>
          <p className="text-xs text-text-secondary mt-1">
            Manage your personal profile, contact information, professional bio, and account password.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-3 py-1 rounded-md text-xs font-mono font-semibold uppercase ${
              user.role === UserRole.ADMIN
                ? "bg-action-red/15 text-action-red border border-action-red/30"
                : user.role === UserRole.MANAGER
                ? "bg-status-info/15 text-status-info border border-status-info/30"
                : "bg-surface-card text-text-secondary border border-border-subtle"
            }`}
          >
            {user.role}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: IDENTITY CARD (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-surface-panel p-6 rounded-xl border border-border-subtle flex flex-col items-center text-center shadow-md relative">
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
                    {getInitials(user.name)}
                  </span>
                )}
              </div>
              <div
                className="absolute bottom-1 right-1 w-4 h-4 bg-status-success rounded-full border-2 border-surface-panel"
                title="Active Session"
              />
            </div>

            <h2 className="text-xl font-bold text-white font-display">
              {user.name}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {user.designation || "Enterprise Team Member"}
            </p>

            <div className="w-full h-px bg-border-subtle my-5" />

            {/* Identity Details */}
            <div className="w-full space-y-3.5 text-left text-xs">
              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Email Address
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
                  {user.department || "Operations"}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-text-muted uppercase tracking-wider block">
                  Member Since
                </span>
                <span className="text-white font-mono mt-0.5 block">
                  {formatIsoDate(user.joinedAt)}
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

        {/* RIGHT COLUMN: EDITABLE DETAILS & PASSWORD (8 cols) */}
        <div className="lg:col-span-8">
          <ProfileForm user={user} currentUserRole={currentUserRole} />
        </div>
      </div>
    </div>
  );
}
