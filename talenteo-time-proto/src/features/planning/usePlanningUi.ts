import { create } from 'zustand';
import { TODAY, startOfMonth } from '../../domain/time';

export type Selection = { type: 'cell'; employeeId: string; date: string } | { type: 'day'; date: string } | null;

export interface Filters { site: string; department: string; team: string; withoutPlanning: boolean }

/** Planning screen UI state (not persisted). */
interface PlanningUi {
  view: 'week' | 'month';
  weekStart: string; // Sunday
  month: string; // YYYY-MM-01, for the month view
  mobileDay: string;
  selection: Selection;
  paintId: string | null; // shift id (or REST) used to paint cells
  /** Empty cell whose + was clicked: the shift select opens until a shift is picked for it. */
  pending: { employeeId: string; date: string } | null;
  search: string;
  filters: Filters;
  checked: string[]; // employee ids
  assign: { open: boolean; startDate?: string; key: number };
  publishOpen: boolean;
  set: (patch: Partial<Omit<PlanningUi, 'set'>>) => void;
}

export const usePlanningUi = create<PlanningUi>((set) => ({
  // The week / month choice is remembered between visits.
  view: localStorage.getItem('talenteo-planning-view') === 'month' ? 'month' : 'week',
  weekStart: TODAY,
  month: startOfMonth(TODAY),
  mobileDay: TODAY,
  selection: null,
  paintId: null,
  pending: null,
  search: '',
  filters: { site: '', department: '', team: '', withoutPlanning: false },
  checked: [],
  assign: { open: false, key: 0 },
  publishOpen: false,
  set: (patch) => set(patch),
}));
