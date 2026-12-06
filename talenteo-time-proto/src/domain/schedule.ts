import type { EntryKind, ScheduleEntry } from '../data/types';

export interface DayValue { kind: EntryKind; shiftIds: string[] }

export const entryId = (employeeId: string, date: string) => `${employeeId}_${date}`;

const same = (a: DayValue, b: DayValue) =>
  a.kind === b.kind && a.shiftIds.length === b.shiftIds.length && a.shiftIds.every((id, i) => id === b.shiftIds[i]);

/** What is published for this day (ignoring any draft). */
export const publishedValue = (e?: ScheduleEntry): DayValue =>
  !e ? { kind: 'unplanned', shiftIds: [] }
    : e.status === 'draft' ? (e.previous ?? { kind: 'unplanned', shiftIds: [] }) as DayValue
      : { kind: e.kind, shiftIds: e.shiftIds };

/**
 * Every edit creates a draft that remembers what was published.
 * Going back to the published value turns the entry back into a published one.
 */
export const draftChange = (
  existing: ScheduleEntry | undefined, employeeId: string, date: string, next: DayValue, author: string, manual: boolean,
): ScheduleEntry => {
  const published = publishedValue(existing);
  const id = entryId(employeeId, date);
  if (same(published, next)) {
    return { id, employeeId, date, ...published, status: 'published', author: existing?.author ?? author, manual: existing?.manual };
  }
  return { id, employeeId, date, ...next, status: 'draft', previous: published, manual, author };
};

/** Kind of change shown in the publish dialog. */
export const changeType = (e: ScheduleEntry): 'Ajout' | 'Suppression' | 'Modification' => {
  const before = e.previous?.kind ?? 'unplanned';
  if (before === 'unplanned' && e.kind !== 'unplanned') return 'Ajout';
  if (e.kind === 'unplanned' && before !== 'unplanned') return 'Suppression';
  return 'Modification';
};
