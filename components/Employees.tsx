"use client";
import { useState } from "react";
import { FIELD, useHr } from "@/lib/attendance";

const EMPTY = { id: "", name: "", role: "", start: "08:00" };

export default function Employees() {
  const { employees, save, remove } = useHr();
  const [form, setForm] = useState(EMPTY);
  const [confirm, setConfirm] = useState("");
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
      <form className="panel space-y-3" onSubmit={(ev) => {
        ev.preventDefault();
        if (!form.name.trim() || !form.role.trim()) return;
        save({ ...form, name: form.name.trim(), role: form.role.trim(), id: form.id || crypto.randomUUID() });
        setForm(EMPTY);
      }}>
        <h2 className="font-bold">{form.id ? "Ubah karyawan" : "Tambah karyawan"}</h2>
        <label className="block text-sm">Nama<input required className={FIELD} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label className="block text-sm">Jabatan atau divisi<input required className={FIELD} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></label>
        <label className="block text-sm">Jam masuk<input required type="time" className={FIELD} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
        <button className="btn w-full border-amber-400 text-amber-300">{form.id ? "Simpan perubahan" : "Tambah karyawan"}</button>
        {form.id && <button type="button" className="btn w-full" onClick={() => setForm(EMPTY)}>Batal ubah</button>}
      </form>
      <ul className="panel divide-y divide-zinc-800">
        {!employees.length && (
          <li className="space-y-2 py-2 text-sm">
            <p>Belum ada karyawan.</p>
            <button className="btn" onClick={() => ["A", "B", "C"].forEach((x, i) => save({ id: crypto.randomUUID(), name: `Contoh Karyawan ${x}`, role: "Data contoh", start: ["07:00", "08:00", "15:00"][i] }))}>Isi 3 data contoh</button>
          </li>
        )}
        {employees.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div><p className="font-medium">{e.name}</p><p className="text-xs text-zinc-300">{e.role}, masuk {e.start}</p></div>
            <div className="flex gap-2">
              <button className="btn" onClick={() => setForm(e)}>Ubah</button>
              <button className="btn border-red-500 text-red-400" onBlur={() => setConfirm("")} onClick={() => (confirm === e.id ? remove(e.id) : setConfirm(e.id))}>{confirm === e.id ? "Yakin hapus?" : "Hapus"}</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
