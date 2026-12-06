import type { HistoryEntry, Shift } from '../data/types';
import { TODAY, fmtBreak, fmtDuration, fmtRange, isOvernight, workedMin } from './time';

export const CURRENT_USER = 'Samir K.';

const colorNames: Record<Shift['color'], string> = {
  green: 'Vert', yellow: 'Jaune', orange: 'Orange', blueLight: 'Bleu clair', blue: 'Bleu',
  indigo: 'Indigo', fuchsia: 'Fuchsia', pink: 'Rose',
};

const range = (s: Shift) => `${fmtRange(s)}${isOvernight(s) ? ' (+1)' : ''}`;

/** Prototype "now": the fixed today + the real clock time. */
export const nowStamp = () => `${TODAY}T${new Date().toTimeString().slice(0, 5)}`;

export const creationEntry = (s: Shift): HistoryEntry => ({
  date: nowStamp(),
  author: CURRENT_USER,
  title: 'Création de l’horaire',
  changes: [
    `Code : ${s.code}`,
    `Plage horaire : ${range(s)}`,
    `Pause : ${fmtBreak(s.breakMin)}${s.paidBreak ? ' (payée)' : ''}`,
    `Tolérances : ${s.toleranceInMin} min à l’arrivée · ${s.toleranceOutMin} min au départ`,
  ],
  note: `Temps travaillé : ${fmtDuration(workedMin(s))}`,
});

/** History entry describing what changed between two versions of a shift, or null. */
export const diffShift = (a: Shift, b: Shift): HistoryEntry | null => {
  const changes: { group: string; line: string }[] = [];
  const add = (group: string, label: string, x: string, y: string) => x !== y && changes.push({ group, line: `${label} : ${x} → ${y}` });

  add('identification', 'Nom', a.name, b.name);
  add('identification', 'Code', a.code, b.code);
  add('identification', 'Couleur', colorNames[a.color], colorNames[b.color]);
  add('plage horaire', 'Plage horaire', range(a), range(b));
  add('pause', 'Pause', fmtBreak(a.breakMin), fmtBreak(b.breakMin));
  add('pause', 'Pause payée', a.paidBreak ? 'Oui' : 'Non', b.paidBreak ? 'Oui' : 'Non');
  add('tolérances', 'Retard à l’arrivée', `${a.toleranceInMin} min`, `${b.toleranceInMin} min`);
  add('tolérances', 'Départ anticipé', `${a.toleranceOutMin} min`, `${b.toleranceOutMin} min`);
  add('statut', 'Statut', a.active ? 'Actif' : 'Inactif', b.active ? 'Actif' : 'Inactif');
  if (!changes.length) return null;

  const groups = [...new Set(changes.map((c) => c.group))];
  const title = groups.length === 1
    ? (groups[0] === 'statut' ? 'Modification du statut' : groups[0] === 'identification' ? 'Modification de l’identification' : `Modification de la ${groups[0]}`.replace('la tolérances', 'des tolérances'))
    : 'Modification de l’horaire';
  const wa = workedMin(a);
  const wb = workedMin(b);
  return {
    date: nowStamp(),
    author: CURRENT_USER,
    title,
    changes: changes.map((c) => c.line),
    note: wa !== wb ? `Temps travaillé : ${fmtDuration(wa)} → ${fmtDuration(wb)}` : undefined,
  };
};
