import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createSeed } from '../data/seed';
import type { AppData } from '../data/seed';
import type { Absence, ModelAssignment, PlanningModel, Shift } from '../data/types';
import { CURRENT_USER, creationEntry, diffShift } from '../domain/history';
import { draftChange, entryId } from '../domain/schedule';
import type { DayValue } from '../domain/schedule';
import { generateModelDays } from '../domain/applyModel';
import { addDays, PLANNING_HORIZON, TODAY } from '../domain/time';
import { freeCode } from '../domain/rules';

export type ShiftInput = Omit<Shift, 'id' | 'history' | 'archived'> & { id?: string };
export type ModelInput = Pick<PlanningModel, 'name' | 'cycleDays' | 'days'> & { id?: string };

export interface ApplyModelInput {
  modelId: string;
  employeeIds: string[];
  startDate: string;
  endDate?: string;
  until: string; // with no end date, generation runs to the later of this and PLANNING_HORIZON
  anchor: ModelAssignment['anchor'];
  firstCycleDay: number;
  keepManual: boolean;
}

type Snapshot = Pick<AppData, 'schedule' | 'assignments'>;
interface HistoryState { past: Snapshot[]; future: Snapshot[]; batching: boolean; batchRecorded: boolean }
const HISTORY_LIMIT = 50;

/**
 * Undo / redo of planning edits. Session only (not persisted): after a reload the drafts stay
 * but there is nothing to undo. A batch (one paint drag, one assignment) is a single step.
 */
export const usePlanningHistory = create<HistoryState>(() => ({ past: [], future: [], batching: false, batchRecorded: false }));
export const beginHistoryBatch = () => { if (!usePlanningHistory.getState().batching) usePlanningHistory.setState({ batching: true, batchRecorded: false }); };
export const endHistoryBatch = () => usePlanningHistory.setState({ batching: false, batchRecorded: false });
const clearHistory = () => usePlanningHistory.setState({ past: [], future: [] });

const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

interface AppState extends AppData {
  reset: () => void;
  // Shifts
  saveShift: (input: ShiftInput) => Shift;
  duplicateShift: (id: string) => Shift;
  archiveShift: (id: string) => void;
  restoreShift: (id: string) => void;
  deleteShift: (id: string) => void;
  // Planning models
  saveModel: (input: ModelInput) => PlanningModel;
  setModelStatus: (id: string, status: PlanningModel['status']) => void;
  deleteModel: (id: string) => void;
  // Planning
  setDay: (employeeId: string, date: string, next: DayValue) => void;
  setDays: (cells: { employeeId: string; date: string }[], next: DayValue) => void;
  applyModel: (input: ApplyModelInput) => number;
  publish: (entryIds: string[]) => void;
  /** Every draft goes back to its last published value. */
  discardDrafts: () => void;
  /** Employee cancels a pending leave request (Mon planning). */
  cancelAbsence: (employeeId: string, from: string) => void;
  /** "Déclarer" in the cell panel: a leave or absence entered by the manager (validated at once). */
  addAbsence: (absence: Absence) => void;
  /** Removes a draft (not yet published) model assignment from an employee profile. */
  removeDraftAssignment: (id: string) => void;
  undo: () => void;
  redo: () => void;
}

