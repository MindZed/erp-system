"use client";
import TaskPrices from "../components/TaskPrices";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  approveProjectPlan,
  discardProjectDraft,
  generateProjectPlan,
  saveProjectDraft,
  saveTemplate,
  type plannerOptions,
} from "@/actions/project/planner";
import { validate, type Draft, type Plan, type Work } from "@/lib/planner/plan";

type Options = Extract<
  Awaited<ReturnType<typeof plannerOptions>>,
  { ok: true }
>["data"];
const panel =
  "rounded-2xl border border-white/10 bg-surface-card p-5 space-y-4";
const grid = "grid gap-3 sm:grid-cols-2";
const button =
  "rounded-lg px-4 py-2 bg-white/10 hover:bg-white/15 text-sm disabled:opacity-40";
const primary = button + " bg-action-red! hover:bg-action-red-hover!";
const input =
  "block mt-1 w-full rounded-lg bg-black/30 border border-white/15 px-3 py-2 text-sm text-white focus:border-red-400 disabled:opacity-65";
const defaults = [
  {
    name: "Website",
    brief:
      "Design, implement and deploy a responsive website. Include content collection, accessibility, SEO, QA and handover.",
  },
  {
    name: "Mobile app",
    brief:
      "Plan mobile UX, API integration, app development, device testing and store submission.",
  },
  {
    name: "Automation",
    brief:
      "Map the process, define API contracts, implement automation, test exceptions and document handover.",
  },
];
function Field({
  title,
  value,
  onChange,
  type = "text",
  disabled = false,
}: {
  title: string;
  value: string | number | null;
  onChange: (v: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  const props = {
    className: input,
    value: value ?? "",
    disabled,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
  };
  return (
    <label>
      {title}
      {type === "area" ? (
        <textarea rows={3} {...props} />
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
const num = (s: string) => (s === "" ? null : Number(s));

export default function Planner({
  options: o,
  target,
}: {
  options: Options;
  target: string | null;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState([...defaults, ...o.templates]);
  const [brief, setBrief] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft>();
  const [drafts, setDrafts] = useState(o.drafts);
  const manager = o.fixed?.managerId ?? (o.role === "MANAGER" ? o.uid : "");
  const initial: Plan = {
    name: "Untitled project",
    description: "",
    managerId: manager,
    clientId: "",
    team: manager ? [manager] : [],
    priority: "MEDIUM",
    currency: "INR",
    start: "",
    end: "",
    budget: null,
    tasks: [],
    ...o.fixed,
  };
  const [p, set] = useState(initial);
  const upload = useRef<HTMLInputElement>(null);
  const update = (part: Partial<Plan>) => set({ ...p, ...part });
  const errors = validate(p, o.existing);
  const staff = o.people.filter(
    (u) => u.role !== "MANAGER" || u.id === p.managerId,
  );
  const team = staff.filter((u) => p.team.includes(u.id));
  const managers = o.people.filter((u) => u.role !== "EMPLOYEE");
  const active = draft && { ...draft, plan: p };
  function open(d?: Draft) {
    setDraft(d);
    set(d?.plan ?? initial);
    setBrief("");
    setNote("");
    if (upload.current) upload.current.value = "";
    if (d) setDrafts((old) => [d, ...old.filter((x) => x.id !== d.id)]);
  }
  async function perform(fn: () => Promise<void>) {
    setBusy(true);
    setNote("");
    try {
      await fn();
    } catch (e) {
      setNote(
        e instanceof Error && e.name === "Planner"
          ? e.message
          : "Request interrupted. Reload saved drafts before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  function unwrap<T>(
    r: { ok: true; data: T } | { ok: false; message: string },
  ) {
    if (!r.ok) throw Object.assign(new Error(r.message), { name: "Planner" });
    return r.data;
  }
  function generate(instruction = brief, section?: number) {
    return perform(async () => {
      const form = new FormData();
      form.set("brief", instruction);
      if (section !== undefined) form.set("section", String(section));
      const { tasks, ...base } = p;
      form.set("base", JSON.stringify(base));
      const file = upload.current?.files?.[0];
      if (file) form.set("file", file);
      open(
        unwrap(
          await generateProjectPlan(
            target,
            form,
            tasks.length ? active : undefined,
          ),
        ),
      );
      setNote(
        "Draft saved. Check the proposed scope, dates, budget and owners before approving.",
      );
    });
  }
  function edit(i: number, change: Partial<Plan["tasks"][number]>) {
    update({
      tasks: p.tasks.map((t, k) => (k === i ? { ...t, ...change } : t)),
    });
  }
  function work(w: Work, change: (patch: Partial<Work>) => void) {
    return (
      <>
        <div className={grid}>
          <Field
            title="Name"
            value={w.name}
            onChange={(name) => change({ name })}
          />
          <label>
            Owner
            <select
              className={input}
              value={w.owner}
              onChange={(e) => change({ owner: e.target.value })}
            >
              <option value="">Choose owner</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <Field
            title="Starts"
            type="date"
            value={w.start}
            onChange={(start) => change({ start })}
          />
          <Field
            title="Due"
            type="date"
            value={w.end}
            onChange={(end) => change({ end })}
          />
        </div>
        <Field
          title="Description"
          type="area"
          value={w.description}
          onChange={(description) => change({ description })}
        />
      </>
    );
  }
  return (
    <fieldset
      disabled={busy}
      className="space-y-5 text-sm text-zinc-300 [color-scheme:dark] min-w-0"
    >
      {!draft && drafts.length > 0 && (
        <div className={panel}>
          Resume a saved draft{" "}
          {drafts.map((d) => (
            <button
              key={d.id}
              className={button + " m-1"}
              onClick={() => open(d)}
            >
              {d.plan.name} · {d.plan.tasks.length} tasks
            </button>
          ))}
        </div>
      )}
      <section className={panel}>
        <h2 className="text-lg text-white font-semibold">
          {target ? o.fixed?.name : "Project details"}
        </h2>
        {!target && (
          <div className={grid}>
            <label>
              Client
              <select
                className={input}
                value={p.clientId}
                onChange={(e) =>
                  update({
                    clientId: e.target.value,
                    currency:
                      o.clients.find((c) => c.id === e.target.value)
                        ?.preferredCurrency || "INR",
                  })
                }
              >
                <option value="">Choose client</option>
                {o.clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Manager
              <select
                className={input}
                disabled={o.role === "MANAGER"}
                value={p.managerId}
                onChange={(e) =>
                  update({
                    managerId: e.target.value,
                    team: [
                      ...p.team.filter(
                        (id) => id !== p.managerId && id !== e.target.value,
                      ),
                      e.target.value,
                    ].filter(Boolean),
                  })
                }
              >
                <option value="">Choose manager</option>
                {managers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
        {draft && !target && (
          <>
            <Field
              title="Project name"
              value={p.name}
              onChange={(name) => update({ name })}
            />
            <Field
              title="Scope"
              type="area"
              value={p.description}
              onChange={(description) => update({ description })}
            />
            <label>
              Priority
              <select
                className={input}
                value={p.priority}
                onChange={(e) =>
                  update({ priority: e.target.value as Plan["priority"] })
                }
              >
                {["LOW", "MEDIUM", "HIGH", "URGENT"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <div className="grid gap-3 sm:grid-cols-4">
          <Field
            disabled={!!target}
            title="Start"
            type="date"
            value={p.start}
            onChange={(start) => update({ start })}
          />
          <Field
            disabled={!!target}
            title="Deadline"
            type="date"
            value={p.end}
            onChange={(end) => update({ end })}
          />
          <Field
            disabled={!!target}
            title={target ? "Remaining execution budget" : "Execution budget for AI (staff and expenses)"}
            type="number"
            value={p.budget}
            onChange={(v) => update({ budget: num(v) })}
          />
          {!target && <>
            <Field title="Agreed price after discount, before tax" type="number" value={p.agreedPrice ?? null} onChange={v => update({agreedPrice:num(v)})} />
            <Field title="Client discount" type="number" value={p.quoteDiscount ?? null} onChange={v => update({quoteDiscount:num(v)})} />
            {p.agreedPrice != null && <p className="text-sm sm:col-span-2">Original price {p.currency} {(p.agreedPrice+(p.quoteDiscount??0)).toFixed(2)}
            {p.budget != null && <> · Outside execution budget {p.currency} {(p.agreedPrice-p.budget).toFixed(2)}</>}</p>}
          </>}
          <Field
            disabled={!!target}
            title="Currency"
            value={p.currency}
            onChange={(v) => update({ currency: v.toUpperCase() })}
          />
        </div>
        <p>
          Choose who can receive assignments. Use the codes below in your brief.
        </p>
        <div className="flex gap-2 flex-wrap">
          {staff.map((u) => (
            <label key={u.id} className={button}>
              <input
                className="accent-red-500"
                type="checkbox"
                checked={p.team.includes(u.id)}
                onChange={(e) =>
                  update({
                    team: e.target.checked
                      ? [...p.team, u.id]
                      : p.team.filter((id) => id !== u.id),
                  })
                }
              />{" "}
              {u.name}{" "}
              {p.team.includes(u.id) && "· P" + (p.team.indexOf(u.id) + 1)}
            </label>
          ))}
        </div>
      </section>
      <section className={panel}>
        {!draft && (
          <div className="flex flex-wrap items-center gap-2">
            Start from a template{" "}
            {templates.map((t, i) => (
              <button
                key={i}
                className={button}
                onClick={() => setBrief(t.brief)}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
        <Field
          title={
            draft
              ? "What should change?"
              : "Requirements, pasted notes or a short description"
          }
          type="area"
          value={brief}
          onChange={setBrief}
        />
        <input
          ref={upload}
          type="file"
          accept=".pdf,.wav,.mp3,.flac,.ogg,.aac"
          className="w-full file:mr-3 file:rounded-lg file:bg-white/10 file:p-2"
        />
        <p className="text-xs text-zinc-400">
          PDF or audio up to 8 MB. Gemini receives your brief, file, project
          title, schedule, budget, task context and team roles with open task
          counts. Remove sensitive information before sending.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={!p.clientId || !p.managerId || !team.length}
            className={primary}
            onClick={() => generate()}
          >
            {draft ? "Refine draft" : "Generate plan"}
          </button>
          {!draft && brief.trim() && (
            <button
              className={button}
              onClick={() =>
                perform(async () => {
                  const name = prompt(
                    "Private template name (same name replaces your template)",
                  );
                  if (name) {
                    const t = unwrap(await saveTemplate(name, brief));
                    setTemplates([
                      ...templates.filter((x) => x.name !== name),
                      t,
                    ]);
                    setNote("Template saved.");
                  }
                })
              }
            >
              Save brief as template
            </button>
          )}
        </div>
      </section>
      {(note || busy) && (
        <div
          role="status"
          className="sticky top-4 z-10 bg-zinc-800 rounded-xl p-4 text-white"
        >
          {busy ? "Working…" : note}
        </div>
      )}
      {active && (
        <>
          <h2 className="text-xl font-semibold text-white">
            {p.tasks.length} {p.tasks.length === 1 ? "task" : "tasks"} ·{" "}
            {p.tasks.reduce((s, t) => s + (t.hours || 0), 0)} hours ·{" "}
            {p.currency}{" "}
            {p.tasks
              .reduce((s, t) => s + (t.allocation || 0), 0)
              .toLocaleString()}{" "}
            planned
          </h2>
          <p>
            Allocations are estimates. Set final prices under Client billing below. Approval does not issue an invoice.
          </p>
          {p.tasks.map((t, i) => (
            <details className={panel} key={i}>
              <summary className="cursor-pointer font-medium text-white">
                {i + 1}. {t.name} ·{" "}
                {team.find((u) => u.id === t.owner)?.name || "Choose owner"} ·{" "}
                {t.end || "No deadline"} · {t.subtasks.length} subtasks
              </summary>
              {work(t, (patch) => edit(i, patch))}
              <div className={grid}>
                <Field
                  title="Milestone"
                  value={t.milestone}
                  onChange={(milestone) => edit(i, { milestone })}
                />
                <Field
                  title="Acceptance criteria"
                  value={t.acceptance}
                  onChange={(acceptance) => edit(i, { acceptance })}
                />
                <Field
                  title="Hours"
                  type="number"
                  value={t.hours}
                  onChange={(v) => edit(i, { hours: num(v) })}
                />
                <Field
                  title="Budget allocation"
                  type="number"
                  value={t.allocation}
                  onChange={(v) => edit(i, { allocation: num(v) })}
                />
              </div>
              {t.after.some((n) => n > i) && (
                <button
                  className={button}
                  onClick={() =>
                    edit(i, { after: t.after.filter((n) => n <= i) })
                  }
                >
                  Remove invalid prerequisites
                </button>
              )}
              {i > 0 && (
                <div className="flex flex-wrap gap-3">
                  Depends on{" "}
                  {p.tasks.slice(0, i).map((a, k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={t.after.includes(k + 1)}
                        onChange={(e) =>
                          edit(i, {
                            after: e.target.checked
                              ? [...t.after, k + 1]
                              : t.after.filter((n) => n !== k + 1),
                          })
                        }
                      />{" "}
                      {a.name}
                    </label>
                  ))}
                </div>
              )}
              {t.subtasks.map((s, j) => (
                <details
                  key={j}
                  className="pl-4 border-l border-white/15 space-y-3"
                >
                  <summary className="cursor-pointer">
                    {i + 1}.{j + 1} {s.name} ·{" "}
                    {team.find((u) => u.id === s.owner)?.name || "Choose owner"}
                  </summary>
                  {work(s, (patch) =>
                    edit(i, {
                      subtasks: t.subtasks.map((v, k) =>
                        j === k ? { ...v, ...patch } : v,
                      ),
                    }),
                  )}
                  <button
                    className={button}
                    onClick={() =>
                      edit(i, {
                        subtasks: t.subtasks.filter((_, k) => k !== j),
                      })
                    }
                  >
                    Remove subtask
                  </button>
                </details>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  onClick={() =>
                    edit(i, {
                      subtasks: [
                        ...t.subtasks,
                        {
                          name: "New subtask",
                          owner: t.owner,
                          start: t.start,
                          end: t.end,
                          description: "",
                        },
                      ],
                    })
                  }
                >
                  Add subtask
                </button>
                <button
                  className={button}
                  onClick={() => {
                    const v = prompt("How should this task change?");
                    if (v)
                      void generate(
                        "Change only task " + (i + 1) + ": " + v,
                        i,
                      );
                  }}
                >
                  Refine this task
                </button>
                <button
                  className={button}
                  disabled={p.tasks.length === 1}
                  onClick={() =>
                    update({
                      tasks: p.tasks
                        .filter((_, k) => k !== i)
                        .map((a) => ({
                          ...a,
                          after: a.after
                            .filter((n) => n !== i + 1)
                            .map((n) => (n > i + 1 ? n - 1 : n)),
                        })),
                    })
                  }
                >
                  Remove task
                </button>
              </div>
            </details>
          ))}
          <button
            className={button}
            disabled={p.tasks.length >= 40}
            onClick={() =>
              update({
                tasks: [
                  ...p.tasks,
                  {
                    name: "New task",
                    description: "",
                    start: "",
                    end: "",
                    owner: p.team[0] || "",
                    milestone: p.tasks[p.tasks.length - 1].milestone,
                    hours: null,
                    allocation: null,
                    acceptance: "",
                    after: [],
                    subtasks: [],
                  },
                ],
              })
            }
          >
            Add task
          </button>
          <div className={panel}>
            <h3 className="font-semibold">Client billing</h3>
            <p className="text-sm text-zinc-400">Optional. Review prices after AI revisions. Renamed tasks need a new price.</p>
            <TaskPrices currency={p.currency}
              rows={p.tasks.map(t => ({name:t.name, planned:t.allocation, price:t.price ?? null}))}
              onApply={prices => update({tasks:p.tasks.map((t,i) => ({...t, price:prices[i]}))})} />
          </div>
          {errors.map((e) => (
            <p key={e} role="alert" className="text-red-300">
              {e}
            </p>
          ))}
          <div className="sticky bottom-3 flex flex-wrap gap-2 p-3 rounded-xl bg-zinc-900 shadow-xl">
            <button
              className={primary}
              disabled={!!errors.length}
              onClick={() =>
                perform(async () => {
                  const saved = unwrap(await saveProjectDraft(target, active));
                  open(saved);
                  const id = unwrap(
                    await approveProjectPlan(saved.id, saved.revision),
                  );
                  router.push("/dashboard/projects/" + id);
                })
              }
            >
              {target ? "Approve & add tasks" : "Approve & create project"}
            </button>
            <button
              className={button}
              onClick={() =>
                perform(async () => {
                  open(unwrap(await saveProjectDraft(target, active)));
                  setNote("Changes saved.");
                })
              }
            >
              Save changes
            </button>
            <button className={button} onClick={() => open()}>
              Close draft
            </button>
            <button
              className={button}
              onClick={() =>
                perform(async () => {
                  if (confirm("Discard this draft?")) {
                    unwrap(
                      await discardProjectDraft(active.id, active.revision),
                    );
                    setDrafts(drafts.filter((d) => d.id !== active.id));
                    open();
                  }
                })
              }
            >
              Discard
            </button>
          </div>
        </>
      )}
    </fieldset>
  );
}
