import { create } from "zustand";
import { persist } from "zustand/middleware";

export const DEPTS = ["Produksi", "QC", "Maintenance", "Gudang", "PPIC", "K3", "Finance", "HRD"];
export const SHIFTS = { Pagi: "07:00", Siang: "15:00", Malam: "23:00", "Non-shift": "08:00" } as const;
export type Shift = keyof typeof SHIFTS;
export type Emp = { id: string; nip: string; nik: string; name: string; dept: string; pos: string; type: "Tetap" | "Kontrak" | "Magang"; join: string; end?: string; salary: number; shift: Shift; phone: string; email: string; marital: "TK" | "K"; active: boolean; kpi: number; quota: number };
export const ROLES = { admin: "Admin", hrd: "Staf HRD", ppic: "Staf PPIC", gudang: "Pengawas Gudang", produksi: "Supervisor Produksi", qc: "Staf QC", maintenance: "Teknisi Maintenance", k3: "Petugas K3", finance: "Staf Finance" } as const;
export type Role = keyof typeof ROLES;
export type User = { username: string; password: string; name: string; role: Role; active: boolean };
export type Req = { id: string; emp: string; type: "Cuti" | "Sakit" | "Izin" | "Lembur"; from: string; to: string; hours: number; reason: string; status: "Menunggu" | "Disetujui" | "Ditolak"; note?: string };
export type Rec = { in?: string; out?: string; leave?: string };
export type Att = Record<string, Record<string, Rec>>;

export const TOL = 10;
export const dk = (d: Date) => d.toLocaleDateString("sv-SE");
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const isWork = (d: Date) => d.getDay() % 6 !== 0;
export const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
export const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export const clock = () => new Date().toTimeString().slice(0, 5);
export const daysBetween = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 864e5);
export function workdays(from: string, to: string) {
  const out: string[] = [];
  for (let d = new Date(from); dk(d) <= to; d = addDays(d, 1)) if (isWork(d)) out.push(dk(d));
  return out;
}
export function statusOf(e: Emp, r: Rec | undefined, date: string) {
  if (r?.leave) return r.leave;
  if (r?.in) return mins(r.in) > mins(SHIFTS[e.shift]) + TOL ? "Terlambat" : "Hadir";
  return date < dk(new Date()) ? "Alpa" : "Belum absen";
}
export const worked = (r?: Rec) => (r?.in && r.out ? (mins(r.out) - mins(r.in) + 1440) % 1440 : 0);

export function payroll(e: Emp, month: string, att: Att, reqs: Req[]) {
  const today = dk(new Date()), [y, m] = month.split("-").map(Number);
  let hadir = 0, alpa = 0;
  for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
    const dt = new Date(y, m - 1, d), date = dk(dt);
    if (!isWork(dt) || date > today || date < e.join) continue;
    const r = att[date]?.[e.id];
    if (r?.in) hadir++; else if (!r?.leave) alpa++;
  }
  const jam = reqs.filter((q) => q.emp === e.id && q.type === "Lembur" && q.status === "Disetujui" && q.from.startsWith(month)).reduce((a, q) => a + q.hours, 0);
  const tunj = e.salary * 0.1, makan = hadir * 25000, lembur = jam * (e.salary / 173) * 1.5, potAlpa = (alpa * e.salary) / 22;
  const gross = e.salary + tunj + makan + lembur - potAlpa, bpjs = e.salary * 0.04;
  const pph = Math.max(0, (gross - bpjs - (e.marital === "K" ? 4875000 : 4500000)) * 0.05);
  return { hadir, alpa, jam, basic: e.salary, tunj, makan, lembur, potAlpa, bpjs, pph, net: gross - bpjs - pph };
}

const rnd = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const NAMES = ["Budi Santoso", "Siti Rahayu", "Agus Prasetyo", "Dewi Lestari", "Eko Wahyudi", "Rina Marlina", "Hendra Gunawan", "Ani Wulandari", "Joko Susilo", "Yuni Astuti", "Bambang Hartono", "Fitri Handayani", "Dimas Aryanto", "Lilis Suryani", "Rudi Hermawan", "Nur Hidayah", "Tono Raharjo", "Maya Kusuma", "Andi Firmansyah", "Sri Mulyani", "Fajar Nugroho", "Wulan Sari", "Imam Syafi'i", "Retno Palupi"];
const POS: Record<string, string[]> = { Produksi: ["Operator Mesin", "Leader Produksi", "Supervisor Produksi"], QC: ["Inspektor QC", "Analis Lab"], Maintenance: ["Teknisi Mekanik", "Teknisi Listrik"], Gudang: ["Staf Gudang", "Operator Forklift"], PPIC: ["Staf PPIC"], K3: ["Petugas K3"], Finance: ["Staf Akuntansi"], HRD: ["Staf HRD"] };
const MIX = [8, 3, 3, 3, 2, 2, 2, 1];

