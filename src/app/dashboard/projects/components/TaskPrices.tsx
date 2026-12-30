"use client";

import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { saveTaskPrices } from "@/actions/project/prices";

type Row = { name: string; planned: number | null; price: number | null };
type Props = { currency: string } & (
  | { rows: Row[]; onApply: (prices: (number | null)[]) => void; projectId?: never }
  | { rows: (Row & { id: string; updatedAt: string })[]; projectId: string; onApply?: never }
);

export default function TaskPrices(props: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [snapshot, setSnapshot] = useState("");
  const { rows, currency } = props;
  const money = (n: number) => n.toLocaleString("en-IN", {minimumFractionDigits:2, maximumFractionDigits:2});
  const prices = values.map(v => v === "" ? null : Number(v));
  const changed = prices.filter((v,i) => v !== rows[i]?.price).length;
  const valid = (v:string) => !v || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 1e12);
  const total = (list:(number|null)[]) => money(list.reduce<number>((a,b)=>a+Math.round((b??0)*100),0)/100);
  const stale = snapshot !== JSON.stringify(rows);
  const button = "rounded-lg border border-white/20 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-40";

  async function save() {
    if (busy || stale || !changed || !values.every(valid)) return;
    setBusy(true);
    try {
      if (props.onApply) {
        props.onApply(prices);
      } else {
        const message = await saveTaskPrices(props.projectId, props.rows.flatMap((r,i) =>
          r.price === prices[i] ? [] : [{id:r.id,updatedAt:r.updatedAt,price:prices[i]}]));
        if (message) return setError(message);
        toast.success("Billable prices saved.");
      }
      modal.current?.close();
    } catch {
      setError("Could not confirm the save. Refresh before retrying.");
    } finally { setBusy(false); }
  }

  return <>
    <button type="button" className="rounded-lg px-3 h-8 text-xs bg-sky-400/10 text-sky-200 border border-sky-400/30"
      onClick={() => {
        setValues(rows.map(r=>String(r.price??"")));
        setSnapshot(JSON.stringify(rows));
        setError("");
        modal.current?.showModal();
      }}>Set billable prices</button>
    {props.onApply && <span className="ml-3 text-sm">{rows.filter(r=>Number(r.price)>0).length} billable · {currency} {total(rows.map(r=>r.price))}</span>}
    <dialog ref={modal} aria-labelledby="price-title" onCancel={e=>{if(busy)e.preventDefault()}}
      className="m-auto w-[94vw] max-w-3xl bg-zinc-950 text-zinc-100 rounded-2xl border border-white/15 backdrop:bg-black/70">
      <div className="p-5 space-y-3">
        <h2 id="price-title" className="font-semibold text-lg">Billable prices · {currency}</h2>
        <p className="text-sm text-zinc-400">Set the final price before tax for each {props.onApply ? "new" : "unbilled"} task. Blank or zero means non-billable. Planning amounts stay unchanged.</p>
        <button type="button" className={button} disabled={busy || !rows.some((r,i)=>values[i]==="" && Number(r.planned)>0)}
          onClick={()=>setValues(values.map((v,i)=>v || (Number(rows[i].planned)>0 ? rows[i].planned!.toFixed(2) : "")))}>
          Use planned amounts for blank prices
        </button>
        <div className="max-h-[43vh] overflow-y-auto">
          <div className="sticky top-0 grid grid-cols-[1fr_24%_32%] gap-2 py-2 text-xs text-zinc-400 bg-zinc-950">
            <span>Task</span><span className="text-right">Planned</span><span className="text-right">Final price</span>
          </div>
          {rows.map((r,i)=><div key={i} className="grid grid-cols-[1fr_24%_32%] items-center gap-2 border-t border-white/10 py-3 text-sm">
            <div className="break-words">{r.name}{r.price!==null && <div className="text-xs text-zinc-400">Current {money(r.price)}</div>}</div>
            <div className="text-right break-all">{r.planned===null ? "—" : money(r.planned)}
              {r.planned!==null && <button type="button" disabled={busy} className="block ml-auto text-xs text-sky-300"
                onClick={()=>setValues(values.map((v,j)=>i===j?r.planned!.toFixed(2):v))}>Use plan</button>}
            </div>
            <input aria-label={"Final price for "+r.name} inputMode="decimal" disabled={busy} placeholder="Unpriced"
              className="w-full bg-white/5 rounded-lg border border-white/15 px-2 py-2 text-right aria-invalid:border-red-400"
              aria-invalid={!valid(values[i])} value={values[i]??""}
              onChange={e=>setValues(values.map((v,j)=>i===j?e.target.value:v))} />
          </div>)}
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <span>Planned {total(rows.map(r=>r.planned))}</span>
          <strong>{prices.filter(p=>Number(p)>0).length} billable · {currency} {values.every(valid)?total(prices):"—"}</strong>
        </div>
        {props.onApply && <p className="text-xs text-zinc-400">Apply, then save the draft or approve the plan to keep these prices.</p>}
        <p role="alert" className="text-sm text-red-300">{stale ? "Tasks changed. Close and reopen to review." : !values.every(valid) ? "Use non-negative prices up to 1 trillion with up to two decimals." : error}</p>
        <div className="flex justify-end gap-3">
          <button type="button" className={button} disabled={busy} onClick={()=>modal.current?.close()}>Cancel</button>
          <button type="button" className={button+" bg-sky-800 hover:bg-sky-700!"} disabled={busy||stale||!changed||!values.every(valid)} onClick={save}>
            {busy?"Saving…":props.onApply?"Apply to draft":`Save changes (${changed})`}
          </button>
        </div>
      </div>
    </dialog>
  </>;
}
