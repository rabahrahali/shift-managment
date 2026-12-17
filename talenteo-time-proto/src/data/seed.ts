import { PLANNING_HORIZON } from '../domain/time';
import { REST } from './types';
import type {
  Absence, Employee, HistoryEntry, ModelAssignment, PlanningModel, ScheduleEntry, Shift,
} from './types';
import { generateModelDays } from '../domain/applyModel';

const base = { paidBreak: false, toleranceInMin: 10, toleranceOutMin: 10, active: true, archived: false };

const jsHistory: HistoryEntry[] = [
  {
    date: '2026-11-02T14:20', author: 'Samir K.', title: 'Modification de la plage horaire',
    changes: ['Plage horaire : 08:00–16:00 → 08:00–16:30', 'Temps travaillé : 7 h → 7 h 30', 'Motif : alignement sur l’horaire du site de production'],
    note: 'Employés concernés : 89 employés',
  },
  {
    date: '2026-10-14T09:12', author: 'Yasmine F.', title: 'Modification de la pause',
    changes: ['Pause : 45 min → 60 min', 'Variation : +15 min de pause', 'Motif : nouvelle règle de pause méridienne'],
    note: 'Temps travaillé : 7 h',
  },
  {
    date: '2026-09-05T10:05', author: 'Yasmine F.', title: 'Création de l’horaire',
    changes: ['Code : JS', 'Plage horaire : 08:00–16:00', 'Pause : 45 min', 'Tolérances : 10 min à l’arrivée · 10 min au départ'],
    note: 'Temps travaillé : 7 h 15',
  },
];

export const seedShifts: Shift[] = [
  { ...base, id: 'js', code: 'JS', name: 'Journée standard', color: 'green', start: '08:00', end: '16:30', breakMin: 60, history: jsHistory },
  {
    ...base, id: 'm', code: 'M', name: 'Matin', color: 'blueLight', start: '06:00', end: '14:00', breakMin: 0,
    history: [
      { date: '2026-10-20T16:45', author: 'Yasmine F.', title: 'Modification des tolérances', changes: ['Retard à l’arrivée : 5 min → 10 min'] },
      { date: '2026-09-05T10:12', author: 'Yasmine F.', title: 'Création de l’horaire', changes: ['Code : M', 'Plage horaire : 06:00–14:00', 'Pause : Aucune'], note: 'Temps travaillé : 8 h' },
    ],
  },
  { ...base, id: 'am', code: 'AM', name: 'Après-midi', color: 'orange', start: '14:00', end: '22:00', breakMin: 30, history: [] },
  {
    ...base, id: 'n', code: 'N', name: 'Nuit', color: 'indigo', start: '22:00', end: '06:00', breakMin: 30,
    history: [
      { date: '2026-11-05T08:30', author: 'Samir K.', title: 'Modification de la pause', changes: ['Pause : Aucune → 30 min'], note: 'Temps travaillé : 8 h → 7 h 30' },
      { date: '2026-09-05T10:20', author: 'Yasmine F.', title: 'Création de l’horaire', changes: ['Code : N', 'Plage horaire : 22:00–06:00 (+1)', 'Pause : Aucune'], note: 'Temps travaillé : 8 h' },
    ],
  },
  { ...base, id: 'nr', code: 'NR', name: 'Nuit renforcée', color: 'indigo', start: '21:00', end: '05:00', breakMin: 30, history: [] },
  { ...base, id: 'j12', code: 'J12', name: 'Jour 12 h', color: 'yellow', start: '07:00', end: '19:00', breakMin: 60, history: [] },
  {
    ...base, id: 'cms', code: 'CMS', name: 'Coupé matin / soir', color: 'fuchsia', start: '08:00', end: '20:00',
    periods: [{ start: '08:00', end: '12:00' }, { start: '16:00', end: '20:00' }], breakMin: 0, history: [],
  },
  { ...base, id: 's', code: 'S', name: 'Soirée', color: 'pink', start: '18:00', end: '22:00', breakMin: 0, history: [] },
  // System shift: its id is the REST marker used in models and the planning.
  { ...base, id: REST, code: 'R', name: 'Repos', color: 'blue', start: '00:00', end: '00:00', breakMin: 0, system: true, history: [] },
];

