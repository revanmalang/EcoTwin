"use client";
import Shell from "@/components/hr/Shell";
import Admin from "@/components/hr/Admin";
const TABS = ["Registrasi karyawan", "Data karyawan", "Akun pengguna", "Log aktivitas"];
export default function Page() { return <Shell role="admin" title="Panel Admin" tabs={TABS} render={(t, go) => <Admin tab={t} go={go} />} />; }
