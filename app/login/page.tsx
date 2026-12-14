"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ROLES, Role, useHr } from "@/lib/hr";

const FIELD = "mt-1 block min-h-12 w-full rounded border border-neutral-500 bg-white px-3 text-base";

export default function Login() {
  const router = useRouter();
  const dlg = useRef<HTMLDialogElement>(null);
  const [u, setU] = useState(""), [p, setP] = useState(""), [show, setShow] = useState(false), [err, setErr] = useState(""), [ready, setReady] = useState(false);
  const { session, users, login } = useHr();
  useEffect(() => { Promise.resolve(useHr.persist.rehydrate()).then(() => setReady(true)); }, []);
  const me = users.find((x) => x.username === session && x.active);
  useEffect(() => { if (ready && me) router.replace("/" + me.role); }, [ready, me, router]);
  const pick = (r: string) => { setU(r); setP(r + "123"); setErr(""); dlg.current?.close(); };
  return (
    <div className="mk">
      <main className="mx-auto grid min-h-screen max-w-4xl items-center gap-8 p-4 md:grid-cols-2">
        <header className="space-y-3 border-l-8 border-black pl-4">
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">PT Mencari Kerja Abadi</h1>
          <p className="text-lg">Satu tempat untuk karyawan, absensi, gaji, gudang, dan produksi.</p>
        </header>
        <form className="panel space-y-4" onSubmit={(e) => { e.preventDefault(); setErr(login(u, p) ?? ""); }}>
          <h2 className="text-2xl font-bold">Masuk</h2>
          <label className="block">Nama pengguna<input required autoComplete="username" className={FIELD} value={u} onChange={(e) => setU(e.target.value)} /></label>
          <label className="block">Kata sandi<input required type={show ? "text" : "password"} autoComplete="current-password" className={FIELD} value={p} onChange={(e) => setP(e.target.value)} /></label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-black" checked={show} onChange={(e) => setShow(e.target.checked)} />Tampilkan kata sandi</label>
          {err && <p role="alert" className="font-bold underline">{err}</p>}
          <button className="btn btn-primary w-full" disabled={!ready}>{ready ? "Masuk" : "Memuat…"}</button>
          <button type="button" className="btn w-full" onClick={() => dlg.current?.showModal()}>Cek akun demo</button>
        </form>
        <dialog ref={dlg} aria-labelledby="akun" className="m-auto w-[min(92vw,26rem)] rounded-lg border-2 border-black bg-white p-4 text-black backdrop:bg-black/60">
          <h2 id="akun" className="text-xl font-bold">Pilih akun demo</h2>
          <p className="mb-3 text-sm">Tekan salah satu, lalu tekan Masuk.</p>
          <div className="space-y-2">
            {(Object.keys(ROLES) as Role[]).map((r) => <button key={r} type="button" className="btn w-full justify-between gap-3" onClick={() => pick(r)}><span>{ROLES[r]}</span><span className="text-sm">{r} / {r}123</span></button>)}
            <button type="button" className="btn btn-primary w-full" onClick={() => dlg.current?.close()}>Tutup</button>
          </div>
        </dialog>
      </main>
    </div>
  );
}
