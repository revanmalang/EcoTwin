import { create } from "zustand";
import { persist } from "zustand/middleware";
import { addDays, dk, useHr } from "./hr";

export type Item = { code: string; name: string; unit: string; cat: "Bahan baku" | "Barang jadi" | "Sparepart"; stock: number; min: number; price: number };
export const PRODUCTS: { name: string; fg: string; bom: [string, number][] }[] = [
  { name: "Rak Besi 5 Susun", fg: "FG-RAK", bom: [["BB-PLT", 12], ["BB-BLT", 24], ["BB-CAT", 0.8]] },
  { name: "Rangka Meja Lipat", fg: "FG-MJL", bom: [["BB-BJA", 6], ["BB-BLT", 8], ["BB-CAT", 0.4]] },
  { name: "Panel Pagar Besi", fg: "FG-PGR", bom: [["BB-BJA", 9], ["BB-KWL", 0.3], ["BB-CAT", 0.6]] },
];
export const LINES = ["Line 1", "Line 2", "Line 3"];
export type Order = { id: string; no: string; product: string; qty: number; done: number; scrap: number; due: string; line: string; status: "Rencana" | "Berjalan" | "Selesai" | "Ditunda" };
export type Move = { id: string; code: string; type: "Masuk" | "Keluar" | "Opname" | "Produksi"; qty: number; ref: string; date: string; by: string };
export type Insp = { id: string; order: string; date: string; sample: number; defect: number; note: string };
export type Ticket = { id: string; machine: string; issue: string; prio: "Rendah" | "Sedang" | "Tinggi"; status: "Baru" | "Dikerjakan" | "Selesai"; date: string; note?: string };
export type Incident = { id: string; date: string; area: string; type: string; desc: string; status: "Terbuka" | "Ditutup"; action?: string };
export type Apd = { id: string; date: string; area: string; passed: number; total: number; note: string };
export type PR = { id: string; code: string; qty: number; by: string; date: string; status: "Diajukan" | "Disetujui" | "Ditolak" | "Diterima"; note?: string };
export type Machine = { name: string; next: string; every: number };
const id = () => crypto.randomUUID();
const who = () => useHr.getState().session ?? "sistem";

