"use client";
import { ReactNode, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FIELD } from "@/lib/attendance";
import { daysBetween, dk, payroll, rp, useHr } from "@/lib/hr";
import { LINES, PRODUCTS, useOps } from "@/lib/ops";
import { Empty, F, Stat, TD, TH, Wrap, csv, tone } from "./ui";

export const OPS_TABS: Record<string, string[]> = {
  ppic: ["Order Produksi", "Kebutuhan Material", "Permintaan Beli"],
  gudang: ["Stok", "Transaksi", "Opname", "Permintaan Beli"],
  produksi: ["Input Hasil", "Laporan Output"],
  qc: ["Inspeksi", "Statistik Defect"],
  maintenance: ["Tiket Kerusakan", "Jadwal PM"],
  k3: ["Insiden", "Inspeksi APD"],
  finance: ["Persetujuan Pembelian", "Biaya Produksi", "Ringkasan Gaji"],
};
const TIP = { contentStyle: { background: "#18181b", border: "1px solid #3f3f46" } };
const SEL = "min-h-11 rounded border border-zinc-600 bg-zinc-950 px-2 text-sm";
const Th = ({ h }: { h: string[] }) => <thead><tr>{h.map((x) => <th key={x} className={TH}>{x}</th>)}</tr></thead>;
const Body = ({ children }: { children: ReactNode }) => <tbody className="divide-y divide-zinc-800">{children}</tbody>;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export default function Ops({ role, tab }: { role: string; tab: string }) {
  const o = useOps();
  const hr = useHr();
  const { items, orders, prs } = o;
  const today = dk(new Date());
  const name = (c: string) => items.find((i) => i.code === c)?.name ?? c;
  const unit = (c: string) => items.find((i) => i.code === c)?.unit ?? "";
  const [err, setErr] = useState(""), [q, setQ] = useState(""), [cat, setCat] = useState(""), [month, setMonth] = useState(today.slice(0, 7));
  const [f, setF] = useState({ a: "", b: "", n: 1, m: 0, t: "" }), [map, setMap] = useState<Record<string, string>>({});
  const upd = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: ["n", "m"].includes(k) ? +e.target.value : e.target.value });
  const go = (fn: () => string | null | void) => setErr((fn() as string) || "");
  const Err = () => (err ? <p role="alert" className="text-sm text-red-400">{err}</p> : null);

  const need = (p: string) => PRODUCTS.find((x) => x.name === p)!.bom;
  const matNeeds = () => {
    const m: Record<string, number> = {};
    orders.filter((x) => x.status !== "Selesai").forEach((x) => need(x.product).forEach(([c, per]) => (m[c] = (m[c] ?? 0) + per * (x.qty - x.done))));
    return Object.entries(m).map(([c, n]) => ({ c, n, stock: items.find((i) => i.code === c)!.stock })).map((r) => ({ ...r, short: Math.max(0, r.n - r.stock) }));
  };
  const cost = (x: (typeof orders)[number]) => need(x.product).reduce((a, [c, per]) => a + per * (x.done + x.scrap) * (items.find((i) => i.code === c)?.price ?? 0), 0);

  const PRs = ({ create, approve, receive }: { create?: boolean; approve?: boolean; receive?: boolean }) => (
    <div className="space-y-3">
      {create && (
        <form className="panel flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); o.addPR(f.a, f.n); }}>
          <F l="Barang"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{items.filter((i) => i.cat !== "Barang jadi").map((i) => <option key={i.code} value={i.code}>{i.name}</option>)}</select></F>
          <F l="Jumlah"><input required type="number" min={1} className={FIELD} value={f.n} onChange={upd("n")} /></F>
          <button className="btn border-amber-400 text-amber-300">Ajukan pembelian</button>
        </form>
      )}
      {!prs.length ? <Empty t="Belum ada permintaan pembelian." /> : (
        <Wrap><Th h={["Tanggal", "Barang", "Jumlah", "Estimasi", "Pemohon", "Status", ""]} /><Body>
          {prs.map((p) => (
            <tr key={p.id}><td className={TD}>{p.date}</td><td className={TD}>{name(p.code)}</td><td className={TD}>{p.qty} {unit(p.code)}</td><td className={TD}>{rp(p.qty * (items.find((i) => i.code === p.code)?.price ?? 0))}</td><td className={TD}>{p.by}</td><td className={`${TD} font-medium ${tone(p.status === "Diterima" ? "Disetujui" : p.status === "Diajukan" ? "Menunggu" : p.status)}`}>{p.status}</td>
              <td className={`${TD} flex gap-2`}>
                {approve && p.status === "Diajukan" && <><button className="btn border-emerald-500 text-emerald-400" onClick={() => o.decidePR(p.id, "Disetujui")}>Setujui</button><button className="btn border-red-500 text-red-400" onClick={() => o.decidePR(p.id, "Ditolak")}>Tolak</button></>}
                {receive && p.status === "Disetujui" && <button className="btn" onClick={() => o.receivePR(p.id)}>Terima barang</button>}
              </td></tr>
          ))}
        </Body></Wrap>
      )}
    </div>
  );

  if (tab === "Permintaan Beli") return PRs({ create: true, receive: role === "gudang" });
  if (tab === "Persetujuan Pembelian") return PRs({ approve: true });

  if (tab === "Order Produksi") return (
    <div className="space-y-3">
      <form className="panel grid gap-3 sm:grid-cols-5 sm:items-end" onSubmit={(e) => { e.preventDefault(); o.addOrder(f.a, f.n, f.t, f.b || LINES[0]); }}>
        <F l="Produk"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{PRODUCTS.map((p) => <option key={p.name}>{p.name}</option>)}</select></F>
        <F l="Jumlah"><input required type="number" min={1} className={FIELD} value={f.n} onChange={upd("n")} /></F>
        <F l="Jatuh tempo"><input required type="date" min={today} className={FIELD} value={f.t} onChange={upd("t")} /></F>
        <F l="Line"><select className={FIELD} value={f.b} onChange={upd("b")}>{LINES.map((l) => <option key={l}>{l}</option>)}</select></F>
        <button className="btn border-amber-400 text-amber-300">Buat order</button>
      </form>
      <Wrap><Th h={["No. WO", "Produk", "Target", "Progres", "Jatuh tempo", "Line", "Status"]} /><Body>
        {[...orders].sort((a, b) => a.due.localeCompare(b.due)).map((x) => (
          <tr key={x.id}><td className={TD}>{x.no}</td><td className={TD}>{x.product}</td><td className={TD}>{x.qty}</td><td className={TD}>{x.done} ({pct(x.done, x.qty)}%)</td><td className={`${TD} ${x.status !== "Selesai" && x.due < today ? "text-red-400" : ""}`}>{x.due}</td><td className={TD}>{x.line}</td>
            <td className={TD}>{x.status === "Selesai" ? "Selesai" : <select aria-label={`Status ${x.no}`} className={SEL} value={x.status} onChange={(e) => o.setOrder(x.id, e.target.value as typeof x.status)}><option>Rencana</option><option>Berjalan</option><option>Ditunda</option></select>}</td></tr>
        ))}
      </Body></Wrap>
    </div>
  );

  if (tab === "Kebutuhan Material") {
    const rows = matNeeds();
    return !rows.length ? <Empty t="Tidak ada order aktif." /> : (
      <div className="space-y-2">
        <Wrap><Th h={["Material", "Kebutuhan sisa order", "Stok", "Kekurangan", ""]} /><Body>
          {rows.map((r) => <tr key={r.c}><td className={TD}>{name(r.c)}</td><td className={TD}>{+r.n.toFixed(1)} {unit(r.c)}</td><td className={TD}>{r.stock}</td><td className={`${TD} ${r.short ? "font-medium text-red-400" : "text-emerald-400"}`}>{r.short ? `${+r.short.toFixed(1)} ${unit(r.c)}` : "Cukup"}</td><td className={TD}>{r.short > 0 && <button className="btn" disabled={prs.some((p) => p.code === r.c && p.status === "Diajukan")} onClick={() => o.addPR(r.c, Math.ceil(r.short))}>{prs.some((p) => p.code === r.c && p.status === "Diajukan") ? "Sudah diajukan" : "Ajukan PR"}</button>}</td></tr>)}
        </Body></Wrap>
        <p className="text-xs text-zinc-400">Dihitung dari BOM per produk dikali sisa target order yang belum selesai.</p>
      </div>
    );
  }

  if (tab === "Stok") {
    const list = items.filter((i) => (i.name + i.code).toLowerCase().includes(q.toLowerCase()) && (!cat || i.cat === cat));
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-4"><Stat l="Jenis barang" v={items.length} /><Stat l="Stok menipis" v={items.filter((i) => i.stock <= i.min).length} /><Stat l="Nilai bahan & sparepart" v={rp(items.reduce((a, i) => a + i.stock * i.price, 0))} /><Stat l="Barang jadi" v={items.filter((i) => i.cat === "Barang jadi").reduce((a, i) => a + i.stock, 0)} s="pcs" /></div>
        <div className="flex flex-wrap items-end gap-2"><F l="Cari"><input className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} /></F><F l="Kategori"><select className={FIELD} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Semua</option><option>Bahan baku</option><option>Barang jadi</option><option>Sparepart</option></select></F>
          <button className="btn" onClick={() => csv("stok.csv", [["Kode", "Nama", "Kategori", "Stok", "Satuan", "Minimum"], ...list.map((i) => [i.code, i.name, i.cat, i.stock, i.unit, i.min])])}>Unduh CSV</button></div>
        {!list.length ? <Empty t="Barang tidak ditemukan." /> : <Wrap><Th h={["Kode", "Nama", "Kategori", "Stok", "Minimum", "Status"]} /><Body>{list.map((i) => <tr key={i.code}><td className={TD}>{i.code}</td><td className={TD}>{i.name}</td><td className={TD}>{i.cat}</td><td className={TD}>{i.stock} {i.unit}</td><td className={TD}>{i.min}</td><td className={`${TD} font-medium ${i.stock <= i.min ? "text-red-400" : "text-emerald-400"}`}>{i.stock <= i.min ? "Menipis" : "Aman"}</td></tr>)}</Body></Wrap>}
      </div>
    );
  }

  if (tab === "Transaksi") return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); go(() => o.move(f.a, (f.b || "Masuk") as "Masuk", f.n, f.t || "-")); }}>
        <h2 className="font-bold">Catat transaksi</h2>
        <F l="Barang"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{items.map((i) => <option key={i.code} value={i.code}>{i.name}</option>)}</select></F>
        <F l="Jenis"><select className={FIELD} value={f.b || "Masuk"} onChange={upd("b")}><option>Masuk</option><option>Keluar</option></select></F>
        <F l="Jumlah"><input required type="number" min={1} className={FIELD} value={f.n} onChange={upd("n")} /></F>
        <F l="Referensi (SJ/PO/WO)"><input className={FIELD} value={f.t} onChange={upd("t")} /></F>
        <Err /><button className="btn w-full border-amber-400 text-amber-300">Simpan</button>
      </form>
      {!o.moves.length ? <Empty t="Belum ada transaksi tercatat." /> : <Wrap><Th h={["Tanggal", "Barang", "Jenis", "Jumlah", "Ref", "Oleh"]} /><Body>{o.moves.slice(0, 30).map((m) => <tr key={m.id}><td className={TD}>{m.date}</td><td className={TD}>{name(m.code)}</td><td className={TD}>{m.type}</td><td className={TD}>{m.qty}</td><td className={TD}>{m.ref}</td><td className={TD}>{m.by}</td></tr>)}</Body></Wrap>}
    </div>
  );

  if (tab === "Opname") return (
    <Wrap><Th h={["Barang", "Stok sistem", "Hasil hitung fisik", ""]} /><Body>
      {items.map((i) => { const v = map[i.code] ?? ""; return <tr key={i.code}><td className={TD}>{i.name}</td><td className={TD}>{i.stock} {i.unit}</td><td className={TD}><input aria-label={`Hitung ${i.name}`} type="number" min={0} className="min-h-11 w-28 rounded border border-zinc-600 bg-zinc-950 px-2 text-sm" value={v} onChange={(e) => setMap({ ...map, [i.code]: e.target.value })} /></td><td className={TD}><button className="btn" disabled={v === "" || +v === i.stock} onClick={() => { o.opname(i.code, +v); setMap({ ...map, [i.code]: "" }); }}>Sesuaikan{v !== "" && +v !== i.stock ? ` (${+v - i.stock > 0 ? "+" : ""}${+v - i.stock})` : ""}</button></td></tr>; })}
    </Body></Wrap>
  );

  if (tab === "Input Hasil") {
    const live = orders.filter((x) => x.status === "Berjalan" || x.status === "Rencana");
    return !live.length ? <Empty t="Tidak ada order untuk dikerjakan." /> : (
      <div className="grid gap-3 md:grid-cols-2">
        {live.map((x) => (
          <section key={x.id} className="panel space-y-2">
            <div className="flex justify-between gap-2"><p className="font-medium">{x.no}: {x.product}</p><p className="text-sm text-zinc-300">{x.line}</p></div>
            <div className="h-2 rounded bg-zinc-800"><div className="h-2 rounded bg-amber-400" style={{ width: `${Math.min(100, pct(x.done, x.qty))}%` }} /></div>
            <p className="text-sm text-zinc-300">{x.done} dari {x.qty} unit, scrap {x.scrap}, tempo {x.due}</p>
            {x.status === "Rencana" ? <button className="btn" onClick={() => o.setOrder(x.id, "Berjalan")}>Mulai produksi</button> : (
              <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); go(() => o.produce(x.id, +(map[x.id + "q"] || 0), +(map[x.id + "s"] || 0))); setMap({ ...map, [x.id + "q"]: "", [x.id + "s"]: "" }); }}>
                <label className="text-sm">Hasil baik<input type="number" min={1} required className={`${FIELD} w-24`} value={map[x.id + "q"] ?? ""} onChange={(e) => setMap({ ...map, [x.id + "q"]: e.target.value })} /></label>
                <label className="text-sm">Scrap<input type="number" min={0} className={`${FIELD} w-20`} value={map[x.id + "s"] ?? ""} onChange={(e) => setMap({ ...map, [x.id + "s"]: e.target.value })} /></label>
                <button className="btn border-amber-400 text-amber-300">Catat</button>
              </form>
            )}
          </section>
        ))}
        <div className="md:col-span-2"><Err /><p className="text-xs text-zinc-400">Mencatat hasil otomatis memotong material sesuai BOM dan menambah stok barang jadi.</p></div>
      </div>
    );
  }
  if (tab === "Laporan Output") return (
    <div className="space-y-3">
      <div className="panel h-56"><ResponsiveContainer><BarChart data={orders.map((x) => ({ n: x.no.slice(-3), Target: x.qty, Hasil: x.done }))}><CartesianGrid stroke="#3f3f46" /><XAxis dataKey="n" stroke="#a1a1aa" fontSize={12} /><YAxis stroke="#a1a1aa" fontSize={12} /><Tooltip {...TIP} /><Bar dataKey="Target" fill="#52525b" /><Bar dataKey="Hasil" fill="#fbbf24" /></BarChart></ResponsiveContainer></div>
      <Wrap><Th h={["WO", "Produk", "Target", "Hasil", "Scrap", "Yield", "Status"]} /><Body>{orders.map((x) => <tr key={x.id}><td className={TD}>{x.no}</td><td className={TD}>{x.product}</td><td className={TD}>{x.qty}</td><td className={TD}>{x.done}</td><td className={TD}>{x.scrap}</td><td className={TD}>{pct(x.done, x.done + x.scrap)}%</td><td className={TD}>{x.status}</td></tr>)}</Body></Wrap>
    </div>
  );

  if (tab === "Inspeksi") return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.m > f.n) return setErr("Jumlah cacat melebihi sampel."); setErr(""); o.addInsp({ order: f.a, sample: f.n, defect: f.m, note: f.t }); }}>
        <h2 className="font-bold">Catat inspeksi</h2>
        <F l="Order"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{orders.filter((x) => x.status !== "Rencana").map((x) => <option key={x.id} value={x.no}>{x.no} {x.product}</option>)}</select></F>
        <F l="Jumlah sampel"><input required type="number" min={1} className={FIELD} value={f.n} onChange={upd("n")} /></F>
        <F l="Jumlah cacat"><input required type="number" min={0} className={FIELD} value={f.m} onChange={upd("m")} /></F>
        <F l="Catatan temuan"><input className={FIELD} value={f.t} onChange={upd("t")} /></F>
        <Err /><p className="text-xs text-zinc-400">Lulus jika cacat 2% atau kurang.</p><button className="btn w-full border-amber-400 text-amber-300">Simpan</button>
      </form>
      {!o.insp.length ? <Empty t="Belum ada inspeksi." /> : <Wrap><Th h={["Tanggal", "Order", "Sampel", "Cacat", "Hasil", "Catatan"]} /><Body>{o.insp.map((i) => { const ok = pct(i.defect, i.sample) <= 2; return <tr key={i.id}><td className={TD}>{i.date}</td><td className={TD}>{i.order}</td><td className={TD}>{i.sample}</td><td className={TD}>{i.defect} ({(i.defect / i.sample * 100).toFixed(1)}%)</td><td className={`${TD} font-medium ${ok ? "text-emerald-400" : "text-red-400"}`}>{ok ? "Lulus" : "Gagal"}</td><td className={TD}>{i.note || "-"}</td></tr>; })}</Body></Wrap>}
    </div>
  );
  if (tab === "Statistik Defect") {
    const data = [...new Set(o.insp.map((i) => i.order))].map((n) => { const r = o.insp.filter((i) => i.order === n); return { n: n.slice(-3), rate: +(r.reduce((a, i) => a + i.defect, 0) / r.reduce((a, i) => a + i.sample, 0) * 100).toFixed(1) }; });
    return !data.length ? <Empty t="Belum ada data inspeksi." /> : <div className="panel h-72"><h2 className="mb-2 font-bold">Tingkat cacat per order (%)</h2><ResponsiveContainer><BarChart data={data}><CartesianGrid stroke="#3f3f46" /><XAxis dataKey="n" stroke="#a1a1aa" fontSize={12} /><YAxis stroke="#a1a1aa" fontSize={12} /><Tooltip {...TIP} /><Bar dataKey="rate" name="Cacat %" fill="#fbbf24" /></BarChart></ResponsiveContainer></div>;
  }

  if (tab === "Tiket Kerusakan") return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); o.addTicket({ machine: f.a, issue: f.t, prio: (f.b || "Sedang") as "Sedang" }); setF({ ...f, t: "" }); }}>
        <h2 className="font-bold">Lapor kerusakan</h2>
        <F l="Mesin"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{o.machines.map((m) => <option key={m.name}>{m.name}</option>)}</select></F>
        <F l="Masalah"><input required className={FIELD} value={f.t} onChange={upd("t")} /></F>
        <F l="Prioritas"><select className={FIELD} value={f.b || "Sedang"} onChange={upd("b")}><option>Rendah</option><option>Sedang</option><option>Tinggi</option></select></F>
        <button className="btn w-full border-amber-400 text-amber-300">Buat tiket</button>
      </form>
      <ul className="space-y-2">{o.tickets.map((t) => (
        <li key={t.id} className="panel space-y-2"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{t.machine}: {t.issue}</p><p className={`text-sm font-medium ${t.prio === "Tinggi" ? "text-red-400" : "text-zinc-300"}`}>{t.prio} / {t.status}</p></div><p className="text-xs text-zinc-400">{t.date}{t.note ? `. ${t.note}` : ""}</p>
          {t.status !== "Selesai" && <div className="flex flex-wrap gap-2">{t.status === "Baru" && <button className="btn" onClick={() => o.setTicket(t.id, "Dikerjakan")}>Kerjakan</button>}<input aria-label="Catatan perbaikan" placeholder="Catatan perbaikan" className={`${FIELD} sm:w-56`} value={map[t.id] ?? ""} onChange={(e) => setMap({ ...map, [t.id]: e.target.value })} /><button className="btn border-emerald-500 text-emerald-400" onClick={() => o.setTicket(t.id, "Selesai", map[t.id])}>Selesai</button></div>}</li>
      ))}</ul>
    </div>
  );
  if (tab === "Jadwal PM") return (
    <Wrap><Th h={["Mesin", "PM berikutnya", "Interval", "Status", ""]} /><Body>{[...o.machines].sort((a, b) => a.next.localeCompare(b.next)).map((m) => { const d = daysBetween(today, m.next); return <tr key={m.name}><td className={TD}>{m.name}</td><td className={TD}>{m.next}</td><td className={TD}>{m.every} hari</td><td className={`${TD} font-medium ${d < 0 ? "text-red-400" : d <= 7 ? "text-amber-300" : "text-emerald-400"}`}>{d < 0 ? `Terlambat ${-d} hari` : `${d} hari lagi`}</td><td className={TD}><button className="btn" onClick={() => o.pmDone(m.name)}>PM selesai</button></td></tr>; })}</Body></Wrap>
  );

  if (tab === "Insiden") {
    const last = o.incidents[0]?.date;
    return (
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
        <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); o.addIncident({ area: f.a, type: f.b || "Nyaris celaka", desc: f.t }); setF({ ...f, t: "" }); }}>
          <h2 className="font-bold">Laporkan insiden</h2>
          <p className="text-sm text-zinc-300">Hari tanpa insiden: <b className="text-amber-300">{last ? daysBetween(last, today) : "-"}</b></p>
          <F l="Area"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{["Produksi", "Gudang", "Maintenance", "Kantor"].map((a) => <option key={a}>{a}</option>)}</select></F>
          <F l="Jenis"><select className={FIELD} value={f.b || "Nyaris celaka"} onChange={upd("b")}><option>Nyaris celaka</option><option>Cedera ringan</option><option>Kebakaran kecil</option><option>Kerusakan alat</option></select></F>
          <F l="Kronologi"><input required className={FIELD} value={f.t} onChange={upd("t")} /></F>
          <button className="btn w-full border-amber-400 text-amber-300">Kirim laporan</button>
        </form>
        <ul className="space-y-2">{o.incidents.map((i) => <li key={i.id} className="panel space-y-2"><div className="flex flex-wrap justify-between gap-2"><p className="font-medium">{i.type} di {i.area}</p><p className={`text-sm font-medium ${i.status === "Terbuka" ? "text-amber-300" : "text-emerald-400"}`}>{i.status}</p></div><p className="text-sm text-zinc-300">{i.date}. {i.desc}{i.action ? ` Tindakan: ${i.action}` : ""}</p>
          {i.status === "Terbuka" && <div className="flex flex-wrap gap-2"><input aria-label="Tindakan korektif" placeholder="Tindakan korektif" className={`${FIELD} sm:w-64`} value={map[i.id] ?? ""} onChange={(e) => setMap({ ...map, [i.id]: e.target.value })} /><button className="btn" disabled={!map[i.id]} onClick={() => o.closeIncident(i.id, map[i.id])}>Tutup kasus</button></div>}</li>)}</ul>
      </div>
    );
  }
  if (tab === "Inspeksi APD") return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); if (f.m > f.n) return setErr("Jumlah lolos melebihi jumlah diperiksa."); setErr(""); o.addApd({ area: f.a, passed: f.m, total: f.n, note: f.t }); }}>
        <h2 className="font-bold">Catat inspeksi APD</h2>
        <F l="Area"><select required className={FIELD} value={f.a} onChange={upd("a")}><option value="">Pilih…</option>{["Produksi", "Gudang", "Maintenance"].map((a) => <option key={a}>{a}</option>)}</select></F>
        <F l="Pekerja diperiksa"><input required type="number" min={1} className={FIELD} value={f.n} onChange={upd("n")} /></F>
        <F l="Lengkap APD"><input required type="number" min={0} className={FIELD} value={f.m} onChange={upd("m")} /></F>
        <F l="Catatan"><input className={FIELD} value={f.t} onChange={upd("t")} /></F><Err />
        <button className="btn w-full border-amber-400 text-amber-300">Simpan</button>
      </form>
      <Wrap><Th h={["Tanggal", "Area", "Kepatuhan", "Catatan"]} /><Body>{o.apd.map((a) => <tr key={a.id}><td className={TD}>{a.date}</td><td className={TD}>{a.area}</td><td className={`${TD} font-medium ${pct(a.passed, a.total) >= 90 ? "text-emerald-400" : "text-red-400"}`}>{a.passed}/{a.total} ({pct(a.passed, a.total)}%)</td><td className={TD}>{a.note || "-"}</td></tr>)}</Body></Wrap>
    </div>
  );

  if (tab === "Biaya Produksi") return (
    <Wrap><Th h={["WO", "Produk", "Hasil", "Biaya material", "Per unit"]} /><Body>{orders.filter((x) => x.done).map((x) => <tr key={x.id}><td className={TD}>{x.no}</td><td className={TD}>{x.product}</td><td className={TD}>{x.done}</td><td className={TD}>{rp(cost(x))}</td><td className={TD}>{rp(cost(x) / x.done)}</td></tr>)}</Body></Wrap>
  );
  // Ringkasan Gaji (finance)
  const act = hr.emps.filter((e) => e.active), rows = act.map((e) => ({ e, p: payroll(e, month, hr.att, hr.reqs) })), paid = rows.filter((r) => hr.paid[`${month}:${r.e.id}`]);
  const byDept = [...new Set(act.map((e) => e.dept))].map((d) => ({ d, n: rows.filter((r) => r.e.dept === d).reduce((a, r) => a + r.p.net, 0) }));
  return (
    <div className="space-y-3">
      <F l="Periode"><input type="month" className={FIELD} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></F>
      <div className="grid gap-3 sm:grid-cols-3"><Stat l="Total gaji bersih" v={rp(rows.reduce((a, r) => a + r.p.net, 0))} /><Stat l="Sudah dibayar" v={`${paid.length}/${rows.length}`} s="karyawan" /><Stat l="Total lembur" v={rp(rows.reduce((a, r) => a + r.p.lembur, 0))} /></div>
      <Wrap><Th h={["Departemen", "Gaji bersih"]} /><Body>{byDept.map((x) => <tr key={x.d}><td className={TD}>{x.d}</td><td className={TD}>{rp(x.n)}</td></tr>)}</Body></Wrap>
    </div>
  );
}
