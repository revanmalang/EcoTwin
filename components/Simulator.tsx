"use client";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTwin } from "@/lib/store";
import { EMISSION, Scenario, evaluate, initialScenario } from "@/lib/sim";

export const rp = (n: number) => `Rp ${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
const SLIDERS: [keyof Scenario, string, number, number, number, string][] = [
  ["target", "Target output harian", 200, 600, 10, "unit"],
  ["offPeak", "Tarif off-peak (LWBP)", 900, 1600, 5, "Rp/kWh"],
  ["peak", "Tarif peak (WBP)", 1200, 2600, 4, "Rp/kWh"],
  ["breakdown", "Tingkat kerusakan mesin", 0, 30, 1, "%"],
  ["overtime", "Lembur", 0, 6, 1, "jam"],
];

export default function Simulator() {
  const { machines, scenario, setScenario, reset, history } = useTwin();
  const now = evaluate(machines, scenario);
  const base = evaluate(machines, initialScenario);
  const results = [
    { k: "Estimasi profit per hari", v: rp(now.profit), d: now.profit - base.profit, up: true, f: rp },
    { k: "Biaya listrik per hari", v: rp(now.cost), d: now.cost - base.cost, up: false, f: rp },
    { k: "Emisi karbon per hari", v: `${now.co2.toFixed(0)} kg CO2e`, d: now.co2 - base.co2, up: false, f: (n: number) => `${n.toFixed(0)} kg` },
  ];
  const byOvertime = [0, 1, 2, 3, 4, 5, 6].map((h) => ({ h: `${h} j`, profit: +(evaluate(machines, { ...scenario, overtime: h }).profit / 1e6).toFixed(2) }));
  return (
    <section className="panel" aria-labelledby="sim">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="sim" className="font-bold">Simulator What-If</h2>
        <button className="btn" onClick={reset}>Reset skenario</button>
      </div>
      <div className="mt-3 grid gap-6 lg:grid-cols-2">
        <div className="space-y-1">
          {SLIDERS.map(([key, label, min, max, step, unit]) => (
            <label key={key} className="block text-sm">
              <span className="flex justify-between gap-2"><span className="text-zinc-300">{label}</span><span>{scenario[key].toLocaleString("id-ID")} {unit}</span></span>
              <input type="range" className="h-9 w-full accent-amber-400" min={min} max={max} step={step} value={scenario[key]} onChange={(e) => setScenario({ [key]: +e.target.value })} />
            </label>
          ))}
        </div>
        <div>
          <dl className="divide-y divide-zinc-800">
            {results.map((r) => (
              <div key={r.k} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2">
                <dt className="text-sm text-zinc-300">{r.k}</dt>
                <dd className="text-right"><span className="text-xl font-bold">{r.v}</span>
                  <span className={`block text-xs ${Math.abs(r.d) < 0.5 ? "text-zinc-300" : r.d > 0 === r.up ? "text-emerald-400" : "text-red-400"}`}>{r.d >= 0 ? "+" : ""}{r.f(r.d)} dari skenario awal</span></dd>
              </div>
            ))}
          </dl>
          <p className="text-sm">Output {now.output} unit dalam {now.hours.toFixed(1)} jam, {now.output ? (now.kwh / now.output).toFixed(2) : "0"} kWh/unit{now.short > 0 && <span className="text-red-400">, kurang {now.short} unit</span>}</p>
          <h3 className="mt-3 text-sm text-zinc-300">Profit (Rp juta) menurut jam lembur</h3>
          <div className="h-36">
            {history.length > 0 ? (
              <ResponsiveContainer><BarChart data={byOvertime}>
                <XAxis dataKey="h" stroke="#d4d4d8" fontSize={12} /><YAxis stroke="#d4d4d8" fontSize={12} width={36} />
                <Tooltip cursor={false} contentStyle={{ background: "#18181b", border: "1px solid #52525b" }} />
                <Bar dataKey="profit" isAnimationActive={false}>{byOvertime.map((_, i) => <Cell key={i} fill={i === scenario.overtime ? "#fbbf24" : "#71717a"} />)}</Bar>
              </BarChart></ResponsiveContainer>
            ) : <p className="text-sm">Memuat grafik…</p>}
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-400">Asumsi: faktor emisi {EMISSION} kg CO2e/kWh, dua shift 16 jam, harga dan biaya produksi di lib/sim.ts.</p>
    </section>
  );
}
