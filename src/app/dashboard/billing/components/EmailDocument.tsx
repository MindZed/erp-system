"use client";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { sendDocument } from "@/actions/billing/hosting.actions";
import { validRecipients } from "@/lib/billing/hosting";
import s from "../../hosting/hosting.module.css";

export default function EmailDocument({
  email,
  title,
  url,
  invoiceId = "",
  version = "",
  receipt = "",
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
  receipt?: string;
  history?: string;
  buttonLabel?: string;
  project?: string;
  file?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [mail, set] = useState({
    to: email,
    cc: "",
    bcc: "",
    subject: title + " | MindZed Technologies",
    text:
      "Hello,\n\nPlease find attached " +
      title +
      "." +
      (file
        ? " Please review the terms and return a signed copy if you agree."
        : "") +
      "\n\nRegards,\nMindZed Technologies",
  });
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
          file,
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
          <h2>{review ? "Review email" : "Email document"}</h2>
          <button
            type="button"
            disabled={busy}
            className={s.btn}
            onClick={() => ref.current?.close()}
          >
            Close
          </button>
        </div>
        <a href={url} className={s.link} target="_blank" rel="noopener">
          View attachment · {title}
        </a>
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
                busy ||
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
