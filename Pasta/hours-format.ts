export interface HoursInput { weekday: number; isOpen: boolean; openMin: number; closeMin: number }

const SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function h(min: number) {
  const hh = Math.floor(min / 60);
  const mm = min % 60;
  return mm ? `${hh}h${String(mm).padStart(2, "0")}` : `${hh}h`;
}

/** Agrupa dias consecutivos (segunda a domingo) com o mesmo horário: "Seg–Sáb 9h–19h", "Dom 9h–16h". */
export function hoursGroups(rows: HoursInput[]): { days: string; time: string }[] {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const byDay = new Map(rows.map((r) => [r.weekday, r]));
  const out: { days: string; time: string; first: number; last: number }[] = [];
  order.forEach((wd, idx) => {
    const r = byDay.get(wd);
    const time = r && r.isOpen ? `${h(r.openMin)}–${h(r.closeMin)}` : "Fechado";
    const prev = out[out.length - 1];
    if (prev && prev.time === time) prev.last = idx;
    else out.push({ days: "", time, first: idx, last: idx });
  });
  return out.map((g) => ({
    days: g.first === g.last ? SHORT[order[g.first]] : `${SHORT[order[g.first]]}–${SHORT[order[g.last]]}`,
    time: g.time,
  }));
}
