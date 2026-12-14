"use client";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTwin } from "@/lib/store";

export default function LoadChart() {
  const history = useTwin((s) => s.history);
  return (
    <section className="panel" aria-labelledby="load">
      <h2 id="load" className="font-bold">Beban listrik live (kW)</h2>
      <div className="mt-2 h-52">
        {history.length > 1 ? (
          <ResponsiveContainer><AreaChart data={history}>
            <XAxis dataKey="t" stroke="#d4d4d8" fontSize={12} minTickGap={32} />
            <YAxis stroke="#d4d4d8" fontSize={12} width={36} domain={["auto", "auto"]} />
            <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #52525b" }} />
            <Area dataKey="kw" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.12} isAnimationActive={false} />
          </AreaChart></ResponsiveContainer>
        ) : <p className="text-sm">Menunggu data sensor…</p>}
      </div>
    </section>
  );
}
