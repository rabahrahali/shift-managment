import type { Employee } from '../../data/types';

/** "Regrouper par": how the planning rows are grouped. */
export type GroupBy = 'none' | 'site' | 'department' | 'team';

export const GROUP_OPTIONS: { value: GroupBy; label: string }[] = [
  { value: 'none', label: 'Aucun regroupement' },
  { value: 'site', label: 'Établissement' },
  { value: 'department', label: 'Département' },
  { value: 'team', label: 'Équipe' },
];

export const GROUP_KEY = 'talenteo-planning-group';

export interface EmployeeGroup {
  /** Empty when the rows are not grouped (no header is shown). */
  key: string;
  /** "Siège Alger · Production — Atelier A" */
  label: string;
  /** Mobile: "Production · Atelier A" */
  short: string;
  /** Employees of the group in the whole filtered list (the page may show only part of them). */
  count: number;
  employees: Employee[];
}

const parts = (e: Employee, by: GroupBy) =>
  by === 'site' ? [e.site] : by === 'department' ? [e.site, e.department] : [e.site, e.department, e.team];

const groupKey = (e: Employee, by: GroupBy) => `${by}:${parts(e, by).join('|')}`;

function labels(e: Employee, by: GroupBy): [string, string] {
  if (by === 'site') return [e.site, e.site];
  if (by === 'department') return [`${e.site} · ${e.department}`, e.department];
  return [`${e.site} · ${e.department} — ${e.team}`, `${e.department} · ${e.team}`];
}

/** Puts the employees of a group next to each other (groups in alphabetical order, rows keep their order). */
export function sortForGrouping(employees: Employee[], by: GroupBy): Employee[] {
  if (by === 'none') return employees;
  return employees
    .map((e, i) => ({ e, i, k: parts(e, by).join('\u0000') }))
    .sort((a, b) => a.k.localeCompare(b.k, 'fr') || a.i - b.i)
    .map((x) => x.e);
}

/** Splits the rows shown (`page`) into groups; `all` (the filtered list) gives each group's count. */
export function groupEmployees(page: Employee[], all: Employee[], by: GroupBy): EmployeeGroup[] {
  if (by === 'none') return [{ key: '', label: '', short: '', count: page.length, employees: page }];
  const counts = new Map<string, number>();
  for (const e of all) counts.set(groupKey(e, by), (counts.get(groupKey(e, by)) ?? 0) + 1);
  const groups: EmployeeGroup[] = [];
  for (const e of page) {
    const key = groupKey(e, by);
    let g = groups.find((x) => x.key === key);
    if (!g) {
      const [label, short] = labels(e, by);
      g = { key, label, short, count: counts.get(key) ?? 0, employees: [] };
      groups.push(g);
    }
    g.employees.push(e);
  }
  return groups;
}
