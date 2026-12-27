import type { ReactNode } from 'react';
import { Alert, Box, Checkbox, FormControlLabel, InputAdornment, MenuItem, Switch, TextField, Typography } from '@mui/material';
import { Check, InfoCircle } from '@untitled-ui/icons-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { shiftColors } from '../../theme';
import type { ShiftColor } from '../../data/types';
import { formTiming } from './shiftForm';
import type { ShiftForm, ShiftFormErrors } from './shiftForm';
import ShiftPreview from './ShiftPreview';
import { isOvernight } from '../../domain/time';

const colorLabels: Record<ShiftColor, string> = {
  green: 'Vert', yellow: 'Jaune', orange: 'Orange', blueLight: 'Bleu clair', blue: 'Bleu', indigo: 'Indigo', fuchsia: 'Fuchsia', pink: 'Rose',
};
const breaks = [0, 15, 20, 30, 45, 60, 90];

interface Props { form: ShiftForm; errors: ShiftFormErrors; set: (patch: Partial<ShiftForm>) => void }

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const isMobile = useIsMobile();
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '180px 1fr', gap: isMobile ? 3 : 8, py: 5, borderBottom: 1, borderColor: 'grey.200', '&:first-of-type': { pt: 0 }, '&:last-of-type': { borderBottom: 0, pb: 0 } }}>
      <Box>
        <Typography variant="subtitle2" sx={{ color: 'grey.700' }}>{title}</Typography>
        {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);

/** 24 h time picker in 15 min steps (native time inputs follow the OS locale and may show AM/PM). */
const timeField = (label: string, value: string, onChange: (v: string) => void, error?: string) => (
  <TextField
    select label={label} value={value} onChange={(e) => onChange(e.target.value)} error={!!error} helperText={error} fullWidth
    SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}
  >
    {(TIMES.includes(value) || !value ? TIMES : [value, ...TIMES]).map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
  </TextField>
);

const minutesField = (label: string, value: number, onChange: (v: number) => void) => (
  <TextField
    label={label} type="number" value={value} fullWidth
    onChange={(e) => onChange(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
    InputProps={{ endAdornment: <InputAdornment position="end">min</InputAdornment> }}
  />
);

export default function ShiftFormFields({ form, errors, set }: Props) {
  const timing = formTiming(form);
  const overnight = /^\d\d:\d\d$/.test(timing.start) && /^\d\d:\d\d$/.test(timing.end) && isOvernight(timing);

  return (
    <Box>
      <Section title="Statut">
        <FormControlLabel
          control={<Switch checked={form.active} onChange={(e) => set({ active: e.target.checked })} />}
          label={<Box><Typography variant="subtitle2">Horaire actif</Typography><Typography variant="body2" color="text.secondary">Un horaire inactif reste visible mais n’est plus proposé dans le planning.</Typography></Box>}
          sx={{ alignItems: 'flex-start', m: 0, gap: 3, '& .MuiSwitch-root': { mt: -1.5, ml: -3 } }}
        />
      </Section>

      <Section title="Identification">
        <TextField label="Nom" required value={form.name} onChange={(e) => set({ name: e.target.value })} error={!!errors.name} helperText={errors.name} placeholder="Ex. Matin" fullWidth />
        <TextField
          label="Code" required value={form.code} fullWidth
          onChange={(e) => set({ code: e.target.value.toUpperCase().slice(0, 4) })}
          error={!!errors.code}
          helperText={errors.code ?? '1 à 4 caractères, unique. Affiché dans les cellules du planning.'}
          placeholder="Ex. M"
        />
        <Box>
          <Typography component="label" sx={{ fontSize: 14, fontWeight: 500, color: 'grey.700', display: 'block', mb: 1.5 }}>Couleur *</Typography>
          <Box role="radiogroup" aria-label="Couleur" sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {(Object.keys(shiftColors) as ShiftColor[]).map((c) => {
              const on = form.color === c;
              return (
                <Box
                  key={c} component="button" type="button" role="radio" aria-checked={on} aria-label={colorLabels[c]} title={colorLabels[c]}
                  onClick={() => set({ color: c })}
                  sx={{
                    width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'grid', placeItems: 'center', color: 'common.white',
                    bgcolor: shiftColors[c].solid, border: 0, outline: on ? `2px solid ${shiftColors[c].solid}` : 'none', outlineOffset: 2,
                  }}
                >
                  {on && <Check width={16} height={16} />}
                </Box>
              );
            })}
          </Box>
        </Box>
      </Section>

      <Section title="Horaires">
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          {timeField('Heure de début *', form.start, (v) => set({ start: v }), errors.start)}
          {timeField(form.split ? 'Fin de la 1re période *' : 'Heure de fin *', form.end, (v) => set({ end: v }), errors.end)}
          {form.split && timeField('Début de la 2e période *', form.start2, (v) => set({ start2: v }), errors.start2)}
          {form.split && timeField('Fin de la 2e période *', form.end2, (v) => set({ end2: v }), errors.end2)}
        </Box>
        <FormControlLabel
          control={<Checkbox checked={form.split} onChange={(e) => set({ split: e.target.checked, start2: e.target.checked ? form.start2 || '16:00' : '', end2: e.target.checked ? form.end2 || '20:00' : '' })} />}
          label={<Typography variant="body2">Horaire coupé (deux périodes)</Typography>}
          sx={{ m: 0, gap: 2 }}
        />
        {overnight && (
          <Alert severity="info" icon={<InfoCircle width={20} height={20} />} sx={{ borderRadius: '8px', bgcolor: 'blueLight.bg', color: 'blueLight.text', border: 1, borderColor: 'blueLight.border', '& .MuiAlert-icon': { color: 'blueLight.text' } }}>
            <strong>Horaire de nuit détecté</strong> — il se termine le lendemain à {timing.end}. Il s’affichera avec « +1 » dans le planning.
          </Alert>
        )}
        <TextField select label="Pause" value={form.breakMin} onChange={(e) => set({ breakMin: Number(e.target.value) })} fullWidth>
          {breaks.map((b) => <MenuItem key={b} value={b}>{b ? `${b} min` : 'Aucune'}</MenuItem>)}
        </TextField>
        <FormControlLabel
          control={<Checkbox checked={form.paidBreak} disabled={!form.breakMin} onChange={(e) => set({ paidBreak: e.target.checked })} />}
          label={<Typography variant="body2">Pause payée (non déduite du temps travaillé)</Typography>}
          sx={{ m: 0, gap: 2 }}
        />
      </Section>

      <Section title="Tolérances" hint="Écart accepté avant de signaler un pointage.">
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3 }}>
          {minutesField('Retard à l’arrivée', form.toleranceInMin, (v) => set({ toleranceInMin: v }))}
          {minutesField('Départ anticipé', form.toleranceOutMin, (v) => set({ toleranceOutMin: v }))}
        </Box>
      </Section>

      <Section title="Aperçu" hint="Tel qu’il apparaîtra dans le planning.">
        <ShiftPreview form={form} />
      </Section>
    </Box>
  );
}
