import { useId, useState } from 'react';
import { Box, Button, Dialog, IconButton, Typography } from '@mui/material';
import { CalendarPlus01, Check, FlipBackward, XClose } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { isFailMode, NETWORK_ERROR } from '../../hooks/useFailMode';
import { beginHistoryBatch, endHistoryBatch, useAppStore } from '../../store/useAppStore';
import { addDays } from '../../domain/time';
import { currentAssignments } from '../../domain/usage';
import { brand, brandTint } from '../../theme';
import AssignStepModel from './AssignStepModel';
import AssignStepEmployees from './AssignStepEmployees';
import AssignStepExisting from './AssignStepExisting';
import type { ExistingRow } from './AssignStepExisting';
import { cycleDayAt, effectiveStart, matches } from './assignForm';
import type { AssignForm } from './assignForm';
import { usePlanningUi } from './usePlanningUi';

interface Props { open: boolean; onClose: () => void; initialStart?: string; until: string }

const STEPS = ['Modèle et période', 'Employés concernés', 'Affectations existantes'];
const SHORT_STEPS = ['Modèle', 'Employés', 'Affectations'];

/** Dot stepper: done = filled brand circle with a check, current = ringed dot, next = grey dot. */
function AssignStepper({ step, labels }: { step: number; labels: string[] }) {
  const n = labels.length;
  return (
    <Box component="ol" aria-label="Étapes" sx={{ display: 'grid', gridTemplateColumns: `repeat(${n}, 1fr)`, p: 0, m: 0, listStyle: 'none' }}>
      {labels.map((label, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <Box component="li" key={label} aria-current={current ? 'step' : undefined} sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minWidth: 0 }}>
            {i > 0 && (
              <Box aria-hidden sx={{ position: 'absolute', top: 11, right: 'calc(50% + 20px)', left: 'calc(-50% + 20px)', height: 2, borderRadius: 1, bgcolor: i <= step ? brand.focus : 'grey.200' }} />
            )}
            <Box sx={{
              width: 24, height: 24, borderRadius: 999, display: 'grid', placeItems: 'center', flexShrink: 0,
              ...(done && { bgcolor: brand.focus, color: 'common.white' }),
              ...(current && { bgcolor: brand.focus, boxShadow: `0 0 0 4px ${brand.border}` }),
              ...(!done && !current && { bgcolor: 'grey.50', border: 1, borderColor: 'grey.200' }),
            }}>
              {done && <Check width={14} height={14} strokeWidth={3} />}
              {current && <Box sx={{ width: 8, height: 8, borderRadius: 999, bgcolor: 'common.white' }} />}
              {!done && !current && <Box sx={{ width: 8, height: 8, borderRadius: 999, bgcolor: 'grey.300' }} />}
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600, textAlign: 'center', color: current ? brand.text : 'grey.700' }}>
              {label}
              {done && <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}> (terminée)</Box>}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}

