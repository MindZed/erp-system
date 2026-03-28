// src/app/dashboard/projects/[projectId]/components/TaskRowClient.tsx

"use client";

import { useState } from "react";
import Link from "next/link";
import DeleteTargetButton from "@/app/components/crud/DeleteTargetButton";
import { AkarIconsEdit } from "@/app/components/Svgs/svgs";

export default function TaskRowClient({
  task,
  projectId,
  userId,
  userRole,
  isManagerOrAdmin,
  taskStatusStyles,
}: {
  task: any;
  projectId: string;
  userId: string;
  userRole: string;
  isManagerOrAdmin: boolean;
  taskStatusStyles: Record<string, string>;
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
      {/* ================= MAIN TASK ROW ================= */}
      <tr className="bg-zGrey-1 hover:bg-zGrey-2/20 transition-all group">
        <td className="px-6 py-5">
          <div className="flex items-start gap-3">
            {/* ARROW: TOGGLES SUBTASKS */}
            <button
              onClick={() => setOpen(!open)}
              className="text-primaryRed text-[10px] mt-0.5 transition-all duration-300 w-6 h-6 flex items-center justify-center rounded hover:bg-primaryRed/20"
              style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)" }}
              title="Toggle Subtasks"
            >
              ▶
            </button>

            <div className="flex flex-col items-start">
              {/* TASK NAME: LINKS DIRECTLY TO TASK DASHBOARD */}
              <Link
                href={`/dashboard/projects/${projectId}/${task.id}`}
                className="font-black text-white text-sm uppercase tracking-wide hover:text-primaryRed hover:underline underline-offset-4 transition-all cursor-pointer"
              >
                {task.name}
              </Link>
              <p className="text-[10px] text-zGrey-3 font-medium uppercase tracking-widest mt-1 max-w-xs truncate">
                {task.description || "No description"}
              </p>
            </div>
          </div>
        </td>

        {/* Multiple assignees */}
        <td className="px-6 py-5">
          {assignedUsers.length === 0 ? (
            <span className="text-[10px] font-black uppercase tracking-widest text-zGrey-3/50 italic">
              Unassigned
            </span>
          ) : (
            <div className="flex gap-2 flex-wrap">
              {assignedUsers.map((u: any) => (
                <span key={u.id} className="text-[9px] bg-zBlack border border-zGrey-2 text-zGrey-3 font-black uppercase tracking-widest px-2 py-1 rounded">
                  {u.name}
                </span>
              ))}
            </div>
          )}
        </td>

        <td className="px-6 py-5">
          <span
            className={`px-3 py-1.5 text-[9px] font-black rounded border uppercase tracking-widest ${taskStatusStyles[task.status]}`}
          >
            {formatEnum(task.status)}
          </span>
        </td>

        <td className="px-6 py-5 text-[10px] font-black text-zGrey-3 uppercase tracking-widest">
          {task.createdBy?.name || "System"}
        </td>

        <td className="px-6 py-5 text-[10px] font-mono text-zGrey-3 uppercase">
          {new Date(task.updatedAt).toLocaleDateString("en-GB")}
        </td>

        <td className="px-6 py-5 text-center">
          <div className="flex justify-center items-center gap-2">
            
            {/* OPEN TASK DASHBOARD BUTTON */}
            <Link
              href={`/dashboard/projects/${projectId}/${task.id}`}
              className="px-3 py-1.5 bg-primaryRed/10 border border-primaryRed/30 text-primaryRed text-[9px] font-black uppercase tracking-widest rounded hover:bg-primaryRed hover:text-white transition-all mr-1"
            >
              Open
            </Link>

            {isManagerOrAdmin && (
              <>
                <Link
                  href={`/dashboard/projects/${projectId}/${task.id}/edit`}
                  className="flex items-center justify-center p-2 bg-zBlack border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                >
                  <AkarIconsEdit className="h-4 w-4" />
                </Link>

                <DeleteTargetButton
                  targetId={task.id}
                  parentId={projectId}
                  target="task"
                  className="flex items-center justify-center p-2 bg-zBlack border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                />
              </>
            )}
          </div>
        </td>
      </tr>

      {/* ================= SUBTASKS ================= */}
      {open &&
        task.subtasks?.map((sub: any) => {
          const isCreator = sub.createdBy?.id === userId;
          const isAssignee = sub.assignedTo?.id === userId;
          const isManager = userRole === "MANAGER";

          return (
            <tr key={sub.id} className="bg-zBlack/60 border-t border-zGrey-2/30 transition-all hover:bg-zGrey-2/10">
              <td className="px-6 py-4 pl-14">
                <div className="flex items-start gap-3">
                  <span className="text-primaryRed font-black">↳</span>
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wide text-gray-300 block">
                      {sub.name}
                    </span>
                    <p className="text-[9px] text-zGrey-3 font-medium uppercase tracking-widest mt-0.5 truncate max-w-[200px]">
                      {sub.description || "--"}
                    </p>
                  </div>
                </div>
              </td>

              <td className="px-6 py-4">
                <span className="text-[9px] bg-zBlack border border-zGrey-2 text-zGrey-3 font-black uppercase tracking-widest px-2 py-1 rounded">
                  {sub.assignedTo?.name || "Unassigned"}
                </span>
              </td>

              <td className="px-6 py-4">
                <span
                  className={`px-2.5 py-1 text-[8px] font-black rounded border uppercase tracking-widest ${taskStatusStyles[sub.status]}`}
                >
                  {formatEnum(sub.status)}
                </span>
              </td>

              <td className="px-6 py-4 text-[9px] font-black text-zGrey-3 uppercase tracking-widest">
                {sub.createdBy?.name || "System"}
              </td>

              <td className="px-6 py-4 text-[9px] font-mono text-zGrey-3 uppercase">
                {sub.updatedAt ? new Date(sub.updatedAt).toLocaleDateString("en-GB") : "--"}
              </td>

              <td className="px-6 py-4 text-center">
                <div className="flex justify-center items-center gap-2">
                  {/* EDIT — Allowed for Manager OR Creator OR Assignee */}
                  {(isManager || isCreator || isAssignee) && (
                    <Link
                      href={`/dashboard/projects/${projectId}/${task.id}/${sub.id}/edit`}
                      className="flex items-center justify-center p-2 bg-zGrey-1 border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                    >
                      <AkarIconsEdit className="h-4 w-4" />
                    </Link>
                  )}

                  {/* DELETE — Allowed ONLY for Manager OR Creator */}
                  {(isManager || isCreator) && (
                    <DeleteTargetButton
                      targetId={sub.id}
                      parentId={task.id}
                      target="subtask"
                      className="flex items-center justify-center p-2 bg-zGrey-1 border border-zGrey-2 text-zGrey-3 rounded hover:text-primaryRed hover:border-primaryRed transition-all"
                    />
                  )}
                </div>
              </td>
            </tr>
          );
        })}
    </>
  );
}