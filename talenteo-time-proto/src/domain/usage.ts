import type { Employee, ModelAssignment, PlanningModel, ScheduleEntry } from '../data/types';
import { TODAY } from './time';

/** Published assignments still running today or later. */
export const currentAssignments = (assignments: ModelAssignment[]) =>
  assignments.filter((a) => !a.draft && (!a.endDate || a.endDate >= TODAY));

/** Employees on a model: those in the prototype + those outside its scope (to match Figma counts). */
export const modelHeadcount = (model: PlanningModel, assignments: ModelAssignment[]) =>
  (model.externalEmployees ?? 0) +
  new Set(currentAssignments(assignments).filter((a) => a.modelId === model.id).map((a) => a.employeeId)).size;

export const modelsUsingShift = (shiftId: string, models: PlanningModel[]) =>
  models.filter((m) => m.days.includes(shiftId));

export const shiftHeadcount = (shiftId: string, models: PlanningModel[], assignments: ModelAssignment[]) =>
  modelsUsingShift(shiftId, models).reduce((sum, m) => sum + modelHeadcount(m, assignments), 0);

/** Employees in the prototype assigned to a shift through a model. */
export const shiftAssignedEmployees = (
  shiftId: string, models: PlanningModel[], assignments: ModelAssignment[], employees: Employee[],
) => {
  const usedIn = new Map(modelsUsingShift(shiftId, models).map((m) => [m.id, m]));
  return currentAssignments(assignments)
    .filter((a) => usedIn.has(a.modelId))
    .map((a) => ({ employee: employees.find((e) => e.id === a.employeeId)!, model: usedIn.get(a.modelId)!, since: a.startDate }))
    .filter((x) => x.employee);
};

/** Employees whose planning (published or draft) uses the shift. */
export const scheduleEmployeesUsingShift = (shiftId: string, schedule: ScheduleEntry[]) =>
  new Set(schedule.filter((e) => e.shiftIds.includes(shiftId)).map((e) => e.employeeId)).size;

/** Reason a shift cannot be deleted, or null. */
export const shiftDeleteBlocker = (shiftId: string, models: PlanningModel[], schedule: ScheduleEntry[]) => {
  const inModels = modelsUsingShift(shiftId, models);
  if (inModels.length) {
    const names = inModels.map((m) => `« ${m.name} »`).join(', ');
    return `Cet horaire est utilisé dans ${inModels.length > 1 ? `${inModels.length} modèles` : 'le modèle'} ${names}. Pour ne plus le proposer sans changer les plannings, archivez-le.`;
  }
  const n = scheduleEmployeesUsingShift(shiftId, schedule);
  if (n) return `Cet horaire est utilisé dans le planning de ${n} employé${n > 1 ? 's' : ''}. Pour ne plus le proposer sans changer les plannings, archivez-le.`;
  return null;
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`;
