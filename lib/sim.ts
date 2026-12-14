export type Status = "running" | "idle" | "warning" | "maintenance";
export type Machine = { id: string; name: string; cap: number; kw: number; scrap: number; load: number; boost: boolean; status: Status; temp: number; oee: number; kwh: number };
export type Scenario = { target: number; offPeak: number; peak: number; breakdown: number; overtime: number };
export type Action =
  | { type: "shift"; from: string; to: string }
  | { type: "patch"; id: string; patch: Partial<Machine> }
  | { type: "overtime"; hours: number };
export type Advice = { key: string; critical: boolean; text: string; label: string; action: Action };

// Asumsi model, sesuaikan dengan data pabrik.
export const EMISSION = 0.85; // kg CO2e per kWh
export const PRICE = 85000; // Rp per unit baik
export const MATERIAL = 52000; // Rp per unit
export const LABOR = 300000; // Rp per jam lini, lembur 1,5x

const make = (id: string, name: string, cap: number, kw: number, scrap: number, load: number, temp: number): Machine =>
  ({ id, name, cap, kw, scrap, load, temp, boost: false, status: temp > 84 ? "warning" : "running", oee: temp > 84 ? 70 : 85, kwh: 0 });

export const initialMachines = [
  make("CNC-01", "CNC Milling", 13, 22, 1.8, 1.5, 86),
  make("CNC-02", "CNC Milling", 13, 22, 1.4, 0.7, 67),
  make("WLD-01", "Robotic Welding", 26, 30, 2.2, 0.9, 72),
  make("ASM-01", "Assembly Line", 25, 12, 0.9, 0.9, 72),
  make("QC-01", "Quality Control", 30, 4, 0.3, 0.8, 69),
  make("PKG-01", "Packaging", 28, 9, 0.5, 0.8, 69),
];
export const initialScenario: Scenario = { target: 400, offPeak: 1115, peak: 1672, breakdown: 4, overtime: 0 };

export const power = (m: Machine) =>
  m.status === "maintenance" ? m.kw * 0.05 : m.status === "idle" ? m.kw * 0.15 : m.kw * (0.35 + 0.3 * m.load ** 2) * (m.boost ? 1.2 : 1);
export const rate = (m: Machine) =>
  m.status === "idle" || m.status === "maintenance" ? 0 : m.cap * (m.status === "warning" ? 0.8 : 1) * (m.boost ? 1.2 : 1);

export function shiftLoad(ms: Machine[], from: string, to: string): Machine[] {
  const moved = (ms.find((m) => m.id === from)?.load ?? 0) * 0.3;
  return ms.map((m) => m.id === from ? { ...m, load: m.load - moved } : m.id === to ? { ...m, load: m.load + moved } : m);
}

export function evaluate(ms: Machine[], s: Scenario) {
  const stages = [...new Set(ms.map((m) => m.name))].map((name) => {
    const group = ms.filter((m) => m.name === name);
    return { name, rate: group.reduce((a, m) => a + rate(m), 0), scrap: group.reduce((a, m) => a + m.scrap, 0) / group.length };
  });
  const neck = stages.reduce((a, b) => (b.rate < a.rate ? b : a));
  const perHour = neck.rate * (1 - s.breakdown / 100);
  const need = perHour ? s.target / perHour : Infinity;
  const hours = perHour ? Math.min(16 + s.overtime, need) : 0;
  const output = Math.round(perHour * hours);
  const kw = ms.reduce((a, m) => a + power(m), 0);
  const kwh = kw * hours;
  // Shift mulai 06.00, jam ke-13 s.d. 16 masuk WBP (18.00-22.00).
  const peakKwh = kw * Math.min(4, Math.max(0, hours - 12));
  const cost = (kwh - peakKwh) * s.offPeak + peakKwh * s.peak;
  const good = output * stages.reduce((a, st) => a * (1 - st.scrap / 100), 1);
  const labor = LABOR * (Math.min(hours, 16) + Math.max(0, hours - 16) * 1.5);
  return { neck: neck.name, need, hours, output, kwh, cost, co2: kwh * EMISSION, profit: good * PRICE - output * MATERIAL - labor - cost, short: Math.max(0, s.target - output) };
}

export function advise(ms: Machine[], s: Scenario): Advice[] {
  const base = evaluate(ms, s);
  const list: Advice[] = [];
  for (const m of ms) {
    if (m.status === "maintenance") {
      const fixed = evaluate(ms.map((x) => (x.id === m.id ? { ...x, status: "running" as const } : x)), s);
      list.push({ key: m.id, critical: true, text: `${m.id} berhenti. Perbaikan menambah ${fixed.output - base.output} unit per hari.`, label: "Selesaikan perbaikan", action: { type: "patch", id: m.id, patch: { status: "running", temp: 68 } } });
    }
    if (m.status !== "warning") continue;
    const twin = ms.find((x) => x.name === m.name && x.id !== m.id && x.status === "running" && x.load < m.load);
    if (twin) {
      const after = shiftLoad(ms, m.id, twin.id).map((x) => (x.id === m.id ? { ...x, status: "running" as const } : x));
      const saved = (ms.reduce((a, x) => a + power(x), 0) - after.reduce((a, x) => a + power(x), 0)) * base.hours;
      const delay = base.need - evaluate(after, s).need;
      list.push({ key: m.id, critical: true, text: `Alihkan 30% beban ${m.id} ke ${twin.id}: ${saved >= 0 ? "hemat" : "tambahan"} ${Math.abs(saved).toFixed(0)} kWh per hari${delay > 0.05 && Number.isFinite(delay) ? `, cegah keterlambatan ${delay.toFixed(1)} jam` : ""}.`, label: "Alihkan beban", action: { type: "shift", from: m.id, to: twin.id } });
    } else {
      list.push({ key: m.id, critical: true, text: `${m.id} overheat (${m.temp.toFixed(0)}°C). Turunkan beban 20% dan matikan boost.`, label: "Turunkan beban", action: { type: "patch", id: m.id, patch: { load: m.load * 0.8, boost: false } } });
    }
  }
  if (base.short > 0 && Number.isFinite(base.need) && s.overtime < 6) {
    const hours = Math.min(6, Math.ceil(base.need - 16));
    const d = evaluate(ms, { ...s, overtime: hours }).profit - base.profit;
    list.push({ key: "neck", critical: false, text: `Bottleneck di ${base.neck}: kurang ${base.short} unit dari target. Lembur ${hours} jam menambah output, profit ${d >= 0 ? "naik" : "turun"} Rp ${Math.abs(d / 1e6).toFixed(2)} jt.`, label: `Set lembur ${hours} jam`, action: { type: "overtime", hours } });
  }
  return list;
}
