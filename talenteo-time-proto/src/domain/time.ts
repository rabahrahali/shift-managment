import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import type { Period, Shift } from '../data/types';

dayjs.locale('fr');

/** Fixed "today" for the prototype so screens match Figma. */
export const TODAY = '2026-11-15';
/** Last day with generated planning data. Open-ended assignments generate drafts up to here. */
export const PLANNING_HORIZON = '2026-12-31';
export const DAY_MIN = 24 * 60;

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};

export const shiftPeriods = (s: Pick<Shift, 'start' | 'end' | 'periods'>): Period[] =>
  s.periods?.length ? s.periods : [{ start: s.start, end: s.end }];

/** Absolute minute ranges from the shift's day at 00:00. Overnight ends get +24 h. */
export const shiftRanges = (s: Pick<Shift, 'start' | 'end' | 'periods'>): [number, number][] => {
  let offset = 0;
  let last = -1;
  return shiftPeriods(s).map((p) => {
    let a = toMin(p.start) + offset;
    if (a < last) { offset += DAY_MIN; a += DAY_MIN; }
    let b = toMin(p.end) + offset;
    if (b <= a) b += DAY_MIN;
    last = b;
    return [a, b];
  });
};

export const isOvernight = (s: Pick<Shift, 'start' | 'end' | 'periods'>) =>
  shiftRanges(s).some(([, b]) => b > DAY_MIN);

export const durationMin = (s: Pick<Shift, 'start' | 'end' | 'periods'>) =>
  shiftRanges(s).reduce((sum, [a, b]) => sum + (b - a), 0);

/** Worked time = duration − break (unless the break is paid). */
export const workedMin = (s: Pick<Shift, 'start' | 'end' | 'periods' | 'breakMin' | 'paidBreak'>) =>
  Math.max(0, durationMin(s) - (s.paidBreak ? 0 : s.breakMin));

/** 450 → "7 h 30", 480 → "8 h" */
export const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};

/** 2250 → "37:30" */
export const fmtClock = (min: number) =>
  `${Math.floor(min / 60)}:${String(Math.round(min % 60)).padStart(2, '0')}`;

/** "06:00–14:00" or "08:00–12:00 · 16:00–20:00" */
export const fmtRange = (s: Pick<Shift, 'start' | 'end' | 'periods'>) =>
  shiftPeriods(s).map((p) => `${p.start}–${p.end}`).join(' · ');

export const fmtBreak = (min: number) => (min ? `${min} min` : 'Aucune');

// ---- Dates ----
export const addDays = (date: string, n: number) => dayjs(date).add(n, 'day').format('YYYY-MM-DD');
export const diffDays = (a: string, b: string) => dayjs(a).diff(dayjs(b), 'day');
export const daysBetween = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
export const weekDays = (start: string) => daysBetween(start, addDays(start, 6));

/** "15 – 21 nov. 2026" */
export const fmtWeekRange = (start: string) => {
  const a = dayjs(start);
  const b = a.add(6, 'day');
  return a.month() === b.month()
    ? `${a.format('D')} – ${b.format('D MMM YYYY')}`
    : `${a.format('D MMM')} – ${b.format('D MMM YYYY')}`;
};
export const fmtDate = (d: string, f = 'D MMM YYYY') => dayjs(d).format(f);
/** "Mardi 17 novembre 2026" */
export const fmtLongDate = (d: string) => {
  const s = dayjs(d).format('dddd D MMMM YYYY');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export const isWeekend = (d: string) => [5, 6].includes(dayjs(d).day()); // Fri–Sat (Algeria)

/** Grid column header, as in Figma: "Dim 15 nov." */
/** "Dim" (week header weekday, capitalised, no dot). */
export const fmtWeekday = (d: string) => { const w = dayjs(d).format('ddd').replace(/\.$/, ''); return w.charAt(0).toUpperCase() + w.slice(1); };
/** "nov." (week header month). */
export const fmtMonthShort = (d: string) => dayjs(d).format('MMM');
export const fmtDayHeader = (d: string) => {
  const s = dayjs(d).format('ddd D MMM').replace(/^(\p{L}+)\./u, '$1');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// ---- Months ----
/** First day of the month containing `d`. */
export const startOfMonth = (d: string) => dayjs(d).startOf('month').format('YYYY-MM-DD');
/** Sunday of the week containing `d` (weeks run Sunday → Saturday). */
export const sundayOf = (d: string) => dayjs(d).day(0).format('YYYY-MM-DD');
export const addMonths = (d: string, n: number) => dayjs(d).add(n, 'month').startOf('month').format('YYYY-MM-DD');
/** Every date of the month starting at `month` (YYYY-MM-01). */
export const monthDays = (month: string) => daysBetween(month, dayjs(month).endOf('month').format('YYYY-MM-DD'));
/** "Novembre 2026" */
export const fmtMonth = (month: string) => {
  const s = dayjs(month).format('MMMM YYYY');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Public holidays (Algeria) inside the prototype's data range. */
export const HOLIDAYS: Record<string, string> = {
  '2026-11-01': 'Fête de la Révolution',
};
