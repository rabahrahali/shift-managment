import { Box, ButtonBase, MenuItem, Radio, TextField, Typography } from '@mui/material';
import ShiftChip from '../../components/ShiftChip';
import { RestIcon } from '../../components/ShiftPalette';
import { useIsMobile } from '../../hooks/useIsMobile';
import { brand } from '../../theme';
import { fmtDate, fmtDuration } from '../../domain/time';
import { modelStats } from '../../domain/modelStats';
import { REST } from '../../data/types';
import type { PlanningModel, Shift } from '../../data/types';
import type { AssignForm } from './assignForm';

interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; models: PlanningModel[]; shifts: Shift[]; errors: Partial<Record<'startDate' | 'endDate', string>> }

/** Step 1 · Modèle et période. */
export default function AssignStepModel({ form, set, models, shifts, errors }: Props) {
  const isMobile = useIsMobile();
  const model = models.find((m) => m.id === form.modelId);
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const dayCode = (i: number) => { const d = model?.days[i]; return d === REST ? 'Repos' : byId.get(d ?? '')?.code ?? '—'; };

  const radioCard = (value: AssignForm['anchor'], title: string, text: string) => {
    const on = form.anchor === value;
    return (
      <ButtonBase onClick={() => set({ anchor: value })} sx={{ flex: 1, alignItems: 'flex-start', justifyContent: 'flex-start', gap: 2, p: 4, textAlign: 'left', borderRadius: '12px', border: on ? `2px solid ${brand.focus}` : '1px solid', borderColor: on ? brand.focus : 'grey.200', m: on ? 0 : '1px' }}>
        <Radio checked={on} size="small" sx={{ p: 0, mt: '2px' }} inputProps={{ 'aria-label': title }} />
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.700' }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary">{text}</Typography>
        </Box>
      </ButtonBase>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <TextField select label="Modèle de planning *" value={form.modelId} onChange={(e) => set({ modelId: e.target.value, firstCycleDay: 1 })} fullWidth
        helperText={model ? `Cycle de ${model.cycleDays} jours · ${fmtDuration(modelStats(model.days, shifts).weeklyMin)} par semaine en moyenne` : ' '}>
        {models.map((m) => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
      </TextField>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 2 }}>Période</Typography>
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 3 }}>
          {radioCard('commonDate', 'Date commune', 'Une même date s’applique à tous.')}
          {radioCard('hireDate', 'Date de recrutement', 'Début à la date d’embauche.')}
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 3 }}>
        <TextField type="date" label="Date de début *" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} error={!!errors.startDate} helperText={errors.startDate} />
        <TextField type="date" label="Date de fin" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} error={!!errors.endDate} helperText={errors.endDate ?? 'Facultative'} />
      </Box>

      {model && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 2 }}>Premier jour du cycle</Typography>
          <Box role="radiogroup" aria-label="Premier jour du cycle" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            {model.days.map((d, i) => {
              const on = form.firstCycleDay === i + 1;
              const s = d && d !== REST ? byId.get(d) : undefined;
              return (
                <ButtonBase key={i} role="radio" aria-checked={on} aria-label={`Jour ${i + 1}`} onClick={() => set({ firstCycleDay: i + 1 })}
                  sx={{ borderRadius: '8px', p: '3px', border: `2px solid ${on ? brand.focus : 'transparent'}` }}>
                  {s ? <ShiftChip size="compact" code={s.code} color={s.color} /> : <RestIcon />}
                </ButtonBase>
              );
            })}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
            {form.anchor === 'commonDate'
              ? `Le jour ${form.firstCycleDay} (${dayCode(form.firstCycleDay - 1)}) tombera le ${form.startDate ? fmtDate(form.startDate, 'DD/MM/YYYY') : '—'}. Choisissez un autre jour pour décaler le cycle.`
              : `Pour chaque employé, le jour ${form.firstCycleDay} (${dayCode(form.firstCycleDay - 1)}) correspond à sa date de recrutement. Le planning est généré à partir du ${form.startDate ? fmtDate(form.startDate, 'DD/MM/YYYY') : '—'}.`}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
