export type ShiftColor =
  | 'green' | 'yellow' | 'orange' | 'blueLight' | 'blue' | 'indigo' | 'fuchsia' | 'pink';

export interface Period { start: string; end: string } // "HH:mm"

export interface HistoryEntry {
  date: string; // "YYYY-MM-DD"
  author: string;
  title: string;
  changes: string[]; // "Champ : ancien → nouveau"
  note?: string; // highlighted key-figure box
}

export interface Shift {
  id: string;
  code: string;
  name: string;
  color: ShiftColor;
  start: string; // "HH:mm" — end < start means it ends the next day
  end: string;
  periods?: Period[]; // split shifts (e.g. CMS); overrides start/end for calculations
  breakMin: number;
  paidBreak: boolean;
  toleranceInMin: number;
  toleranceOutMin: number;
  active: boolean;
  archived: boolean;
  system?: boolean; // "Repos"
  history: HistoryEntry[];
}

export const REST = 'REST' as const;
export type CycleDay = string | typeof REST | null; // shift id, rest, or not yet set (editor only)

export interface PlanningModel {
  id: string;
  name: string;
  cycleDays: number; // 7–100
  days: CycleDay[];
  status: 'active' | 'archived';
  externalEmployees?: number; // employees outside the prototype's visible scope (to match Figma counts)
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  team: string;
  site: string;
  department: string;
  matricule: string;
  hireDate: string;
  contractEnd?: string;
  weeklyHours: number;
  avatarUrl?: string;
}

export interface ModelAssignment {
  id: string;
  employeeId: string;
  modelId: string;
  startDate: string;
  endDate?: string;
  anchor: 'commonDate' | 'hireDate';
  firstCycleDay: number; // 1-based
  /** Prepared but not published yet ("Brouillon" period on the employee profile). */
  draft?: boolean;
  /** "Affecté par" on the profile: who assigned it and when it was published (or created, for a draft). */
  author?: string;
  assignedOn?: string;
}

export type EntryKind = 'shift' | 'rest' | 'unplanned';

export interface ScheduleEntry {
  id: string; // `${employeeId}_${date}` — one entry per employee and day
  employeeId: string;
  date: string; // "YYYY-MM-DD"
  shiftIds: string[]; // max 2, must not overlap
  kind: EntryKind;
  status: 'published' | 'draft';
  previous?: { shiftIds: string[]; kind: EntryKind }; // what was published before the draft
  manual?: boolean; // edited by hand (kept by "Conserver les modifications manuelles")
  author: string;
}

export interface Absence {
  employeeId: string;
  from: string;
  to: string;
  type: string;
  daysCounted: number;
  /** Pending requests show in "Mon planning" only; the manager planning shows validated leave. */
  status?: 'validated' | 'pending'; // default: validated
  validatedBy?: string; // "Samir K. (RH)"
  validatedOn?: string; // "YYYY-MM-DD"
  balanceAfter?: number; // days left once this leave is taken
  replacementId?: string;
  note?: string;
  attachment?: string; // file name
}
