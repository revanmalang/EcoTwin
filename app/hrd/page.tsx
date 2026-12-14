"use client";
import Shell from "@/components/hr/Shell";
import Hrd from "@/components/hr/Hrd";
import Berkas from "@/components/hr/Berkas";
const TABS = ["Dasbor", "Karyawan", "Absensi", "Cuti & Lembur", "Penggajian", "Kontrak & Kinerja", "Upload berkas"];
export default function Page() { return <Shell role="hrd" title="Portal Staf HRD" tabs={TABS} render={(t) => (t === "Upload berkas" ? <Berkas /> : <Hrd tab={t} />)} />; }
