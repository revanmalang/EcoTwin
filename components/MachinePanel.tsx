"use client";
import { Pause, Play, TriangleAlert, Wrench, Zap } from "lucide-react";
import { useTwin } from "@/lib/store";
import { power } from "@/lib/sim";
import { STATUS } from "./FactoryMap";

export default function MachinePanel() {
  const { machines, selected, patch } = useTwin();
  const m = machines.find((x) => x.id === selected)!;
  const down = m.status === "maintenance";
  const rows = [
    ["Suhu", `${m.temp.toFixed(1)} °C`], ["Daya", `${power(m).toFixed(1)} kW`], ["Energi shift", `${m.kwh.toFixed(1)} kWh`],
    ["OEE", `${m.oee.toFixed(1)}%`], ["Cycle time", `${(3600 / (m.cap * (m.boost ? 1.2 : 1))).toFixed(0)} detik`],
    ["Scrap rate", `${m.scrap}%`], ["Beban", `${(m.load * 100).toFixed(0)}%`],
  ];
  return (
    <aside className="panel" aria-label={`Detail ${m.id}`}>
      <h2 className="font-bold">{m.id} {m.name}</h2>
      <p className={`text-sm ${STATUS[m.status].text}`}>{STATUS[m.status].label}</p>
      <dl className="my-3 divide-y divide-zinc-800 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-1.5"><dt className="text-zinc-300">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      <div className="grid gap-2">
        <button className="btn" disabled={down || m.status === "idle"} aria-pressed={m.boost} onClick={() => patch(m.id, { boost: !m.boost })}>
          <Zap size={16} aria-hidden />{m.boost ? "Matikan boost" : "Boost speed"}
        </button>
        <button className="btn" disabled={down} onClick={() => patch(m.id, m.status === "idle" ? { status: "running" } : { status: "idle", boost: false })}>
          {m.status === "idle" ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}{m.status === "idle" ? "Jalankan mesin" : "Set idle"}
        </button>
        {down ? (
          <button className="btn border-emerald-500 text-emerald-400" onClick={() => patch(m.id, { status: "running", temp: 68 })}><Wrench size={16} aria-hidden />Selesaikan perbaikan</button>
        ) : (
          <button className="btn border-red-500 text-red-400" onClick={() => patch(m.id, { status: "maintenance", boost: false })}><TriangleAlert size={16} aria-hidden />Trigger simulated breakdown</button>
        )}
      </div>
    </aside>
  );
}