function seed() {
  const r = rnd(7), today = new Date(), td = dk(today);
  const depts = DEPTS.flatMap((d, i) => Array(MIX[i]).fill(d));
  const ends = [20, 45, 200, 320];
  const emps: Emp[] = NAMES.map((name, i) => {
    const dept = depts[i], type = i % 11 === 0 ? "Magang" : i % 5 === 0 ? "Kontrak" : "Tetap";
    const shift: Shift = dept === "Produksi" ? (["Pagi", "Siang", "Malam"] as Shift[])[i % 3] : dept === "Gudang" ? (i % 2 ? "Pagi" : "Siang") : "Non-shift";
    const pos = POS[dept][i % POS[dept].length];
    const slug = name.toLowerCase().replace(/[^a-z ]/g, "").replace(/ /g, ".");
    return {
      id: crypto.randomUUID(), nip: `MFG-${2018 + (i % 7)}-${String(i + 1).padStart(3, "0")}`, nik: "3573" + String(Math.floor(r() * 1e12)).padStart(12, "0"),
      name, dept, pos, type, join: dk(addDays(today, -(60 + Math.floor(r() * 1500)))), end: type === "Tetap" ? undefined : dk(addDays(today, type === "Magang" ? 50 : ends[i % 4])),
      salary: Math.round((4800000 + r() * 3200000 + (pos.includes("Supervisor") ? 3e6 : 0)) / 1e5) * 1e5, shift, phone: "08" + String(Math.floor(r() * 1e10)).padStart(10, "0"),
      email: `${slug}@bajanusantara.example`, marital: i % 3 === 0 ? "K" : "TK", active: true, kpi: 60 + Math.floor(r() * 38), quota: 12,
    };
  });
  const rq = (i: number, type: Req["type"], a: number, b: number, status: Req["status"], reason: string, hours = 0): Req => ({ id: crypto.randomUUID(), emp: emps[i].id, type, from: dk(addDays(today, a)), to: dk(addDays(today, b)), hours, reason, status });
  const reqs = [
    rq(2, "Cuti", 3, 5, "Menunggu", "Acara keluarga"), rq(5, "Sakit", -1, 0, "Menunggu", "Demam, surat dokter menyusul"), rq(9, "Lembur", -1, -1, "Menunggu", "Target order ekspor", 3),
    rq(0, "Lembur", -3, -3, "Disetujui", "Perbaikan lini 2", 4), rq(1, "Lembur", -5, -5, "Disetujui", "Stock opname", 3), rq(12, "Cuti", -12, -10, "Disetujui", "Liburan"),
    rq(7, "Izin", -8, -8, "Disetujui", "Urusan bank"), rq(15, "Cuti", 10, 12, "Ditolak", "Bentrok jadwal produksi"),
  ];
  reqs[7].note = "Bentrok jadwal produksi";
  const att: Att = {};
  for (let k = 35; k >= 0; k--) {
    const d = addDays(today, -k), date = dk(d);
    if (!isWork(d)) continue;
    att[date] = {};
    for (const e of emps) {
      if (date < e.join) continue;
      const x = r(), st = mins(SHIFTS[e.shift]);
      if (date === td) { if (x < 0.8) att[date][e.id] = { in: hhmm(st + Math.floor(r() * 12) - 4) }; continue; }
      if (x < 0.06) continue;
      att[date][e.id] = { in: hhmm(st + (r() < 0.15 ? 11 + Math.floor(r() * 40) : Math.floor(r() * 8) - 3)), out: hhmm(st + 480 + Math.floor(r() * 60)) };
    }
  }
  for (const q of reqs) if (q.status === "Disetujui" && q.type !== "Lembur") for (const date of workdays(q.from, q.to)) { att[date] ??= {}; att[date][q.emp] = { leave: q.type }; }
  const users: User[] = [
    { username: "admin", password: "admin123", name: "Administrator Sistem", role: "admin", active: true },
    { username: "hrd", password: "hrd123", name: "Ratna Kusumawati (Kepala HRD)", role: "hrd", active: true },
    { username: "hrd2", password: "hrd123", name: "Dedi Setiawan (Staf HRD)", role: "hrd", active: true },
    { username: "ppic", password: "ppic123", name: "Lina Marlina (Staf PPIC)", role: "ppic", active: true },
    { username: "gudang", password: "gudang123", name: "Slamet Riyadi (Pengawas Gudang)", role: "gudang", active: true },
    { username: "produksi", password: "produksi123", name: "Hendra Gunawan (Supervisor Produksi)", role: "produksi", active: true },
    { username: "qc", password: "qc123", name: "Nur Hidayah (Staf QC)", role: "qc", active: true },
    { username: "maintenance", password: "maintenance123", name: "Tono Raharjo (Teknisi)", role: "maintenance", active: true },
    { username: "k3", password: "k3123", name: "Fitri Handayani (Petugas K3)", role: "k3", active: true },
    { username: "finance", password: "finance123", name: "Sri Mulyani (Staf Finance)", role: "finance", active: true },
  ];
  return { emps, reqs, att, users };
}
const S = seed();