export const seedModels: PlanningModel[] = [
  { id: 'mdl-std', name: 'Semaine standard', cycleDays: 7, days: ['js', 'js', 'js', 'js', 'js', REST, REST], status: 'active', externalEmployees: 70 },
  {
    id: 'mdl-rot', name: 'Rotation Matin / Après-midi', cycleDays: 14, status: 'active', externalEmployees: 20,
    days: ['m', 'm', 'm', 'm', 'm', REST, REST, 'am', 'am', 'am', 'am', 'am', REST, REST],
  },
  { id: 'mdl-night', name: 'Équipe de nuit', cycleDays: 7, days: ['n', 'n', 'n', 'n', 'n', REST, REST], status: 'active', externalEmployees: 5 },
];

const alger = { site: 'Siège Alger', department: 'Production', team: 'Atelier A' };
const blida = { site: 'Blida', department: 'Logistique', team: 'Entrepôt' };
export const seedEmployees: Employee[] = [
  { id: 'e1', avatarUrl: `${import.meta.env.BASE_URL}avatars/e1.jpg`, name: 'Karim Benali', role: 'Opérateur', ...alger, matricule: 'TAL-0142', hireDate: '2021-03-01', weeklyHours: 40 },
  { id: 'e2', avatarUrl: `${import.meta.env.BASE_URL}avatars/e2.jpg`, name: 'Sofiane Haddad', role: 'Opérateur', ...alger, matricule: 'TAL-0187', hireDate: '2022-09-12', weeklyHours: 40 },
  { id: 'e3', avatarUrl: `${import.meta.env.BASE_URL}avatars/e3.jpg`, name: 'Amina Bouzid', role: 'Contrôleuse qualité', ...alger, matricule: 'TAL-0203', hireDate: '2023-01-16', weeklyHours: 40 },
  { id: 'e4', avatarUrl: `${import.meta.env.BASE_URL}avatars/e4.jpg`, name: 'Yacine Merabet', role: 'Opérateur', ...alger, matricule: 'TAL-0251', hireDate: '2024-05-06', weeklyHours: 40 },
  { id: 'e5', avatarUrl: `${import.meta.env.BASE_URL}avatars/e5.jpg`, name: 'Nadia Cherif', role: 'Magasinière', ...blida, matricule: 'TAL-0098', hireDate: '2019-11-04', weeklyHours: 37.5 },
  { id: 'e6', avatarUrl: `${import.meta.env.BASE_URL}avatars/e6.jpg`, name: 'Rachid Toumi', role: 'Cariste', ...blida, matricule: 'TAL-0312', hireDate: '2026-11-02', weeklyHours: 40 },
  { id: 'e7', avatarUrl: `${import.meta.env.BASE_URL}avatars/e7.jpg`, name: 'Lyes Hamidi', role: 'Cariste', ...blida, matricule: 'TAL-0276', hireDate: '2025-06-01', contractEnd: '2026-11-18', weeklyHours: 37.5 },
  ...seedStaff(),
];

