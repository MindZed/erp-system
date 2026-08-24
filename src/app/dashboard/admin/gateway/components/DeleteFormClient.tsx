"use client";

interface DeleteFormClientProps {
  id: string;
  action: (formData: FormData) => void;
  confirmMessage?: string;
}

export default function DeleteFormClient({ id, action, confirmMessage = "Are you sure you want to delete this?" }: DeleteFormClientProps) {
  return (
    <form 
      action={action} 
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="text-[9px] font-black uppercase tracking-widest text-red-500 hover:text-red-400 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg border border-red-500/20 transition-colors">
        Delete
      </button>
    </form>
  );
}
