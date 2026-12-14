"use client";
import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { Role, useHr } from "@/lib/hr";
import { useOps } from "@/lib/ops";
import { HELP, exportRole } from "@/lib/report";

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
  if (!ready || !user || user.role !== role) return <p className="mk p-6">Memuat data…</p>;
  return (
    <div className="mk"><div className="mx-auto max-w-6xl space-y-4 p-3 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-4 border-black pb-3">
        <div><p className="text-xs text-neutral-600">PT Mencari Kerja Abadi (data demo)</p><h1 className="text-2xl font-bold sm:text-3xl">{title}</h1><p className="text-sm text-neutral-600">{user.name}</p></div>
        <div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={() => exportRole(role)}>Unduh laporan Excel</button><button className="btn" onClick={() => { logout(); router.replace("/login"); }}>Keluar</button></div>
      </header>
      {blocked && <p role="alert" className="rounded border border-red-500 p-3 text-sm font-bold underline">Browser memblokir penyimpanan. Data hilang saat halaman ditutup.</p>}
      <nav className="flex flex-wrap gap-2" aria-label="Menu">
        {tabs.map((t) => <button key={t} className={`btn ${tab === t ? "btn-primary" : ""}`} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </nav>
      {HELP[tab] && <p className="border-l-4 border-black pl-3 text-base">{HELP[tab]}</p>}
      <main>{render(tab, setTab)}</main>
      <footer className="text-xs text-neutral-600">Demo tanpa server: akun dan data tersimpan di browser ini, kata sandi belum di-hash. Jangan isi data pribadi asli.</footer>
    </div></div>
  );
}