/** The other active employees of the Employés list (office teams on "Semaine standard"), so every profile has a planning. */
function seedStaff(): Employee[] {
  const siege = (team: string, department: string) => ({ site: 'Siège Alger', department, team });
  const direction = siege('Direction', 'Direction Générale');
  const finance = siege('Comptabilité', 'Finance');
  const rh = siege('Équipe RH', 'Ressources Humaines');
  const it = siege('Systèmes', 'IT');
  const sales = siege('Ventes', 'Commercial');
  const com = siege('Communication', 'Marketing');
  const row = (id: string, name: string, role: string, matricule: string, hireDate: string, place: Pick<Employee, 'site' | 'department' | 'team'>): Employee =>
    ({ id, name, role, matricule, hireDate, weeklyHours: 40, ...place });
  return [
    row('d1', 'Mourad Saadi', 'Directeur Général', 'TAL-0001', '2012-01-09', direction),
    row('d2', 'Leila Mansouri', 'Directrice RH', 'TAL-0004', '2014-03-03', rh),
    row('d3', 'Farid Ait Ali', 'Directeur financier', 'TAL-0007', '2015-09-14', finance),
    row('d4', 'Samir Kaci', 'Responsable de production', 'TAL-0012', '2016-02-01', alger),
    row('d5', 'Hakim Bensalem', 'Directeur IT', 'TAL-0019', '2017-06-12', it),
    row('d6', 'Sarah Ouali', 'Directrice commerciale', 'TAL-0023', '2017-10-02', sales),
    row('d7', 'Imane Belkacem', 'Responsable marketing', 'TAL-0031', '2018-04-16', com),
    row('d8', 'Djamel Rahmani', 'Responsable logistique', 'TAL-0035', '2018-07-02', blida),
    row('d9', 'Meriem Zerrouki', 'Comptable', 'TAL-0118', '2020-02-03', finance),
    row('d10', 'Walid Khelifi', 'Chargé de paie', 'TAL-0125', '2020-05-11', rh),
    row('d11', 'Yasmine Hadj', 'Chargée de recrutement', 'TAL-0233', '2023-09-04', rh),
    row('d12', 'Bilal Amrani', 'Administrateur systèmes', 'TAL-0161', '2021-01-18', it),
    row('d13', 'Nassim Ferhat', 'Développeur', 'TAL-0298', '2025-03-03', it),
    row('d14', 'Rania Slimani', 'Commerciale', 'TAL-0174', '2021-06-07', sales),
    row('d15', 'Omar Touati', 'Commercial', 'TAL-0265', '2024-10-01', sales),
    row('d16', 'Kenza Moussaoui', 'Chargée de communication', 'TAL-0244', '2024-01-08', com),
    row('d17', 'Adel Brahimi', 'Technicien de maintenance', 'TAL-0109', '2019-09-23', alger),
    row('d18', 'Lamia Guerfi', 'Assistante de direction', 'TAL-0056', '2019-01-07', direction),
  ];
}

const assign = (id: string, employeeId: string, modelId: string, firstCycleDay = 1): ModelAssignment =>
  ({ id, employeeId, modelId, startDate: '2026-11-01', anchor: 'commonDate', firstCycleDay, author: 'Samir K. (RH)', assignedOn: '2026-10-28' });
export const seedAssignments: ModelAssignment[] = [
  assign('a1', 'e1', 'mdl-rot'),
  assign('a2', 'e2', 'mdl-rot', 8),
  assign('a3', 'e3', 'mdl-rot'),
  assign('a4', 'e4', 'mdl-night'),
  assign('a5', 'e5', 'mdl-std'),
  assign('a6', 'e7', 'mdl-std'),
  // Employee profile (Karim): an ended period and a prepared one, outside the generated planning range.
  { id: 'a7', employeeId: 'e1', modelId: 'mdl-night', startDate: '2026-05-31', endDate: '2026-10-31', anchor: 'commonDate', firstCycleDay: 1, author: 'Samir K. (RH)', assignedOn: '2026-05-27' },
  { id: 'a8', employeeId: 'e1', modelId: 'mdl-std', startDate: '2027-01-03', anchor: 'commonDate', firstCycleDay: 1, draft: true, author: 'Samir K.', assignedOn: '2026-11-12' },
  // Office staff on the standard week; the maintenance technician follows the rotation (afternoon week first).
  ...['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8', 'd9', 'd10', 'd11', 'd12', 'd13', 'd14', 'd15', 'd16', 'd18'].map((id) => assign(`a-${id}`, id, 'mdl-std')),
  assign('a-d17', 'd17', 'mdl-rot', 8),
];

