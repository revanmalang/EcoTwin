"use client";
import { useState } from "react";
import { FIELD, clock, dateKey, status, useHr } from "@/lib/attendance";

const TONE: Record<string, string> = { Hadir: "text-emerald-400", Terlambat: "text-amber-300", "Belum absen": "text-zinc-300", Izin: "text-sky-300", Sakit: "text-red-400" };

export default function Today({ now }: { now: Date }) {
  const { employees, log, mark } = useHr();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Semua");
  const today = dateKey(now);
  const yesterday = dateKey(new Date(now.getTime() - 864e5));
  const rows = employees.map((e) => {
    const r = log[today]?.[e.id];
    const y = log[yesterday]?.[e.id];
    return { e, r, night: !r && !!y?.in && !y.out && e.start >= "18:00", s: status(e, r) };
  });
  const count = (...s: string[]) => rows.filter((x) => s.includes(x.s)).length;
  const shown = rows.filter((x) => (filter === "Semua" || x.s === filter) && x.e.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 border-y border-zinc-800 py-3 sm:grid-cols-4">
        {[["Karyawan", rows.length], ["Hadir", count("Hadir", "Terlambat")], ["Terlambat", count("Terlambat")], ["Belum absen", count("Belum absen")]].map(([k, v]) => (
          <div key={k}><dt className="text-xs text-zinc-300">{k}</dt><dd className="text-2xl font-bold">{v}</dd></div>
        ))}
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-sm">Cari nama<input className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label className="text-sm">Status
          <select className={FIELD} value={filter} onChange={(e) => setFilter(e.target.value)}>
            {["Semua", ...Object.keys(TONE)].map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
      </div>
      <ul className="panel divide-y divide-zinc-800">
        {!shown.length && <li className="py-3 text-sm">{rows.length ? "Tidak ada yang cocok dengan pencarian." : "Belum ada karyawan. Buka tab Karyawan untuk menambah."}</li>}
        {shown.map(({ e, r, night, s }) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div>
              <p className="font-medium">{e.name}</p>
              <p className="text-xs text-zinc-300">{e.role}, masuk {e.start}</p>
              <p className={`text-sm ${TONE[s]}`}>{s}{r?.in && `, ${r.in} sampai ${r.out ?? "sekarang"}`}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {night && <button className="btn" onClick={() => mark(yesterday, e.id, { out: clock() })}>Pulang (shift kemarin)</button>}
              {!r && <>
                <button className="btn border-amber-400 text-amber-300" onClick={() => mark(today, e.id, { in: clock() })}>Masuk</button>
                <button className="btn" onClick={() => mark(today, e.id, { leave: "Izin" })}>Izin</button>
                <button className="btn" onClick={() => mark(today, e.id, { leave: "Sakit" })}>Sakit</button>
              </>}
              {r?.in && !r.out && <button className="btn border-emerald-500 text-emerald-400" onClick={() => mark(today, e.id, { out: clock() })}>Pulang</button>}
              {r && <button className="btn" onClick={() => mark(today, e.id, null)}>Batalkan</button>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
