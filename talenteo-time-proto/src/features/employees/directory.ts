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
/** Active employees come from the planning seed (name, photo, role, matricule); inactive ones only exist here. */
const fromSeed = (id: string, managerId?: string): DirectoryEmployee => {
  const e = seed(id);
  return { id, name: e.name, matricule: e.matricule, role: e.role, department: e.department, managerId, hireDate: e.hireDate, status: 'active', avatarUrl: e.avatarUrl };
};
const emp = (id: string, name: string, matricule: string, role: string, department: string, managerId: string | undefined, hireDate: string, status: DirectoryEmployee['status'] = 'active'): DirectoryEmployee =>
  ({ id, name, matricule, role, department, managerId, hireDate, status });

export const seedDirectory: DirectoryEmployee[] = [
  fromSeed('d1'),
  fromSeed('d2', 'd1'),
  fromSeed('d3', 'd1'),
  fromSeed('d4', 'd1'),
  fromSeed('d5', 'd1'),
  fromSeed('d6', 'd1'),
  fromSeed('d7', 'd6'),
  fromSeed('d8', 'd1'),
  fromSeed('e1', 'd4'),
  fromSeed('e2', 'd4'),
  fromSeed('e3', 'd4'),
  fromSeed('e4', 'd4'),
  fromSeed('e5', 'd8'),
  fromSeed('e6', 'd8'),
  fromSeed('e7', 'd8'),
  fromSeed('d9', 'd3'),
  fromSeed('d10', 'd2'),
  fromSeed('d11', 'd2'),
  fromSeed('d12', 'd5'),
  fromSeed('d13', 'd5'),
  fromSeed('d14', 'd6'),
  fromSeed('d15', 'd6'),
  fromSeed('d16', 'd7'),
  fromSeed('d17', 'd4'),
  fromSeed('d18', 'd1'),
  emp('d19', 'Tarek Bouaziz', 'TAL-0087', 'Opérateur', 'Production', 'd4', '2019-03-04', 'inactive'),
  emp('d20', 'Hind Larbi', 'TAL-0093', 'Comptable', 'Finance', 'd3', '2019-05-13', 'inactive'),
  emp('d21', 'Sami Djebbar', 'TAL-0140', 'Cariste', 'Logistique', 'd8', '2020-11-02', 'inactive'),
];
