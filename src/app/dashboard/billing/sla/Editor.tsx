"use client";
import { useState, useEffect } from "react";
import { lastDay, clauses, type Terms } from "@/lib/billing/sla";
import EmailDocument from "../components/EmailDocument";
import s from "../../hosting/hosting.module.css";
const endpoint = "/api/billing/sla/pdf";
const samples = {
  measurement:
    "Measure monthly availability as available minutes divided by covered minutes, excluding the agreed maintenance windows. Report incidents by email with the time and affected URL.",
  support:
    "Email hello@mindzed.tech, Monday to Friday, 10 AM to 6 PM IST, excluding public holidays.",
  response:
    "We acknowledge complete outages within four support hours and other requests within one business day. Escalate unresolved outages to the project manager after four support hours. Response time is not a resolution guarantee.",
  backups:
    "Daily backups retained for seven days. Request a restore through support. Recovery depends on the latest available backup.",
  exclusions:
    "We give 48 hours’ notice for scheduled maintenance. Scheduled maintenance and client-caused outages are excluded. The client maintains account access and current contact details.",
  remedy:
    "Report a missed target within seven days of month end for investigation. No automatic service credits apply.",
  renewal:
    "Fees follow the accepted quotation. Renewal requires written confirmation. Service ends on the date shown unless renewed. Request a data export before expiry.",
};
type Props = {
  projects: { id: string; label: string; email: string }[];
  today: string;
  source: {
    id: string;
    number: string;
    service: string;
    project: string;
  } | null;
  plan?: Partial<Terms>;
};
export default function Editor({ projects, today, source, plan }: Props) {
  const [t, set] = useState<Terms>({
    projectId: source?.project || "",
    invoiceId: source?.id || "",
    service: source?.service || "",
    start: today,
    length: 1,
    unit: "years",
    scope: "",
    uptime: 99.5,
    measurement: "",
    support: "",
    response: "",
    backups: "",
    exclusions: "",
    remedy: "",
    renewal: "",
    ...plan,
  });
  const [preview, show] = useState({ url: "", digest: "" }),
    [busy, working] = useState(false),
    [msg, say] = useState(""),
    [archive, list] = useState<string[]>([]),
    [warning, warn] = useState(""),
    [revision, reload] = useState(0);
  const url = endpoint + "?project=" + encodeURIComponent(t.projectId);
  const project = projects.find((p) => p.id === t.projectId);
  useEffect(
    () => () => {
      if (preview.url) URL.revokeObjectURL(preview.url);
    },
    [preview.url],
  );
  useEffect(() => {
    const ctrl = new AbortController();
    list([]);
    warn("");
    if (t.projectId)
      fetch(url, { signal: ctrl.signal })
        .then(async (r) => {
          if (!r.ok) throw Error();
          const files = await r.json();
          if (!ctrl.signal.aborted) list(files);
        })
        .catch(() => {
          if (!ctrl.signal.aborted)
            warn(
              "Archive unavailable. Check R2 access. You can still preview drafts.",
            );
        });
    return () => ctrl.abort();
  }, [url, t.projectId, revision]);
  function update(patch: Partial<Terms>) {
    set({ ...t, ...patch });
    show({ url: "", digest: "" });
    say("");
  }
  async function generate(save: boolean) {
    working(true);
    say("");
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ terms: t, save, preview: preview.digest }),
      });
      if (!r.ok) {
        say(
          r.status === 400 || r.status === 409
            ? await r.text()
            : "Could not generate or archive the agreement. Check settings and retry.",
        );
        return;
      }
      if (save) {
        const { file } = await r.json();
        reload((n) => n + 1);
        say(
          "Saved unsigned SLA " +
            file.slice(22, 34) +
            " in the project archive.",
        );
        show({ url: "", digest: "" });
      } else
        show({
          url: URL.createObjectURL(await r.blob()),
          digest: r.headers.get("X-Preview") || "",
        });
    } catch {
      say("Request failed. Please retry.");
    } finally {
      working(false);
    }
  }
  const end =
    t.start &&
    t.length > 0 &&
    t.length <= { days: 36525, months: 1200, years: 100 }[t.unit] &&
    Number.isFinite(Date.parse(t.start))
      ? lastDay(t)
      : "—";
  return (
    <div className={s.page} style={{ padding: 0 }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void generate(false);
        }}
      >
        <fieldset disabled={busy} className={s.card}>
          <div className={s.row}>
            <h2>Coverage</h2>
            {source && <span>References invoice {source.number}</span>}
          </div>
          <div className={s.grid}>
            <label>
              Project and client
              <select
                required
                disabled={!!source || !!plan}
                value={t.projectId}
                onChange={(e) => update({ projectId: e.target.value })}
              >
                <option value="">Choose project</option>
                {projects.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Service or domain
              <input
                required
                maxLength={160}
                value={t.service}
                onChange={(e) => update({ service: e.target.value })}
              />
            </label>
          </div>
          <div className={s.grid}>
            <label>
              Start date
              <input
                type="date"
                min="1900-01-01"
                max="9899-12-31"
                required
                value={t.start}
                onChange={(e) => update({ start: e.target.value })}
              />
            </label>
            <label>
              Duration
              <input
                type="number"
                required
                min={1}
                max={
                  t.unit === "years" ? 100 : t.unit === "months" ? 1200 : 36525
                }
                value={t.length || ""}
                onChange={(e) => update({ length: Number(e.target.value) })}
              />
            </label>
            <label>
              Unit
              <select
                value={t.unit}
                onChange={(e) =>
                  update({ unit: e.target.value as Terms["unit"] })
                }
              >
                {["days", "months", "years"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Monthly uptime target (%)
              <input
                type="number"
                min={0.01}
                max={100}
                step={0.01}
                required
                value={t.uptime || ""}
                onChange={(e) => update({ uptime: Number(e.target.value) })}
              />
            </label>
          </div>
          <strong>Covered through {end} inclusive</strong>
          <div className={s.row}>
            <h2>Service commitments</h2>
            <button
              type="button"
              className={s.btn}
              onClick={() =>
                update(
                  Object.fromEntries(
                    Object.entries(samples).filter(
                      ([k]) => !t[k as keyof Terms],
                    ),
                  ),
                )
              }
            >
              Fill empty terms with examples
            </button>
          </div>
          <p>
            Review each commitment with the client. Example terms are editable
            and do not reflect measured availability.
          </p>
          <div
            className={s.grid}
            style={{
              gridTemplateColumns:
                "repeat(auto-fit,minmax(min(380px,100%),1fr))",
            }}
          >
            {(Object.keys(clauses) as (keyof typeof clauses)[]).map((k) => (
              <label key={k}>
                {clauses[k]}
                <textarea
                  required
                  rows={4}
                  maxLength={400}
                  value={t[k]}
                  onChange={(e) => update({ [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <button className={s.btn}>
            {busy ? "Working…" : "Preview A4 draft"}
          </button>
          {preview.url && (
            <>
              <iframe
                title="SLA preview"
                src={preview.url}
                className="w-full h-[640px]"
              />
              <div className={s.row}>
                <a
                  className={s.link}
                  download="SLA-draft.pdf"
                  href={preview.url}
                >
                  Download draft
                </a>
                <button
                  type="button"
                  className={s.primary}
                  onClick={() => generate(true)}
                >
                  Save unsigned agreement to R2
                </button>
              </div>
            </>
          )}
          {msg && <p role="status">{msg}</p>}
        </fieldset>
      </form>
      {project && (
        <section className={s.card}>
          <h2>Project agreements</h2>
          <p>
            {warning ||
              (!archive.length
                ? "No archived agreements yet."
                : "Open an agreement to review or print it before sending.")}
          </p>
          {archive.map((file) => {
            const href = url + "&file=" + file,
              title = "Hosting SLA " + file.slice(22, 34);
            return (
              <div key={file} className={s.row}>
                <a
                  className={s.link}
                  href={href}
                  target="_blank"
                  rel="noopener"
                >
                  {title} · {file.slice(0, 10)} – {file.slice(11, 21)}
                </a>
                <EmailDocument
                  email={project.email}
                  project={t.projectId}
                  file={file}
                  title={title}
                  url={href}
                />
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
