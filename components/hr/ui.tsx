import type { ReactNode } from "react";
export const F = ({ l, children }: { l: string; children: ReactNode }) => <label className="block text-sm">{l}{children}</label>;
export const TH = "px-3 py-2 text-left text-xs font-medium whitespace-nowrap text-zinc-300";
export const TD = "px-3 py-2 text-sm";
export const Wrap = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-auto rounded-md border border-zinc-800 bg-zinc-900"><table className="w-full min-w-[720px] divide-y divide-zinc-800">{children}</table></div>
);
export const Stat = ({ l, v, s }: { l: string; v: ReactNode; s?: string }) => (
  <div className="panel"><p className="text-xs text-zinc-300">{l}</p><p className="text-2xl font-bold text-amber-300">{v}</p>{s && <p className="text-xs text-zinc-400">{s}</p>}</div>
);
export const Empty = ({ t }: { t: string }) => <p className="panel text-sm text-zinc-300">{t}</p>;
export function csv(name: string, rows: (string | number)[][]) {
  const b = new Blob(["\ufeff" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
export const tone = (s: string) => s === "Hadir" || s === "Disetujui" ? "text-emerald-400" : s === "Terlambat" || s === "Menunggu" ? "text-amber-300" : s === "Alpa" || s === "Ditolak" ? "text-red-400" : "text-zinc-300";
