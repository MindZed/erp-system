"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { restoreProject } from "@/actions/project/project.actions";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function RestoreProjectButton({ projectId, projectName }: { projectId: string; projectName?: string }) {
  const [isPending, setIsPending] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const router = useRouter();
  const modalRef = useRef<HTMLDivElement>(null);

  const handleRestore = async () => {
    setIsPending(true);
    const res = await restoreProject(projectId);

    if (res.success) {
      toast.success(res.message);
      router.refresh();
      setShowConfirm(false);
    } else {
      toast.error(res.message);
    }
    setIsPending(false);
  };

  const closeModal = useCallback(() => setShowConfirm(false), []);

  useEffect(() => {
    if (!showConfirm) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [showConfirm, closeModal]);

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={isPending}
        type="button"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-status-success/10 text-status-success hover:bg-status-success/20 border border-status-success/30 transition-all font-label-sm text-[12px] font-semibold shadow-sm disabled:opacity-50"
      >
        <span className="material-symbols-outlined text-[16px]">unarchive</span>
        <span>{isPending ? "Restoring..." : "Restore Project"}</span>
      </button>

      {showConfirm && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div
            ref={modalRef}
            className="bg-surface-card border border-border-subtle p-6 sm:p-8 rounded-2xl shadow-2xl max-w-md w-full relative overflow-hidden"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-status-success/10 text-status-success flex items-center justify-center border border-status-success/20">
                <span className="material-symbols-outlined text-[22px]">unarchive</span>
              </div>
              <div>
                <h3 className="font-display font-semibold text-lg text-text-primary">
                  Restore Project
                </h3>
                <p className="text-xs text-text-muted">Return project to active directory</p>
              </div>
            </div>

            <p className="text-sm text-text-secondary leading-relaxed mb-6">
              Are you sure you want to restore{" "}
              <strong className="text-text-primary font-semibold">{projectName || "this project"}</strong>? All associated deliverables, milestones, and billing records will be returned to active operations.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={isPending}
                className="px-4 py-2 rounded-lg bg-surface-elevated text-text-secondary hover:text-text-primary border border-border-subtle text-xs font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRestore}
                disabled={isPending}
                className="px-4 py-2 rounded-lg bg-status-success text-text-inverted text-xs font-semibold hover:opacity-90 transition-opacity shadow-sm"
              >
                {isPending ? "Restoring..." : "Confirm Restore"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
