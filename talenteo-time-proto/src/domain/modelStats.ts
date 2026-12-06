import { REST } from '../data/types';
import type { CycleDay, Shift } from '../data/types';
import { workedMin } from './time';

export interface DistributionRow { key: string; shift?: Shift; days: number; minutes: number }

export interface ModelStats {
  cycleMin: number; // worked minutes over the whole cycle
  weeklyMin: number; // average per week
  workDays: number;
  restDays: number;
  emptyDays: number[]; // 1-based day numbers without a shift
  distribution: DistributionRow[]; // shifts in order of first use, then rest, then empty
}

export const modelStats = (days: CycleDay[], shifts: Shift[]): ModelStats => {
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const rows = new Map<string, DistributionRow>();
  let cycleMin = 0;
  const emptyDays: number[] = [];
  days.forEach((d, i) => {
    if (d == null) { emptyDays.push(i + 1); return; }
    const shift = d === REST ? undefined : byId.get(d);
    const minutes = shift ? workedMin(shift) : 0;
    cycleMin += minutes;
    const row = rows.get(d) ?? { key: d, shift, days: 0, minutes: 0 };
    row.days += 1;
    row.minutes += minutes;
    rows.set(d, row);
  });
  const rest = rows.get(REST);
  rows.delete(REST);
  const distribution = [...rows.values()];
  if (rest) distribution.push(rest);
  if (emptyDays.length) distribution.push({ key: 'EMPTY', days: emptyDays.length, minutes: 0 });
  return {
    cycleMin,
    weeklyMin: days.length ? cycleMin / (days.length / 7) : 0,
    workDays: days.filter((d) => d != null && d !== REST).length,
    restDays: rest?.days ?? 0,
    emptyDays,
    distribution,
  };
};

/** "Le jour 14 n'a pas d'horaire." / "Les jours 3 et 14 n'ont pas d'horaire." */
export const emptyDaysMessage = (empty: number[]) => {
  if (empty.length === 1) return `Le jour ${empty[0]} n’a pas d’horaire.`;
  const list = empty.length > 4 ? `${empty.slice(0, 4).join(', ')}…` : `${empty.slice(0, -1).join(', ')} et ${empty[empty.length - 1]}`;
  return `Les jours ${list} n’ont pas d’horaire.`;
};
