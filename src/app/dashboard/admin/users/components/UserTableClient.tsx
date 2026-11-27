// src/app/dashboard/admin/users/components/UserTableClient.tsx
"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserRole } from "@prisma/client";
import { reactivateUser, deleteUser, createUser } from "@/actions/admin/user.actions";
import toast from "react-hot-toast";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

interface UserRecord {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  isActive: boolean;
  mustChangePassword?: boolean;
  department?: string | null;
  designation?: string | null;
  createdAt: string | Date;
}

interface UserTableClientProps {
  users: UserRecord[];
  currentUserId?: string;
}

export default function UserTableClient({ users, currentUserId }: UserTableClientProps) {
  const router = useRouter();

  // Search & Filter state
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<"ALL" | UserRole>("ALL");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | "ACTIVE" | "OFFBOARDED">("ACTIVE");

  // Toggle Offboard/Reactivate state
  const [confirmTarget, setConfirmTarget] = useState<{
    id: string;
    name: string;
    action: "offboard" | "reactivate";
  } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form fields inside drawer
  const [formData, setFormData] = useState<{
    name: string;
    email: string;
    department: string;
    designation: string;
    role: UserRole;
    password: string;
  }>({
    name: "",
    email: "",
    department: "AI Engineering & Labs",
    designation: "Software Engineer",
    role: UserRole.EMPLOYEE,
    password: "",
  });

  // Generate random temporary password
  const generateRandomPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let part1 = "";
    let part2 = "";
    for (let i = 0; i < 4; i++) part1 += chars.charAt(Math.floor(Math.random() * chars.length));
    for (let i = 0; i < 4; i++) part2 += chars.charAt(Math.floor(Math.random() * chars.length));
    const generated = `MZ-KEY-${part1}-${part2}`;
    setFormData((prev) => ({ ...prev, password: generated }));
    return generated;
  };

  const handleOpenDrawer = () => {
    generateRandomPassword();
    setIsDrawerOpen(true);
  };

  const handleCopyPassword = () => {
    if (!formData.password) return;
    navigator.clipboard.writeText(formData.password);
    toast.success("Temporary access key copied to clipboard");
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.password.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setIsSubmitting(true);
      const data = new FormData();
      data.append("name", formData.name.trim());
      data.append("email", formData.email.trim());
      data.append("password", formData.password.trim());
      data.append("role", formData.role);
      data.append("department", formData.department);
      data.append("designation", formData.designation);

      const res = await createUser({ message: "", isSuccess: false }, data);
      if (res.isSuccess) {
        toast.success(res.message || "User provisioned successfully");
        setIsDrawerOpen(false);
        setFormData({
          name: "",
          email: "",
          department: "AI Engineering & Labs",
          designation: "Software Engineer",
          role: UserRole.EMPLOYEE,
          password: "",
        });
        router.refresh();
      } else {
        toast.error(res.message || "Failed to provision member");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteStatusChange = async () => {
    if (!confirmTarget) return;
    try {
      setIsProcessing(true);
      if (confirmTarget.action === "offboard") {
        const res = await deleteUser(confirmTarget.id, "Offboarded from Staff Directory");
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else {
          toast.error(res.message);
        }
      } else {
        const res = await reactivateUser(confirmTarget.id);
        if (res.success) {
          toast.success(res.message);
          router.refresh();
        } else {
          toast.error(res.message);
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Action failed");
    } finally {
      setIsProcessing(false);
      setConfirmTarget(null);
    }
  };

  // Derive unique departments for filter
  const departments = Array.from(
    new Set(users.map((u) => u.department).filter(Boolean) as string[])
  );

  // Filtered users
  const filteredUsers = users.filter((user) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      user.name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q) ||
      user.department?.toLowerCase().includes(q) ||
      user.designation?.toLowerCase().includes(q) ||
      user.role.toLowerCase().includes(q);

    const matchesRole = selectedRole === "ALL" || user.role === selectedRole;
    const matchesDept = selectedDept === "ALL" || user.department === selectedDept;

    let matchesStatus = true;
    if (selectedStatus === "ACTIVE") matchesStatus = user.isActive !== false;
    if (selectedStatus === "OFFBOARDED") matchesStatus = user.isActive === false;

    return matchesSearch && matchesRole && matchesDept && matchesStatus;
  });

  const getInitials = (name: string | null) => {
    if (!name) return "MZ";
    const parts = name.trim().split(" ");
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    if (isNaN(d.getTime())) return "--";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="space-y-4">
      {/* MAIN DATA CONTAINER (#0F0D18, 1px border) */}
      <div className="rounded-xl border border-border-subtle bg-surface-panel shadow-2xl overflow-hidden">
        {/* TOOLBAR DOCK */}
        <div className="p-4 bg-surface-panel border-b border-border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Left: Search Well + Role Pills */}
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, role..."
                className="w-full h-9 pl-4 pr-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all"
              />
            </div>

            {/* Role Filter Badges */}
            <div className="flex items-center gap-1 bg-surface-card p-1 rounded-lg border border-border-subtle">
              <button
                onClick={() => setSelectedRole("ALL")}
                className={`px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
                  selectedRole === "ALL"
                    ? "bg-surface-elevated text-white border border-border-strong shadow-sm"
                    : "text-text-secondary hover:text-white"
                }`}
              >
                All ({users.length})
              </button>
              <button
                onClick={() => setSelectedRole(UserRole.ADMIN)}
                className={`px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
                  selectedRole === UserRole.ADMIN
                    ? "bg-action-red/20 text-action-red border border-action-red/40"
                    : "text-text-secondary hover:text-white"
                }`}
              >
                Admin ({users.filter((u) => u.role === UserRole.ADMIN).length})
              </button>
              <button
                onClick={() => setSelectedRole(UserRole.MANAGER)}
                className={`px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
                  selectedRole === UserRole.MANAGER
                    ? "bg-status-info/20 text-status-info border border-status-info/40"
                    : "text-text-secondary hover:text-white"
                }`}
              >
                Manager ({users.filter((u) => u.role === UserRole.MANAGER).length})
              </button>
              <button
                onClick={() => setSelectedRole(UserRole.EMPLOYEE)}
                className={`px-2.5 py-1 rounded text-[12px] font-medium transition-colors ${
                  selectedRole === UserRole.EMPLOYEE
                    ? "bg-surface-elevated text-white border border-border-strong"
                    : "text-text-secondary hover:text-white"
                }`}
              >
                Employee ({users.filter((u) => u.role === UserRole.EMPLOYEE).length})
              </button>
            </div>
          </div>

          {/* Right: Department Filter, Active Status, & Add Member Button */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {departments.length > 0 && (
              <div className="relative">
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="h-9 pl-3 pr-8 rounded-lg bg-[#0A0A0A] border border-border-subtle text-text-secondary hover:text-white text-[12px] focus:outline-none focus:border-action-red appearance-none cursor-pointer"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Status Toggle Segment */}
            <div className="h-9 px-1 rounded-lg bg-surface-card border border-border-subtle flex items-center text-[12px]">
              <button
                onClick={() => setSelectedStatus("ACTIVE")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  selectedStatus === "ACTIVE"
                    ? "text-white bg-surface-elevated border border-border-subtle"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                Active ({users.filter((u) => u.isActive !== false).length})
              </button>
              <button
                onClick={() => setSelectedStatus("OFFBOARDED")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  selectedStatus === "OFFBOARDED"
                    ? "text-white bg-surface-elevated border border-border-subtle"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                Offboarded ({users.filter((u) => u.isActive === false).length})
              </button>
              <button
                onClick={() => setSelectedStatus("ALL")}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  selectedStatus === "ALL"
                    ? "text-white bg-surface-elevated border border-border-subtle"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                All ({users.length})
              </button>
            </div>

            {/* Add Member Button */}
            <button
              onClick={handleOpenDrawer}
              className="h-9 px-4 rounded-lg bg-action-red hover:bg-action-red-hover text-white transition-all flex items-center gap-2 text-[13px] font-semibold shadow-lg shadow-action-red/20 active:translate-y-px"
            >
              <span>+ Add Member</span>
            </button>
          </div>
        </div>

        {/* HIGH-DENSITY DARK OBSIDIAN STAFF TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="h-10 bg-[#0A0A0A] border-b border-border-subtle text-text-muted text-[11px] uppercase tracking-wider font-semibold">
                <th className="py-2.5 px-5">Staff Member</th>
                <th className="py-2.5 px-4">Department & Designation</th>
                <th className="py-2.5 px-4">Role Auth</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right font-mono">Provisioned On</th>
                <th className="py-2.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/40 text-[13px]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-text-muted text-xs font-mono">
                    No staff records found matching this query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelf = user.id === currentUserId;
                  const isOtherAdmin = user.role === UserRole.ADMIN && !isSelf;
                  const isInactive = user.isActive === false;
                  const initials = getInitials(user.name);

                  // Role styles
                  const roleStyle =
                    user.role === UserRole.ADMIN
                      ? "bg-action-red/15 text-action-red border-action-red/30"
                      : user.role === UserRole.MANAGER
                      ? "bg-status-info/15 text-status-info border-status-info/30"
                      : "bg-surface-elevated text-text-secondary border-border-subtle";

                  const dotColor =
                    user.role === UserRole.ADMIN
                      ? "bg-action-red"
                      : user.role === UserRole.MANAGER
                      ? "bg-status-info"
                      : "bg-text-muted";

                  return (
                    <tr
                      key={user.id}
                      className={`h-14 bg-surface-panel hover:bg-surface-card transition-colors group ${
                        isInactive ? "opacity-60" : ""
                      }`}
                    >
                      {/* Staff Member */}
                      <td className="py-2 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-display font-semibold text-[13px] shrink-0 ${
                              user.role === UserRole.ADMIN
                                ? "bg-action-red/20 border border-action-red/40 text-primary-fixed"
                                : user.role === UserRole.MANAGER
                                ? "bg-status-info/15 border border-status-info/30 text-status-info"
                                : "bg-surface-card border border-border-subtle text-text-secondary"
                            }`}
                          >
                            {initials}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-white font-semibold truncate">
                                {user.name || "System User"}
                              </span>
                              {isSelf && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-action-red/20 text-action-red border border-action-red/30">
                                  YOU
                                </span>
                              )}
                              {user.mustChangePassword && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-status-info/15 text-status-info border border-status-info/30">
                                  RESET REQ
                                </span>
                              )}
                            </div>
                            <span className="text-text-secondary text-[12px] truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Department & Designation */}
                      <td className="py-2 px-4">
                        <div className="flex flex-col min-w-0">
                          <span className="text-white font-medium truncate">
                            {user.designation || "Core Specialist"}
                          </span>
                          <span className="text-text-muted text-[12px] truncate">
                            {user.department || "MindZed Operations"}
                          </span>
                        </div>
                      </td>

                      {/* Role Auth */}
                      <td className="py-2 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-semibold border ${roleStyle}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></span>
                          {user.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-2 px-4">
                        {isInactive ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-status-danger/15 text-status-danger border border-status-danger/25">
                            <span className="w-1.5 h-1.5 rounded-full bg-status-danger"></span>
                            OFFBOARDED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-status-success/10 text-status-success border border-status-success/25">
                            <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
                            ACTIVE
                          </span>
                        )}
                      </td>

                      {/* Provisioned On */}
                      <td className="py-2 px-4 text-right font-mono text-[12px] text-text-secondary">
                        {formatDate(user.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="py-2 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/dashboard/admin/users/${user.id}`}
                            className="h-7 px-2.5 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white transition-colors text-[12px] flex items-center gap-1"
                          >
                            <span>View</span>
                          </Link>
                          <Link
                            href={`/dashboard/admin/users/${user.id}/edit`}
                            className="h-7 px-2.5 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-text-secondary hover:text-white transition-colors text-[12px] flex items-center gap-1"
                          >
                            <span>Edit</span>
                          </Link>
                          {isInactive ? (
                            <button
                              onClick={() =>
                                setConfirmTarget({
                                  id: user.id,
                                  name: user.name || user.email || "User",
                                  action: "reactivate",
                                })
                              }
                              className="h-7 px-2.5 rounded bg-surface-card hover:bg-surface-elevated border border-border-subtle text-status-success hover:border-status-success/40 transition-colors text-[12px] flex items-center gap-1"
                            >
                              <span>Reactivate</span>
                            </button>
                          ) : (
                            !isOtherAdmin && (
                              <button
                                onClick={() =>
                                  setConfirmTarget({
                                    id: user.id,
                                    name: user.name || user.email || "User",
                                    action: "offboard",
                                  })
                                }
                                className="h-7 px-2.5 rounded bg-surface-card hover:bg-action-red/20 border border-border-subtle text-text-secondary hover:text-action-red hover:border-action-red/40 transition-colors text-[12px] flex items-center gap-1"
                              >
                                <span>Offboard</span>
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="px-5 py-3 bg-[#0A0A0A] border-t border-border-subtle flex items-center justify-between text-[12px] text-text-muted">
          <span className="font-mono text-[11px]">
            SHOWING {filteredUsers.length} OF {users.length} PERSONNEL RECORDS
          </span>
        </div>
      </div>

      {/* SLIDE-OVER DRAWER (+ Provision New Staff Member) */}
      {isDrawerOpen && (
        <div className="fixed inset-0 bg-[#060010]/75 backdrop-blur-sm z-50 flex justify-end transition-opacity">
          <div className="w-full max-w-[560px] h-full bg-[#1B1829] border-l border-border-strong shadow-2xl flex flex-col justify-between overflow-y-auto">
            {/* Drawer Header */}
            <div className="p-6 border-b border-border-subtle bg-surface-panel sticky top-0 z-10">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-action-red"></span>
                    <span className="font-mono text-[11px] text-action-red uppercase tracking-wider font-bold">
                      IDENTITY PROVISIONING
                    </span>
                  </div>
                  <h2 className="font-display text-[22px] font-semibold text-white leading-tight">
                    + Provision New Staff Member
                  </h2>
                  <p className="text-[13px] text-text-secondary mt-1">
                    Issue role-based credentials. A welcome email containing a temporary key will be configured.
                  </p>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="w-8 h-8 rounded-lg bg-surface-card hover:bg-surface-elevated border border-border-subtle flex items-center justify-center text-text-secondary hover:text-white transition-colors shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Drawer Form Body */}
            <form onSubmit={handleCreateUser} className="p-6 space-y-5 flex-1 bg-[#1B1829]">
              {/* Field 1: Full Legal Name */}
              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-text-secondary">
                  Full Legal Name <span className="text-action-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Priya Mukherjee"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors"
                />
              </div>

              {/* Field 2: Official Work Email */}
              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-text-secondary">
                  Official Work Email <span className="text-action-red">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="user@mindzed.tech"
                  className="w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-colors"
                />
              </div>

              {/* Grid: Department & Designation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-text-secondary">
                    Department <span className="text-action-red">*</span>
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white text-[13px] focus:outline-none focus:border-action-red cursor-pointer"
                  >
                    <option value="AI Engineering & Labs">AI Engineering & Labs</option>
                    <option value="Core Architecture">Core Architecture</option>
                    <option value="Operations & Security">Operations & Security</option>
                    <option value="Finance & Audit">Finance & Audit</option>
                    <option value="Client Delivery">Client Delivery</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-text-secondary">
                    Designation Title
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Lead Architect"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-subtle text-white placeholder:text-text-muted text-[13px] focus:outline-none focus:border-action-red transition-colors"
                  />
                </div>
              </div>

              {/* System Role Selection Cards */}
              <div className="space-y-2 pt-1">
                <label className="block text-[12px] font-medium text-text-secondary">
                  System Authorization Role <span className="text-action-red">*</span>
                </label>
                <div className="grid grid-cols-1 gap-2.5">
                  {/* Tier 1: Admin */}
                  <label
                    onClick={() => setFormData({ ...formData, role: UserRole.ADMIN })}
                    className={`p-3 rounded-lg bg-surface-card border cursor-pointer transition-all flex items-start gap-3 ${
                      formData.role === UserRole.ADMIN
                        ? "border-action-red shadow-sm"
                        : "border-border-subtle hover:border-action-red/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="drawer_role"
                      checked={formData.role === UserRole.ADMIN}
                      onChange={() => setFormData({ ...formData, role: UserRole.ADMIN })}
                      className="mt-1 accent-action-red"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[13px] text-white">Admin</span>
                        <span className="text-[10px] font-mono uppercase font-bold text-action-red tracking-wider px-1.5 py-0.5 rounded bg-action-red/10 border border-action-red/25">
                          Tier 01
                        </span>
                      </div>
                      <p className="text-[12px] text-text-muted mt-0.5">
                        Full administrative control, billing mutation, and role authorization overrides.
                      </p>
                    </div>
                  </label>

                  {/* Tier 2: Manager */}
                  <label
                    onClick={() => setFormData({ ...formData, role: UserRole.MANAGER })}
                    className={`p-3 rounded-lg bg-surface-card border cursor-pointer transition-all flex items-start gap-3 ${
                      formData.role === UserRole.MANAGER
                        ? "border-status-info shadow-sm"
                        : "border-border-subtle hover:border-status-info/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="drawer_role"
                      checked={formData.role === UserRole.MANAGER}
                      onChange={() => setFormData({ ...formData, role: UserRole.MANAGER })}
                      className="mt-1 accent-status-info"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[13px] text-white">Manager</span>
                        <span className="text-[10px] font-mono uppercase font-bold text-status-info tracking-wider px-1.5 py-0.5 rounded bg-status-info/10 border border-status-info/25">
                          Tier 02
                        </span>
                      </div>
                      <p className="text-[12px] text-text-muted mt-0.5">
                        Department-level supervision, project approvals, and lead allocation access.
                      </p>
                    </div>
                  </label>

                  {/* Tier 3: Employee */}
                  <label
                    onClick={() => setFormData({ ...formData, role: UserRole.EMPLOYEE })}
                    className={`p-3 rounded-lg bg-surface-card border cursor-pointer transition-all flex items-start gap-3 ${
                      formData.role === UserRole.EMPLOYEE
                        ? "border-action-red shadow-sm"
                        : "border-border-subtle hover:border-border-strong"
                    }`}
                  >
                    <input
                      type="radio"
                      name="drawer_role"
                      checked={formData.role === UserRole.EMPLOYEE}
                      onChange={() => setFormData({ ...formData, role: UserRole.EMPLOYEE })}
                      className="mt-1 accent-action-red"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[13px] text-white">Employee</span>
                        <span className="text-[10px] font-mono uppercase font-semibold text-text-secondary tracking-wider px-1.5 py-0.5 rounded bg-surface-elevated border border-border-strong">
                          Tier 03 (Standard)
                        </span>
                      </div>
                      <p className="text-[12px] text-text-secondary mt-0.5">
                        Assigned task execution, timesheet logging, and assigned client module access.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Temporary Access Key Well */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-medium text-text-secondary">
                    Temporary Initial Password / Access Key
                  </label>
                  <span className="font-mono text-[10px] text-status-warning flex items-center gap-1 font-medium">
                    Single-use initial key
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      readOnly
                      value={formData.password}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0A0A0A] border border-border-strong font-mono text-[13px] text-status-success tracking-wider focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={generateRandomPassword}
                    className="h-10 px-3 rounded-lg bg-surface-card hover:bg-surface-panel border border-border-subtle text-text-secondary hover:text-white transition-all text-[12px] font-medium"
                  >
                    Regenerate
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    className="h-10 px-3 rounded-lg bg-surface-card hover:bg-surface-panel border border-border-subtle text-text-secondary hover:text-white transition-all text-[12px] font-medium"
                  >
                    Copy
                  </button>
                </div>
              </div>

              {/* Mandatory First-Login Password Rotation Notice */}
              <div className="p-3.5 rounded-lg bg-surface-card border border-border-accent/40 flex items-start gap-3">
                <span className="text-action-red font-bold text-sm mt-0.5">●</span>
                <div className="space-y-1">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-white block">
                    Mandatory First-Login Password Rotation
                  </span>
                  <p className="text-[12px] text-text-secondary leading-relaxed">
                    The member will be prompted to replace this temporary key with their private password immediately upon their first sign-in session.
                  </p>
                </div>
              </div>

              {/* Drawer Footer Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-border-subtle">
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="h-10 px-4 rounded-lg bg-surface-card hover:bg-surface-elevated text-text-secondary hover:text-white text-[13px] font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-[13px] font-semibold transition-all shadow-md shadow-action-red/20 disabled:opacity-50"
                >
                  {isSubmitting ? "Provisioning..." : "Provision Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Offboard / Reactivate */}
      <HeroConfirmModal
        isOpen={!!confirmTarget}
        title={confirmTarget?.action === "offboard" ? "Offboard Staff Member" : "Reactivate Staff Member"}
        description={
          confirmTarget?.action === "offboard"
            ? `Are you sure you want to offboard ${confirmTarget?.name}? Their access credentials will be suspended non-destructively.`
            : `Reactivate access for ${confirmTarget?.name}? They will regain internal portal login access.`
        }
        confirmText={confirmTarget?.action === "offboard" ? "Confirm Offboard" : "Reactivate Access"}
        isDanger={confirmTarget?.action === "offboard"}
        isLoading={isProcessing}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleExecuteStatusChange}
      />
    </div>
  );
}
