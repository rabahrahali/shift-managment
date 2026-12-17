import dayjs from 'dayjs';
import type { Absence, Employee, Shift } from '../../data/types';
import { isOutOfContract } from '../../domain/planning';
import type { PlanningIndex } from '../../domain/planning';
import { entryId, publishedValue } from '../../domain/schedule';
import { HOLIDAYS } from '../../domain/time';

/** The employee prototyped in "Mon espace" (Amina Bouzid, Atelier A). */
export const ME_ID = 'e3';

export type MyDay =
  | { kind: 'shift'; shifts: Shift[] }
  | { kind: 'leave'; absence: Absence }
  | { kind: 'holiday'; name: string }
  | { kind: 'rest' }
  | { kind: 'none' } // nothing published (or out of contract)

/**
 * What the employee sees for a day. Only what the manager published counts:
 * drafts stay invisible until they are published. Congé > shift > férié > repos.
 */
export const myDay = (idx: PlanningIndex, emp: Employee, date: string): MyDay => {
  if (isOutOfContract(emp, date) || date < emp.hireDate) return { kind: 'none' };
  // The employee also sees their own pending requests.
  const absence = idx.absences.find((a) => a.employeeId === emp.id && a.from <= date && a.to >= date);
  if (absence) return { kind: 'leave', absence };
  const v = publishedValue(idx.entries.get(entryId(emp.id, date)));
  if (v.kind === 'shift') {
    const shifts = v.shiftIds.map((id) => idx.shifts.get(id)).filter((s): s is Shift => !!s);
    if (shifts.length) return { kind: 'shift', shifts };
  }
  if (HOLIDAYS[date]) return { kind: 'holiday', name: HOLIDAYS[date] };
  if (v.kind === 'rest') return { kind: 'rest' };
  return { kind: 'none' };
};

/** Title of the day: shift name(s), Repos, Congé, Férié. */
export const myDayLabel = (d: MyDay) =>
  d.kind === 'shift' ? d.shifts.map((s) => s.name).join(' + ')
    : d.kind === 'leave' ? d.absence.type
      : d.kind === 'holiday' ? 'Férié'
        : d.kind === 'rest' ? 'Repos'
          : 'Aucun horaire publié';

/** "16 → 18 nov. · en attente" */
export const leaveRange = (a: Absence) => {
  const from = dayjs(a.from);
  const to = dayjs(a.to);
  const range = from.month() === to.month() ? `${from.format('D')} → ${to.format('D MMM')}` : `${from.format('D MMM')} → ${to.format('D MMM')}`;
  return a.status === 'pending' ? `${range} · en attente` : range;
};
