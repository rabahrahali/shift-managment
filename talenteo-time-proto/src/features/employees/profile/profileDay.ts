import type { BadgeTone } from '../../../components/StatusBadge';
import type { Employee, ModelAssignment, PlanningModel } from '../../../data/types';
import { cycleIndexOf } from '../../../domain/applyModel';
import { cellView } from '../../../domain/planning';
import type { CellView, PlanningIndex } from '../../../domain/planning';
import { fmtDiff, fmtPunch, punchSummary } from '../../../domain/punches';
import type { ManualPunch, PunchStatus, PunchSummary } from '../../../domain/punches';
import { HOLIDAYS, TODAY, fmtDate } from '../../../domain/time';

/** One day of the employee profile calendar: the planned day (manager view) and its punches. */
export interface ProfileDay {
  date: string;
  view: CellView;
  holiday?: string;
  punches?: PunchSummary;
  /** Minutes worked past the planned end (heures sup.), 0 if none. */
  overtime: number;
}

export const profileDay = (idx: PlanningIndex, emp: Employee, date: string, manual?: ManualPunch): ProfileDay => {
  const view = cellView(idx, emp, date);
  const punches = view.kind === 'shift' && view.shifts.length ? punchSummary(emp, date, view.shifts, manual) : undefined;
  const out = punches?.outDiff;
  const overtime = punches && out !== undefined && out > punches.toleranceOut ? out : 0;
  return { date, view, holiday: HOLIDAYS[date], punches, overtime };
};

/** "Prévu · Pointé · HS · retards" for the visible month. */
export const monthSummary = (days: ProfileDay[]) => days.reduce(
  (acc, d) => {
    if (!d.punches) return acc;
    acc.planned += d.punches.plannedMin;
    acc.worked += d.punches.worked ?? 0;
    acc.overtime += d.overtime;
    if (d.punches.status === 'late') acc.late += 1;
    return acc;
  },
  { planned: 0, worked: 0, overtime: 0, late: 0 },
);

/** Badge in the cell header: today in progress, late, early leave, missing punch, no punch. */
export const cellBadge = (d: ProfileDay): { tone: BadgeTone; label: string } | null => {
  const p = d.punches;
  if (!p) return null;
  switch (p.status) {
    case 'inProgress': return { tone: 'brand', label: 'En cours' };
    case 'late': return { tone: 'warning', label: fmtDiff(p.inDiff!) };
    case 'early': return { tone: 'warning', label: fmtDiff(p.outDiff!) };
    case 'missing': return { tone: 'warning', label: 'Manquant' };
    case 'none': return { tone: 'error', label: 'Absent' };
    default: return null;
  }
};

/** Status shown next to the date in the day detail. */
export const DAY_STATUS: Record<PunchStatus, [BadgeTone, string]> = {
  upcoming: ['gray', 'À venir'],
  inProgress: ['brand', 'En cours'],
  present: ['success', 'À l’heure'],
  late: ['warning', 'Retard'],
  early: ['warning', 'Départ anticipé'],
  autoOut: ['orange', 'Sortie automatique'],
  missing: ['warning', 'Pointage manquant'],
  none: ['error', 'Absence injustifiée'],
};

export const dayStatus = (d: ProfileDay): [BadgeTone, string] | null => {
  if (d.punches) return DAY_STATUS[d.punches.status];
  if (d.view.kind === 'leave') return ['success', 'Congé'];
  if (d.holiday) return ['gray', 'Férié'];
  if (d.view.kind === 'rest') return ['gray', 'Repos'];
  return null;
};

/** Small line under the shift: "05:53 → 14:04 · HS 1 h 40", "Entrée 13:56 · en cours". */
export const punchLine = (d: ProfileDay): string | undefined => {
  const p = d.punches;
  if (!p || p.status === 'upcoming') return undefined;
  if (p.status === 'none') return 'Aucun pointage';
  if (p.status === 'inProgress') return `Entrée ${fmtPunch(p.in!)} · en cours`;
  const line = `${p.in === undefined ? '—' : fmtPunch(p.in)} → ${p.out === undefined ? '—' : fmtPunch(p.out)}`;
  return d.overtime ? `${line} · HS ${fmtDiff(d.overtime).slice(1)}` : line;
};

/** Where the day's schedule comes from: a model (and the cycle day) or a manual change. */
export const dayOrigin = (d: ProfileDay, emp: Employee, assignments: ModelAssignment[], models: PlanningModel[]) => {
  const entry = d.view.kind === 'shift' || d.view.kind === 'rest' ? d.view.entry : undefined;
  if (!entry) return undefined;
  const draft = entry.status === 'draft' ? ' · brouillon' : '';
  if (entry.manual) return `Modification manuelle · ${entry.author}${draft}`;
  const a = assignments.find((x) => x.employeeId === emp.id && !x.draft && x.startDate <= d.date && (!x.endDate || x.endDate >= d.date));
  const model = a && models.find((m) => m.id === a.modelId);
  if (!a || !model) return `Planning manuel${draft}`;
  return `Modèle « ${model.name} » · jour ${cycleIndexOf(d.date, a, model.cycleDays, emp.hireDate) + 1} du cycle${draft}`;
};

export type PeriodStatus = 'ended' | 'current' | 'upcoming' | 'draft';

export const periodStatus = (a: ModelAssignment): PeriodStatus =>
  a.draft ? 'draft' : a.endDate && a.endDate < TODAY ? 'ended' : a.startDate > TODAY ? 'upcoming' : 'current';

/** "31/05 → 31/10/2026", "01/11/2026 → …" */
export const periodDates = (a: ModelAssignment) => {
  if (!a.endDate) return `${fmtDate(a.startDate, 'DD/MM/YYYY')} → …`;
  return `${fmtDate(a.startDate, a.startDate.slice(0, 4) === a.endDate.slice(0, 4) ? 'DD/MM' : 'DD/MM/YYYY')} → ${fmtDate(a.endDate, 'DD/MM/YYYY')}`;
};

/** Punch status icon in the calendar cell (legend: Aucun pointage · Pointage manquant · En poste). */
export const cellPunchIcon = (d: ProfileDay): 'none' | 'missing' | 'onSite' | null => {
  switch (d.punches?.status) {
    case 'none': return 'none';
    case 'missing': return 'missing';
    case 'inProgress': return 'onSite';
    default: return null;
  }
};

/** "Absences" (days without any punch) and "Pointages manquants" for the visible month. */
export const monthCounts = (days: ProfileDay[]) => ({
  absences: days.filter((d) => d.punches?.status === 'none').length,
  missing: days.filter((d) => d.punches?.status === 'missing').length,
});

/** Badge of the "Pointages" block: heures sup., missing punch, else the punch status. */
export const punchBadge = (d: ProfileDay): [BadgeTone, string] | undefined => {
  if (d.overtime) return ['brand', `HS ${fmtDiff(d.overtime)}`];
  if (d.punches?.status === 'missing') return ['warning', '1 manquant'];
  return undefined;
};
