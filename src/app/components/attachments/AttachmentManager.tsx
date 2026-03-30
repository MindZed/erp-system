// src/app/components/attachments/AttachmentManager.tsx

"use client";

import { useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { UserRole, AttachmentType } from "@prisma/client";
import { addAttachment, deleteAttachment } from "@/actions/project/attachment.actions";
import toast from "react-hot-toast";

interface AttachmentData {
  id: string;
  name: string;
  url: string;
  type: AttachmentType;
  uploadedById: string;
  uploadedBy: { name: string | null };
  createdAt: Date;
}

interface AttachmentManagerProps {
  projectId: string;
  taskId?: string;
  subtaskId?: string;
  attachments: AttachmentData[];
  currentUserRole: UserRole;
  currentUserId: string;
}

// ==========================================
// TACTICAL SUBMIT BUTTON
// ==========================================
function SubmitButton({ type }: { type: AttachmentType }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`w-full text-[10px] font-black uppercase tracking-widest px-4 py-3 rounded-xl transition-all shadow-lg ${
        pending 
          ? "bg-zGrey-2 text-zGrey-3 cursor-wait" 
          : type === AttachmentType.RESOURCE 
            ? "bg-blue-600/20 text-blue-400 border border-blue-500/50 hover:bg-blue-600 hover:text-white"
            : "bg-primaryRed/20 text-primaryRed border border-primaryRed/50 hover:bg-primaryRed hover:text-white"
      }`}
    >
      {pending ? "UPLOADING LINK..." : `ATTACH ${type}`}
    </button>
  );
}

export default function AttachmentManager({
  projectId,
  taskId,
  subtaskId,
  attachments,
  currentUserRole,
  currentUserId,
}: AttachmentManagerProps) {
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  
  // Split attachments by type
  const resources = attachments.filter((a) => a.type === AttachmentType.RESOURCE);
  const deliverables = attachments.filter((a) => a.type === AttachmentType.DELIVERABLE);

  const isManagerOrAdmin = currentUserRole === UserRole.ADMIN || currentUserRole === UserRole.MANAGER;

  // Handles adding the URL to the database
  const handleAdd = async (formData: FormData) => {
    const res = await addAttachment(projectId, formData);
    if (res.success) {
      toast.success(res.message);
      formRef.current?.reset();
    } else {
      toast.error(res.message);
    }
  };

  // Handles permanently deleting the URL
  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deleteAttachment(id, projectId, taskId);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    });
  };

  // Reusable list renderer for the UI
  const renderList = (list: AttachmentData[], type: AttachmentType) => {
    if (list.length === 0) {
      return (
        <p className="text-[10px] text-zGrey-3 font-mono italic p-4 text-center border border-dashed border-zGrey-2 rounded-xl">
          No {type.toLowerCase()}s detected.
        </p>
      );
    }

    return (
      <div className="space-y-3">
        {list.map((item) => {
          const canDelete = isManagerOrAdmin || item.uploadedById === currentUserId;
          return (
            <div key={item.id} className="bg-zBlack border border-zGrey-2 p-3 rounded-xl flex items-center justify-between group hover:border-zGrey-3 transition-colors">
              <div className="flex flex-col overflow-hidden">
                <a 
                  href={item.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-xs font-black text-white hover:text-primaryRed transition-colors truncate uppercase tracking-wide"
                >
                  🔗 {item.name}
                </a>
                <span className="text-[9px] text-zGrey-3 font-mono mt-1">
                  By {item.uploadedBy.name} • {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>
              
              {canDelete && (
                <button
                  onClick={() => handleDelete(item.id)}
                  disabled={isPending}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-zGrey-3 hover:text-primaryRed p-2 disabled:opacity-50"
                  title="Remove Link"
                >
                  ✖
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="bg-zGrey-1 border border-zGrey-2 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-full">
      {/* HEADER */}
      <div className="bg-zBlack/50 border-b border-zGrey-2 p-6">
        <h2 className="text-[12px] text-white font-black uppercase tracking-[0.2em] flex items-center gap-3">
          <span className="h-[2px] w-4 bg-primaryRed rounded-full"></span>
          Evidence & Resources
        </h2>
      </div>

      <div className="p-6 space-y-8 flex-1 overflow-y-auto">
        
        {/* RESOURCES SECTION (Blueprints) */}
        <div>
          <h3 className="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-3 flex items-center gap-2">
            📄 Mission Resources
          </h3>
          {renderList(resources, AttachmentType.RESOURCE)}
        </div>

        {/* DELIVERABLES SECTION (Proof of Work) */}
        <div>
          <h3 className="text-[10px] text-primaryRed font-black uppercase tracking-widest mb-3 flex items-center gap-2">
            ✅ Operator Deliverables
          </h3>
          {renderList(deliverables, AttachmentType.DELIVERABLE)}
        </div>
      </div>

      {/* INPUT UPLOAD FORM */}
      <div className="bg-zBlack/50 border-t border-zGrey-2 p-6">
        <form ref={formRef} action={handleAdd} className="space-y-3">
          {taskId && <input type="hidden" name="taskId" value={taskId} />}
          {subtaskId && <input type="hidden" name="subtaskId" value={subtaskId} />}
          
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              name="name"
              placeholder="LINK TITLE (e.g. Figma V2)"
              required
              className="col-span-2 bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-medium"
            />
            <input
              type="url"
              name="url"
              placeholder="https://..."
              required
              className="col-span-2 bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-medium"
            />
            
            {/* ROLE-BASED UPLOAD SELECTOR */}
            <select
              name="type"
              className="col-span-2 bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none transition-colors text-xs font-black uppercase tracking-widest appearance-none"
            >
              <option value={AttachmentType.DELIVERABLE}>Submit Deliverable</option>
              {isManagerOrAdmin && (
                <option value={AttachmentType.RESOURCE}>Upload Resource Blueprint</option>
              )}
            </select>
          </div>

          <SubmitButton type={AttachmentType.DELIVERABLE} />
        </form>
      </div>
    </div>
  );
}