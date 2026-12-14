"use client";
import { useTwin } from "@/lib/store";
import type { Status } from "@/lib/sim";

export const STATUS: Record<Status, { label: string; box: string; text: string }> = {
  running: { label: "Running", box: "border-emerald-500", text: "text-emerald-400" },
  idle: { label: "Idle", box: "border-zinc-500", text: "text-zinc-300" },
  warning: { label: "Warning", box: "border-amber-400", text: "text-amber-300" },
  maintenance: { label: "Maintenance", box: "border-red-500", text: "text-red-400" },
};
// Alur material berbentuk U: baris atas kiri ke kanan, baris bawah kanan ke kiri.
const SLOT = ["col-start-1 row-start-1", "col-start-2 row-start-1", "col-start-3 row-start-1", "col-start-3 row-start-3", "col-start-2 row-start-3", "col-start-1 row-start-3"];

export default function FactoryMap() {
  const { machines, selected, select } = useTwin();
  return (
    <section className="panel" aria-labelledby="floor">
      <h2 id="floor" className="mb-3 font-bold">Denah lantai produksi</h2>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {machines.map((m, i) => (
          <button key={m.id} onClick={() => select(m.id)} aria-pressed={selected === m.id}
            className={`${SLOT[i]} min-w-0 rounded border-2 border-t-8 p-2 text-left hover:bg-zinc-800 active:translate-y-px sm:p-3 ${STATUS[m.status].box} ${selected === m.id ? "bg-zinc-800 ring-2 ring-zinc-100" : "bg-zinc-950"}`}>
            <span className="block text-sm font-bold sm:text-lg">{m.id}</span>
            <span className="hidden text-xs text-zinc-300 sm:block">{m.name}</span>
            <span className={`block truncate text-xs ${STATUS[m.status].text}`}>{STATUS[m.status].label}</span>
            <span className="mt-2 block text-xs text-zinc-300">{m.temp.toFixed(0)}°C, {m.kwh.toFixed(1)} kWh</span>
            <span className="block text-xs">OEE {m.oee.toFixed(0)}%</span>
          </button>
        ))}
        <div className="col-span-3 row-start-2 flex items-center gap-2 text-xs text-zinc-300">
          <span className="hazard h-2 min-w-6 flex-1" aria-hidden />
          Alur material: CNC, Welding, Assembly, QC, Packaging
          <span className="hazard h-2 min-w-6 flex-1" aria-hidden />
        </div>
      </div>
    </section>
  );
}
