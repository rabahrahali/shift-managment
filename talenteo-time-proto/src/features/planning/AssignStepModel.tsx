import { Box, ButtonBase, MenuItem, TextField, Typography } from '@mui/material';
import { Moon01 } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import { useIsMobile } from '../../hooks/useIsMobile';
import { brand, status } from '../../theme';
import { fmtDate, fmtDuration } from '../../domain/time';
import { modelStats } from '../../domain/modelStats';
import { REST } from '../../data/types';
import type { PlanningModel, Shift } from '../../data/types';
import { dayCode } from './assignForm';
import type { AssignForm } from './assignForm';

/** Shift code (or Repos) of one cycle day, as shown in the cycle-day cards and step 3. */
export function CycleDayChip({ model, day, shifts, wide, label = true }: { model: PlanningModel; day: number; shifts: Shift[]; wide?: boolean; label?: boolean }) {
  const v = model.days[day - 1];
  const s = v && v !== REST ? shifts.find((x) => x.id === v) : undefined;
  const fill = wide ? { width: '100%', justifyContent: 'flex-start', px: 2, height: 28 } : {};
  if (s) return <ShiftChip size="compact" code={s.code} color={s.color} sx={fill} />;
  return (
    <Box component="span" aria-label="Repos" sx={{
      display: 'inline-flex', alignItems: 'center', gap: 1, minWidth: 28, height: 22, px: 1.5, borderRadius: '6px',
      border: 1, borderColor: 'grey.200', bgcolor: 'grey.50', color: 'grey.600', fontSize: 12, fontWeight: 500, ...fill,
    }}>
      <Moon01 width={14} height={14} />
      {label && 'Repos'}
    </Box>
  );
}


interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; models: PlanningModel[]; shifts: Shift[]; errors: Partial<Record<'startDate' | 'endDate', string>> }

/** Step 1 · Modèle et période. */
export default function AssignStepModel({ form, set, models, shifts, errors }: Props) {
  const isMobile = useIsMobile();
  const model = models.find((m) => m.id === form.modelId);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <TextField select label="Modèle de planning" required value={form.modelId} onChange={(e) => set({ modelId: e.target.value, firstCycleDay: 1 })} fullWidth
        helperText={model ? `Cycle de ${model.cycleDays} jours · ${fmtDuration(modelStats(model.days, shifts).weeklyMin)} par semaine en moyenne.` : ' '}>
        {models.map((m) => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)}
      </TextField>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Typography variant="subtitle2">Période</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 3 }}>
          <TextField type="date" label="Date de début" required value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} error={!!errors.startDate} helperText={errors.startDate} />
          <TextField type="date" label="Date de fin" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} error={!!errors.endDate} helperText={errors.endDate} />
        </Box>
        <Box sx={{ p: 4, borderRadius: '12px', border: `1px solid ${status.blueLight.border}`, bgcolor: status.blueLight.bg }}>
          <Typography variant="body2" sx={{ color: 'grey.700' }}>
            Les employés recrutés après la date de début commenceront à leur date de recrutement. Ils seront listés à l’étape 3.
          </Typography>
        </Box>
      </Box>

      {model && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 3 }}>Premier jour du cycle</Typography>
          <Box role="radiogroup" aria-label="Premier jour du cycle" sx={{ display: 'grid', gridTemplateColumns: `repeat(${isMobile ? 4 : 7}, minmax(0, 1fr))`, gap: 2 }}>
            {model.days.map((_, i) => {
              const on = form.firstCycleDay === i + 1;
              return (
                <ButtonBase key={i} role="radio" aria-checked={on} aria-label={`Jour ${i + 1} · ${dayCode(model, i + 1, shifts)}`} onClick={() => set({ firstCycleDay: i + 1 })}
                  sx={{
                    flexDirection: 'column', alignItems: 'stretch', gap: 2, p: on ? '7px' : 2, borderRadius: '8px', textAlign: 'left',
                    border: on ? `2px solid ${brand.focus}` : '1px solid', borderColor: on ? brand.focus : 'grey.200',
                    '&:hover': { bgcolor: on ? undefined : 'grey.50' },
                  }}>
                  <Typography variant="caption" sx={{ color: 'grey.700' }}>Jour {i + 1}</Typography>
                  <CycleDayChip model={model} day={i + 1} shifts={shifts} wide label={!isMobile} />
                </ButtonBase>
              );
            })}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
            Le jour {form.firstCycleDay} ({dayCode(model, form.firstCycleDay, shifts)}) tombera le {form.startDate ? fmtDate(form.startDate, 'DD/MM/YYYY') : '—'}. Choisissez un autre jour pour décaler le cycle.
          </Typography>
        </Box>
      )}
    </Box>
  );
}
