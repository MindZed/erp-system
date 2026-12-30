"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  types,
  states,
  status,
  taxes,
  serviceSchema,
  notice,
  nextTerm,
  daysLeft,
  type Service,
} from "@/lib/billing/hosting";
import { lastDay } from "@/lib/billing/sla";
import EmailSwitch from "./EmailSwitch";
import { saveService } from "@/actions/billing/hosting.actions";
import s from "./hosting.module.css";
type Row = {
  id: string;
  projectId: string;
  revision: number;
  config: Service;
  invoices: { id: string; invoiceNumber: string; status: string }[];
};
type Props = {
  today: string;
  selected?: string;
  automation: { on: boolean; revision: number; admin: boolean };
  enabled: boolean;
  reminders: boolean;
  projects: { id: string; label: string; email: string }[];
  rows: Row[];
  events: {
    id: string;
    service: string | null;
    invoice: string | null;
    label: string;
    kind: string;
    status: string;
    when: string;
    info: string;
  }[];
};
const money = (n: number) =>
  n.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
function empty(today: string): Row {
  return {
    id: "",
    projectId: "",
    revision: 0,
    invoices: [],
    config: {
      type: "Hosting",
      state: "Managed",
      name: "",
      provider: "",
      plan: "",
      resources: "",
      cost: 0,
      price: 0,
      start: today,
      length: 1,
      unit: "years",
      tax: "Review",
      rate: 18,
      to: "",
      cc: "",
      bcc: "",
      notify: false,
      autoDraft: false,
    },
  };
}
export default function Register({
  today,
  selected,
  automation,
  enabled,
  reminders,
  projects,
  rows,
  events,
}: Props) {
  const router = useRouter();
  const [query, search] = useState(""),
    [filter, choose] = useState(""),
    [current, edit] = useState<Row | undefined>(
      rows.find((r) => r.id === selected),
    ),
    [msg, say] = useState(""),
    [busy, lock] = useState(false);
  const live = rows.filter((r) =>
    ["Active", "Expiring"].includes(status(r.config, today)),
  );
  const total = (k: "cost" | "price") =>
    live.reduce((sum, r) => sum + r.config[k], 0);
  const project = (id: string) => projects.find((p) => p.id === id);
  const shown = rows.filter(
    ({ config: t, projectId }) =>
      (!filter || status(t, today) === filter) &&
      [t.name, t.type, t.plan, t.provider, project(projectId)?.label]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const t = current?.config;
  function change(p: Partial<Service>) {
    if (current) edit({ ...current, config: { ...current.config, ...p } });
  }
  function open(r?: Row) {
    say("");
    edit(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function save(renew = false) {
    if (!current || !t || busy) return;
    const original = rows.find((r) => r.id === current.id);
    if (
      renew &&
      original &&
      !confirm(
        "Confirm renewal through " +
          lastDay(nextTerm(original.config)) +
          "? This uses the last saved plan. No payment or provider order will be made.",
      )
    )
      return;
    if (
      !renew &&
      t.notify &&
      !confirm(
        "Save recurring client notices for " +
          [t.to, t.cc, t.bcc].filter(Boolean).join(", ") +
          "? When enabled on the server the ERP will send the previewed reminder at the listed intervals.",
      )
    )
      return;
    lock(true);
    say("");
    try {
      const result = await saveService({
        id: current.id,
        revision: current.revision,
        projectId: current.projectId,
        config: t,
        renew,
      });
      if (result.error) {
        say(result.error);
        return;
      }
      edit(undefined);
      say(renew ? "Coverage renewed." : "Service saved.");
      search("");
      choose("");
      router.replace("/dashboard/hosting");
      router.refresh();
    } catch {
      say("Unable to confirm this change. Refresh before retrying.");
    } finally {
      lock(false);
    }
  }
  const termValid =
    t &&
    /^\d{4}-\d\d-\d\d$/.test(t.start) &&
    t.length >= 1 &&
    t.length <= { days: 36525, months: 1200, years: 100 }[t.unit];
  return (
    <main className={s.page}>
      <div className={s.row}>
        <div>
          <h1>Hosting & infrastructure</h1>
          <p>Service coverage, costs and renewal dates · India time</p>
        </div>
        <Link href="/dashboard/billing/sla" className={s.btn}>
          SLA archive & editor
        </Link>
        <button
          className={s.primary}
          disabled={busy}
          onClick={() => open(empty(today))}
        >
          + Add service
        </button>
      </div>
      <EmailSwitch
        {...automation}
        reminders={reminders}
        count={
          rows.filter(
            (row) => row.config.notify && row.config.state === "Managed",
          ).length
        }
      />
      {msg && (
        <div className={s.note} role="status">
          {msg}
        </div>
      )}
      {current && t ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <fieldset className={s.card} disabled={busy}>
            <div className={s.row}>
              <h2>{current.id ? "Manage service" : "New service"}</h2>
              {current.id && (
                <Link
                  className={s.link}
                  href={"/dashboard/billing/sla?service=" + current.id}
                >
                  Create SLA from saved terms
                </Link>
              )}
              <button
                type="button"
                className={s.btn}
                onClick={() => {
                  edit(undefined);
                  say("");
                  router.replace("/dashboard/hosting");
                }}
              >
                Close
              </button>
            </div>
            <div className={s.grid}>
              <label>
                Client project
                <select
                  required
                  disabled={!!current.id}
                  value={current.projectId}
                  onChange={(e) =>
                    edit({
                      ...current,
                      projectId: e.target.value,
                      config: {
                        ...t,
                        to: project(e.target.value)?.email || "",
                        cc: "",
                        bcc: "",
                        notify: false,
                      },
                    })
                  }
                >
                  <option value="">Select a project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Resource type
                <select
                  value={t.type}
                  onChange={(e) =>
                    change({ type: e.target.value as Service["type"] })
                  }
                >
                  {types.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Service status
                <select
                  value={t.state}
                  onChange={(e) =>
                    change({ state: e.target.value as Service["state"] })
                  }
                >
                  {states.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className={s.grid}>
              {(["name", "provider", "plan"] as const).map((k) => (
                <label key={k}>
                  {
                    {
                      name: "Service or domain",
                      provider: "Provider",
                      plan: "Plan name",
                    }[k]
                  }
                  <input
                    required
                    maxLength={150}
                    value={t[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <label className={s.field}>
              Included resources · omit passwords and keys
              <textarea
                value={t.resources}
                maxLength={400}
                placeholder="Storage, bandwidth, CPU, region, backups…"
                onChange={(e) => change({ resources: e.target.value })}
              />
            </label>
            <div className={s.grid}>
              <label>
                Start date
                <input
                  type="date"
                  required
                  min="1900-01-01"
                  max="9899-12-31"
                  value={t.start}
                  onChange={(e) => change({ start: e.target.value })}
                />
              </label>
              <label>
                Duration
                <input
                  required
                  type="number"
                  min={1}
                  value={t.length || ""}
                  onChange={(e) => change({ length: Number(e.target.value) })}
                />
              </label>
              <label>
                Unit
                <select
                  value={t.unit}
                  onChange={(e) =>
                    change({ unit: e.target.value as Service["unit"] })
                  }
                >
                  {["days", "months", "years"].map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
              <label>
                Last covered day<strong>{termValid ? lastDay(t) : "—"}</strong>
              </label>
            </div>
            <div className={s.grid}>
              {(["price", "cost"] as const).map((k) => (
                <label key={k}>
                  {k === "price" ? "Client fee" : "Provider cost"} per term ·
                  INR before GST
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    required
                    value={Number.isNaN(t[k]) ? "" : t[k]}
                    onChange={(e) => change({ [k]: e.target.valueAsNumber })}
                  />
                </label>
              ))}
              <label>
                Estimated gross profit
                <strong>
                  {Number.isFinite(t.price - t.cost)
                    ? money(t.price - t.cost)
                    : "—"}
                </strong>
              </label>
            </div>
            <h2>Renewal settings</h2>
            <p>
              {reminders
                ? "Admins and the project manager receive ERP alerts at 30, 15, 7 and 1 day before expiry, on the last day and once after expiry."
                : "Hosting reminders and automatic drafts are disabled on the server."}{" "}
              Suspended and cancelled services skip automation.
            </p>
            <label>
              <input
                type="checkbox"
                checked={t.autoDraft}
                onChange={(e) => change({ autoDraft: e.target.checked })}
              />
              Prepare one renewal invoice draft within 30 days of expiry
            </label>
            {t.autoDraft && (
              <div className={s.grid}>
                <label>
                  Tax treatment
                  <select
                    value={t.tax}
                    onChange={(e) =>
                      change({ tax: e.target.value as Service["tax"] })
                    }
                  >
                    {taxes.map((x, i) => (
                      <option key={x} value={x}>
                        {
                          [
                            "Choose tax treatment",
                            "No GST",
                            "CGST + SGST",
                            "IGST",
                          ][i]
                        }
                      </option>
                    ))}
                  </select>
                </label>
                {t.tax !== "NONE" && (
                  <label>
                    GST rate (%)
                    <input
                      type="number"
                      step="0.01"
                      min={0.01}
                      max={100}
                      value={t.rate}
                      onChange={(e) => change({ rate: Number(e.target.value) })}
                    />
                  </label>
                )}
              </div>
            )}
            <label>
              <input
                type="checkbox"
                checked={t.notify}
                onChange={(e) => change({ notify: e.target.checked })}
              />
              Email client at 30, 15, 7 and 1 day before expiry and on the
              expiry date
            </label>
            {t.notify && (
              <>
                {!enabled && (
                  <p>
                    Sending is paused globally. This preference takes effect
                    when the server enables client notices.
                  </p>
                )}
                <div className={s.grid}>
                  {(["to", "cc", "bcc"] as const).map((k) => (
                    <label key={k}>
                      {k.toUpperCase()} · comma separated
                      <input
                        required={k === "to"}
                        value={t[k]}
                        onChange={(e) => change({ [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                {termValid && (
                  <div className={s.note}>
                    {notice(t).subject + "\n\n" + notice(t).text}
                  </div>
                )}
              </>
            )}
            {current.invoices.map((i) => (
              <Link
                className={s.link}
                key={i.id}
                href={"/dashboard/billing/" + i.id}
              >
                Renewal {i.invoiceNumber} · {i.status}
              </Link>
            ))}
            {t.autoDraft && current.invoices.length > 0 && (
              <p>
                Existing drafts retain their original terms. Review them
                separately after editing this plan.
              </p>
            )}
            <div className={s.row}>
              <button type="submit" className={s.primary}>
                {busy ? "Saving…" : "Save service"}
              </button>
              {current.id && (
                <>
                  <button
                    type="button"
                    className={s.btn}
                    onClick={() =>
                      open({
                        ...empty(today),
                        config: {
                          ...t,
                          name: "",
                          start: today,
                          state: "Managed",
                          to: "",
                          cc: "",
                          bcc: "",
                          notify: false,
                          autoDraft: false,
                        },
                      })
                    }
                  >
                    Reuse plan
                  </button>
                  {t.state === "Managed" && (
                    <button
                      type="button"
                      disabled={
                        JSON.stringify(
                          rows.find((r) => r.id === current.id)?.config,
                        ) !== JSON.stringify(t)
                      }
                      className={s.btn}
                      onClick={() => save(true)}
                    >
                      Confirm renewal
                    </button>
                  )}
                </>
              )}
            </div>
            {!serviceSchema.safeParse(t).success && (
              <p>
                Enter project and service details, a valid term and amounts.
                Check recipients and tax settings if automation is enabled.
              </p>
            )}
          </fieldset>
        </form>
      ) : (
        <>
          <div className={s.stats}>
            {[
              ["Currently covered", live.length],
              [
                "Expiring in 30 days",
                live.filter((r) => status(r.config, today) === "Expiring")
                  .length,
              ],
              ["Term fees", money(total("price"))],
              ["Term costs", money(total("cost"))],
              ["Gross profit", money(total("price") - total("cost"))],
            ].map(([title, value]) => (
              <div key={title} className={s.card}>
                <p>{title}</p>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <p>
            Estimates cover active and expiring terms of varying durations,
            before GST. These figures are independent of collected revenue.
          </p>
          <section className={s.card}>
            <div className={s.grid}>
              <input
                aria-label="Search services"
                placeholder="Find a client, resource or provider"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Filter status"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All statuses</option>
                {[
                  "Scheduled",
                  "Active",
                  "Expiring",
                  "Expired",
                  "Suspended",
                  "Cancelled",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            {shown.length ? (
              <div className={s.table}>
                <table>
                  <thead>
                    <tr>
                      {[
                        "Service / Project",
                        "Provider",
                        "Coverage ends",
                        "Status",
                        "Fee / Cost",
                        "Gross profit",
                        "Automation",
                      ].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => {
                      const t = r.config,
                        end = lastDay(t),
                        n = daysLeft(end, today);
                      return (
                        <tr key={r.id}>
                          <td>
                            <button className={s.link} onClick={() => open(r)}>
                              {t.name}
                            </button>
                            <small>{project(r.projectId)?.label}</small>
                          </td>
                          <td>
                            {t.provider}
                            <small>
                              {t.type} · {t.plan}
                            </small>
                          </td>
                          <td>
                            {end}
                            <small>
                              {n === 0
                                ? "Today"
                                : Math.abs(n) +
                                  (n < 0 ? " days ago" : " days left")}
                            </small>
                          </td>
                          <td>{status(t, today)}</td>
                          <td>
                            {money(t.price)}
                            <small>{money(t.cost)}</small>
                          </td>
                          <td>{money(t.price - t.cost)}</td>
                          <td>
                            {t.notify
                              ? enabled
                                ? "Client notices"
                                : "Email paused"
                              : "Internal only"}
                            <small>
                              {t.autoDraft ? "Auto draft" : "Manual billing"}
                            </small>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>
                {rows.length
                  ? "No matching services."
                  : "Add your first service to track expiry, renewal drafts and costs."}
              </p>
            )}
          </section>
        </>
      )}
      <section className={s.card}>
        <h2>Recent activity & email log</h2>
        <p>
          Last 100 events · Accepted means Resend received the request. Check
          unconfirmed messages in Resend before retrying.
        </p>
        {events
          .filter((e) => !current?.id || e.service === current.id)
          .map((e) => (
            <div key={e.id} className={s.note}>
              <strong>
                {e.kind} · {e.status}
              </strong>{" "}
              {e.when}{" "}
              {e.invoice && (
                <Link
                  className={s.link}
                  href={"/dashboard/billing/" + e.invoice}
                >
                  {e.label}
                </Link>
              )}{" "}
              {e.service && (
                <button
                  className={s.link}
                  onClick={() => open(rows.find((r) => r.id === e.service))}
                >
                  {rows.find((r) => r.id === e.service)?.config.name}
                </button>
              )}
              <p>{e.info}</p>
            </div>
          ))}
      </section>
    </main>
  );
}
