import type { Employee, Shift } from '../data/types';
import { DAY_MIN, TODAY, addDays, diffDays, shiftRanges, toMin, workedMin } from './time';

/**
 * Pointages (clock-ins) of one employee on one planned day.
 * Times are minutes from the day's 00:00; a departure after midnight is > 1440.
 */
export interface DayPunches { in?: number; out?: number }

/** A punch entered by hand in the cell panel ("Ajout d'un pointage"). */
export interface ManualPunch {
  inDate?: string; inTime?: string; // "YYYY-MM-DD" + "HH:mm"
  outDate?: string; outTime?: string;
  comment: string;
}

export type PunchStatus = 'upcoming' | 'inProgress' | 'present' | 'late' | 'early' | 'missing' | 'none';

export interface PunchSummary {
  status: PunchStatus;
  start: number; end: number; // planned
  breakMin: number; // unpaid break deducted from worked time
  plannedMin: number;
  in?: number; out?: number;
  inDiff?: number; outDiff?: number; // punch − planned (minutes)
  worked?: number;
  toleranceIn: number; toleranceOut: number;
  manualIn: boolean; manualOut: boolean;
  comment?: string;
}

// Small deterministic hash so the mock punches stay the same between reloads.
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};
const between = (r: number, min: number, max: number) => Math.round(min + r * (max - min));

const DEMO_CASES: Record<string, 'none' | 'missing' | 'early' | 'overtime'> = {
  'e1_2026-11-11': 'none', // Karim · aucun pointage
  'e2_2026-11-12': 'missing', // Sofiane · sortie non pointée
  'e3_2026-11-10': 'early', // Amina · départ anticipé
  'e7_2026-11-12': 'overtime', // Lyes · départ tardif (+1 h 20)
  'e1_2026-11-03': 'overtime', // Karim · heures sup. (profile, Figma « Heures sup. »)
};

const plannedRange =(shifts: Shift[]) => ({
  start: Math.min(...shifts.map((s) => shiftRanges(s)[0][0])),
  end: Math.max(...shifts.map((s) => shiftRanges(s).at(-1)![1])),
});

/**
 * Badge data from the terminal (mock). Past days: mostly on time, some late, some with a
 * missing exit, a few with nothing at all. Today: arrival only (day in progress). Future: none.
 */
export const badgePunches = (emp: Employee, date: string, shifts: Shift[]): DayPunches => {
  if (!shifts.length || date > TODAY) return {};
  const { start, end } = plannedRange(shifts);
  const r = hash(`${emp.id}_${date}`);
  const r2 = hash(`${date}_${emp.id}_b`);
  const r3 = hash(`${emp.id}_${date}_c`);
  if (date === TODAY) return { in: start - between(r2, 0, 6) };
  const onTimeIn = start - between(r2, 0, 6);
  const out = end + between(r3, -2, 9);
  // Fixed cases on the week before "today", so every state can be shown in a demo.
  switch (DEMO_CASES[`${emp.id}_${date}`]) {
    case 'none': return {};
    case 'missing': return { in: onTimeIn };
    case 'early': return { in: onTimeIn, out: end - 35 };
    case 'overtime': return { in: onTimeIn, out: end + 80 };
  }
  if (r < 0.06) return {};
  if (r < 0.15) return { in: onTimeIn };
  if (r < 0.3) return { in: start + between(r2, 8, 25), out };
  if (r < 0.36) return { in: onTimeIn, out: end - between(r3, 15, 45) };
  return { in: onTimeIn, out };
};

/** "YYYY-MM-DD" + "HH:mm" → minutes from `day` at 00:00. */
export const punchMinutes = (day: string, date: string, time: string) => diffDays(date, day) * DAY_MIN + toMin(time);

/** Minutes from `day` at 00:00 → { date, time } for the form fields. */
export const punchParts = (day: string, min: number) => {
  const d = Math.floor(min / DAY_MIN);
  const m = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  return { date: addDays(day, d), time: `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` };
};

export const fmtPunch = (min: number) => punchParts(TODAY, min).time;

/** "+18 min", "−25 min", "+1 h 05" */
export const fmtDiff = (min: number) => {
  const sign = min < 0 ? '−' : '+';
  const a = Math.abs(min);
  return a >= 60 ? `${sign}${Math.floor(a / 60)} h ${String(a % 60).padStart(2, '0')}` : `${sign}${a} min`;
};

/** Merge badge data with a manual punch and compare it with the planned shifts. */
export const punchSummary = (emp: Employee, date: string, shifts: Shift[], manual?: ManualPunch): PunchSummary => {
  const { start, end } = plannedRange(shifts);
  const plannedMin = shifts.reduce((s, x) => s + workedMin(x), 0);
  const breakMin = shifts.reduce((s, x) => s + (x.paidBreak ? 0 : x.breakMin), 0);
  const toleranceIn = Math.max(...shifts.map((s) => s.toleranceInMin));
  const toleranceOut = Math.max(...shifts.map((s) => s.toleranceOutMin));
  const badge = badgePunches(emp, date, shifts);
  const manualIn = !!(manual?.inDate && manual.inTime);
  const manualOut = !!(manual?.outDate && manual.outTime);
  const pin = manualIn ? punchMinutes(date, manual!.inDate!, manual!.inTime!) : badge.in;
  const pout = manualOut ? punchMinutes(date, manual!.outDate!, manual!.outTime!) : badge.out;
  const base = { start, end, breakMin, plannedMin, toleranceIn, toleranceOut, manualIn, manualOut, comment: manual?.comment || undefined };

  if (date > TODAY) return { ...base, status: 'upcoming' };
  const inDiff = pin === undefined ? undefined : pin - start;
  const outDiff = pout === undefined ? undefined : pout - end;
  const worked = pin !== undefined && pout !== undefined ? Math.max(0, pout - pin - breakMin) : undefined;
  const status: PunchStatus =
    pin === undefined && pout === undefined ? (date === TODAY ? 'upcoming' : 'none')
      : pout === undefined ? (date === TODAY ? 'inProgress' : 'missing')
        : pin === undefined ? 'missing'
          : inDiff! > toleranceIn ? 'late'
            : outDiff! < -toleranceOut ? 'early'
              : 'present';
  return { ...base, status, in: pin, out: pout, inDiff, outDiff, worked };
};
