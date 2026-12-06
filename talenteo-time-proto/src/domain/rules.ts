import type { Shift } from '../data/types';

// ---- Shift form validation ----
export const validateShiftCode = (code: string, shifts: Shift[], selfId?: string): string | null => {
  const c = code.trim().toUpperCase();
  if (!c) return 'Le code est obligatoire.';
  if (c.length > 4) return 'Le code fait 4 caractères au maximum.';
  if (!/^[A-Z0-9]+$/.test(c)) return 'Lettres et chiffres uniquement.';
  if (shifts.some((s) => s.id !== selfId && s.code.toUpperCase() === c)) return `Le code « ${c} » est déjà utilisé.`;
  return null;
};

/** A free code derived from `code` (for duplicates): "M" → "M2". */
export const freeCode = (code: string, shifts: Shift[]) => {
  const taken = new Set(shifts.map((s) => s.code.toUpperCase()));
  for (let i = 2; i < 100; i++) {
    const c = `${code.slice(0, 4 - String(i).length)}${i}`.toUpperCase();
    if (!taken.has(c)) return c;
  }
  return code;
};