/** "Affecter un modèle de planning": 3 steps; assigns as draft or publishes right away. Mount with a new key for each opening. */
export default function AssignModelDialog({ open, onClose, initialStart, until }: Props) {
  const isMobile = useIsMobile();
  const titleId = useId();
  const { models, shifts, employees, assignments, schedule } = useAppStore();
  const { weekStart, checked, set: setUi } = usePlanningUi();
  const active = models.filter((m) => m.status === 'active');
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<AssignForm>({
    modelId: active[0]?.id ?? '', startDate: initialStart ?? weekStart, endDate: '', firstCycleDay: 1,
    site: '', departments: [], teams: [], onlyChecked: checked.length > 0, keepManual: true, excluded: [],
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
    const start = effectiveStart(form, emp);
    const manual = schedule.some((e) => e.employeeId === emp.id && e.manual && e.date >= start);
    return { emp, currentModel: a ? models.find((m) => m.id === a.modelId)?.name : undefined, manual, start, cycleDay: model ? cycleDayAt(form, start, model.cycleDays) : 1 };
  });
  const targets = rows.filter((r) => !form.excluded.includes(r.emp.id) && (!form.endDate || r.start <= form.endDate));

  const submit = (publish: boolean) => {
    if (!model) return;
    if (publish && isFailMode()) {
      toast.error('Publication impossible', `Le modèle n’a pas été affecté. ${NETWORK_ERROR}`);
      return;
    }
    const store = useAppStore.getState();
    const end = form.endDate || (until >= form.startDate ? until : addDays(form.startDate, 6));
    // One call per start date: late hires begin at their hire date, the cycle staying on the common anchor.
    const byStart = new Map<string, string[]>();
    targets.forEach((r) => byStart.set(r.start, [...(byStart.get(r.start) ?? []), r.emp.id]));
    let n = 0;
    beginHistoryBatch(); // the whole assignment is one undo step
    byStart.forEach((ids, start) => {
      n += store.applyModel({
        modelId: model.id, employeeIds: ids, startDate: start, endDate: form.endDate || undefined, until: end,
        anchor: 'commonDate', firstCycleDay: cycleDayAt(form, start, model.cycleDays), keepManual: form.keepManual,
      });
    });
    endHistoryBatch();
    const people = `${targets.length} employé${targets.length > 1 ? 's' : ''}`;
    if (publish) {
      // Publish only the days this assignment wrote (applyModel replaces the entries it touches).
      const before = new Map(store.schedule.map((e) => [e.id, e]));
      store.publish(useAppStore.getState().schedule
        .filter((e) => e.status === 'draft' && before.get(e.id) !== e)
        .map((e) => e.id));
    }
    setUi({ weekStart: dayjs(form.startDate).day(0).format('YYYY-MM-DD'), month: dayjs(form.startDate).startOf('month').format('YYYY-MM-DD'), mobileDay: form.startDate, checked: [], selection: null });
    onClose();
    if (publish) toast.success('Modèle affecté et publié', `« ${model.name} » affecté à ${people}. Le planning est publié.`);
    else toast.success('Modèle affecté en brouillon', `« ${model.name} » affecté à ${people} : ${n} jour${n > 1 ? 's' : ''} en brouillon. Vérifiez le planning, puis publiez.`);
  };

  const canNext = step === 0 ? !!model && !Object.keys(errors).length : matching.length > 0;
  const canSubmit = targets.length > 0;
  const back = () => setStep(step - 1);
  const next = <Button variant="contained" disabled={!canNext} onClick={() => setStep(step + 1)} sx={{ flex: isMobile ? 1 : undefined }}>Suivant</Button>;
  const pad = isMobile ? 4 : 6;

  const footer = step === 2 ? (
    isMobile ? (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, width: '100%' }}>
        <Box sx={{ display: 'flex', gap: 3 }}>
          <IconButton onClick={back} aria-label="Retour" sx={{ border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', width: 44, height: 44, '& svg': { width: 20, height: 20 } }}><FlipBackward /></IconButton>
          <Button variant="outlined" disabled={!canSubmit} onClick={() => submit(false)} sx={{ flex: 1 }}>Affecter en brouillon</Button>
        </Box>
        <Button variant="contained" disabled={!canSubmit} onClick={() => submit(true)} fullWidth>Publier</Button>
      </Box>
    ) : (
      <>
        <Button variant="outlined" onClick={back}>Retour</Button>
        <Box sx={{ flex: 1 }} />
        <Button variant="outlined" disabled={!canSubmit} onClick={() => submit(false)}>Affecter en brouillon</Button>
        <Button variant="contained" disabled={!canSubmit} onClick={() => submit(true)}>Publier</Button>
      </>
    )
  ) : (
    <>
      {!isMobile && <Box sx={{ flex: 1 }} />}
      {step === 0
        ? <Button variant="outlined" onClick={onClose} sx={{ flex: isMobile ? 1 : undefined }}>Annuler</Button>
        : <Button variant="outlined" onClick={back} sx={{ flex: isMobile ? 1 : undefined }}>Retour</Button>}
      {next}
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      scroll={isMobile ? 'body' : 'paper'}
      aria-labelledby={titleId}
      PaperProps={{
        sx: isMobile
          ? { width: 'calc(100vw - 32px)', maxWidth: 'none', m: '16px auto', borderRadius: '16px', verticalAlign: 'top' }
          : { width: step === 2 ? 1066 : 800, maxWidth: 'calc(100vw - 64px)', maxHeight: 'calc(100dvh - 64px)', m: 0, borderRadius: '16px', display: 'flex', flexDirection: 'column' },
      }}
    >
      <Box sx={{ px: pad, pt: pad, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', gap: 4, alignItems: isMobile ? 'flex-start' : 'center', flexDirection: isMobile ? 'column' : 'row', position: 'relative' }}>
          <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: '10px', bgcolor: brandTint, color: brand.focus, display: 'grid', placeItems: 'center', '& svg': { width: 24, height: 24 } }}>
            <CalendarPlus01 />
          </Box>
          <Typography variant="h2" id={titleId} sx={{ flex: 1, pr: 8 }}>Affecter un modèle de planning</Typography>
          <IconButton onClick={onClose} aria-label="Fermer" sx={{ position: 'absolute', top: -8, right: -8, color: 'grey.400' }}><XClose /></IconButton>
        </Box>
        <Box sx={{ mt: 5, mb: 2 }}>
          <AssignStepper step={step} labels={isMobile ? SHORT_STEPS : STEPS} />
        </Box>
      </Box>

      <Box sx={{ px: pad, py: 5, ...(!isMobile && { flex: 1, minHeight: 0, overflowY: 'auto' }) }}>
        {step === 0 && <AssignStepModel form={form} set={set} models={active} shifts={shifts} errors={errors} />}
        {step === 1 && <AssignStepEmployees form={form} set={set} employees={employees} checked={checked} />}
        {step === 2 && model && <AssignStepExisting form={form} set={set} rows={rows} model={model} shifts={shifts} />}
      </Box>

      <Box sx={{ flexShrink: 0, px: pad, pt: 2, pb: pad, display: 'flex', alignItems: 'center', gap: 3 }}>
        {footer}
      </Box>
    </Dialog>
  );
}
