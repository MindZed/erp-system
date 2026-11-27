"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import { AkarIconsEdit } from "@/app/components/Svgs/svgs";
import HeroChip, { HeroChipColor } from "@/app/components/ui/HeroChip";
import { formatCurrency } from "@/lib/currency";

const taskStatusColorMap: Record<string, HeroChipColor> = {
  PENDING: "default",
  ACTIVE: "accent",
  IN_PROGRESS: "accent",
  WAITING_FOR_CLIENT: "warning",
  BLOCKED: "danger",
  NEEDS_REVISION: "warning",
  COMPLETED: "success",
  APPROVED: "success",
  CANCELLED: "danger",
};

const rowVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 30 } }
};

const subtaskVariants = {
    hidden: { opacity: 0, height: 0, overflow: "hidden" },
    show: { opacity: 1, height: "auto", overflow: "visible" },
    exit: { opacity: 0, height: 0, overflow: "hidden" }
};

export default function TaskRowClient({
  task,
  projectId,
  userId,
  userRole,
  isManagerOrAdmin,
  taskStatusStyles,
  currency = "INR",
}: {
  task: any;
  projectId: string;
  userId: string;
  userRole: string;
  isManagerOrAdmin: boolean;
  taskStatusStyles: Record<string, string>;
  currency?: string;
}) {
  const [open, setOpen] = useState(false);

  const formatEnum = (value: string) =>
    value
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

  const assignedUsers = task.assignedUsers || [];

  return (
    <>
      <motion.tr 
        variants={rowVariants}
        className="hover:bg-white/5 transition-colors group relative border-b border-white/5 last:border-0"
      >
        <td className="px-6 py-5">
          <div className="flex items-start gap-3">
            <button
              onClick={() => setOpen(!open)}
              className="text-red-500 text-[10px] mt-0.5 transition-all duration-300 w-6 h-6 flex items-center justify-center rounded hover:bg-red-500/20"
              style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)" }}
              title="Toggle Subtasks"
            >
              ▶
            </button>

            <div className="flex flex-col items-start">
              <Link
                href={`/dashboard/projects/${projectId}/${task.id}`}
                className="font-black text-white text-sm uppercase tracking-wide hover:text-red-400 transition-colors cursor-pointer"
              >
                {task.name}
              </Link>
              <p className="text-[10px] text-white/40 font-medium uppercase tracking-widest mt-1 max-w-xs truncate">
                {task.description || "No description"}
              </p>
            </div>
          </div>
        </td>

        <td className="px-6 py-5">
          {assignedUsers.length === 0 ? (
            <span className="text-[10px] font-black uppercase tracking-widest text-white/30 italic">
              Unassigned
            </span>
          ) : (
            <div className="flex gap-2 flex-wrap">
              {assignedUsers.map((u: any) => (
                <span key={u.id} className="text-[9px] bg-black/40 border border-white/10 text-white/60 font-black uppercase tracking-widest px-2 py-1 rounded">
                  {u.name}
                </span>
              ))}
            </div>
          )}
        </td>

        <td className="px-6 py-5">
          <HeroChip
            color={taskStatusColorMap[task.status] || "default"}
            variant="soft"
          >
            {formatEnum(task.status)}
          </HeroChip>
        </td>

        {isManagerOrAdmin && (
          <td className="px-6 py-5 text-[10px] font-black text-white/80 tracking-widest uppercase">
            {task.price ? (
              <div className="flex flex-col gap-1">
                <span className="font-mono text-emerald-400">{formatCurrency(task.price, currency)}</span>
                {task.invoiceId ? (
                  <span className="text-[8px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-1.5 py-0.5 rounded w-fit">
                    BILLED
                  </span>
                ) : (
                  <span className="text-[8px] bg-orange-500/20 text-orange-400 border border-orange-500/30 px-1.5 py-0.5 rounded w-fit">
                    UNBILLED
                  </span>
                )}
              </div>
            ) : (
              <span className="text-white/20 italic">No Price</span>
            )}
          </td>
        )}

        <td className="px-6 py-5 text-[10px] font-black text-white/40 uppercase tracking-widest">
          {task.createdBy?.name || "System"}
        </td>

        <td className="px-6 py-5 text-[10px] font-mono text-white/40 uppercase">
          {new Date(task.updatedAt).toLocaleDateString("en-GB")}
        </td>

        <td className="px-6 py-5 text-center">
          <div className="flex justify-center items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
            <Link
              href={`/dashboard/projects/${projectId}/${task.id}`}
              className="px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 text-[9px] font-black uppercase tracking-widest rounded hover:bg-red-500 hover:text-white transition-all mr-1 shadow-[0_0_10px_rgba(239,68,68,0.1)]"
            >
              Open
            </Link>

            {isManagerOrAdmin && (
              <>
                <Link
                  href={`/dashboard/projects/${projectId}/${task.id}/edit`}
                  className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-white hover:border-white/30 transition-all"
                >
                  <AkarIconsEdit className="h-4 w-4" />
                </Link>

                <div className="scale-110 ml-1">
                  <DeleteTargetButton
                    targetId={task.id}
                    parentId={projectId}
                    target="task"
                    className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/20 transition-all"
                  />
                </div>
              </>
            )}
          </div>
        </td>
      </motion.tr>

      <AnimatePresence>
        {open &&
          task.subtasks?.map((sub: any) => {
            const isCreator = sub.createdBy?.id === userId;
            const isAssignee = sub.assignedTo?.id === userId;
            const isManager = userRole === "MANAGER";

            return (
              <motion.tr 
                key={sub.id} 
                variants={subtaskVariants}
                initial="hidden"
                animate="show"
                exit="exit"
                className="bg-black/40 border-b border-white/5 transition-all hover:bg-white/5"
              >
                <td className="px-6 py-4 pl-14">
                  <div className="flex items-start gap-3">
                    <span className="text-red-500 font-black">↳</span>
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wide text-white/80 block">
                        {sub.name}
                      </span>
                      <p className="text-[9px] text-white/40 font-medium uppercase tracking-widest mt-0.5 truncate max-w-[200px]">
                        {sub.description || "--"}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-4">
                  <span className="text-[9px] bg-black/40 border border-white/10 text-white/60 font-black uppercase tracking-widest px-2 py-1 rounded">
                    {sub.assignedTo?.name || "Unassigned"}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <HeroChip
                    color={taskStatusColorMap[sub.status] || "default"}
                    variant="soft"
                    size="sm"
                  >
                    {formatEnum(sub.status)}
                  </HeroChip>
                </td>

                <td className="px-6 py-4 text-[9px] font-black text-white/40 uppercase tracking-widest">
                  {sub.createdBy?.name || "System"}
                </td>

                <td className="px-6 py-4 text-[9px] font-mono text-white/40 uppercase">
                  {sub.updatedAt ? new Date(sub.updatedAt).toLocaleDateString("en-GB") : "--"}
                </td>

                <td className="px-6 py-4 text-center">
                  <div className="flex justify-center items-center gap-2">
                    {(isManager || isCreator || isAssignee) && (
                      <Link
                        href={`/dashboard/projects/${projectId}/${task.id}/${sub.id}/edit`}
                        className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-white hover:border-white/30 transition-all"
                      >
                        <AkarIconsEdit className="h-4 w-4" />
                      </Link>
                    )}

                    {(isManager || isCreator) && (
                      <div className="scale-110 ml-1">
                        <DeleteTargetButton
                          targetId={sub.id}
                          parentId={task.id}
                          target="subtask"
                          className="flex items-center justify-center p-2 bg-black/40 border border-white/10 text-white/60 rounded hover:text-red-400 hover:border-red-500/30 hover:bg-red-500/20 transition-all"
                        />
                      </div>
                    )}
                  </div>
                </td>
              </motion.tr>
            );
          })}
      </AnimatePresence>
    </>
  );
}