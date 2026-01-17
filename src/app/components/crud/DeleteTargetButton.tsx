// src/app/components/crud/DeleteTargetButton.tsx
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { deleteUser } from "@/actions/admin/user.actions";
import { deleteClient } from "@/actions/client.actions";
import {
  deleteProject,
  deleteTask,
  deleteSubtask,
} from "@/actions/project.actions";
import { MdiDeleteOutline } from "../Svgs/svgs";

interface DeleteTargetButtonProps {
  targetId: string;
  target: "user" | "client" | "project" | "task" | "subtask";
  parentId?: string;
  className?: string;
  currentUserId?: string; // optional & safe
}

export default function DeleteTargetButton({
  targetId,
  target,
  parentId,
  className,
  currentUserId,
}: DeleteTargetButtonProps) {
  const router = useRouter();

  const isSelfDelete =
    target === "user" &&
    currentUserId &&
    currentUserId === targetId;

  const [isDeleting, setIsDeleting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmationText, setConfirmationText] = useState("");

  const modalRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const normalizedConfirmation = useCallback(
    () => confirmationText.trim().toUpperCase(),
    [confirmationText]
  );

  const closeModal = () => {
    setShowConfirm(false);
    setConfirmationText("");
  };

  const handleConfirmDelete = useCallback(async () => {
    // ✅ Client-side validation only
    if (normalizedConfirmation() !== "CONFIRM") {
      toast.error('Type "CONFIRM" to proceed.');
      return;
    }

    setIsDeleting(true);

    try {
      if (target === "user") {
        await deleteUser(targetId);
      } else if (target === "client") {
        await deleteClient(targetId);
      } else if (target === "project") {
        await deleteProject(targetId);
      } else if (target === "task") {
        await deleteTask(targetId, parentId ?? targetId);
      } else if (target === "subtask") {
        await deleteSubtask(targetId);
      }

      // 🔴 Self-delete = hard logout
      if (isSelfDelete) {
        window.location.href = "/login";
        return;
      }

      // Let the server handle success UI (banner / redirect)
      router.refresh();
    } catch {
      // ❌ DO NOTHING
      // Server Actions throw on redirect & errors are already handled server-side
    } finally {
      setIsDeleting(false);
      closeModal();
    }
  }, [
    target,
    targetId,
    parentId,
    isSelfDelete,
    router,
    normalizedConfirmation,
  ]);


  useEffect(() => {
    if (!showConfirm) return;

    inputRef.current?.focus();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (
        e.key === "Enter" &&
        normalizedConfirmation() === "CONFIRM"
      ) {
        void handleConfirmDelete();
      }
    };

    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [showConfirm, handleConfirmDelete, normalizedConfirmation]);

  return (
    <>
      <button
        onClick={() => setShowConfirm(true)}
        disabled={isDeleting}
        className={`text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-500 ${className ?? ""}`}
      >
        <MdiDeleteOutline className="h-5" />
      </button>

      {showConfirm && (
        <div className="fixed inset-0 bg-red-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div
            ref={modalRef}
            className="bg-zGrey-2 p-8 rounded-xl shadow-xl w-full max-w-2xl min-h-[250px] text-white"
          >
            <h3 className="text-xl md:text-2xl font-extrabold text-red-500 mb-4 text-center">
              CONFIRM PERMANENT DELETION !
            </h3>

            <p className="mb-6 text-lg text-center">
              {isSelfDelete ? (
                <>
                  You are about to{" "}
                  <strong className="text-red-500">
                    delete your own account
                  </strong>
                  .
                  <br />
                  This is an <strong className="text-red-500">
                    IRREVERSIBLE
                  </strong>&quot;
                  process and you will be
                  <strong className="text-red-500">
                    &quot;
                    logged out immediately
                  </strong>
                  .
                  <br />
                  Type&quot;
                  <strong className="text-red-500">
                    &quot;CONFIRM&quot;
                  </strong>&quot;
                  to proceed.
                </>
              ) : (
                <>
                  This action is&quot;
                  <strong className="text-red-500">
                    IRREVERSIBLE
                  </strong>. Type
                  <strong className="text-red-500">
                    &quot;
                    &quot;CONFIRM&quot;
                  </strong>&quot;
                  to proceed.
                </>
              )}
            </p>

            <input
              ref={inputRef}
              type="text"
              value={confirmationText}
              onChange={(e) =>
                setConfirmationText(e.target.value)
              }
              className="w-40 p-2 mb-4 border border-red-300 rounded-lg focus:ring-red-500 text-center text-base"
              placeholder="Type CONFIRM"
              disabled={isDeleting}
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={closeModal}
                disabled={isDeleting}
                className="px-4 py-2 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-300"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmDelete}
                disabled={
                  isDeleting ||
                  normalizedConfirmation() !== "CONFIRM"
                }
                className={`px-4 py-2 rounded-lg text-white ${isDeleting ||
                  normalizedConfirmation() !== "CONFIRM"
                  ? "bg-red-600 opacity-50"
                  : "bg-red-600 hover:bg-red-700"
                  }`}
              >
                {isDeleting
                  ? "Processing..."
                  : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