function seed() {
  const t = new Date(), d = (n: number) => dk(addDays(t, n));
  const items: Item[] = [
    { code: "BB-BJA", name: "Baja lembaran 2mm", unit: "kg", cat: "Bahan baku", stock: 1800, min: 800, price: 14500 },
    { code: "BB-PLT", name: "Plat besi 3mm", unit: "kg", cat: "Bahan baku", stock: 520, min: 600, price: 13800 },
    { code: "BB-BLT", name: "Baut M8", unit: "pcs", cat: "Bahan baku", stock: 3200, min: 2000, price: 450 },
    { code: "BB-CAT", name: "Cat powder abu", unit: "kg", cat: "Bahan baku", stock: 95, min: 100, price: 68000 },
    { code: "BB-KWL", name: "Kawat las", unit: "kg", cat: "Bahan baku", stock: 60, min: 30, price: 32000 },
    { code: "FG-RAK", name: "Rak Besi 5 Susun", unit: "pcs", cat: "Barang jadi", stock: 140, min: 50, price: 0 },
    { code: "FG-MJL", name: "Rangka Meja Lipat", unit: "pcs", cat: "Barang jadi", stock: 75, min: 60, price: 0 },
    { code: "FG-PGR", name: "Panel Pagar Besi", unit: "pcs", cat: "Barang jadi", stock: 30, min: 40, price: 0 },
    { code: "SP-BRG", name: "Bearing 6204", unit: "pcs", cat: "Sparepart", stock: 12, min: 6, price: 38000 },
    { code: "SP-VBL", name: "V-belt B52", unit: "pcs", cat: "Sparepart", stock: 3, min: 4, price: 72000 },
    { code: "SP-OLI", name: "Oli hidrolik", unit: "liter", cat: "Sparepart", stock: 80, min: 40, price: 45000 },
  ];
  const o = (n: number, product: number, qty: number, done: number, scrap: number, due: number, line: string, status: Order["status"]): Order => ({ id: id(), no: `WO-${t.getFullYear()}-${String(n).padStart(3, "0")}`, product: PRODUCTS[product].name, qty, done, scrap, due: d(due), line, status });
  const orders = [o(1, 0, 200, 140, 6, 3, "Line 1", "Berjalan"), o(2, 1, 150, 75, 4, 6, "Line 2", "Berjalan"), o(3, 2, 120, 0, 0, 9, "Line 3", "Rencana"), o(4, 0, 100, 100, 3, -5, "Line 1", "Selesai"), o(5, 2, 80, 30, 2, 12, "Line 3", "Ditunda")];
  const insp: Insp[] = [
    { id: id(), order: orders[0].no, date: d(-2), sample: 50, defect: 2, note: "Cat tipis di sudut" },
    { id: id(), order: orders[1].no, date: d(-1), sample: 40, defect: 0, note: "" },
    { id: id(), order: orders[3].no, date: d(-6), sample: 60, defect: 5, note: "Las tidak rata" },
  ];
  const tickets: Ticket[] = [
    { id: id(), machine: "Press-02", issue: "Tekanan hidrolik turun", prio: "Tinggi", status: "Baru", date: d(0) },
    { id: id(), machine: "CNC-01", issue: "Getaran spindle", prio: "Sedang", status: "Dikerjakan", date: d(-2) },
    { id: id(), machine: "Las-03", issue: "Kabel elektroda aus", prio: "Rendah", status: "Selesai", date: d(-8), note: "Kabel diganti" },
  ];
  const machines: Machine[] = [{ name: "CNC-01", next: d(5), every: 90 }, { name: "Press-02", next: d(-3), every: 60 }, { name: "Las-03", next: d(25), every: 90 }, { name: "Cat-Powder-04", next: d(40), every: 120 }, { name: "Forklift-05", next: d(12), every: 30 }];
  const incidents: Incident[] = [
    { id: id(), date: d(-4), area: "Produksi", type: "Nyaris celaka", desc: "Material jatuh dari rak setinggi 2 m", status: "Terbuka" },
    { id: id(), date: d(-20), area: "Gudang", type: "Cedera ringan", desc: "Tangan tergores plat besi", status: "Ditutup", action: "Sarung tangan anti-potong diwajibkan" },
  ];
  const apd: Apd[] = [{ id: id(), date: d(-3), area: "Produksi", passed: 4, total: 5, note: "1 operator tanpa kacamata" }, { id: id(), date: d(-9), area: "Gudang", passed: 5, total: 5, note: "" }];
  const prs: PR[] = [{ id: id(), code: "BB-PLT", qty: 500, by: "ppic", date: d(-1), status: "Diajukan" }, { id: id(), code: "SP-VBL", qty: 10, by: "gudang", date: d(-4), status: "Disetujui" }];
  return { items, orders, insp, tickets, machines, incidents, apd, prs, moves: [] as Move[] };
}

type State = ReturnType<typeof seed> & {
  move: (code: string, type: "Masuk" | "Keluar", qty: number, ref: string) => string | null;
  opname: (code: string, counted: number) => void;
  addOrder: (product: string, qty: number, due: string, line: string) => void;
  setOrder: (id: string, status: Order["status"]) => void;
  produce: (id: string, qty: number, scrap: number) => string | null;
  addInsp: (i: Omit<Insp, "id" | "date">) => void;
  addTicket: (t: Pick<Ticket, "machine" | "issue" | "prio">) => void; setTicket: (id: string, status: Ticket["status"], note?: string) => void; pmDone: (name: string) => void;
  addIncident: (i: Pick<Incident, "area" | "type" | "desc">) => void; closeIncident: (id: string, action: string) => void; addApd: (a: Omit<Apd, "id" | "date">) => void;
  addPR: (code: string, qty: number) => void; decidePR: (id: string, status: "Disetujui" | "Ditolak", note?: string) => void; receivePR: (id: string) => void;
  reseed: () => void;
};

