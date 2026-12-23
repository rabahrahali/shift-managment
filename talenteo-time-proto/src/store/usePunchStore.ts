import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ManualPunch } from '../domain/punches';

interface PunchState {
  /** Manual punches by `${employeeId}_${date}` (the planned day they belong to). */
  manual: Record<string, ManualPunch>;
  savePunch: (employeeId: string, date: string, punch: ManualPunch) => void;
}

/** Punches entered by hand in the cell panel. Kept apart from the planning data and its undo history. */
export const usePunchStore = create<PunchState>()(
  persist(
    (set) => ({
      manual: {},
      savePunch: (employeeId, date, punch) => set((s) => {
        const key = `${employeeId}_${date}`;
        if (punch.cleared) return { manual: { ...s.manual, [key]: { cleared: true, comment: punch.comment } } };
        const prev = s.manual[key]?.cleared ? undefined : s.manual[key];
        // A second entry completes the first one (e.g. the exit after the arrival).
        const merged: ManualPunch = {
          inDate: punch.inDate ?? prev?.inDate, inTime: punch.inTime ?? prev?.inTime,
          outDate: punch.outDate ?? prev?.outDate, outTime: punch.outTime ?? prev?.outTime,
          comment: punch.comment || prev?.comment || '',
          inComment: punch.inComment ?? prev?.inComment, outComment: punch.outComment ?? prev?.outComment,
        };
        return { manual: { ...s.manual, [key]: merged } };
      }),
    }),
    { name: 'talenteo-time-proto-punches' },
  ),
);
