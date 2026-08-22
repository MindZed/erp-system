// src/app/components/crud/DeleteTargetButton.tsx
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast"; // ✅ Added for copy feedback

import { deleteUser } from "@/actions/admin/user.actions";
import { deleteClient } from "@/actions/client/client.actions";
import {
  deleteProject,
  deleteTask,
  deleteSubtask,
} from "@/actions/project/project.actions";
import { MdiDeleteOutline } from "../Svgs/svgs";

interface DeleteTargetButtonProps {
  targetId: string;
  target: "user" | "client" | "project" | "task" | "subtask";
  targetName?: string;
  parentId?: string;
  className?: string;
  currentUserId?: string;
  isPermanent?: boolean;
}

export default function DeleteTargetButton({
  targetId,
  target,
  targetName,
  parentId,
  className,
  currentUserId,
  isPermanent = false,
}: DeleteTargetButtonProps) {
  const router = useRouter();

  const isSelfDelete =
    target === "user" &&
    currentUserId &&
    currentUserId === targetId;

  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");
  const [deleteReason, setDeleteReason] = useState("");

  const modalRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const expectedText = target === "project" ? targetName : "CONFIRM";
  const isTextMatched = confirmationText.trim() === expectedText;
  const isReasonValid = target !== "project" || deleteReason.trim().length >= 5;

  const closeModal = useCallback(() => {
    setShowConfirm(false);
    setConfirmationText("");
    setDeleteReason("");
  }, []);

  // ✅ COPY TO CLIPBOARD HANDLER
  const handleCopyText = useCallback(() => {
    if (expectedText) {
      navigator.clipboard.writeText(expectedText);
      toast.success("Copied to clipboard!");
    }
  }, [expectedText]);

  const handleConfirmDelete = useCallback(async () => {
    if (!isTextMatched || !isReasonValid) return;

    setIsDeleting(true);
    try {
      if (target === "user") {
        await deleteUser(targetId);
      } else if (target === "client") {
        await deleteClient(targetId);
      } else if (target === "project") {
        await deleteProject(targetId, deleteReason, isPermanent);
      } else if (target === "task") {
        await deleteTask(targetId, parentId ?? targetId);
      } else if (target === "subtask") {
        await deleteSubtask(targetId);
      }

      if (isSelfDelete) {
        window.location.href = "/login";
        return;
      }

      router.refresh();
      closeModal();
    } catch {
      // Handled by server actions
    } finally {
      setIsDeleting(false);
    }
  }, [target, targetId, parentId, isSelfDelete, router, isTextMatched, isReasonValid, deleteReason, closeModal, isPermanent]);

  useEffect(() => {
    if (showConfirm) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [showConfirm]);

  useEffect(() => {
    if (!showConfirm) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "Enter" && document.activeElement === inputRef.current) {
        if (isTextMatched && isReasonValid) {
          void handleConfirmDelete();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [showConfirm, closeModal, handleConfirmDelete, isTextMatched, isReasonValid]);

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={isDeleting}
        className={`flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all ${className ? className : "text-red-600 hover:text-red-900 hover:bg-red-500/20 rounded p-1"
          }`}
      >
        <MdiDeleteOutline className="h-4 w-4" />
      </button>

      {showConfirm && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
          <div
            ref={modalRef}
            className="bg-zGrey-1 p-8 rounded-2xl shadow-2xl w-full max-w-2xl text-white border border-zGrey-2"
          >
            <h3 className="text-2xl md:text-3xl font-black uppercase text-center text-primaryRed mb-4 inline-flex gap-3 w-full justify-center tracking-widest">
              {target === "project" ? (
                isPermanent ? (
                  <>
                    <span>Permanent</span>
                    <span>Deletion</span>
                  </>
                ) : (
                  <>
                    <span>Archive</span>
                    <span>Project</span>
                  </>
                )
              ) : (
                <>
                  <span>Confirm</span>
                  <span>Deletion</span>
                </>
              )}
            </h3>

            <div className="mb-8 space-y-5">
              <p className="text-sm text-center leading-relaxed text-gray-300 break-words font-medium">
                {target === "project" ? (
                  isPermanent ? (
                    <>
                      <span className="block text-lg font-black text-primaryRed uppercase tracking-widest mb-3">
                        WARNING: PERMANENT DATA LOSS
                      </span>
                      <span className="block">
                        This action is <strong className="text-primaryRed">IRREVERSIBLE</strong>.
                      </span>
                      <span className="block mt-2 text-xs text-gray-400">
                        The project and all associated history will be wiped from the database forever.
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block">
                        This project will be moved to{" "}
                        <strong className="text-white">Archives</strong>.
                      </span>
                      <span className="block mt-2 text-xs text-gray-400">
                        Associated tasks and progress data will be hidden from active views.
                      </span>
                    </>
                  )
                ) : isSelfDelete ? (
                  <>
                    <span className="block text-lg font-black text-primaryRed uppercase tracking-widest mb-3">
                      DELETE YOUR OWN ACCOUNT
                    </span>
                    <span className="block">
                      This is an{" "}
                      <strong className="text-primaryRed">IRREVERSIBLE</strong>{" "}
                      process and you will be{" "}
                      <strong className="text-primaryRed">
                        LOGGED OUT IMMEDIATELY
                      </strong>.
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block">
                      This action is{" "}
                      <strong className="text-primaryRed">IRREVERSIBLE</strong>.
                    </span>
                    <span className="block mt-2 text-xs text-gray-400">
                      All related data will be permanently removed.
                    </span>
                  </>
                )}
              </p>

              {target === "project" && (
                <div className="flex flex-col gap-2 mt-6 border-t border-zGrey-2 pt-6">
                  <label className="text-[10px] font-black text-zGrey-3 uppercase tracking-widest">
                    Reason for {isPermanent ? "Permanent Deletion" : "Archiving"} (Mandatory)
                  </label>
                  <textarea
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder={isPermanent ? "Why is this project being permanently deleted?" : "e.g. Project cancelled by client..."}
                    className="w-full p-4 bg-zBlack border border-zGrey-2 rounded-xl text-white focus:border-primaryRed outline-none min-h-[100px] transition-colors text-sm"
                    disabled={isDeleting}
                  />
                  {deleteReason.length > 0 && deleteReason.length < 5 && (
                    <span className="text-[10px] text-primaryRed uppercase font-bold tracking-widest mt-1">Requires at least 5 characters.</span>
                  )}
                </div>
              )}

              <div className="flex flex-col items-center gap-4 pt-6 border-t border-zGrey-2">
                {/* ✅ RESTRUCTURED LABEL WITH SEPARATE COPY BUTTON */}
                <div className="flex items-center gap-3 text-[10px] font-black text-zGrey-3 uppercase tracking-widest text-center">
                  <span>Type</span>

                  {/* Clean static container */}
                  <div className="flex items-center bg-zBlack border border-zGrey-2 rounded-lg pl-3 pr-1 py-1 gap-3">
                    <span className="text-white font-mono text-xs tracking-wider select-all py-1">{expectedText}</span>

                    {/* Dedicated Copy Button */}
                    <button
                      type="button"
                      onClick={handleCopyText}
                      title="Copy text"
                      className="p-1.5 rounded-md bg-zGrey-1 border border-zGrey-2 text-zGrey-3 hover:text-primaryRed hover:border-primaryRed transition-all shadow-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 0 1 1.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 0 0-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 0 1-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H9.75" />
                      </svg>
                    </button>
                  </div>

                  <span>to confirm</span>
                </div>

                <input
                  ref={inputRef}
                  type="text"
                  value={confirmationText}
                  onChange={(e) => setConfirmationText(e.target.value)}
                  className="w-full max-w-md p-4 border border-zGrey-2 rounded-xl bg-zBlack text-white focus:border-primaryRed text-center font-bold tracking-widest outline-none transition-colors"
                  placeholder={expectedText}
                  disabled={isDeleting}
                />
              </div>
            </div>

            <div className="flex justify-end gap-4 mt-8">
              <button
                onClick={closeModal}
                disabled={isDeleting}
                className="px-6 py-3 bg-zGrey-2 text-white text-xs rounded-xl hover:bg-zGrey-3 font-black uppercase tracking-widest transition-all"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting || !isTextMatched || !isReasonValid}
                className={`px-6 py-3 rounded-xl text-white text-xs font-black uppercase tracking-widest transition-all ${isDeleting || !isTextMatched || !isReasonValid
                  ? "bg-primaryRed/30 text-white/50 cursor-not-allowed border border-primaryRed/20"
                  : "bg-primaryRed hover:bg-red-700 shadow-lg shadow-primaryRed/20"
                  }`}
              >
                {isDeleting ? "Processing..." : (target === "project" && isPermanent) ? "Delete Permanently" : target === "project" ? "Archive Project" : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}