export const useOps = create<State>()(
  persist(
    (set, get) => ({
      ...seed(),
      move: (code, type, qty, ref) => {
        const it = get().items.find((x) => x.code === code);
        if (!it) return "Barang tidak ditemukan.";
        if (type === "Keluar" && qty > it.stock) return `Stok ${it.name} hanya ${it.stock} ${it.unit}.`;
        set((s) => ({ items: s.items.map((x) => (x.code === code ? { ...x, stock: x.stock + (type === "Masuk" ? qty : -qty) } : x)), moves: [{ id: id(), code, type, qty, ref, date: dk(new Date()), by: who() }, ...s.moves].slice(0, 300) }));
        return null;
      },
      opname: (code, counted) => set((s) => {
        const it = s.items.find((x) => x.code === code)!;
        return { items: s.items.map((x) => (x.code === code ? { ...x, stock: counted } : x)), moves: [{ id: id(), code, type: "Opname" as const, qty: counted - it.stock, ref: "Stock opname", date: dk(new Date()), by: who() }, ...s.moves] };
      }),
      addOrder: (product, qty, due, line) => set((s) => ({ orders: [...s.orders, { id: id(), no: `WO-${new Date().getFullYear()}-${String(s.orders.length + 1).padStart(3, "0")}`, product, qty, done: 0, scrap: 0, due, line, status: "Rencana" }] })),
      setOrder: (oid, status) => set((s) => ({ orders: s.orders.map((o) => (o.id === oid ? { ...o, status } : o)) })),
      produce: (oid, qty, scrap) => {
        const s = get(), o = s.orders.find((x) => x.id === oid)!, p = PRODUCTS.find((x) => x.name === o.product)!;
        for (const [c, per] of p.bom) { const it = s.items.find((x) => x.code === c)!; if (it.stock < per * (qty + scrap)) return `Stok ${it.name} kurang (butuh ${per * (qty + scrap)} ${it.unit}, ada ${it.stock}).`; }
        const items = s.items.map((it) => { const b = p.bom.find(([c]) => c === it.code); return b ? { ...it, stock: it.stock - b[1] * (qty + scrap) } : it.code === p.fg ? { ...it, stock: it.stock + qty } : it; });
        const done = o.done + qty;
        set({ items, orders: s.orders.map((x) => (x.id === oid ? { ...x, done, scrap: x.scrap + scrap, status: done >= x.qty ? "Selesai" : x.status } : x)), moves: [{ id: id(), code: p.fg, type: "Produksi", qty, ref: o.no, date: dk(new Date()), by: who() }, ...s.moves] });
        return null;
      },
      addInsp: (i) => set((s) => ({ insp: [{ ...i, id: id(), date: dk(new Date()) }, ...s.insp] })),
      addTicket: (t) => set((s) => ({ tickets: [{ ...t, id: id(), status: "Baru", date: dk(new Date()) }, ...s.tickets] })),
      setTicket: (tid, status, note) => set((s) => ({ tickets: s.tickets.map((t) => (t.id === tid ? { ...t, status, note: note || t.note } : t)) })),
      pmDone: (name) => set((s) => ({ machines: s.machines.map((m) => (m.name === name ? { ...m, next: dk(addDays(new Date(), m.every)) } : m)) })),
      addIncident: (i) => set((s) => ({ incidents: [{ ...i, id: id(), date: dk(new Date()), status: "Terbuka" }, ...s.incidents] })),
      closeIncident: (iid, action) => set((s) => ({ incidents: s.incidents.map((i) => (i.id === iid ? { ...i, status: "Ditutup", action } : i)) })),
      addApd: (a) => set((s) => ({ apd: [{ ...a, id: id(), date: dk(new Date()) }, ...s.apd] })),
      addPR: (code, qty) => set((s) => ({ prs: [{ id: id(), code, qty, by: who(), date: dk(new Date()), status: "Diajukan" }, ...s.prs] })),
      decidePR: (pid, status, note) => set((s) => ({ prs: s.prs.map((p) => (p.id === pid ? { ...p, status, note } : p)) })),
      receivePR: (pid) => { const p = get().prs.find((x) => x.id === pid)!; get().move(p.code, "Masuk", p.qty, "PR " + p.date); set((s) => ({ prs: s.prs.map((x) => (x.id === pid ? { ...x, status: "Diterima" } : x)) })); },
      reseed: () => set(seed()),
    }),
    { name: "mfg-ops-v1", skipHydration: true },
  ),
);
