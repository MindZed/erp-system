"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { restoreProject } from "@/actions/project/project.actions";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function RestoreProjectButton({ projectId }: { projectId: string }) {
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
        className="text-xs bg-green-600/20 text-green-400 border border-green-600/50 px-3 py-1 rounded hover:bg-green-600 hover:text-white transition disabled:opacity-50"
      >
        {isPending ? "Restoring..." : "Restore"}
      </button>

      {showConfirm && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div
            ref={modalRef}
            className="bg-[#131313] border border-green-900/60 p-8 rounded-2xl shadow-[0_0_50px_rgba(22,163,74,0.15)] max-w-md w-full relative overflow-hidden"
          >
            <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-green-600 uppercase tracking-tight mb-4 drop-shadow-[0_0_10px_rgba(22,163,74,0.3)] text-center">
              Restore Project
            </h2>

            <p className="text-white/60 text-sm leading-relaxed tracking-wide text-center">
              Are you sure you want to restore this project to the active list?
              <br />
              <span className="text-green-400 font-semibold italic mt-2 block">
                It will be visible to all assigned personnel again.
              </span>
            </p>

            <div className="flex gap-4 mt-8">
              <button
                onClick={closeModal}
                disabled={isPending}
                className="flex-1 px-6 py-4 rounded-2xl bg-white/10 text-white/70 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white/20 hover:text-white transition-all"
              >
                Cancel
              </button>

              <button
                disabled={isPending}
                onClick={handleRestore}
                className="flex-1 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 bg-gradient-to-r from-green-600 to-green-800 hover:from-green-500 hover:to-green-700 text-white shadow-[0_0_20px_rgba(22,163,74,0.4)] hover:-translate-y-0.5"
              >
                {isPending ? "Restoring..." : "Yes, Restore"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}