import { create } from 'zustand';
import { TODAY } from '../../domain/time';

export type Selection = { type: 'cell'; employeeId: string; date: string } | { type: 'day'; date: string } | null;

export interface Filters { site: string; department: string; team: string; withoutPlanning: boolean }

/** Planning screen UI state (not persisted). */
interface PlanningUi {
  weekStart: string; // Sunday
  mobileDay: string;
  selection: Selection;
  paintId: string | null; // shift id (or REST) used to paint cells
  search: string;
  filters: Filters;
  checked: string[]; // employee ids
  collapsed: string[]; // group keys
  assign: { open: boolean; startDate?: string; key: number };
  publishOpen: boolean;
  set: (patch: Partial<Omit<PlanningUi, 'set'>>) => void;
}

export const usePlanningUi = create<PlanningUi>((set) => ({
  weekStart: TODAY,
  mobileDay: TODAY,
  selection: null,
  paintId: null,
  search: '',
  filters: { site: '', department: '', team: '', withoutPlanning: false },
  checked: [],
  collapsed: [],
  assign: { open: false, key: 0 },
  publishOpen: false,
  set: (patch) => set(patch),
}));
