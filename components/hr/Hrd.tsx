"use client";
import { Fragment, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from "recharts";
import { FIELD } from "@/lib/attendance";
import { DEPTS, Emp, Req, SHIFTS, Shift, addDays, clock, daysBetween, dk, isWork, payroll, rp, statusOf, useHr, worked, workdays } from "@/lib/hr";
import { Empty, F, Stat, TD, TH, Wrap, csv, tone } from "./ui";

const TIP = { contentStyle: { background: "#18181b", border: "1px solid #3f3f46" } };
const fmtH = (m: number) => `${Math.floor(m / 60)}j ${m % 60}m`;

export default function Hrd({ tab }: { tab: string }) {
  const s = useHr();
  const { emps, att, reqs } = s;
  const today = dk(new Date());
  const active = emps.filter((e) => e.active);
  const byId = useMemo(() => Object.fromEntries(emps.map((e) => [e.id, e])), [emps]);
  const [date, setDate] = useState(today), [view, setView] = useState("Harian"), [month, setMonth] = useState(today.slice(0, 7));
  const [q, setQ] = useState(""), [dept, setDept] = useState(""), [open, setOpen] = useState(""), [filter, setFilter] = useState("Menunggu"), [notes, setNotes] = useState<Record<string, string>>({});
  const [rf, setRf] = useState({ emp: "", type: "Cuti" as Req["type"], from: today, to: today, hours: 2, reason: "" }), [err, setErr] = useState("");

  const saldo = (e: Emp) => e.quota - reqs.filter((r) => r.emp === e.id && r.type === "Cuti" && r.status === "Disetujui" && r.from.startsWith(today.slice(0, 4))).reduce((a, r) => a + workdays(r.from, r.to).length, 0);
  const left = (e: Emp) => (e.end ? daysBetween(today, e.end) : null);

  if (tab === "Dasbor") {
    const hadir = active.filter((e) => att[today]?.[e.id]?.in).length, cuti = active.filter((e) => att[today]?.[e.id]?.leave).length;
    const expiring = active.filter((e) => e.type !== "Tetap" && (left(e) ?? 999) <= 60);
    const rate = Array.from({ length: 14 }, (_, k) => addDays(new Date(), k - 13)).filter(isWork).map((d) => { const k = dk(d); return { t: k.slice(5), v: Math.round((active.filter((e) => att[k]?.[e.id]?.in).length / (active.length || 1)) * 100) }; });
    const heads = DEPTS.map((d) => ({ d, n: active.filter((e) => e.dept === d).length }));
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat l="Karyawan aktif" v={active.length} s={`${emps.length - active.length} nonaktif`} /><Stat l="Hadir hari ini" v={hadir} s={`${cuti} cuti/izin/sakit`} />
          <Stat l="Menunggu persetujuan" v={reqs.filter((r) => r.status === "Menunggu").length} /><Stat l="Kontrak habis ≤60 hari" v={expiring.length} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="panel"><h2 className="mb-2 font-bold">Kehadiran 10 hari kerja terakhir (%)</h2><div className="h-56"><ResponsiveContainer><LineChart data={rate}><CartesianGrid stroke="#3f3f46" /><XAxis dataKey="t" stroke="#a1a1aa" fontSize={12} /><YAxis domain={[0, 100]} stroke="#a1a1aa" fontSize={12} /><Tooltip {...TIP} /><Line dataKey="v" name="Hadir %" stroke="#fbbf24" strokeWidth={2} dot={false} /></LineChart></ResponsiveContainer></div></section>
          <section className="panel"><h2 className="mb-2 font-bold">Karyawan per departemen</h2><div className="h-56"><ResponsiveContainer><BarChart data={heads}><CartesianGrid stroke="#3f3f46" /><XAxis dataKey="d" stroke="#a1a1aa" fontSize={11} /><YAxis allowDecimals={false} stroke="#a1a1aa" fontSize={12} /><Tooltip {...TIP} /><Bar dataKey="n" name="Karyawan" fill="#fbbf24" /></BarChart></ResponsiveContainer></div></section>
        </div>
        <section className="panel"><h2 className="mb-2 font-bold">Perlu tindakan</h2>
          {!expiring.length && !reqs.some((r) => r.status === "Menunggu") ? <p className="text-sm text-zinc-300">Tidak ada yang tertunda.</p> : (
            <ul className="space-y-1 text-sm">
              {expiring.map((e) => <li key={e.id}>Kontrak {e.name} ({e.type}) berakhir {left(e)} hari lagi.</li>)}
              {reqs.filter((r) => r.status === "Menunggu").map((r) => <li key={r.id}>{byId[r.emp]?.name}: {r.type} {r.from} menunggu keputusan.</li>)}
            </ul>
          )}
        </section>
      </div>
    );
  }

  if (tab === "Karyawan") {
    const list = emps.filter((e) => (e.name + e.nip).toLowerCase().includes(q.toLowerCase()) && (!dept || e.dept === dept));
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <F l="Cari nama atau NIP"><input className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} /></F>
          <F l="Departemen"><select className={FIELD} value={dept} onChange={(e) => setDept(e.target.value)}><option value="">Semua</option>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select></F>
        </div>
        {!list.length ? <Empty t="Tidak ada karyawan yang cocok." /> : (
          <Wrap>
            <thead><tr>{["NIP", "Nama", "Departemen", "Jabatan", "Status", "Shift", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {list.map((e) => (
                <Fragment key={e.id}>
                  <tr key={e.id}>
                    <td className={TD}>{e.nip}</td><td className={TD}>{e.name}</td><td className={TD}>{e.dept}</td><td className={TD}>{e.pos}</td><td className={TD}>{e.type}{e.active ? "" : " (nonaktif)"}</td>
                    <td className={TD}><select aria-label={`Shift ${e.name}`} className="min-h-11 rounded border border-zinc-600 bg-zinc-950 px-2 text-sm" value={e.shift} onChange={(ev) => s.updEmp(e.id, { shift: ev.target.value as Shift })}>{Object.entries(SHIFTS).map(([k, v]) => <option key={k} value={k}>{k} ({v})</option>)}</select></td>
                    <td className={TD}><button className="btn" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? "" : e.id)}>Detail</button></td>
                  </tr>
                  {open === e.id && <tr key={e.id + "d"}><td colSpan={7} className="bg-zinc-950 px-3 py-3 text-sm"><div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                    <p>NIK: {e.nik}</p><p>HP: {e.phone}</p><p>Email: {e.email}</p><p>Masuk: {e.join}</p><p>Akhir kontrak: {e.end ?? "Tidak ada"}</p><p>Gaji pokok: {rp(e.salary)}</p><p>Status pajak: {e.marital}/0</p><p>Saldo cuti: {saldo(e)} dari {e.quota} hari</p><p>Nilai KPI: {e.kpi}</p></div></td></tr>}
                </Fragment>
              ))}
            </tbody>
          </Wrap>
        )}
      </div>
    );
  }

  if (tab === "Absensi") {
    const days = Array.from({ length: new Date(+month.slice(0, 4), +month.slice(5), 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`).filter((d) => isWork(new Date(d)) && d <= today);
    const rows = active.map((e) => {
      const c = { Hadir: 0, Terlambat: 0, Alpa: 0, Leave: 0, mnt: 0 };
      for (const d of days) { if (d < e.join) continue; const st = statusOf(e, att[d]?.[e.id], d); if (st === "Hadir") c.Hadir++; else if (st === "Terlambat") c.Terlambat++; else if (st === "Alpa") c.Alpa++; else if (st !== "Belum absen") c.Leave++; c.mnt += worked(att[d]?.[e.id]); }
      return { e, ...c };
    });
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          {["Harian", "Rekap bulanan"].map((v) => <button key={v} className={`btn ${view === v ? "border-amber-400 text-amber-300" : ""}`} aria-pressed={view === v} onClick={() => setView(v)}>{v}</button>)}
          {view === "Harian" ? <F l="Tanggal"><input type="date" max={today} className={FIELD} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></F> : <>
            <F l="Bulan"><input type="month" max={today.slice(0, 7)} className={FIELD} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></F>
            <button className="btn" onClick={() => csv(`rekap-absensi-${month}.csv`, [["NIP", "Nama", "Hadir", "Terlambat", "Alpa", "Cuti/Izin/Sakit", "Jam kerja"], ...rows.map((r) => [r.e.nip, r.e.name, r.Hadir, r.Terlambat, r.Alpa, r.Leave, fmtH(r.mnt)])])}>Unduh CSV</button></>}
        </div>
        {view === "Harian" ? (!isWork(new Date(date)) ? <Empty t="Akhir pekan, tidak ada absensi reguler." /> : (
          <Wrap>
            <thead><tr>{["Nama", "Shift", "Masuk", "Pulang", "Keterangan", "Status", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {active.filter((e) => e.join <= date).map((e) => {
                const r = att[date]?.[e.id], st = statusOf(e, r, date), inp = "min-h-11 rounded border border-zinc-600 bg-zinc-950 px-2 text-sm";
                return (
                  <tr key={e.id}>
                    <td className={TD}>{e.name}</td><td className={TD}>{e.shift}</td>
                    <td className={TD}><input aria-label={`Masuk ${e.name}`} type="time" className={inp} value={r?.in ?? ""} onChange={(v) => s.mark(date, e.id, { in: v.target.value || undefined })} /></td>
                    <td className={TD}><input aria-label={`Pulang ${e.name}`} type="time" className={inp} value={r?.out ?? ""} onChange={(v) => s.mark(date, e.id, { out: v.target.value || undefined })} /></td>
                    <td className={TD}><select aria-label={`Keterangan ${e.name}`} className={inp} value={r?.leave ?? ""} onChange={(v) => s.mark(date, e.id, { leave: v.target.value || undefined })}><option value="">Kerja</option><option>Cuti</option><option>Sakit</option><option>Izin</option></select></td>
                    <td className={`${TD} font-medium ${tone(st)}`}>{st}</td>
                    <td className={TD}>{date === today && !r?.in && <button className="btn" onClick={() => s.mark(date, e.id, { in: clock() })}>Masuk sekarang</button>}{date === today && r?.in && !r.out && <button className="btn" onClick={() => s.mark(date, e.id, { out: clock() })}>Pulang sekarang</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </Wrap>
        )) : (
          <Wrap>
            <thead><tr>{["Nama", "Hadir", "Terlambat", "Alpa", "Cuti/Izin/Sakit", "Jam kerja"].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">{rows.map((r) => <tr key={r.e.id}><td className={TD}>{r.e.name}</td><td className={TD}>{r.Hadir}</td><td className={TD}>{r.Terlambat}</td><td className={`${TD} ${r.Alpa ? "text-red-400" : ""}`}>{r.Alpa}</td><td className={TD}>{r.Leave}</td><td className={TD}>{fmtH(r.mnt)}</td></tr>)}</tbody>
          </Wrap>
        )}
        <p className="text-xs text-zinc-400">Terlambat dihitung lewat 10 menit dari jam masuk shift. Hari kerja tanpa catatan dihitung Alpa.</p>
      </div>
    );
  }

  if (tab === "Cuti & Lembur") {
    const list = reqs.filter((r) => filter === "Semua" || r.status === filter);
    const emp = byId[rf.emp];
    return (
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
        <form className="panel space-y-3" onSubmit={(ev) => {
          ev.preventDefault();
          if (rf.to < rf.from) return setErr("Tanggal selesai tidak boleh sebelum tanggal mulai.");
          if (rf.type === "Cuti" && emp && workdays(rf.from, rf.to).length > saldo(emp)) return setErr(`Saldo cuti ${emp.name} hanya ${saldo(emp)} hari.`);
          setErr(""); s.addReq({ ...rf, to: rf.type === "Lembur" ? rf.from : rf.to, hours: rf.type === "Lembur" ? rf.hours : 0 }); setRf({ ...rf, reason: "" });
        }}>
          <h2 className="font-bold">Catat pengajuan</h2>
          <F l="Karyawan"><select required className={FIELD} value={rf.emp} onChange={(e) => setRf({ ...rf, emp: e.target.value })}><option value="">Pilih…</option>{active.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></F>
          <F l="Jenis"><select className={FIELD} value={rf.type} onChange={(e) => setRf({ ...rf, type: e.target.value as Req["type"] })}><option>Cuti</option><option>Sakit</option><option>Izin</option><option>Lembur</option></select></F>
          <F l={rf.type === "Lembur" ? "Tanggal" : "Mulai"}><input required type="date" className={FIELD} value={rf.from} onChange={(e) => setRf({ ...rf, from: e.target.value })} /></F>
          {rf.type === "Lembur" ? <F l="Jam lembur"><input required type="number" min={1} max={4} className={FIELD} value={rf.hours} onChange={(e) => setRf({ ...rf, hours: +e.target.value })} /></F> : <F l="Selesai"><input required type="date" className={FIELD} value={rf.to} onChange={(e) => setRf({ ...rf, to: e.target.value })} /></F>}
          <F l="Alasan"><input required className={FIELD} value={rf.reason} onChange={(e) => setRf({ ...rf, reason: e.target.value })} /></F>
          {emp && rf.type === "Cuti" && <p className="text-xs text-zinc-300">Saldo cuti: {saldo(emp)} hari</p>}
          {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
          <button className="btn w-full border-amber-400 text-amber-300">Ajukan</button>
        </form>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">{["Menunggu", "Disetujui", "Ditolak", "Semua"].map((f) => <button key={f} className={`btn ${filter === f ? "border-amber-400 text-amber-300" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div>
          {!list.length ? <Empty t="Tidak ada pengajuan pada filter ini." /> : (
            <ul className="space-y-2">
              {list.map((r) => (
                <li key={r.id} className="panel space-y-2">
                  <div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{byId[r.emp]?.name}: {r.type}{r.type === "Lembur" ? ` ${r.hours} jam` : ""}</p><p className={`text-sm font-medium ${tone(r.status)}`}>{r.status}</p></div>
                  <p className="text-sm text-zinc-300">{r.from}{r.to !== r.from ? ` s.d. ${r.to}` : ""}. {r.reason}{r.note ? ` Catatan: ${r.note}` : ""}</p>
                  {r.status === "Menunggu" && (
                    <div className="flex flex-wrap gap-2">
                      <input aria-label="Catatan keputusan" placeholder="Catatan (opsional)" className={`${FIELD} sm:w-64`} value={notes[r.id] ?? ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
                      <button className="btn border-emerald-500 text-emerald-400" onClick={() => s.decide(r.id, "Disetujui", notes[r.id] ?? "")}>Setujui</button>
                      <button className="btn border-red-500 text-red-400" onClick={() => s.decide(r.id, "Ditolak", notes[r.id] ?? "")}>Tolak</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  if (tab === "Penggajian") {
    const [y, m] = month.split("-").map(Number), end = dk(new Date(y, m, 0));
    const rows = active.filter((e) => e.join <= end).map((e) => ({ e, p: payroll(e, month, att, reqs), key: `${month}:${e.id}` }));
    const total = rows.reduce((a, r) => a + r.p.net, 0), unpaid = rows.filter((r) => !s.paid[r.key]).map((r) => r.key);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <F l="Periode"><input type="month" className={FIELD} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></F>
          <button className="btn" disabled={!unpaid.length} onClick={() => s.setPaid(unpaid, true)}>Tandai semua dibayar</button>
          <button className="btn" onClick={() => csv(`gaji-${month}.csv`, [["NIP", "Nama", "Pokok", "Tunjangan", "Uang makan", "Lembur", "Potongan alpa", "BPJS", "PPh21", "Bersih", "Status"], ...rows.map(({ e, p, key }) => [e.nip, e.name, p.basic, p.tunj, p.makan, p.lembur, p.potAlpa, p.bpjs, p.pph, p.net, s.paid[key] ? "Dibayar" : "Belum"].map((x) => (typeof x === "number" ? Math.round(x) : x)))])}>Unduh CSV</button>
        </div>
        <p className="text-sm">Total gaji bersih {month}: <b className="text-amber-300">{rp(total)}</b> untuk {rows.length} karyawan.</p>
        {!rows.length ? <Empty t="Belum ada karyawan pada periode ini." /> : (
          <Wrap>
            <thead><tr>{["Nama", "Pokok", "Tunj. 10%", "Makan", "Lembur", "Pot. alpa", "BPJS 4%", "PPh21*", "Bersih", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {rows.map(({ e, p, key }) => (
                <tr key={key}><td className={TD}>{e.name}</td>{[p.basic, p.tunj, p.makan, p.lembur, p.potAlpa, p.bpjs, p.pph].map((v, i) => <td key={i} className={TD}>{rp(v)}</td>)}<td className={`${TD} font-bold`}>{rp(p.net)}</td>
                  <td className={TD}><button className={`btn ${s.paid[key] ? "border-emerald-500 text-emerald-400" : ""}`} aria-pressed={!!s.paid[key]} onClick={() => s.setPaid([key], !s.paid[key])}>{s.paid[key] ? "Dibayar" : "Bayar"}</button></td></tr>
              ))}
            </tbody>
          </Wrap>
        )}
        <p className="text-xs text-zinc-400">*Estimasi sederhana: tunjangan 10% gaji pokok, makan Rp25.000 per hari hadir, lembur 1,5x (gaji/173), potongan alpa gaji/22 per hari, PPh21 5% di atas PTKP. Bukan perhitungan pajak resmi.</p>
      </div>
    );
  }

  const cons = active.filter((e) => e.type !== "Tetap").sort((a, b) => (a.end ?? "").localeCompare(b.end ?? ""));
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="space-y-2"><h2 className="font-bold">Kontrak dan magang</h2>
        {!cons.length ? <Empty t="Tidak ada karyawan kontrak." /> : cons.map((e) => { const d = left(e)!; return (
          <div key={e.id} className="panel flex flex-wrap items-center justify-between gap-2">
            <div><p className="font-medium">{e.name}</p><p className={`text-sm ${d < 0 ? "text-red-400" : d <= 60 ? "text-amber-300" : "text-zinc-300"}`}>{e.type}, berakhir {e.end} ({d < 0 ? `lewat ${-d} hari` : `${d} hari lagi`})</p></div>
            <div className="flex gap-2"><button className="btn" onClick={() => s.updEmp(e.id, { end: dk(addDays(new Date(e.end!), 182)) })}>Perpanjang 6 bulan</button>{e.type === "Kontrak" && <button className="btn" onClick={() => s.updEmp(e.id, { type: "Tetap", end: undefined })}>Angkat tetap</button>}</div>
          </div>); })}
      </section>
      <section className="space-y-2"><h2 className="font-bold">Penilaian kinerja (KPI)</h2>
        <Wrap><thead><tr>{["Nama", "Dept", "Nilai", "Predikat"].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-zinc-800">{active.map((e) => <tr key={e.id}><td className={TD}>{e.name}</td><td className={TD}>{e.dept}</td><td className={TD}><input aria-label={`KPI ${e.name}`} type="number" min={0} max={100} className="min-h-11 w-20 rounded border border-zinc-600 bg-zinc-950 px-2 text-sm" value={e.kpi} onChange={(v) => s.updEmp(e.id, { kpi: Math.max(0, Math.min(100, +v.target.value || 0)) })} /></td><td className={TD}>{e.kpi >= 90 ? "Sangat baik" : e.kpi >= 75 ? "Baik" : e.kpi >= 60 ? "Cukup" : "Perlu pembinaan"}</td></tr>)}</tbody></Wrap>
      </section>
    </div>
  );
}
