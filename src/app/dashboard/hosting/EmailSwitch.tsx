"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setClientEmails } from "@/actions/billing/hosting.actions";
import s from "./hosting.module.css";

export default function EmailSwitch({
  on,
  revision,
  admin,
  reminders,
  count,
}: {
  on: boolean;
  revision: number;
  admin: boolean;
  reminders: boolean;
  count: number;
}) {
  const router = useRouter();
  const [busy, lock] = useState(false),
    [message, say] = useState("");
  async function toggle() {
    if (
      !on &&
      !confirm(
        "Enable scheduled renewal emails for " +
          count +
          " managed services with client notices selected, and any services opted in later?",
      )
    )
      return;
    lock(true);
    try {
      const result = await setClientEmails(!on, revision);
      say(result);
      router.refresh();
    } catch {
      say("Could not confirm the change. Refresh and check the saved setting.");
    } finally {
      lock(false);
    }
  }
  return (
    <section className={s.card}>
      <div className={s.row}>
        <div>
          <h2>Automatic client emails</h2>
          <p>
            Renewal reminders only · {count} managed services opted in. Manual
            email and team alerts are independent.
          </p>
          {!reminders && <p>Hosting scheduler is paused on the server.</p>}
          {!admin && <p>Only admins can change this setting.</p>}
        </div>
        <button
          type="button"
          role="switch"
          aria-label="Automatic client emails"
          aria-checked={on}
          disabled={busy || !admin}
          className={s.btn}
          onClick={toggle}
        >
          <span
            aria-hidden
            className={
              "w-2 h-2 rounded-full " + (on ? "bg-emerald-400" : "bg-zinc-400")
            }
          />
          {busy ? "Saving…" : on ? "ON" : "OFF"}
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
