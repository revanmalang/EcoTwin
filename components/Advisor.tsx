"use client";
import { useTwin } from "@/lib/store";
import { advise } from "@/lib/sim";

export default function Advisor() {
  const { machines, scenario, apply } = useTwin();
  const list = advise(machines, scenario);
  return (
    <section className="panel" aria-labelledby="adv">
      <h2 id="adv" className="font-bold">Advisor bottleneck dan anomali</h2>
      <p className="text-xs text-zinc-400">Berbasis aturan, dihitung dari kondisi mesin saat ini.</p>
      <ul className="mt-2 divide-y divide-zinc-800" aria-live="off">
        {list.map((a) => (
          <li key={a.key} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm"><strong className={a.critical ? "text-red-400" : "text-amber-300"}>{a.critical ? "Kritis. " : "Perhatian. "}</strong>{a.text}</p>
            <button className="btn shrink-0" onClick={() => apply(a.action)}>{a.label}</button>
          </li>
        ))}
        {!list.length && <li className="py-3 text-sm text-emerald-400">Semua stasiun dalam batas normal.</li>}
      </ul>
    </section>
  );
}
