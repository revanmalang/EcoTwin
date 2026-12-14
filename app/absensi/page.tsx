"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TOLERANCE, useHr } from "@/lib/attendance";
import Today from "@/components/Today";
import Employees from "@/components/Employees";
import Recap from "@/components/Recap";

const TABS = ["Hari ini", "Karyawan", "Rekap"];

export default function Page() {
  const [tab, setTab] = useState(TABS[0]);
  const [now, setNow] = useState<Date | null>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem("cek", "1");
      localStorage.removeItem("cek");
    } catch {
      setBlocked(true);
    }
    Promise.resolve(useHr.persist.rehydrate()).then(() => setNow(new Date()));
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="mx-auto max-w-5xl space-y-4 p-3 sm:p-6">
      <header>
        <h1 className="text-3xl font-bold">Absensi Karyawan</h1>
        <p className="text-sm text-zinc-300">{now?.toLocaleString("id-ID", { dateStyle: "full", timeStyle: "short" })}</p>
        <p className="mt-1 text-sm">Tambah karyawan, catat Masuk dan Pulang setiap hari, lalu unduh rekap bulanan.</p>
      </header>
      {blocked && <p role="alert" className="rounded border border-red-500 p-3 text-sm text-red-400">Browser memblokir penyimpanan. Data hilang saat halaman ditutup.</p>}
      <nav className="flex flex-wrap gap-2" aria-label="Menu">
        {TABS.map((t) => <button key={t} className={`btn ${tab === t ? "border-amber-400 bg-zinc-800 text-amber-300" : ""}`} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </nav>
      <main>{!now ? <p>Memuat data…</p> : tab === TABS[0] ? <Today now={now} /> : tab === TABS[1] ? <Employees /> : <Recap />}</main>
      <footer className="space-y-1 text-xs text-zinc-400">
        <p>Data tersimpan di browser perangkat ini saja dan belum memakai login. Terlambat dihitung setelah lewat {TOLERANCE} menit dari jam masuk.</p>
        <Link href="/simulator" className="inline-flex min-h-11 items-center underline hover:text-zinc-100">Simulator lantai pabrik</Link>
      </footer>
    </div>
  );
}
