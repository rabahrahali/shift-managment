import type { ShiftColorKey } from '../../theme';
import { seedEmployees } from '../../data/seed';

/** Core HR record shown in "Employés › Liste des employés" (admin view). */
export interface DirectoryEmployee {
  id: string;
  name: string;
  matricule: string;
  role: string; // Poste
  department: string; // Structure
  managerId?: string; // Responsable
  hireDate: string;
  status: 'active' | 'inactive';
  avatarUrl?: string;
}

export const DEPARTMENTS = [
  'Direction Générale', 'Finance', 'Ressources Humaines', 'IT', 'Commercial', 'Marketing', 'Production', 'Logistique',
] as const;

/** Structure badge colour (Untitled UI utility colours, as in Figma). 'gray' = gray-blue utility. */
export const departmentColor: Record<string, ShiftColorKey | 'brand' | 'gray'> = {
  'Direction Générale': 'brand',
  Finance: 'yellow',
  'Ressources Humaines': 'brand',
  IT: 'blue',
  Commercial: 'indigo',
  Marketing: 'pink',
  Production: 'orange',
  Logistique: 'gray',
};

const seed = (id: string) => seedEmployees.find((e) => e.id === id)!;
/** The 7 planning employees keep their name, photo, role and matricule. */
const fromSeed = (id: string, managerId: string): DirectoryEmployee => {
  const e = seed(id);
  return { id, name: e.name, matricule: e.matricule, role: e.role, department: e.department, managerId, hireDate: e.hireDate, status: 'active', avatarUrl: e.avatarUrl };
};
const emp = (id: string, name: string, matricule: string, role: string, department: string, managerId: string | undefined, hireDate: string, status: DirectoryEmployee['status'] = 'active'): DirectoryEmployee =>
  ({ id, name, matricule, role, department, managerId, hireDate, status });

export const seedDirectory: DirectoryEmployee[] = [
  emp('d1', 'Mourad Saadi', 'TAL-0001', 'Directeur Général', 'Direction Générale', undefined, '2012-01-09'),
  emp('d2', 'Leila Mansouri', 'TAL-0004', 'Directrice RH', 'Ressources Humaines', 'd1', '2014-03-03'),
  emp('d3', 'Farid Ait Ali', 'TAL-0007', 'Directeur financier', 'Finance', 'd1', '2015-09-14'),
  emp('d4', 'Samir Kaci', 'TAL-0012', 'Responsable de production', 'Production', 'd1', '2016-02-01'),
  emp('d5', 'Hakim Bensalem', 'TAL-0019', 'Directeur IT', 'IT', 'd1', '2017-06-12'),
  emp('d6', 'Sarah Ouali', 'TAL-0023', 'Directrice commerciale', 'Commercial', 'd1', '2017-10-02'),
  emp('d7', 'Imane Belkacem', 'TAL-0031', 'Responsable marketing', 'Marketing', 'd6', '2018-04-16'),
  emp('d8', 'Djamel Rahmani', 'TAL-0035', 'Responsable logistique', 'Logistique', 'd1', '2018-07-02'),
  fromSeed('e1', 'd4'),
  fromSeed('e2', 'd4'),
  fromSeed('e3', 'd4'),
  fromSeed('e4', 'd4'),
  fromSeed('e5', 'd8'),
  fromSeed('e6', 'd8'),
  fromSeed('e7', 'd8'),
  emp('d9', 'Meriem Zerrouki', 'TAL-0118', 'Comptable', 'Finance', 'd3', '2020-02-03'),
  emp('d10', 'Walid Khelifi', 'TAL-0125', 'Chargé de paie', 'Ressources Humaines', 'd2', '2020-05-11'),
  emp('d11', 'Yasmine Hadj', 'TAL-0233', 'Chargée de recrutement', 'Ressources Humaines', 'd2', '2023-09-04'),
  emp('d12', 'Bilal Amrani', 'TAL-0161', 'Administrateur systèmes', 'IT', 'd5', '2021-01-18'),
  emp('d13', 'Nassim Ferhat', 'TAL-0298', 'Développeur', 'IT', 'd5', '2025-03-03'),
  emp('d14', 'Rania Slimani', 'TAL-0174', 'Commerciale', 'Commercial', 'd6', '2021-06-07'),
  emp('d15', 'Omar Touati', 'TAL-0265', 'Commercial', 'Commercial', 'd6', '2024-10-01'),
  emp('d16', 'Kenza Moussaoui', 'TAL-0244', 'Chargée de communication', 'Marketing', 'd7', '2024-01-08'),
  emp('d17', 'Adel Brahimi', 'TAL-0109', 'Technicien de maintenance', 'Production', 'd4', '2019-09-23'),
  emp('d18', 'Lamia Guerfi', 'TAL-0056', 'Assistante de direction', 'Direction Générale', 'd1', '2019-01-07'),
  emp('d19', 'Tarek Bouaziz', 'TAL-0087', 'Opérateur', 'Production', 'd4', '2019-03-04', 'inactive'),
  emp('d20', 'Hind Larbi', 'TAL-0093', 'Comptable', 'Finance', 'd3', '2019-05-13', 'inactive'),
  emp('d21', 'Sami Djebbar', 'TAL-0140', 'Cariste', 'Logistique', 'd8', '2020-11-02', 'inactive'),
];
