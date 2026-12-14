import { Cell, xlsx } from "@/lib/xlsx";
export const FIELD = "mt-1 block min-h-11 w-full rounded border border-neutral-500 bg-white px-3 text-base";
import type { ReactNode } from "react";
export const F = ({ l, children }: { l: string; children: ReactNode }) => <label className="block text-sm">{l}{children}</label>;
export const TH = "px-3 py-2 text-left text-xs font-medium whitespace-nowrap text-neutral-600";
export const TD = "px-3 py-2 text-sm";
export const Wrap = ({ children }: { children: ReactNode }) => (
  <div className="overflow-x-auto rounded-md border border-neutral-300 bg-white"><table className="w-full min-w-[720px] divide-y divide-neutral-200">{children}</table></div>
);
export const Stat = ({ l, v, s }: { l: string; v: ReactNode; s?: string }) => (
  <div className="panel"><p className="text-xs text-neutral-600">{l}</p><p className="text-2xl font-bold text-black">{v}</p>{s && <p className="text-xs text-neutral-600">{s}</p>}</div>
);
export const Empty = ({ t }: { t: string }) => <p className="panel text-sm text-neutral-600">{t}</p>;
export const csv = (name: string, rows: Cell[][]) => xlsx(name, [{ name: "Data", rows }]);
export const tone = (s: string) => s === "Hadir" || s === "Disetujui" ? "text-black" : s === "Terlambat" || s === "Menunggu" ? "text-black" : s === "Alpa" || s === "Ditolak" ? "font-bold underline" : "text-neutral-600";
