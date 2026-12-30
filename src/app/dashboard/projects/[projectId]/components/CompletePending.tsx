"use client";

import { useRef, useState } from "react";
import { completePending } from "@/actions/project/complete-pending";
import toast from "react-hot-toast";

export default function CompletePending({ projectId }: { projectId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof completePending>>>();
  const [busy, setBusy] = useState(false);

  async function run(token?: string) {
    setBusy(true);
    try {
      const next = await completePending(projectId, token);
      if (next.done || !next.project.tasks.length) {
        dialog.current?.close();
        toast.success(next.done ? `Completed ${next.project.tasks.length} tasks and ${next.count} subtasks.` : "No pending tasks remain.");
        return;
      }
      setPreview(next);
      if (token) toast("Tasks changed. Review the updated list before confirming.");
      if (!dialog.current?.open) dialog.current?.showModal();
    } catch {
      dialog.current?.close();
      toast.error("Could not verify completion. Refresh the project and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <button type="button" disabled={busy} onClick={() => run()}
      className="h-8 rounded-lg border border-emerald-400/30 px-3 text-xs text-emerald-300 disabled:opacity-50">
      Complete pending tasks
    </button>
    <dialog ref={dialog} aria-labelledby="pending-title" onCancel={e => { if (busy) e.preventDefault(); }}
      className="m-auto w-[92vw] max-w-lg rounded-xl border border-white/15 bg-zinc-950 p-6 text-white backdrop:bg-black/70">
      {preview && <>
        <h2 id="pending-title" className="font-semibold">Complete pending tasks for {preview.project.name}?</h2>
        <p className="my-3 text-sm text-zinc-300">This closes {preview.project.tasks.length} pending tasks and {preview.count} unfinished subtasks without requiring deliverables. This admin override will be logged.</p>
        <ul className="max-h-[40vh] overflow-y-auto text-sm">
          {preview.project.tasks.map(t => <li key={t.id} className="border-t border-white/10 py-2 break-words">{t.name}
            {t.subtasks.map(s => <div key={s.id} className="pl-4 text-xs text-zinc-400">{s.name} · {s.status.replaceAll("_", " ")}</div>)}
          </li>)}
        </ul>
        <div className="mt-5 flex justify-end gap-4 text-sm">
          <button disabled={busy} onClick={() => dialog.current?.close()}>Cancel</button>
          <button disabled={busy} className="rounded-lg bg-emerald-700 px-4 py-2" onClick={() => run(preview.token)}>
            {busy ? "Saving…" : "Confirm completion"}
          </button>
        </div>
      </>}
    </dialog>
  </>;
}
