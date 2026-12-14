"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FIELD } from "@/lib/attendance";
import { ROLES, Role, useHr } from "@/lib/hr";

export default function Login() {
  const router = useRouter();
  const [u, setU] = useState(""), [p, setP] = useState(""), [err, setErr] = useState(""), [ready, setReady] = useState(false);
  const { session, users, login } = useHr();
  useEffect(() => { Promise.resolve(useHr.persist.rehydrate()).then(() => setReady(true)); }, []);
  const me = users.find((x) => x.username === session && x.active);
  useEffect(() => { if (ready && me) router.replace("/" + me.role); }, [ready, me, router]);
  const demo = (a: string, b: string) => { setU(a); setP(b); setErr(""); };
  return (
    <main className="mx-auto grid min-h-screen max-w-4xl items-center gap-6 p-4 md:grid-cols-2">
      <section className="space-y-3">
        <div className="hazard h-3 w-24" aria-hidden />
        <h1 className="text-4xl font-bold">Sistem HRD Pabrik</h1>
        <p className="text-sm text-zinc-300">PT Baja Nusantara Manufaktur. Sembilan peran: admin, HRD, PPIC, gudang, produksi, QC, maintenance, K3, dan finance, masing-masing dengan menu sendiri.</p>
        <div className="panel space-y-2 text-sm">
          <p className="font-medium">Akun demo</p>
          {(Object.keys(ROLES) as Role[]).map((r) => <button key={r} type="button" className="btn w-full justify-between" onClick={() => demo(r, r + "123")}><span>{ROLES[r]}</span><span className="text-zinc-300">{r} / {r}123</span></button>)}
        </div>
      </section>
      <form className="panel space-y-3" onSubmit={(e) => { e.preventDefault(); setErr(login(u, p) ?? ""); }}>
        <h2 className="text-xl font-bold">Masuk</h2>
        <label className="block text-sm">Username<input required autoComplete="username" className={FIELD} value={u} onChange={(e) => setU(e.target.value)} /></label>
        <label className="block text-sm">Kata sandi<input required type="password" autoComplete="current-password" className={FIELD} value={p} onChange={(e) => setP(e.target.value)} /></label>
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        <button className="btn w-full border-amber-400 text-amber-300" disabled={!ready}>{ready ? "Masuk" : "Memuat…"}</button>
      </form>
    </main>
  );
}
