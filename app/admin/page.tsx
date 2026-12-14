"use client";
import Shell from "@/components/hr/Shell";
import Admin from "@/components/hr/Admin";
import Berkas from "@/components/hr/Berkas";
const TABS = ["Registrasi karyawan", "Data karyawan", "Akun pengguna", "Upload berkas", "Log aktivitas"];
export default function Page() { return <Shell role="admin" title="Panel Admin" tabs={TABS} render={(t, go) => (t === "Upload berkas" ? <Berkas impor /> : <Admin tab={t} go={go} />)} />; }
