import { punchMinutes, punchParts } from '../../domain/punches';
import type { ManualPunch, PunchSummary } from '../../domain/punches';
import type { PunchDraft, PunchErrors } from './PunchSection';

/** "Modifier les heures travaillées" form, prefilled with the badge punches (or the planned times). */
export const startPunchDraft = (date: string, p: PunchSummary): PunchDraft => {
  const a = punchParts(date, p.in ?? p.start);
  const b = punchParts(date, p.out ?? p.end);
  return { inDate: a.date, inTime: a.time, outDate: b.date, outTime: b.time, comment: '', inNote: p.inComment ?? '', outNote: p.outComment ?? '' };
};

/**
 * Checks the form. When valid, returns the manual punch to store (only what differs
 * from the badge data) and a short description of what was entered, for the toast.
 */
export const checkPunchDraft = (date: string, d: PunchDraft, p: PunchSummary):
  { errors: PunchErrors } | { punch: ManualPunch; what: string } => {
  const errors: PunchErrors = {};
  if (d.cleared) {
    if (!d.comment.trim()) return { errors: { comment: 'Indiquez la raison de la suppression (elle est tracée).' } };
    return { punch: { cleared: true, comment: d.comment.trim() }, what: 'pointages supprimés' };
  }
  if (!d.inDate) errors.inDate = 'Date requise';
  if (!d.inTime) errors.inTime = 'Heure requise';
  if (!d.outDate) errors.outDate = 'Date requise';
  if (!d.outTime) errors.outTime = 'Heure requise';
  if (!d.comment.trim()) errors.comment = 'Indiquez la raison de la saisie (elle est tracée).';
  const inMin = d.inDate && d.inTime ? punchMinutes(date, d.inDate, d.inTime) : undefined;
  const outMin = d.outDate && d.outTime ? punchMinutes(date, d.outDate, d.outTime) : undefined;
  if (inMin !== undefined && outMin !== undefined && outMin <= inMin) errors.outTime = 'Le départ doit suivre l’arrivée.';
  if (Object.keys(errors).length) return { errors };
  const punch: ManualPunch = { comment: d.comment.trim() };
  const changedIn = inMin !== p.in;
  const changedOut = outMin !== p.out;
  if (changedIn) { punch.inDate = d.inDate; punch.inTime = d.inTime; }
  if (changedOut) { punch.outDate = d.outDate; punch.outTime = d.outTime; }
  // Notes on one punch are kept even when its time did not change.
  if ((d.inNote ?? '').trim() !== (p.inComment ?? '')) punch.inComment = d.inNote?.trim() ?? '';
  if ((d.outNote ?? '').trim() !== (p.outComment ?? '')) punch.outComment = d.outNote?.trim() ?? '';
  const what = changedIn && changedOut ? 'arrivée et départ saisis' : changedIn ? 'arrivée saisie' : changedOut ? 'départ saisi' : 'commentaire ajouté';
  return { punch, what };
};
