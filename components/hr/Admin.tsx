"use client";
import { useEffect, useState } from "react";
import { FIELD } from "@/lib/attendance";
import { DEPTS, Emp, ROLES, Role, SHIFTS, Shift, User, useHr } from "@/lib/hr";
import { Empty, F, TD, TH, Wrap } from "./ui";

const BLANK = { name: "", nik: "", dept: DEPTS[0], pos: "", type: "Tetap" as Emp["type"], join: "", end: "", salary: "", shift: "Non-shift" as Shift, phone: "", email: "", marital: "TK" as Emp["marital"] };

function EmpForm({ edit, done }: { edit: Emp | null; done: () => void }) {
  const { addEmp, updEmp } = useHr();
  const [f, setF] = useState(BLANK), [err, setErr] = useState(""), [ok, setOk] = useState("");
  useEffect(() => { setOk(""); setErr(""); setF(edit ? { ...edit, end: edit.end ?? "", salary: String(edit.salary) } : BLANK); }, [edit]);
  const set = (k: keyof typeof BLANK) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault(); setOk("");
    if (!/^\d{16}$/.test(f.nik)) return setErr("NIK harus 16 digit angka.");
    if (!/^08\d{8,11}$/.test(f.phone)) return setErr("Nomor HP harus diawali 08 dan 10 sampai 13 digit.");
    if (+f.salary < 3000000) return setErr("Gaji pokok minimal Rp3.000.000.");
    if (f.type !== "Tetap" && (!f.end || f.end <= f.join)) return setErr("Tanggal akhir kontrak harus setelah tanggal masuk.");
    const v = { ...f, name: f.name.trim(), pos: f.pos.trim(), salary: +f.salary, end: f.type === "Tetap" ? undefined : f.end };
    setErr("");
    if (edit) { updEmp(edit.id, v); setOk(`Data ${v.name} diperbarui.`); done(); }
    else { const e = addEmp(v); setOk(`${e.name} terdaftar dengan NIP ${e.nip}.`); setF(BLANK); }
  };
  return (
    <form className="panel grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
      <h2 className="font-bold sm:col-span-2 lg:col-span-3">{edit ? `Ubah karyawan ${edit.nip}` : "Registrasi karyawan baru"}</h2>
      <F l="Nama lengkap"><input required className={FIELD} value={f.name} onChange={set("name")} /></F>
      <F l="NIK (16 digit)"><input required inputMode="numeric" maxLength={16} className={FIELD} value={f.nik} onChange={set("nik")} /></F>
      <F l="Nomor HP"><input required inputMode="tel" className={FIELD} value={f.phone} onChange={set("phone")} /></F>
      <F l="Email"><input required type="email" className={FIELD} value={f.email} onChange={set("email")} /></F>
      <F l="Departemen"><select className={FIELD} value={f.dept} onChange={set("dept")}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select></F>
      <F l="Jabatan"><input required className={FIELD} value={f.pos} onChange={set("pos")} /></F>
      <F l="Status kerja"><select className={FIELD} value={f.type} onChange={set("type")}><option>Tetap</option><option>Kontrak</option><option>Magang</option></select></F>
      <F l="Tanggal masuk"><input required type="date" className={FIELD} value={f.join} onChange={set("join")} /></F>
      {f.type !== "Tetap" && <F l="Akhir kontrak"><input required type="date" className={FIELD} value={f.end} onChange={set("end")} /></F>}
      <F l="Shift"><select className={FIELD} value={f.shift} onChange={set("shift")}>{Object.keys(SHIFTS).map((s) => <option key={s}>{s}</option>)}</select></F>
      <F l="Gaji pokok (Rp)"><input required type="number" step={50000} className={FIELD} value={f.salary} onChange={set("salary")} /></F>
      <F l="Status pajak"><select className={FIELD} value={f.marital} onChange={set("marital")}><option value="TK">TK/0 (lajang)</option><option value="K">K/0 (menikah)</option></select></F>
      <div className="space-y-2 sm:col-span-2 lg:col-span-3">
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        {ok && <p role="status" className="text-sm text-emerald-400">{ok}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn border-amber-400 text-amber-300">{edit ? "Simpan perubahan" : "Daftarkan karyawan"}</button>
          {edit && <button type="button" className="btn" onClick={done}>Batal</button>}
        </div>
      </div>
    </form>
  );
}

