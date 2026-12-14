import { create } from "zustand";
import { Action, Machine, Scenario, initialMachines, initialScenario, power, shiftLoad } from "./sim";

type State = {
  machines: Machine[]; scenario: Scenario; selected: string; online: boolean; minute: number;
  history: { t: string; kw: number }[];
  tick: () => void; select: (id: string) => void; toggleOnline: () => void;
  patch: (id: string, patch: Partial<Machine>) => void;
  setScenario: (patch: Partial<Scenario>) => void;
  apply: (a: Action) => void; reset: () => void;
};

export const useTwin = create<State>((set, get) => ({
  machines: initialMachines, scenario: initialScenario, selected: "CNC-01", online: true, minute: 360, history: [],
  tick: () => set((s) => {
    if (!s.online) return s;
    const machines = s.machines.map((m) => {
      const goal = m.status === "maintenance" ? 38 : m.status === "idle" ? 45 : 50 + 24 * m.load + (m.boost ? 16 : 0);
      const temp = m.temp + (goal - m.temp) * 0.15 + (Math.random() - 0.5);
      const status = m.status === "running" && temp > 84 ? "warning" : m.status === "warning" && temp < 81 ? "running" : m.status;
      const perf = status === "warning" ? 0.74 : status === "running" ? (m.boost ? 0.95 : 0.91) : 0;
      const oee = perf && perf * (1 - s.scenario.breakdown / 100) * (100 - m.scrap) + (Math.random() - 0.5) * 1.5;
      const next: Machine = { ...m, temp, status, oee };
      return { ...next, kwh: m.kwh + power(next) / 60 };
    });
    const minute = s.minute + 1;
    const t = `${String(Math.floor(minute / 60) % 24).padStart(2, "0")}.${String(minute % 60).padStart(2, "0")}`;
    const kw = machines.reduce((a, m) => a + power(m), 0) * (1 + (Math.random() - 0.5) * 0.04);
    return { machines, minute, history: [...s.history, { t, kw: Math.round(kw * 10) / 10 }].slice(-40) };
  }),
  select: (selected) => set({ selected }),
  toggleOnline: () => set((s) => ({ online: !s.online })),
  patch: (id, patch) => set((s) => ({ machines: s.machines.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
  setScenario: (patch) => set((s) => ({ scenario: { ...s.scenario, ...patch } })),
  apply: (a) => {
    if (a.type === "patch") get().patch(a.id, a.patch);
    else if (a.type === "overtime") get().setScenario({ overtime: a.hours });
    else set((s) => ({ machines: shiftLoad(s.machines, a.from, a.to).map((m) => (m.id === a.from ? { ...m, status: "running" as const, temp: Math.min(m.temp, 80) } : m)) }));
  },
  reset: () => set({ machines: initialMachines, scenario: initialScenario }),
}));
