import type { Shift, ShiftColor } from '../../data/types';
import type { ShiftInput } from '../../store/useAppStore';

export interface ShiftForm {
  name: string;
  code: string;
  color: ShiftColor;
  start: string;
  end: string;
  split: boolean; // "Horaire coupé": second period
  start2: string;
  end2: string;
  breakMin: number;
  paidBreak: boolean;
  toleranceInMin: number;
  toleranceOutMin: number;
  active: boolean;
}

export type ShiftFormErrors = Partial<Record<'name' | 'code' | 'start' | 'end' | 'start2' | 'end2', string>>;

export const emptyForm: ShiftForm = {
  name: '', code: '', color: 'blue', start: '09:00', end: '17:00', split: false, start2: '', end2: '',
  breakMin: 60, paidBreak: false, toleranceInMin: 10, toleranceOutMin: 10, active: true,
};

export const formFromShift = (s?: Shift): ShiftForm => {
  if (!s) return { ...emptyForm };
  const [p1, p2] = s.periods ?? [];
  return {
    name: s.name, code: s.code, color: s.color,
    start: p1?.start ?? s.start, end: p1?.end ?? s.end, split: !!p2, start2: p2?.start ?? '', end2: p2?.end ?? '',
    breakMin: s.breakMin, paidBreak: s.paidBreak, toleranceInMin: s.toleranceInMin, toleranceOutMin: s.toleranceOutMin, active: s.active,
  };
};

/** Shape used by the time helpers (works for the live preview too). */
export const formTiming = (f: ShiftForm) => ({
  start: f.start,
  end: f.split && f.end2 ? f.end2 : f.end,
  periods: f.split && f.start2 && f.end2 ? [{ start: f.start, end: f.end }, { start: f.start2, end: f.end2 }] : undefined,
  breakMin: f.breakMin,
  paidBreak: f.paidBreak,
});

export const toInput = (f: ShiftForm, id?: string): ShiftInput => ({
  id,
  name: f.name.trim(),
  code: f.code.trim().toUpperCase(),
  color: f.color,
  ...formTiming(f),
  toleranceInMin: f.toleranceInMin,
  toleranceOutMin: f.toleranceOutMin,
  active: f.active,
});
