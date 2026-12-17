import dayjs from 'dayjs';
import type { Employee } from '../../../data/types';
import { TODAY } from '../../../domain/time';
import { seedDirectory } from '../directory';
import type { DirectoryEmployee } from '../directory';

/**
 * Mock HR record behind the profile tabs (Général, Poste, Salaire, Documents, Carrière,
 * Dossier disciplinaire, Rôles et accès). Derived from the directory entry, stable per employee.
 */
export interface ProfileData {
  firstName: string;
  lastName: string;
  birthDate: string;
  birthPlace: string;
  nationality: string;
  family: string;
  nin: string;
  email: string;
  personalEmail: string;
  phone: string;
  address: string;
  emergency: { name: string; relation: string; phone: string };
  manager?: DirectoryEmployee;
  reports: DirectoryEmployee[];
  contract: { type: 'CDI' | 'CDD'; start: string; end?: string; trialEnd: string; weeklyHours: number; category: string };
  salary: { base: number; payMode: string; bank: string; rib: string };
  allowances: { label: string; amount: number; kind: 'Fixe' | 'Variable' }[];
  benefits: string[];
  documents: { id: string; name: string; category: string; date: string; size: string; private?: boolean }[];
  career: { date: string; title: string; detail: string; kind: 'hire' | 'promotion' | 'raise' | 'training' | 'move' }[];
  discipline: { id: string; date: string; type: string; reason: string; status: 'open' | 'closed'; by: string }[];
  account: { status: 'active' | 'invited' | 'none' | 'disabled'; lastLogin?: string };
  roles: string[];
}

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};
const pick = <T,>(r: number, list: T[]) => list[Math.floor(r * list.length) % list.length];
const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const digits = (r: number, n: number) => String(Math.floor(r * 10 ** n)).padStart(n, '0');
const phone = (r: number) => { const d = digits(r, 8); return `+213 ${pick(r, ['5', '6', '7'])}${d.slice(0, 2)} ${d.slice(2, 4)} ${d.slice(4, 6)} ${d.slice(6, 8)}`; };

/** Roles of the access tab, in the order they are listed. */
export const ROLES = [
  { id: 'Employé', text: 'Consulte son planning, ses pointages, ses congés et ses bulletins.' },
  { id: 'Responsable', text: 'Valide les demandes et gère le planning de ses collaborateurs directs.' },
  { id: 'Gestionnaire RH', text: 'Accède aux dossiers des employés, aux contrats et à la paie.' },
  { id: 'Administrateur', text: 'Paramètre l’entreprise, les modules et les accès.' },
];

const baseSalary = (role: string, r: number) => {
  if (/^Direct(eur|rice) Général/.test(role)) return 620000;
  if (/^Direct/.test(role)) return 380000 + Math.round(r * 8) * 10000;
  if (/^Responsable/.test(role)) return 210000 + Math.round(r * 6) * 10000;
  if (/Développeur|Administrateur|Comptable|Chargé/.test(role)) return 120000 + Math.round(r * 6) * 5000;
  return 68000 + Math.round(r * 6) * 4000;
};

