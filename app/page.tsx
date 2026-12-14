"use client";
import { useEffect } from "react";
import { useTwin } from "@/lib/store";
import { power } from "@/lib/sim";
import FactoryMap from "@/components/FactoryMap";
import MachinePanel from "@/components/MachinePanel";
import Simulator from "@/components/Simulator";
import Advisor from "@/components/Advisor";
import LoadChart from "@/components/LoadChart";

export default function Page() {
  const { machines, online, minute, tick, toggleOnline } = useTwin();
  useEffect(() => {
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tick]);
  const stats = [
    ["OEE rata-rata", `${(machines.reduce((a, m) => a + m.oee, 0) / machines.length).toFixed(1)}%`],
    ["Daya saat ini", `${machines.reduce((a, m) => a + power(m), 0).toFixed(1)} kW`],
    ["Energi terpakai", `${machines.reduce((a, m) => a + m.kwh, 0).toFixed(0)} kWh`],
    ["Jam pabrik", `${String(Math.floor(minute / 60) % 24).padStart(2, "0")}.${String(minute % 60).padStart(2, "0")}`],
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">EcoTwin</h1>
          <p className="text-sm text-zinc-300">Digital twin lantai produksi. Data sensor simulasi, 1 detik = 1 menit pabrik.</p>
        </div>
        <button className="btn" onClick={toggleOnline}>{online ? "Putus koneksi sensor" : "Sambungkan sensor"}</button>
      </header>
      {!online && <p role="alert" className="rounded border border-red-500 p-3 text-sm text-red-400">Koneksi sensor terputus. Angka berhenti di pembacaan terakhir. Tekan Sambungkan sensor.</p>}
      <main className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-y border-zinc-800 py-3 sm:grid-cols-4">
          {stats.map(([k, v]) => <div key={k}><dt className="text-xs text-zinc-300">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>)}
        </dl>
        <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0 lg:col-start-1"><FactoryMap /></div>
          <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1"><MachinePanel /></div>
          <div className="min-w-0 lg:col-start-1"><Advisor /></div>
          <div className="min-w-0 lg:col-start-1"><LoadChart /></div>
        </div>
        <Simulator />
      </main>
    </div>
  );
}
