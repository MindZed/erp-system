"use client";

import { useState } from "react";
import { restoreProject } from "@/actions/project/project.actions";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function RestoreProjectButton({ projectId }: { projectId: string }) {
  const [isPending, setIsPending] = useState(false);
  const router = useRouter();

  const handleRestore = async () => {
    if (!confirm("Are you sure you want to restore this project to the active list?")) return;

    setIsPending(true);
    const res = await restoreProject(projectId);

    if (res.success) {
      toast.success(res.message);
      router.refresh();
    } else {
      toast.error(res.message);
    }
    setIsPending(false);
  };

  return (
    <button
      onClick={handleRestore}
      disabled={isPending}
      className="text-xs bg-green-600/20 text-green-400 border border-green-600/50 px-3 py-1 rounded hover:bg-green-600 hover:text-white transition disabled:opacity-50"
    >
      {isPending ? "Restoring..." : "Restore"}
    </button>
  );
}