"use client";

import { useState, useRef } from "react";
import HeroConfirmModal from "@/app/components/ui/HeroConfirmModal";

interface DeleteFormClientProps {
  id: string;
  action: (formData: FormData) => void;
  confirmMessage?: string;
}

export default function DeleteFormClient({
  id,
  action,
  confirmMessage = "Are you sure you want to delete this?",
}: DeleteFormClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const handleConfirm = () => {
    formRef.current?.requestSubmit();
    setIsOpen(false);
  };

  return (
    <>
      <form ref={formRef} action={action}>
        <input type="hidden" name="id" value={id} />
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-red-400 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg border border-red-500/20 transition-colors"
        >
          Delete
        </button>
      </form>

      <HeroConfirmModal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onConfirm={handleConfirm}
        title="Confirm Deletion"
        description={confirmMessage}
        confirmText="Delete"
        isDanger={true}
      />
    </>
  );
}
