"use client";
import { useState } from "react";
import { FIELD, dateKey, status, useHr, worked } from "@/lib/attendance";

export default function Recap() {
  const { employees, log } = useHr();
  const [month, setMonth] = useState(() => dateKey(new Date()).slice(0, 7));
  const head = ["Nama", "Hadir", "Terlambat", "Izin", "Sakit", "Jam kerja"];
  const rows = employees.map((e) => {
    const days = Object.entries(log).filter(([d]) => d.startsWith(month)).map(([, v]) => v[e.id]).filter(Boolean);
    const n = (...s: string[]) => days.filter((r) => s.includes(status(e, r))).length;
    return [e.name, n("Hadir", "Terlambat"), n("Terlambat"), n("Izin"), n("Sakit"), (days.reduce((a, r) => a + worked(r), 0) / 60).toFixed(1)];
  });
  const download = () => {
    // Awalan petik mencegah spreadsheet menjalankan nama sebagai rumus.
    const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `rekap-${month}.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="panel space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Bulan<input type="month" className={FIELD} value={month} onChange={(e) => setMonth(e.target.value)} /></label>
        <button className="btn" disabled={!rows.length} onClick={download}>Unduh CSV</button>
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{head.map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">{rows.map((r, i) => <tr key={employees[i].id}>{r.map((v, j) => <td key={j} className="p-2">{v}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <p className="text-sm">Belum ada karyawan untuk direkap.</p>}
    </div>
  );
}
