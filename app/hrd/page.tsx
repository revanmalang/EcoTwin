"use client";
import Shell from "@/components/hr/Shell";
import Hrd from "@/components/hr/Hrd";
const TABS = ["Dasbor", "Karyawan", "Absensi", "Cuti & Lembur", "Penggajian", "Kontrak & Kinerja"];
export default function Page() { return <Shell role="hrd" title="Portal Staf HRD" tabs={TABS} render={(t) => <Hrd tab={t} />} />; }
