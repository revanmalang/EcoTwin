"use client";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEPTS, useHr } from "@/lib/hr";
import { xlsx } from "@/lib/xlsx";
import { Empty, F, FIELD, TD, TH, Wrap } from "./ui";

type Doc = { id: string; emp: string; kind: string; file: string; data: string; date: string };
const useDocs = create<{ docs: Doc[] }>()(persist((): { docs: Doc[] } => ({ docs: [] }), { name: "mk-docs-v1", skipHydration: true }));
const HEAD = ["Nama", "NIK", "Departemen", "Jabatan", "Tanggal masuk (YYYY-MM-DD)", "Gaji pokok", "Nomor HP", "Email"];

export default function Berkas({ impor }: { impor?: boolean }) {
  const { emps, addEmp } = useHr();
  const { docs } = useDocs();
  const [ready, setReady] = useState(false), [emp, setEmp] = useState(""), [kind, setKind] = useState("KTP"), [msg, setMsg] = useState("");
  useEffect(() => { Promise.resolve(useDocs.persist.rehydrate()).then(() => setReady(true)); }, []);
  const save = (next: Doc[]) => {
    const old = useDocs.getState().docs;
    try { useDocs.setState({ docs: next }); return true; } catch { try { useDocs.setState({ docs: old }); } catch {} return false; }
  };
  const upload = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (!emp) return setMsg("Pilih karyawan dulu.");
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return setMsg("Gunakan file PDF, JPG, atau PNG.");
    if (file.size > 500_000) return setMsg("Ukuran file maksimal 500 KB.");
    const r = new FileReader();
    r.onerror = () => setMsg("File gagal dibaca. Coba pilih lagi.");
    r.onload = () => setMsg(save([{ id: crypto.randomUUID(), emp, kind, file: file.name, data: String(r.result), date: new Date().toLocaleDateString("id-ID") }, ...useDocs.getState().docs]) ? `${file.name} tersimpan.` : "Penyimpanan browser penuh. Hapus berkas lama.");
    r.readAsDataURL(file);
  };
  const importCsv = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    const lines = (await file.text()).replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim()).slice(1);
    input.value = "";
    let ok = 0;
    const bad: number[] = [];
    lines.forEach((l, i) => {
      const [name, nik, dept, pos, join, salary, phone, email = ""] = l.split(l.includes(";") ? ";" : ",").map((x) => x.trim().replace(/^"|"$/g, ""));
      if (!name || !/^\d{16}$/.test(nik) || !DEPTS.includes(dept) || !/^\d{4}-\d{2}-\d{2}$/.test(join) || !(+salary >= 3000000) || useHr.getState().emps.some((e) => e.nik === nik)) return bad.push(i + 2);
      addEmp({ name, nik, dept, pos, join, salary: +salary, phone, email, type: "Tetap", shift: "Non-shift", marital: "TK" });
      ok++;
    });
    setMsg(`${ok} karyawan ditambahkan.${bad.length ? ` Baris yang perlu diperbaiki: ${bad.join(", ")}.` : ""}`);
  };
  if (!ready) return <p>Memuat berkas…</p>;
  return (
    <div className="space-y-4">
      <div className="panel grid gap-3 sm:grid-cols-3">
        <F l="1. Karyawan"><select className={FIELD} value={emp} onChange={(e) => setEmp(e.target.value)}><option value="">Pilih…</option>{emps.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</select></F>
        <F l="2. Jenis berkas"><select className={FIELD} value={kind} onChange={(e) => setKind(e.target.value)}>{["KTP", "Ijazah", "CV", "Kontrak", "Surat dokter", "Foto"].map((k) => <option key={k}>{k}</option>)}</select></F>
        <F l="3. File (PDF/JPG/PNG, maks. 500 KB)"><input type="file" accept=".pdf,.jpg,.jpeg,.png" className={`${FIELD} py-2`} onChange={(e) => upload(e.target)} /></F>
      </div>
      {impor && (
        <div className="panel space-y-2">
          <h2 className="font-bold">Tambah banyak karyawan sekaligus</h2>
          <p className="text-sm">Unduh contoh, isi di Excel, simpan sebagai CSV, lalu upload di sini.</p>
          <div className="flex flex-wrap items-end gap-3">
            <button type="button" className="btn" onClick={() => xlsx("contoh-karyawan.xlsx", [{ name: "Karyawan", rows: [HEAD] }])}>Unduh contoh Excel</button>
            <F l="Upload file CSV"><input type="file" accept=".csv" className={`${FIELD} py-2`} onChange={(e) => importCsv(e.target)} /></F>
          </div>
        </div>
      )}
      {msg && <p role="status" className="font-bold">{msg}</p>}
      {!docs.length ? <Empty t="Belum ada berkas. Mulai dengan memilih karyawan di atas." /> : (
        <Wrap>
          <thead><tr>{["Tanggal", "Karyawan", "Jenis", "File", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-neutral-200">
            {docs.map((d) => (
              <tr key={d.id}><td className={TD}>{d.date}</td><td className={TD}>{emps.find((e) => e.id === d.emp)?.name ?? "Tidak ditemukan"}</td><td className={TD}>{d.kind}</td><td className={TD}>{d.file}</td>
                <td className={`${TD} flex gap-2`}><a className="btn" href={d.data} download={d.file}>Unduh</a><button className="btn" onClick={() => save(docs.filter((x) => x.id !== d.id))}>Hapus</button></td></tr>
            ))}
          </tbody>
        </Wrap>
      )}
    </div>
  );
}
