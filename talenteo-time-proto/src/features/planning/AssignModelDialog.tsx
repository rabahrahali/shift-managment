import { useState } from 'react';
import { Box, Button, Step, StepLabel, Stepper } from '@mui/material';
import { CalendarPlus01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import ResponsiveDialog from '../../components/ResponsiveDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { addDays, fmtDate } from '../../domain/time';
import { currentAssignments } from '../../domain/usage';
import AssignStepModel from './AssignStepModel';
import AssignStepEmployees from './AssignStepEmployees';
import AssignStepExisting from './AssignStepExisting';
import type { ExistingRow } from './AssignStepExisting';
import { matches } from './assignForm';
import type { AssignForm } from './assignForm';
import { usePlanningUi } from './usePlanningUi';

interface Props { open: boolean; onClose: () => void; initialStart?: string; until: string }

const steps = ['Modèle et période', 'Employés concernés', 'Affectations existantes'];

/** "Affecter un modèle": 3 steps, generates drafts. Mount with a new key for each opening. */
export default function AssignModelDialog({ open, onClose, initialStart, until }: Props) {
  const isMobile = useIsMobile();
  const { models, shifts, employees, assignments, schedule } = useAppStore();
  const { weekStart, checked, set: setUi } = usePlanningUi();
  const active = models.filter((m) => m.status === 'active');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<AssignForm>({
    modelId: active[0]?.id ?? '', anchor: 'commonDate', startDate: initialStart ?? weekStart, endDate: '', firstCycleDay: 1,
    site: '', department: '', team: '', role: '', onlyChecked: checked.length > 0, keepManual: true, excluded: [],
  });
  const set = (p: Partial<AssignForm>) => setForm((f) => ({ ...f, ...p }));
  const model = active.find((m) => m.id === form.modelId);

  const errors: Partial<Record<'startDate' | 'endDate', string>> = {};
  if (!form.startDate) errors.startDate = 'Choisissez une date de début.';
  if (form.endDate && form.startDate && form.endDate < form.startDate) errors.endDate = 'La date de fin doit suivre la date de début.';

  const matching = employees.filter((e) => matches(form, e, checked));
  const current = currentAssignments(assignments);
  const rows: ExistingRow[] = matching.map((emp) => {
    const a = current.filter((x) => x.employeeId === emp.id).sort((x, y) => y.startDate.localeCompare(x.startDate))[0];
    const manual = schedule.some((e) => e.employeeId === emp.id && e.manual && e.date >= form.startDate);
    return { emp, currentModel: a ? models.find((m) => m.id === a.modelId)?.name : undefined, since: a?.startDate, manual };
  });
  const targets = matching.filter((e) => !form.excluded.includes(e.id));

  const submit = () => {
    if (!model) return;
    const end = form.endDate || (until >= form.startDate ? until : addDays(form.startDate, 6));
    const n = useAppStore.getState().applyModel({
      modelId: model.id, employeeIds: targets.map((e) => e.id), startDate: form.startDate, endDate: form.endDate || undefined,
      until: end, anchor: form.anchor, firstCycleDay: form.firstCycleDay, keepManual: form.keepManual,
    });
    const sunday = dayjs(form.startDate).day(0).format('YYYY-MM-DD');
    setUi({ weekStart: sunday, mobileDay: form.startDate, checked: [], selection: null });
    onClose();
    toast.success('Modèle affecté en brouillon', `« ${model.name} » affecté à ${targets.length} employé${targets.length > 1 ? 's' : ''} : ${n} jour${n > 1 ? 's' : ''} en brouillon. Vérifiez le planning, puis publiez.`);
  };

  const canNext = step === 0 ? !!model && !Object.keys(errors).length : step === 1 ? matching.length > 0 : targets.length > 0;
  const summary = model ? `${model.name} · à partir du ${fmtDate(form.startDate, 'DD/MM/YYYY')}${form.endDate ? ` jusqu’au ${fmtDate(form.endDate, 'DD/MM/YYYY')}` : ''} · jour ${form.firstCycleDay} du cycle.` : '';

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      icon={<CalendarPlus01 />}
      title="Affecter un modèle de planning"
      width={800}
      headerExtra={(
        <Stepper activeStep={step} alternativeLabel={isMobile} sx={{ pb: 4, '& .MuiStepLabel-label': { fontSize: 12, fontWeight: 500 }, '& .MuiStepIcon-root.Mui-active, & .MuiStepIcon-root.Mui-completed': { color: 'primary.main' } }}>
          {steps.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}
        </Stepper>
      )}
      footer={(
        <>
          {step === 0 ? <Button variant="outlined" onClick={onClose}>Annuler</Button> : <Button variant="outlined" onClick={() => setStep(step - 1)}>Retour</Button>}
          <Box sx={{ flex: 1 }} />
          {step < 2
            ? <Button variant="contained" disabled={!canNext} onClick={() => setStep(step + 1)}>Suivant</Button>
            : <Button variant="contained" disabled={!canNext} onClick={submit}>Affecter en brouillon ({targets.length})</Button>}
        </>
      )}
    >
      {step === 0 && <AssignStepModel form={form} set={set} models={active} shifts={shifts} errors={errors} />}
      {step === 1 && <AssignStepEmployees form={form} set={set} employees={employees} checked={checked} />}
      {step === 2 && <AssignStepExisting form={form} set={set} rows={rows} summary={summary} />}
    </ResponsiveDialog>
  );
}
