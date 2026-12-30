"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { emailHtml } from "@/lib/billing/email-template";
import { sendDocument } from "@/actions/billing/hosting.actions";
import { validRecipients } from "@/lib/billing/hosting";
import s from "../../hosting/hosting.module.css";

export default function EmailDocument({
  email,
  title,
  url,
  invoiceId = "",
  version = "",
  bundle,
  history = "",
  buttonLabel = "Email PDF",
  project = "",
  file = "",
}: {
  email: string;
  title: string;
  url: string;
  invoiceId?: string;
  version?: string;
  bundle?: {label:string;subject:string;text:string;receipt:boolean;overdue:boolean;payments:{id:string;label:string}[]};
  history?: string;
  buttonLabel?: string;
  project?: string;
  file?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [includeInvoice,include]=useState(true);
  const [receipt,selectReceipt]=useState("");
  const [sla,selectSla]=useState("");
  const [files,list]=useState<string[]>([]);
  const [archive,setArchive]=useState("");
  const endpoint="/api/billing/sla/pdf?project="+encodeURIComponent(project);
  const labels=bundle ? [
    ...(includeInvoice?[bundle.label]:[]),...(receipt?["Payment receipt"]:[]),...(sla?["Service level agreement"]:[])
  ] : [history?"Historical invoice":file?"Service level agreement":"Void invoice"];
  async function loadSlas(){
    setArchive("Checking saved agreements…");
    list([]);
    try {
      const res=await fetch(endpoint,{cache:"no-store"});
      if(!res.ok) throw Error();
      const names:string[]=await res.json();
      list(names);
      setArchive(names.length?"":"No saved SLA for this project.");
    } catch {setArchive("SLA archive unavailable. Reopen to retry.");}
  }
  const initial = {
    to: email,
    cc: "",
    bcc: "",
    subject: (bundle?.subject || title) + " | MindZed Technologies",
    text: bundle?.text ??
      "Hello,\n\nPlease find attached " +
      title +
      "." +
      (file
        ? " Please review the terms and return a signed copy if you agree."
        : "") +
      "\n\nRegards,\nMindZed Technologies",
  };
  const [mail,set]=useState(initial);
  const [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [result, setResult] = useState("");
  const key = useRef("");
  async function submit() {
    if (!review) {
      setReview(true);
      key.current = crypto.randomUUID();
      return;
    }
    if (busy || result) return;
    setBusy(true);
    try {
      setResult(
        await sendDocument({
          ...mail,
          invoiceId,
          version,
          receipt,
          history,
          project,
          includeInvoice,
          file: sla || file,
          key: key.current,
        }),
      );
      router.refresh();
    } catch {
      setResult("Unable to confirm. Check the email log before retrying.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        type="button"
        className={s.btn}
        onClick={() => {
          setReview(false);
          setResult("");
          set(initial);
          include(true);
          selectReceipt(bundle?.receipt ? bundle.payments[0]?.id || "" : "");
          selectSla("");
          if(bundle) void loadSlas();
          ref.current?.showModal();
        }}
      >
        {buttonLabel}
      </button>
      <dialog
        ref={ref}
        className={s.dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className={s.row}>
          <h2>{review ? "Review email" : "Send via email"}</h2>
          <button
            type="button"
            disabled={busy}
            className={s.btn}
            onClick={() => ref.current?.close()}
          >
            Close
          </button>
        </div>
        {bundle ? <fieldset className="space-y-3 rounded-xl border border-white/15 p-4 text-sm">
          <legend className="px-2 font-semibold">Attachments ({labels.length})</legend>
          {(!review || includeInvoice) && <div className="flex justify-between gap-2">
            <label><input type="checkbox" checked={includeInvoice} disabled={review} onChange={e=>include(e.target.checked)}/>{title}</label>
            <a className={s.link} href={url} target="_blank" rel="noopener">View invoice</a>
          </div>}
          {bundle.payments.length>0 && (!review || receipt) && <div className="space-y-2">
            <div className="flex justify-between gap-2">
              <label><input type="checkbox" checked={!!receipt} disabled={review} onChange={e=>selectReceipt(e.target.checked?bundle.payments[0].id:"")}/>Payment receipt</label>
              {receipt && <a className={s.link} href={url+"?receipt="+encodeURIComponent(receipt)} target="_blank" rel="noopener">View receipt</a>}
            </div>
            {receipt && <select aria-label="Payment for receipt" disabled={review} value={receipt} onChange={e=>selectReceipt(e.target.value)}>
              {bundle.payments.map((p,i)=><option key={p.id} value={p.id}>{i===0?"Latest · ":""}{p.label}</option>)}
            </select>}
          </div>}
          {(!review || sla) && <div className="space-y-2">
            <div className="flex justify-between">
              <label><input type="checkbox" checked={!!sla} disabled={review||!files.length} onChange={e=>selectSla(e.target.checked?files[0]:"")}/>Service level agreement</label>
              {sla && <a className={s.link} href={endpoint+"&file="+encodeURIComponent(sla)} target="_blank" rel="noopener">View SLA</a>}
            </div>
            {archive && <p className="text-xs text-zinc-400">{archive}</p>}
            {sla && <select aria-label="Saved agreement" disabled={review} value={sla} onChange={e=>selectSla(e.target.value)}>
              {files.map(f=><option key={f} value={f}>{f.slice(0,10)} – {f.slice(11,21)} · {f.slice(22,30)}</option>)}
            </select>}
          </div>}
          {!includeInvoice && <p className="text-amber-300">{labels.length?"Invoice excluded. Check the subject and message before sending.":"Select at least one document."}</p>}
          {bundle.overdue && <p className="text-xs text-amber-200">Payment reminder included in the editable draft.</p>}
        </fieldset> : <a href={url} className={s.link} target="_blank" rel="noopener">
          View attachment · {title}
        </a>}
        <p>
          Separate addresses with commas. CC is visible to recipients. BCC is
          hidden.
        </p>
        {(["to", "cc", "bcc", "subject", "text"] as const).map((k) => (
          <label key={k} className={s.field}>
            {k === "text"
              ? "Message"
              : k === "subject"
                ? "Subject"
                : k.toUpperCase()}
            {review ? (
              <span className={s.note}>{mail[k] || "—"}</span>
            ) : k === "text" ? (
              <textarea
                rows={6}
                maxLength={6000}
                value={mail[k]}
                onChange={(e) => set({ ...mail, text: e.target.value })}
              />
            ) : (
              <input
                maxLength={k === "subject" ? 180 : 1000}
                value={mail[k]}
                onChange={(e) => set({ ...mail, [k]: e.target.value })}
              />
            )}
          </label>
        ))}
        {review && <iframe title="Email preview" sandbox="" className="w-full h-96 rounded-xl bg-white"
          srcDoc={emailHtml(mail.subject.trim(),mail.text.trim(),labels)}/>}
        {!validRecipients(mail) && (
          <p>
            Enter a valid To address. Use up to 25 distinct addresses across all
            fields.
          </p>
        )}
        {result ? (
          <div role="status" className={s.note}>
            {result}
          </div>
        ) : (
          <div className={s.row}>
            {review && (
              <button
                type="button"
                disabled={busy}
                className={s.btn}
                onClick={() => setReview(false)}
              >
                Edit
              </button>
            )}
            <button
              type="button"
              className={s.primary}
              disabled={
                busy || !labels.length ||
                !validRecipients(mail) ||
                !mail.subject.trim() ||
                !mail.text.trim()
              }
              onClick={submit}
            >
              {busy ? "Sending…" : review ? "Send email now" : "Review email"}
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
