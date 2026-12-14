import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/700.css";
import "./globals.css";
import "./hr.css";

export const metadata: Metadata = {
  title: "PT Mencari Kerja Abadi | Sistem Pabrik",
  description: "Registrasi karyawan, absensi, cuti, lembur, penggajian, dan kontrak.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