/** Bump when the seed or the data shape changes: stored data is then replaced by the seed. */
const DATA_VERSION = 7;

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const record = () => {
        const h = usePlanningHistory.getState();
        if (h.batching && h.batchRecorded) return;
        const { schedule, assignments } = get();
        usePlanningHistory.setState({ past: [...h.past, { schedule, assignments }].slice(-HISTORY_LIMIT), future: [], batchRecorded: h.batching });
      };
      return {
      ...createSeed(),
      reset: () => { clearHistory(); set(createSeed()); },

      saveShift: (input) => {
        const prev = input.id ? get().shifts.find((s) => s.id === input.id) : undefined;
        const base: Shift = prev
          ? { ...prev, ...input, id: prev.id }
          : { ...input, id: uid('shift'), archived: false, history: [] };
        if (!base.periods?.length) delete base.periods;
        const entry = prev ? diffShift(prev, base) : creationEntry(base);
        const shift = { ...base, history: entry ? [entry, ...base.history] : base.history };
        set((s) => ({ shifts: prev ? s.shifts.map((x) => (x.id === shift.id ? shift : x)) : [...s.shifts, shift] }));
        return shift;
      },
      duplicateShift: (id) => {
        const src = get().shifts.find((s) => s.id === id)!;
        const copy: Shift = { ...structuredClone(src), id: uid('shift'), name: `${src.name} (copie)`, code: freeCode(src.code, get().shifts), archived: false, system: false, history: [] };
        copy.history = [creationEntry(copy)];
        set((s) => ({ shifts: [...s.shifts, copy] }));
        return copy;
      },
      archiveShift: (id) => set((s) => ({ shifts: s.shifts.map((x) => (x.id === id ? { ...x, archived: true } : x)) })),
      restoreShift: (id) => set((s) => ({ shifts: s.shifts.map((x) => (x.id === id ? { ...x, archived: false } : x)) })),
      deleteShift: (id) => set((s) => ({ shifts: s.shifts.filter((x) => x.id !== id) })),

      saveModel: (input) => {
        const prev = input.id ? get().models.find((m) => m.id === input.id) : undefined;
        const model: PlanningModel = prev
          ? { ...prev, name: input.name, cycleDays: input.cycleDays, days: input.days }
          : { id: uid('mdl'), name: input.name, cycleDays: input.cycleDays, days: input.days, status: 'active' };
        set((s) => ({ models: prev ? s.models.map((m) => (m.id === model.id ? model : m)) : [...s.models, model] }));
        return model;
      },
      setModelStatus: (id, status) => set((s) => ({ models: s.models.map((m) => (m.id === id ? { ...m, status } : m)) })),
      deleteModel: (id) => set((s) => ({ models: s.models.filter((m) => m.id !== id) })),

      setDay: (employeeId, date, next) => get().setDays([{ employeeId, date }], next),
      setDays: (cells, next) => { record(); set((s) => {
        const byId = new Map(s.schedule.map((e) => [e.id, e]));
        for (const c of cells) {
          const id = entryId(c.employeeId, c.date);
          byId.set(id, draftChange(byId.get(id), c.employeeId, c.date, next, CURRENT_USER, true));
        }
        return { schedule: [...byId.values()] };
      }); },
      applyModel: (p) => {
        record();
        const { models, employees, schedule } = get();
        const model = models.find((m) => m.id === p.modelId)!;
        const byId = new Map(schedule.map((e) => [e.id, e]));
        let assignments = get().assignments;
        let changed = 0;
        for (const employeeId of p.employeeIds) {
          const emp = employees.find((e) => e.id === employeeId)!;
          // The new assignment replaces the employee's current one from the start date.
          assignments = assignments.flatMap((a) => {
            if (a.employeeId !== employeeId) return [a];
            if (a.startDate >= p.startDate) return [];
            return !a.endDate || a.endDate >= p.startDate ? [{ ...a, endDate: addDays(p.startDate, -1) }] : [a];
          });
          assignments.push({ id: uid('asg'), employeeId, modelId: p.modelId, startDate: p.startDate, endDate: p.endDate, anchor: p.anchor, firstCycleDay: p.firstCycleDay, author: CURRENT_USER, assignedOn: TODAY });
          for (const g of generateModelDays(model, p, emp, p.startDate, p.endDate ?? (p.until > PLANNING_HORIZON ? p.until : PLANNING_HORIZON))) {
            const id = entryId(employeeId, g.date);
            const ex = byId.get(id);
            if (p.keepManual && ex?.manual) continue;
            const next = draftChange(ex, employeeId, g.date, { kind: g.kind, shiftIds: g.shiftIds }, CURRENT_USER, false);
            if (next.status === 'draft' && (ex?.status !== 'draft' || ex.kind !== next.kind || ex.shiftIds.join() !== next.shiftIds.join())) changed++;
            byId.set(id, next);
          }
        }
        set({ schedule: [...byId.values()], assignments });
        return changed;
      },
      publish: (ids) => { clearHistory(); set((s) => {
        const set_ = new Set(ids);
        return {
          schedule: s.schedule.map((e) => (set_.has(e.id) && e.status === 'draft'
            ? { ...e, status: 'published' as const, previous: undefined }
            : e)),
        };
      }); },
      removeDraftAssignment: (id) => set((s) => ({ assignments: s.assignments.filter((a) => !(a.id === id && a.draft)) })),
      addAbsence: (absence) => set((s) => ({ absences: [...s.absences, absence] })),
      cancelAbsence: (employeeId, from) => set((s) => ({ absences: s.absences.filter((a) => !(a.employeeId === employeeId && a.from === from && a.status === 'pending')) })),
      discardDrafts: () => {
        clearHistory();
        set((s) => ({
          schedule: s.schedule.flatMap((e) => {
            if (e.status !== 'draft') return [e];
            if (!e.previous || e.previous.kind === 'unplanned') return [];
            return [{ ...e, ...e.previous, status: 'published' as const, previous: undefined, manual: undefined }];
          }),
        }));
      },
      undo: () => {
        const h = usePlanningHistory.getState();
        const prev = h.past[h.past.length - 1];
        if (!prev) return;
        const { schedule, assignments } = get();
        usePlanningHistory.setState({ past: h.past.slice(0, -1), future: [...h.future, { schedule, assignments }] });
        set(prev);
      },
      redo: () => {
        const h = usePlanningHistory.getState();
        const next = h.future[h.future.length - 1];
        if (!next) return;
        const { schedule, assignments } = get();
        usePlanningHistory.setState({ future: h.future.slice(0, -1), past: [...h.past, { schedule, assignments }] });
        set(next);
      },
    };
    },
    {
      name: 'talenteo-time-proto',
      version: DATA_VERSION,
      migrate: (persisted, version) => {
        // v3 → v4 only adds employee photos: keep the user's data, copy the seed's avatarUrl.
        if (version === 3 && persisted && typeof persisted === 'object') {
          const state = persisted as AppState;
          const photos = new Map(createSeed().employees.map((e) => [e.id, e.avatarUrl]));
          return { ...state, employees: state.employees.map((e) => ({ ...e, avatarUrl: e.avatarUrl ?? photos.get(e.id) })) };
        }
        return createSeed() as AppState; // any older shape: start again from the seed
      },
    },
  ),
);