export const seedAbsences: Absence[] = [
  { employeeId: 'e3', from: '2026-11-16', to: '2026-11-17', type: 'Congé annuel', daysCounted: 2, validatedBy: 'Samir K. (RH)', validatedOn: '2026-11-02', balanceAfter: 17 },
  // Mon planning (Amina): request waiting for her manager
  { employeeId: 'e3', from: '2026-11-24', to: '2026-11-26', type: 'Congé annuel', daysCounted: 3, status: 'pending', balanceAfter: 15 },
  // Other employees
  { employeeId: 'd6', from: '2026-11-17', to: '2026-11-19', type: 'Congé annuel', daysCounted: 3, validatedBy: 'Mourad S.', validatedOn: '2026-10-28', balanceAfter: 21 },
  { employeeId: 'd13', from: '2026-11-09', to: '2026-11-09', type: 'Absence maladie', daysCounted: 1, validatedBy: 'Hakim B.', validatedOn: '2026-11-10' },
  { employeeId: 'd10', from: '2026-11-29', to: '2026-12-01', type: 'Congé annuel', daysCounted: 3, validatedBy: 'Leila M. (RH)', validatedOn: '2026-11-05', balanceAfter: 12 },
  { employeeId: 'd17', from: '2026-11-03', to: '2026-11-04', type: 'Récupération', daysCounted: 2, validatedBy: 'Samir K. (RH)', validatedOn: '2026-10-30', balanceAfter: 4 },
  { employeeId: 'd14', from: '2026-12-21', to: '2026-12-24', type: 'Congé annuel', daysCounted: 4, status: 'pending', balanceAfter: 9 },
];

const entryId = (employeeId: string, date: string) => `${employeeId}_${date}`;

const buildSchedule = (): ScheduleEntry[] => {
  const byId = new Map<string, ScheduleEntry>();
  for (const a of seedAssignments) {
    const model = seedModels.find((m) => m.id === a.modelId)!;
    const emp = seedEmployees.find((e) => e.id === a.employeeId)!;
    for (const g of generateModelDays(model, a, emp, '2026-11-01', PLANNING_HORIZON)) {
      const id = entryId(a.employeeId, g.date);
      byId.set(id, { id, employeeId: a.employeeId, ...g, status: 'published', author: 'Samir K.' });
    }
  }
  // Figma week drafts
  const sofiane = entryId('e2', '2026-11-18');
  byId.set(sofiane, {
    id: sofiane, employeeId: 'e2', date: '2026-11-18', kind: 'shift', shiftIds: ['m'], status: 'draft',
    previous: { kind: 'shift', shiftIds: ['am'] }, manual: true, author: 'Samir K.',
  });
  const rachid = entryId('e6', '2026-11-17');
  byId.set(rachid, {
    id: rachid, employeeId: 'e6', date: '2026-11-17', kind: 'shift', shiftIds: ['m'], status: 'draft',
    previous: { kind: 'unplanned', shiftIds: [] }, manual: true, author: 'Samir K.',
  });
  // Mon planning (Amina): a day with two shifts (Figma "Plusieurs horaires")
  const amina = entryId('e3', '2026-11-18');
  byId.set(amina, { id: amina, employeeId: 'e3', date: '2026-11-18', kind: 'shift', shiftIds: ['m', 's'], status: 'published', manual: true, author: 'Samir K.' });
  return [...byId.values()];
};

export interface AppData {
  shifts: Shift[];
  models: PlanningModel[];
  employees: Employee[];
  assignments: ModelAssignment[];
  schedule: ScheduleEntry[];
  absences: Absence[];
}

export const createSeed = (): AppData => ({
  shifts: structuredClone(seedShifts),
  models: structuredClone(seedModels),
  employees: structuredClone(seedEmployees),
  assignments: structuredClone(seedAssignments),
  schedule: buildSchedule(),
  absences: structuredClone(seedAbsences),
});