export default function Admin({ tab, go }: { tab: string; go: (t: string) => void }) {
  const { emps, users, logs, session, updEmp, addUser, updUser, reseed } = useHr();
  const [edit, setEdit] = useState<Emp | null>(null), [q, setQ] = useState(""), [sure, setSure] = useState(""), [msg, setMsg] = useState("");
  const [nu, setNu] = useState({ name: "", username: "", password: "", role: "hrd" as Role });
  if (tab === "Registrasi karyawan") return <EmpForm edit={edit} done={() => { setEdit(null); go("Data karyawan"); }} />;
  if (tab === "Data karyawan") {
    const list = emps.filter((e) => (e.name + e.nip + e.dept).toLowerCase().includes(q.toLowerCase()));
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">Cari nama, NIP, atau departemen<input className={FIELD} value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <p className="pb-3 text-sm text-zinc-300">{list.length} dari {emps.length} karyawan</p>
        </div>
        {!list.length ? <Empty t="Tidak ada karyawan yang cocok." /> : (
          <Wrap>
            <thead><tr>{["NIP", "Nama", "Departemen", "Jabatan", "Status", "Aktif", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {list.map((e) => (
                <tr key={e.id} className={e.active ? "" : "opacity-60"}>
                  <td className={TD}>{e.nip}</td><td className={TD}>{e.name}</td><td className={TD}>{e.dept}</td><td className={TD}>{e.pos}</td><td className={TD}>{e.type}</td><td className={TD}>{e.active ? "Ya" : "Nonaktif"}</td>
                  <td className={`${TD} flex gap-2`}>
                    <button className="btn" onClick={() => { setEdit(e); go("Registrasi karyawan"); }}>Ubah</button>
                    <button className="btn" onBlur={() => setSure("")} onClick={() => (e.active && sure !== e.id ? setSure(e.id) : (updEmp(e.id, { active: !e.active }), setSure("")))}>{!e.active ? "Aktifkan" : sure === e.id ? "Yakin?" : "Nonaktifkan"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Wrap>
        )}
      </div>
    );
  }
  if (tab === "Akun pengguna") {
    return (
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_2fr]">
        <form className="panel space-y-3" onSubmit={(ev) => {
          ev.preventDefault();
          if (nu.password.length < 6) return setMsg("Kata sandi minimal 6 karakter.");
          const r = addUser({ ...nu, username: nu.username.trim().toLowerCase(), active: true });
          setMsg(r ?? "Akun dibuat."); if (!r) setNu({ ...nu, name: "", username: "", password: "" });
        }}>
          <h2 className="font-bold">Buat akun staf</h2>
          <F l="Peran"><select className={FIELD} value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value as Role })}>{(Object.keys(ROLES) as Role[]).filter((r) => r !== "admin").map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}</select></F>
          <F l="Nama"><input required className={FIELD} value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></F>
          <F l="Username"><input required pattern="[a-zA-Z0-9._-]+" className={FIELD} value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} /></F>
          <F l="Kata sandi awal"><input required type="text" className={FIELD} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} /></F>
          {msg && <p role="status" className="text-sm text-amber-300">{msg}</p>}
          <button className="btn w-full border-amber-400 text-amber-300">Buat akun</button>
        </form>
        <Wrap>
          <thead><tr>{["Nama", "Username", "Peran", "Status", ""].map((h) => <th key={h} className={TH}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-zinc-800">
            {users.map((u: User) => (
              <tr key={u.username}>
                <td className={TD}>{u.name}</td><td className={TD}>{u.username}</td><td className={TD}>{ROLES[u.role]}</td><td className={TD}>{u.active ? "Aktif" : "Nonaktif"}</td>
                <td className={`${TD} flex gap-2`}>
                  <button className="btn" onClick={() => { updUser(u.username, { password: u.username + "123" }); setMsg(`Kata sandi ${u.username} direset ke ${u.username}123.`); }}>Reset sandi</button>
                  <button className="btn" disabled={u.username === session} onClick={() => updUser(u.username, { active: !u.active })}>{u.active ? "Nonaktifkan" : "Aktifkan"}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </Wrap>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <button className="btn" onBlur={() => setSure("")} onClick={() => (sure === "reset" ? (reseed(), setSure("")) : setSure("reset"))}>{sure === "reset" ? "Yakin? Semua data kembali ke demo" : "Reset ke data demo"}</button>
      {!logs.length ? <Empty t="Belum ada aktivitas tercatat." /> : (
        <ul className="panel divide-y divide-zinc-800 text-sm">{logs.map((l, i) => <li key={i} className="flex flex-wrap gap-x-3 py-2"><span className="text-zinc-400">{l.t}</span><span className="font-medium">{l.who}</span><span>{l.msg}</span></li>)}</ul>
      )}
    </div>
  );
}
