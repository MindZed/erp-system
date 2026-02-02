//src/app/dashboard/projects/components/ProjectNotificationBar.tsx

"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";

interface ProjectNotificationBarProps {
  status?: string;
  name?: string;
  message?: string;
  action?: string;
}

export default function ProjectNotificationBar({
  status,
  name,
  message,
  action,
}: ProjectNotificationBarProps) {
  
  // 1. DERIVED LOGIC: Only show if it's a system result (success/error)
  // This prevents project filters (like status=ACTIVE) from triggering the bar.
  const isSystemMessage = status === "success" || status === "error";

  // 2. GENERATE TEXT: Create a readable message
  const getDisplayMessage = () => {
    if (message) return decodeURIComponent(message);
    
    const entity = name ? `'${decodeURIComponent(name)}'` : "Project";
    if (status === "success") {
      if (action === "deleted") return `${entity} has been permanently removed.`;
      if (action === "updated") return `${entity} details updated successfully.`;
      if (action === "created") return `New ${entity} initialized successfully.`;
      return "Action completed successfully.";
    }
    return "An unexpected error occurred.";
  };

  const displayMessage = getDisplayMessage();

  // 3. TOAST TRIGGER: Run once when the component mounts with a valid message
  useEffect(() => {
    if (!isSystemMessage) return;

    if (status === "success") {
      toast.success(displayMessage, { id: "project-toast" }); // 'id' prevents duplicates
    } else if (status === "error") {
      toast.error(displayMessage, { id: "project-toast" });
    }
  }, [isSystemMessage, status, displayMessage]);

  // 4. RENDER: If it's not a success/error status, return nothing
  if (!isSystemMessage) return null;

  return (
    <div className={`mb-6 p-4 rounded-2xl border flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-300 ${
      status === "success" 
        ? "bg-green-500/10 border-green-500/20 text-green-400" 
        : "bg-primaryRed/10 border-primaryRed/20 text-primaryRed"
    }`}>
      <div className="flex flex-col gap-1">
        <p className="text-[10px] font-black uppercase tracking-widest opacity-60">
          System Notification — {action || status}
        </p>
        <p className="text-xs font-bold italic">
          {displayMessage}
        </p>
      </div>
    </div>
  );
}
