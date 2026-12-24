import { status } from '../theme';
import { fmtDate } from '../domain/time';
import type { Absence } from '../data/types';

/** Leave is green (like the legend "Congé / absence validé"), sickness purple, unjustified absence red. */
export function absenceTone(type: string) {
  const t = type.toLowerCase();
  if (t.includes('maladie')) return status.purple;
  if (t.includes('injustifi')) return status.error;
  return status.success;
}

/** "16–17 nov." · "17 nov." · "30 nov. – 2 déc." */
export function fmtAbsenceDates(a: Pick<Absence, 'from' | 'to'>) {
  if (a.from === a.to) return fmtDate(a.from, 'D MMM');
  return a.from.slice(0, 7) === a.to.slice(0, 7)
    ? `${fmtDate(a.from, 'D')}–${fmtDate(a.to, 'D MMM')}`
    : `${fmtDate(a.from, 'D MMM')} – ${fmtDate(a.to, 'D MMM')}`;
}
