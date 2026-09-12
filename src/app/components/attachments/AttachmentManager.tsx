// src/app/components/attachments/AttachmentManager.tsx

"use client";

import { useRef, useState, useTransition } from "react";
import { UserRole, AttachmentType } from "@prisma/client";
import { addAttachment, deleteAttachment } from "@/actions/project/attachment.actions";
import toast from "react-hot-toast";
import { UploadDropzone } from "@/utils/uploadthing";
import HeroSelect from "@/app/components/ui/HeroSelect";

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

function SubmitButton({ pending, type }: { pending: boolean; type: AttachmentType }) {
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
      {pending ? "UPLOADING LINK..." : `ATTACH URL`}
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
  const [uploadMode, setUploadMode] = useState<"LINK" | "FILE">("LINK");
  
  // Custom Queue State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  
  const [fileUploadType, setFileUploadType] = useState<AttachmentType>(
    subtaskId ? AttachmentType.DELIVERABLE : AttachmentType.RESOURCE
  );

  const resources = attachments.filter((a) => a.type === AttachmentType.RESOURCE);
  const deliverables = attachments.filter((a) => a.type === AttachmentType.DELIVERABLE);
  const isManagerOrAdmin = currentUserRole === UserRole.ADMIN || currentUserRole === UserRole.MANAGER;

  const handleAddUrl = async (formData: FormData) => {
    startTransition(async () => {
      const res = await addAttachment(projectId, formData);
      if (res.success) {
        toast.success(res.message);
        formRef.current?.reset();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleFileComplete = async (res: any[]) => {
    if (!res || res.length === 0) return;
    
    startTransition(async () => {
      for (const file of res) {
        const formData = new FormData();
        formData.append("name", file.name);
        formData.append("url", file.url);
        formData.append("type", !isManagerOrAdmin ? AttachmentType.DELIVERABLE : fileUploadType);
        if (taskId) formData.append("taskId", taskId);
        if (subtaskId) formData.append("subtaskId", subtaskId);
        
        await addAttachment(projectId, formData);
      }
      toast.success(`${res.length} file(s) stored and linked.`);
      setSelectedFiles([]); // Clear queue on success
    });
  };

  const removeFileFromQueue = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const previewFile = (file: File) => {
    const url = URL.createObjectURL(file);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 1000); // Cleanup memory
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deleteAttachment(id, projectId, taskId);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    });
  };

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
          const isRawFile = item.url.includes("uploadthing.com");
          return (
            <div key={item.id} className="bg-zBlack border border-zGrey-2 p-3 rounded-xl flex items-center justify-between group hover:border-zGrey-3 transition-colors">
              <div className="flex flex-col overflow-hidden">
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs font-black text-white hover:text-primaryRed transition-colors truncate uppercase tracking-wide flex items-center gap-2">
                  <span>{isRawFile ? "📄" : "🔗"}</span> {item.name}
                </a>
                <span className="text-[9px] text-zGrey-3 font-mono mt-1">
                  By {item.uploadedBy.name} • {new Date(item.createdAt).toLocaleDateString()}
                </span>
              </div>
              {canDelete && (
                <button onClick={() => handleDelete(item.id)} disabled={isPending} className="opacity-0 group-hover:opacity-100 transition-opacity text-zGrey-3 hover:text-primaryRed p-2">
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
      <div className="bg-zBlack/50 border-b border-zGrey-2 p-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <h2 className="text-[12px] text-white font-black uppercase tracking-[0.2em] flex items-center gap-3">
          <span className="h-[2px] w-4 bg-primaryRed rounded-full"></span>
          Evidence & Resources
        </h2>
        <div className="flex items-center bg-zBlack border border-zGrey-2 rounded-lg p-1 w-fit">
          <button onClick={() => setUploadMode("LINK")} className={`px-4 py-1.5 text-[9px] font-black uppercase tracking-widest rounded transition-all ${uploadMode === "LINK" ? "bg-zGrey-2 text-white shadow" : "text-zGrey-3 hover:text-white"}`}>URL Link</button>
          <button onClick={() => setUploadMode("FILE")} className={`px-4 py-1.5 text-[9px] font-black uppercase tracking-widest rounded transition-all ${uploadMode === "FILE" ? "bg-zGrey-2 text-white shadow" : "text-zGrey-3 hover:text-white"}`}>Raw File</button>
        </div>
      </div>

      <div className="p-6 space-y-8 flex-1 overflow-y-auto">
        <div>
          <h3 className="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-3 flex items-center gap-2">📄 Mission Resources</h3>
          {renderList(resources, AttachmentType.RESOURCE)}
        </div>
        <div>
          <h3 className="text-[10px] text-primaryRed font-black uppercase tracking-widest mb-3 flex items-center gap-2">✅ Operator Deliverables</h3>
          {renderList(deliverables, AttachmentType.DELIVERABLE)}
        </div>
      </div>

      <div className="bg-zBlack/50 border-t border-zGrey-2 p-6 relative">
        {isPending && (
          <div className="absolute inset-0 bg-zBlack/80 z-10 flex items-center justify-center rounded-b-3xl">
            <span className="text-[10px] text-primaryRed font-black uppercase tracking-widest animate-pulse">Syncing Database...</span>
          </div>
        )}

        {uploadMode === "LINK" ? (
          <form ref={formRef} action={handleAddUrl} className="space-y-3">
            {taskId && <input type="hidden" name="taskId" value={taskId} />}
            {subtaskId && <input type="hidden" name="subtaskId" value={subtaskId} />}
            <div className="grid grid-cols-2 gap-3">
              <input type="text" name="name" placeholder="LINK TITLE" required className="col-span-2 bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none text-xs" />
              <input type="url" name="url" placeholder="https://..." required className="col-span-2 bg-zBlack border border-zGrey-2 rounded-xl px-4 py-3 text-white focus:border-primaryRed outline-none text-xs" />
              <div className="col-span-2">
                <HeroSelect
                  name="type"
                  defaultValue={AttachmentType.DELIVERABLE}
                  options={[
                    { value: AttachmentType.DELIVERABLE, label: "Submit Deliverable" },
                    ...(isManagerOrAdmin ? [{ value: AttachmentType.RESOURCE, label: "Upload Resource" }] : []),
                  ]}
                />
              </div>
            </div>
            <SubmitButton pending={isPending} type={AttachmentType.DELIVERABLE} />
          </form>
        ) : (
          <div className="flex flex-col space-y-4">
            {isManagerOrAdmin && (
              <HeroSelect
                value={fileUploadType}
                onChange={(val: any) => setFileUploadType((typeof val === "string" ? val : val?.target?.value) as AttachmentType)}
                options={[
                  { value: AttachmentType.DELIVERABLE, label: "Target: Deliverable" },
                  { value: AttachmentType.RESOURCE, label: "Target: Resource" },
                ]}
              />
            )}
            
            <UploadDropzone
              endpoint="projectAttachment"
              onDrop={(acceptedFiles) => setSelectedFiles(acceptedFiles)}
              // This is the missing piece: only upload the files remaining in our queue!
              onBeforeUploadBegin={(files) => {
                return files.filter(f => selectedFiles.some(sf => sf.name === f.name));
              }}
              onClientUploadComplete={handleFileComplete}
              onUploadError={(error) => { setSelectedFiles([]); toast.error(`ERROR: ${error.message}`); }}
              appearance={{
                container: ({ isDragActive }) => `w-full py-10 bg-zBlack border-2 border-dashed rounded-xl transition-all cursor-pointer ${isDragActive ? "border-primaryRed bg-primaryRed/10 scale-[1.02]" : "border-zGrey-2 hover:border-zGrey-3"}`,
                label: "text-white text-[12px] font-black uppercase tracking-widest mt-4",
                allowedContent: "text-zGrey-3 text-[10px] mt-2 font-mono",
                button: "bg-primaryRed text-white text-[10px] font-black uppercase tracking-widest px-8 py-3 rounded-xl hover:bg-red-700 mt-6 shadow-lg",
              }}
            />

            {/* Custom Queue UI */}
            {selectedFiles.length > 0 && (
              <div className="bg-zBlack border border-primaryRed/30 p-4 rounded-xl mt-2">
                <h4 className="text-[9px] text-primaryRed font-black uppercase tracking-widest mb-3">Payload Queued ({selectedFiles.length}):</h4>
                <div className="space-y-2">
                  {selectedFiles.map((f, i) => (
                    <div key={i} className="flex justify-between items-center bg-zGrey-1 px-3 py-2 rounded-lg border border-zGrey-2 group">
                      <button type="button" onClick={() => previewFile(f)} className="text-xs font-medium text-white truncate max-w-[180px] hover:text-primaryRed text-left transition-colors">
                        {f.name}
                      </button>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] text-zGrey-3 font-mono">{(f.size / 1024 / 1024).toFixed(2)} MB</span>
                        <button type="button" onClick={() => removeFileFromQueue(i)} className="text-zGrey-3 hover:text-primaryRed text-[10px]">✖</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}