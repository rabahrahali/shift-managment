import dayjs from 'dayjs';
import type { Absence, Employee, ScheduleEntry, Shift } from '../data/types';
import type { AppData } from '../data/seed';
import { entryId } from './schedule';
import { DAY_MIN, addDays, fmtDuration, shiftRanges, workedMin } from './time';

export const MIN_REST_MIN = 11 * 60;

export type CellView =
  | { kind: 'outOfContract' }
  | { kind: 'leave'; absence: Absence }
  | { kind: 'shift'; entry: ScheduleEntry; shifts: Shift[] }
  | { kind: 'rest'; entry: ScheduleEntry }
  | { kind: 'unplanned'; entry?: ScheduleEntry };

export interface PlanningIndex {
  entries: Map<string, ScheduleEntry>;
  shifts: Map<string, Shift>;
  absences: Absence[];
}

export const buildIndex = (d: Pick<AppData, 'schedule' | 'shifts' | 'absences'>): PlanningIndex => ({
  entries: new Map(d.schedule.map((e) => [e.id, e])),
  shifts: new Map(d.shifts.map((s) => [s.id, s])),
  absences: d.absences,
});

/** Validated leave on that day (pending requests don't change the planning). */
export const absenceOn = (idx: PlanningIndex, employeeId: string, date: string) =>
  idx.absences.find((a) => a.employeeId === employeeId && a.from <= date && a.to >= date && a.status !== 'pending');

export const isOutOfContract = (e: Employee, date: string) => !!e.contractEnd && date > e.contractEnd;

/** What a planning cell shows: Hors contrat > Congé > the entry. */
export const cellView = (idx: PlanningIndex, emp: Employee, date: string): CellView => {
  if (isOutOfContract(emp, date)) return { kind: 'outOfContract' };
  const absence = absenceOn(idx, emp.id, date);
  if (absence) return { kind: 'leave', absence };
  const entry = idx.entries.get(entryId(emp.id, date));
  if (!entry || entry.kind === 'unplanned') return { kind: 'unplanned', entry };
  if (entry.kind === 'rest') return { kind: 'rest', entry };
  return { kind: 'shift', entry, shifts: entry.shiftIds.map((id) => idx.shifts.get(id)).filter((s): s is Shift => !!s) };
};

const workingShifts = (idx: PlanningIndex, emp: Employee, date: string) => {
  const v = cellView(idx, emp, date);
  return v.kind === 'shift' ? v.shifts : [];
};

// ---- Overlap ----
export const shiftsOverlap = (a: Shift, b: Shift) =>
  shiftRanges(a).some(([a1, a2]) => shiftRanges(b).some(([b1, b2]) => a1 < b2 && b1 < a2));

// ---- Hours ----
export const weekHours = (idx: PlanningIndex, emp: Employee, days: string[]) => {
  const worked = days.reduce((sum, d) => sum + workingShifts(idx, emp, d).reduce((s, x) => s + workedMin(x), 0), 0);
  const inContract = days.filter((d) => !isOutOfContract(emp, d)).length;
  const weeklyMin = emp.weeklyHours * 60;
  const target = Math.min(weeklyMin, (weeklyMin / 5) * inContract); // prorated when the contract ends
  return { worked, target };
};

/** Hours for a month: target = weekly hours × 52 / 12, prorated by the days under contract. */
export const monthHours = (idx: PlanningIndex, emp: Employee, days: string[]) => {
  const worked = days.reduce((sum, d) => sum + workingShifts(idx, emp, d).reduce((s, x) => s + workedMin(x), 0), 0);
  const inContract = days.filter((d) => !isOutOfContract(emp, d)).length;
  const target = Math.round(((emp.weeklyHours * 60 * 52) / 12) * (inContract / days.length));
  return { worked, target };
};

// ---- Rest time ----
export interface PlanningAlert { employeeId: string; date: string; title: string; message: string; tone: 'warning' | 'error' }

const codes = (s: Shift[]) => s.map((x) => x.code).join(' + ');

/** Rest between the last end of `prev` day and the first start of `date`, or null. */
export const restBefore = (idx: PlanningIndex, emp: Employee, date: string) => {
  const prevDate = addDays(date, -1);
  const prev = workingShifts(idx, emp, prevDate);
  const next = workingShifts(idx, emp, date);
  if (!prev.length || !next.length) return null;
  const prevEnd = Math.max(...prev.flatMap((s) => shiftRanges(s).map(([, b]) => b)));
  const nextStart = Math.min(...next.flatMap((s) => shiftRanges(s).map(([a]) => a))) + DAY_MIN;
  return { gap: nextStart - prevEnd, prev, next, prevDate };
};

export const restAlert = (idx: PlanningIndex, emp: Employee, date: string): PlanningAlert | null => {
  const r = restBefore(idx, emp, date);
  if (!r || r.gap >= MIN_REST_MIN) return null;
  const draft = idx.entries.get(entryId(emp.id, date))?.status === 'draft';
  const d = (x: string) => dayjs(x).format('D');
  return {
    employeeId: emp.id, date, tone: 'warning', title: `${emp.name} · repos insuffisant`,
    message: `${codes(r.prev)} le ${d(r.prevDate)} puis ${codes(r.next)} le ${d(date)}${draft ? ' (brouillon)' : ''} : ${fmtDuration(Math.max(0, r.gap))} de repos, en dessous du minimum de 11 h.`,
  };
};

/** Alerts for one day: insufficient rest + employees without any shift. */
export const dayAlerts = (idx: PlanningIndex, employees: Employee[], date: string): PlanningAlert[] => [
  ...employees.map((e) => restAlert(idx, e, date)).filter((a): a is PlanningAlert => !!a),
  ...employees.filter((e) => cellView(idx, e, date).kind === 'unplanned').map((e) => ({
    employeeId: e.id, date, tone: 'error' as const, title: `${e.name} · aucun horaire`,
    message: 'Ses demandes de congé sur cette journée seront bloquées.',
  })),
];
