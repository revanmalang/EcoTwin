"use client";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { Role, useHr } from "@/lib/hr";
import { useOps } from "@/lib/ops";

export default function Shell({ role, title, tabs, render }: { role: Role; title: string; tabs: string[]; render: (tab: string, go: (t: string) => void) => ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false), [blocked, setBlocked] = useState(false), [tab, setTab] = useState(tabs[0]);
  const { session, users, logout } = useHr();
  const user = users.find((u) => u.username === session && u.active);
  useEffect(() => {
    try { localStorage.setItem("cek", "1"); localStorage.removeItem("cek"); } catch { setBlocked(true); }
    Promise.all([useHr.persist.rehydrate(), useOps.persist.rehydrate()]).then(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (user.role !== role) router.replace("/" + user.role);
  }, [ready, user, role, router]);
  if (!ready || !user || user.role !== role) return <p className="p-6">Memuat data…</p>;
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-4 border-amber-400 pb-3">
        <div><p className="text-xs text-zinc-300">PT Baja Nusantara Manufaktur (data demo)</p><h1 className="text-2xl font-bold sm:text-3xl">{title}</h1><p className="text-sm text-zinc-300">{user.name}</p></div>
        <button className="btn" onClick={() => { logout(); router.replace("/login"); }}>Keluar</button>
      </header>
      {blocked && <p role="alert" className="rounded border border-red-500 p-3 text-sm text-red-400">Browser memblokir penyimpanan. Data hilang saat halaman ditutup.</p>}
      <nav className="flex flex-wrap gap-2" aria-label="Menu">
        {tabs.map((t) => <button key={t} className={`btn ${tab === t ? "border-amber-400 bg-zinc-800 text-amber-300" : ""}`} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </nav>
      <main>{render(tab, setTab)}</main>
      <footer className="text-xs text-zinc-400">Demo tanpa server: akun dan data tersimpan di browser ini, kata sandi belum di-hash. Jangan isi data pribadi asli.</footer>
    </div>
  );
}
