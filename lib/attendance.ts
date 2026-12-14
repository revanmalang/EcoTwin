import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Employee = { id: string; name: string; role: string; start: string };
export type Entry = { in?: string; out?: string; leave?: "Izin" | "Sakit" };
type State = {
  employees: Employee[];
  log: Record<string, Record<string, Entry>>;
  save: (e: Employee) => void;
  remove: (id: string) => void;
  mark: (date: string, id: string, patch: Entry | null) => void;
};

export const useHr = create<State>()(
  persist(
    (set) => ({
      employees: [],
      log: {},
      save: (e) => set((s) => ({ employees: s.employees.some((x) => x.id === e.id) ? s.employees.map((x) => (x.id === e.id ? e : x)) : [...s.employees, e] })),
      remove: (id) => set((s) => ({ employees: s.employees.filter((x) => x.id !== id) })),
      mark: (date, id, patch) => set((s) => {
        const day = { ...s.log[date] };
        if (patch) day[id] = { ...day[id], ...patch };
        else delete day[id];
        return { log: { ...s.log, [date]: day } };
      }),
    }),
    { name: "absensi-v1", skipHydration: true },
  ),
);

export const TOLERANCE = 10; // menit
export const FIELD = "min-h-11 w-full rounded border border-zinc-600 bg-zinc-950 px-3 text-sm";
export const dateKey = (d: Date) => d.toLocaleDateString("sv-SE"); // YYYY-MM-DD waktu lokal
export const clock = () => new Date().toTimeString().slice(0, 5);
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
export const status = (e: Employee, r?: Entry) =>
  r?.leave ?? (r?.in ? (mins(r.in) > mins(e.start) + TOLERANCE ? "Terlambat" : "Hadir") : "Belum absen");
export const worked = (r?: Entry) => (r?.in && r.out ? (mins(r.out) - mins(r.in) + 1440) % 1440 : 0);
