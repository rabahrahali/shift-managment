import type { Employee, ModelAssignment } from '../../data/types';

export interface AssignForm {
  modelId: string;
  anchor: ModelAssignment['anchor'];
  startDate: string;
  endDate: string;
  firstCycleDay: number;
  site: string;
  department: string;
  team: string;
  role: string;
  onlyChecked: boolean; // employees ticked in the planning grid
  keepManual: boolean;
  excluded: string[]; // employees unticked in step 3
}

export const matches = (f: AssignForm, e: Employee, checked: string[]) =>
  (!f.site || e.site === f.site) && (!f.department || e.department === f.department)
  && (!f.team || e.team === f.team) && (!f.role || e.role === f.role)
  && (!f.onlyChecked || checked.includes(e.id));
