import { Box, Typography } from '@mui/material';
import ShiftChip from '../../components/ShiftChip';
import { shiftColors } from '../../theme';
import { DAY_MIN, fmtBreak, fmtDuration, fmtRange, isOvernight, shiftRanges, workedMin } from '../../domain/time';
import type { ShiftColor } from '../../data/types';
import type { ShiftForm } from './shiftForm';
import { formTiming } from './shiftForm';

/** 24 h bar with the shift segment(s), worked time and the planning chip. */
export default function ShiftPreview({ form }: { form: ShiftForm }) {
  const timing = formTiming(form);
  const valid = /^\d\d:\d\d$/.test(timing.start) && /^\d\d:\d\d$/.test(timing.end);
  const c = shiftColors[form.color as ShiftColor];
  // Segments on a 0–24 h axis; overnight parts wrap to the start of the bar.
  const segments = valid
    ? shiftRanges(timing).flatMap(([a, b]) => (b <= DAY_MIN ? [[a, b]] : a >= DAY_MIN ? [[a - DAY_MIN, b - DAY_MIN]] : [[a, DAY_MIN], [0, b - DAY_MIN]]))
    : [];
  const overnight = valid && isOvernight(timing);

  return (
    <Box sx={{ bgcolor: 'grey.50', border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 4 }}>
      <Box sx={{ position: 'relative', height: 28, borderRadius: '6px', bgcolor: 'background.paper', border: 1, borderColor: 'grey.200', overflow: 'hidden' }}>
        {[6, 12, 18].map((h) => (
          <Box key={h} sx={{ position: 'absolute', left: `${(h / 24) * 100}%`, top: 0, bottom: 0, borderLeft: 1, borderColor: 'grey.200' }} />
        ))}
        {segments.map(([a, b], i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute', top: 3, bottom: 3, left: `${(a / DAY_MIN) * 100}%`, width: `${((b - a) / DAY_MIN) * 100}%`,
              bgcolor: c.bg, border: `1px solid ${c.text}`, borderRadius: '4px',
            }}
          />
        ))}
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, mb: 4, fontSize: 12, color: 'grey.500' }}>
        {['00:00', '06:00', '12:00', '18:00', '24:00'].map((t) => <span key={t}>{t}</span>)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
        <Box sx={{ width: 120 }}>
          <ShiftChip code={form.code.trim().toUpperCase() || '—'} color={form.color} hours={valid ? fmtRange(timing) : '—'} nextDay={overnight} />
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary">Temps travaillé</Typography>
          <Typography sx={{ fontSize: 18, fontWeight: 600, lineHeight: '28px' }}>{valid ? fmtDuration(workedMin(timing)) : '—'}</Typography>
          <Typography variant="caption" color="text.secondary">
            {form.breakMin ? `Pause de ${fmtBreak(form.breakMin)} ${form.paidBreak ? 'payée (non déduite)' : 'déduite'}` : 'Sans pause'}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
