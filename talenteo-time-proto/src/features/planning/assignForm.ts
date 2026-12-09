import { REST } from '../../data/types';
import type { Employee, PlanningModel, Shift } from '../../data/types';
import { diffDays } from '../../domain/time';

export interface AssignForm {
  modelId: string;
  startDate: string;
  endDate: string;
  firstCycleDay: number; // 1-based, falls on startDate
  site: string;
  departments: string[];
  teams: string[];
  onlyChecked: boolean; // employees ticked in the planning grid
  keepManual: boolean;
  excluded: string[]; // employees unticked in step 3
}

export const matches = (f: AssignForm, e: Employee, checked: string[]) =>
  (!f.site || e.site === f.site)
  && (!f.departments.length || f.departments.includes(e.department))
  && (!f.teams.length || f.teams.includes(e.team))
  && (!f.onlyChecked || checked.includes(e.id));

/** Employees hired after the common start date begin at their hire date. */
export const effectiveStart = (f: AssignForm, e: Employee) => (e.hireDate > f.startDate ? e.hireDate : f.startDate);

/** Cycle day (1-based) that falls on `date`, the cycle being anchored on the common start date. */
export const cycleDayAt = (f: AssignForm, date: string, cycleDays: number) =>
  ((((f.firstCycleDay - 1 + diffDays(date, f.startDate)) % cycleDays) + cycleDays) % cycleDays) + 1;

export const dayCode = (model: PlanningModel | undefined, day: number, shifts: Shift[]) => {
  const v = model?.days[day - 1];
  return v === REST ? 'Repos' : shifts.find((s) => s.id === v)?.code ?? '—';
};