export const profileData = (p: DirectoryEmployee, planned?: Employee): ProfileData => {
  const r = (k: string) => hash(`${p.id}_${k}`);
  const [firstName, ...rest] = p.name.split(' ');
  const lastName = rest.join(' ');
  // People live near their site (Siège Alger or Blida).
  const city = planned ? (planned.site === 'Blida' ? pick(r('city'), ['Blida', 'Boufarik']) : pick(r('city'), ['Alger', 'Bab Ezzouar', 'Hussein Dey'])) : pick(r('city'), ['Alger', 'Bab Ezzouar', 'Chéraga', 'Boumerdès']);
  const age = 24 + Math.floor(r('age') * 26);
  const birthDate = dayjs(TODAY).subtract(age, 'year').subtract(Math.floor(r('bd') * 300), 'day').format('YYYY-MM-DD');
  const manager = p.managerId ? seedDirectory.find((e) => e.id === p.managerId) : undefined;
  const reports = seedDirectory.filter((e) => e.managerId === p.id);
  const contractEnd = planned?.contractEnd;
  const base = baseSalary(p.role, r('salary'));
  const senior = dayjs(TODAY).diff(p.hireDate, 'year');
  const field = /Opérat|Magasin|Cariste|Technicien|Contrôleu/.test(p.role);

  const career: ProfileData['career'] = [
    { date: p.hireDate, title: 'Embauche', detail: `${field && senior > 4 ? 'Agent de production' : p.role} · ${p.department}`, kind: 'hire' },
  ];
  if (senior >= 2) career.push({ date: dayjs(p.hireDate).add(2, 'year').format('YYYY-MM-DD'), title: 'Augmentation de salaire', detail: '+6 % sur le salaire de base (revue annuelle)', kind: 'raise' });
  if (field && senior > 4) career.push({ date: dayjs(p.hireDate).add(4, 'year').format('YYYY-MM-DD'), title: 'Changement de poste', detail: `Agent de production → ${p.role}`, kind: 'promotion' });
  if (/^Responsable|^Direct/.test(p.role) && senior >= 5) career.push({ date: dayjs(p.hireDate).add(5, 'year').format('YYYY-MM-DD'), title: 'Promotion', detail: `${p.role} · ${p.department}`, kind: 'promotion' });
  if (senior >= 1) career.push({ date: '2025-03-10', title: field ? 'Formation · Sécurité au travail' : 'Formation · Management de proximité', detail: field ? '2 jours · Organisme : INPRP Alger' : '3 jours · Organisme : Talenteo Academy', kind: 'training' });
  if (planned && planned.team) career.push({ date: '2026-11-01', title: 'Changement d’équipe', detail: `Affectation à l’équipe ${planned.team} · ${planned.site}`, kind: 'move' });
  career.sort((a, b) => b.date.localeCompare(a.date));

  const discipline: ProfileData['discipline'] = p.id === 'e1'
    ? [{ id: 'ds1', date: '2026-11-12', type: 'Avertissement écrit', reason: 'Retards répétés en novembre 2026 (6 retards).', status: 'open', by: 'Samir K.' }]
    : r('disc') < 0.18
      ? [{ id: 'ds1', date: '2025-06-18', type: 'Rappel à l’ordre', reason: 'Absence non justifiée le 16/06/2025.', status: 'closed', by: manager?.name ?? 'Leila Mansouri' }]
      : [];

  const roles = ['Employé'];
  if (reports.length) roles.push('Responsable');
  if (p.department === 'Ressources Humaines') roles.push('Gestionnaire RH');
  if (p.id === 'd1' || p.id === 'd2') roles.push('Administrateur');

  const hired = dayjs(p.hireDate);
  return {
    firstName, lastName, birthDate,
    birthPlace: pick(r('bp'), ['Alger', 'Blida', 'Tizi Ouzou', 'Médéa', 'Oran', 'Béjaïa']),
    nationality: 'Algérienne',
    family: pick(r('fam'), ['Célibataire', 'Marié(e) · 2 enfants', 'Marié(e) · 1 enfant', 'Marié(e)', 'Célibataire']),
    nin: `1${digits(r('nin'), 8)}${digits(r('nin2'), 9)}`,
    email: `${ascii(firstName)}.${ascii(lastName)}@entreprise.dz`,
    personalEmail: `${ascii(firstName)}${digits(r('pm'), 2)}@gmail.com`,
    phone: phone(r('ph')),
    address: `${1 + Math.floor(r('num') * 60)}, ${pick(r('st'), ['rue Didouche Mourad', 'cité 1200 logements', 'boulevard Mohamed V', 'rue des Frères Bouadou', 'cité El Badr'])}, ${city}`,
    emergency: { name: `${pick(r('en'), ['Fatima', 'Ahmed', 'Nora', 'Mohamed', 'Samia'])} ${lastName}`, relation: pick(r('er'), ['Conjoint(e)', 'Parent', 'Frère / sœur']), phone: phone(r('ep')) },
    manager, reports,
    contract: {
      type: contractEnd ? 'CDD' : 'CDI', start: p.hireDate, end: contractEnd,
      trialEnd: hired.add(/^Direct|^Responsable/.test(p.role) ? 6 : 3, 'month').format('YYYY-MM-DD'),
      weeklyHours: planned?.weeklyHours ?? 40,
      category: /^Direct/.test(p.role) ? 'Cadre dirigeant' : /^Responsable/.test(p.role) ? 'Cadre' : field ? 'Exécution' : 'Maîtrise',
    },
    salary: {
      base, payMode: 'Virement bancaire',
      bank: pick(r('bank'), ['BNA', 'CPA', 'BEA', 'BADR', 'CCP Algérie Poste']),
      rib: `00${digits(r('rib'), 6)}${digits(r('rib2'), 10)}${digits(r('rib3'), 2)}`,
    },
    allowances: [
      { label: 'Indemnité de transport', amount: 3000, kind: 'Fixe' },
      { label: 'Prime de panier', amount: field ? 6600 : 4400, kind: 'Fixe' },
      ...(planned?.team === 'Atelier A' ? [{ label: 'Prime d’équipe (2×8)', amount: 7500, kind: 'Fixe' as const }] : []),
      { label: 'Prime de rendement individuel', amount: Math.round(base * 0.1 / 100) * 100, kind: 'Variable' },
    ],
    benefits: ['Mutuelle santé', 'Œuvres sociales', ...(field ? ['Tenue de travail'] : ['Téléphone professionnel']), ...(/^Direct/.test(p.role) ? ['Véhicule de fonction'] : [])],
    documents: [
      { id: 'doc1', name: `Contrat de travail · ${p.matricule}.pdf`, category: 'Contrat', date: p.hireDate, size: '412 Ko', private: true },
      { id: 'doc2', name: 'Pièce d’identité.pdf', category: 'Identité', date: p.hireDate, size: '1,2 Mo', private: true },
      { id: 'doc3', name: 'Fiche de poste.pdf', category: 'Poste', date: dayjs(p.hireDate).add(7, 'day').format('YYYY-MM-DD'), size: '186 Ko' },
      ...(senior >= 1 ? [{ id: 'doc4', name: 'Attestation de formation · Sécurité.pdf', category: 'Formation', date: '2025-03-12', size: '240 Ko' }] : []),
      { id: 'doc5', name: 'Bulletin de paie · octobre 2026.pdf', category: 'Paie', date: '2026-10-31', size: '98 Ko', private: true },
      ...(discipline.length ? [{ id: 'doc6', name: `${discipline[0].type}.pdf`, category: 'Disciplinaire', date: discipline[0].date, size: '74 Ko', private: true }] : []),
    ],
    career, discipline,
    account: p.status === 'inactive'
      ? { status: 'disabled' }
      : r('acc') < 0.15 ? { status: 'invited' } : { status: 'active', lastLogin: dayjs(TODAY).subtract(Math.floor(r('ll') * 6), 'day').format('YYYY-MM-DD') },
    roles,
  };
};

export const fmtMoney = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)} DA`;

/** "5 ans et 8 mois" */
export const seniority = (from: string) => {
  const months = dayjs(TODAY).diff(from, 'month');
  const y = Math.floor(months / 12);
  const m = months % 12;
  const ys = y ? `${y} an${y > 1 ? 's' : ''}` : '';
  const ms = m ? `${m} mois` : '';
  return [ys, ms].filter(Boolean).join(' et ') || 'Moins d’un mois';
};