type Log = { t: string; who: string; msg: string };
type State = {
  users: User[]; emps: Emp[]; reqs: Req[]; att: Att; paid: Record<string, boolean>; logs: Log[]; session: string | null;
  login: (u: string, p: string) => string | null; logout: () => void; reseed: () => void;
  addEmp: (e: Omit<Emp, "id" | "nip" | "active" | "kpi" | "quota">) => Emp; updEmp: (id: string, p: Partial<Emp>) => void;
  addUser: (u: User) => string | null; updUser: (name: string, p: Partial<User>) => void;
  mark: (date: string, id: string, p: Partial<Rec>) => void;
  addReq: (q: Omit<Req, "id" | "status">) => void; decide: (id: string, status: "Disetujui" | "Ditolak", note: string) => void;
  setPaid: (keys: string[], v: boolean) => void;
};

export const useHr = create<State>()(
  persist(
    (set, get) => {
      const log = (msg: string) => set((s) => ({ logs: [{ t: new Date().toLocaleString("id-ID"), who: s.session ?? "sistem", msg }, ...s.logs].slice(0, 200) }));
      return {
        users: S.users, emps: S.emps, reqs: S.reqs, att: S.att, paid: {}, logs: [], session: null,
        login: (u, p) => {
          const x = get().users.find((y) => y.username === u.trim().toLowerCase());
          if (!x || x.password !== p) return "Username atau kata sandi salah.";
          if (!x.active) return "Akun dinonaktifkan. Hubungi administrator.";
          set({ session: x.username }); log("Login"); return null;
        },
        logout: () => { log("Logout"); set({ session: null }); },
        reseed: () => { const n = seed(); set({ users: n.users, emps: n.emps, reqs: n.reqs, att: n.att, paid: {}, logs: [] }); },
        addEmp: (e) => {
          const s = get(), yr = new Date().getFullYear(), n = s.emps.length + 1;
          const emp: Emp = { ...e, id: crypto.randomUUID(), nip: `MFG-${yr}-${String(n).padStart(3, "0")}`, active: true, kpi: 70, quota: 12 };
          set({ emps: [...s.emps, emp] }); log(`Mendaftarkan karyawan ${emp.nip} ${emp.name}`); return emp;
        },
        updEmp: (id, p) => { set((s) => ({ emps: s.emps.map((e) => (e.id === id ? { ...e, ...p } : e)) })); log(`Ubah data karyawan ${get().emps.find((e) => e.id === id)?.nip}: ${Object.keys(p).join(", ")}`); },
        addUser: (u) => {
          if (get().users.some((x) => x.username === u.username)) return "Username sudah dipakai.";
          set((s) => ({ users: [...s.users, u] })); log(`Membuat akun ${u.role} ${u.username}`); return null;
        },
        updUser: (name, p) => { set((s) => ({ users: s.users.map((u) => (u.username === name ? { ...u, ...p } : u)) })); log(`Ubah akun ${name}: ${Object.keys(p).join(", ")}`); },
        mark: (date, id, p) => set((s) => {
          const rec: Rec = { ...s.att[date]?.[id], ...p };
          const day = { ...s.att[date] };
          if (rec.in || rec.out || rec.leave) day[id] = rec; else delete day[id];
          return { att: { ...s.att, [date]: day } };
        }),
        addReq: (q) => { set((s) => ({ reqs: [{ ...q, id: crypto.randomUUID(), status: "Menunggu" }, ...s.reqs] })); log(`Pengajuan ${q.type} dicatat`); },
        decide: (id, status, note) => {
          set((s) => {
            const q = s.reqs.find((x) => x.id === id)!, att = { ...s.att };
            if (status === "Disetujui" && q.type !== "Lembur") for (const d of workdays(q.from, q.to)) att[d] = { ...att[d], [q.emp]: { leave: q.type } };
            return { reqs: s.reqs.map((x) => (x.id === id ? { ...x, status, note } : x)), att };
          });
          log(`${status} pengajuan ${get().reqs.find((x) => x.id === id)?.type}`);
        },
        setPaid: (keys, v) => { set((s) => ({ paid: { ...s.paid, ...Object.fromEntries(keys.map((k) => [k, v])) } })); log(`Status gaji ${v ? "dibayar" : "dibatalkan"} untuk ${keys.length} karyawan`); },
      };
    },
    { name: "mfg-hr-v1", skipHydration: true },
  ),
);
