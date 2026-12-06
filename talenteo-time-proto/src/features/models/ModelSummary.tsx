import { Box, Typography } from '@mui/material';
import { Plus } from '@untitled-ui/icons-react';
import HeadcountTile from '../../components/HeadcountTile';
import ShiftChip from '../../components/ShiftChip';
import { RestIcon } from '../../components/ShiftPalette';
import { fmtDuration } from '../../domain/time';
import { modelStats } from '../../domain/modelStats';
import { plural } from '../../domain/usage';
import { gray, shiftColors, status } from '../../theme';
import { REST } from '../../data/types';
import type { CycleDay, Shift } from '../../data/types';

/** Résumé: hours per cycle/week, working and rest days, cycle distribution. */
export default function ModelSummary({ days, shifts }: { days: CycleDay[]; shifts: Shift[] }) {
  const st = modelStats(days, shifts);
  const byId = new Map(shifts.map((s) => [s.id, s]));

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 5 }}>
      <Typography variant="h3" sx={{ mb: 4 }}>Résumé</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
        <HeadcountTile label="Heures / cycle" value={fmtDuration(st.cycleMin)} />
        <HeadcountTile label="Moyenne / semaine" value={fmtDuration(st.weeklyMin)} />
        <HeadcountTile label="Jours travaillés" value={st.workDays} />
        <HeadcountTile label="Jours de repos" value={st.restDays} />
      </Box>

      <Box sx={{ borderTop: 1, borderColor: 'grey.200', mt: 5, pt: 5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="subtitle2">Répartition du cycle</Typography>
          <Typography variant="caption" color="text.secondary">{days.length} jours</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: '2px', mb: 4 }} aria-hidden>
          {days.map((d, i) => {
            const s = d && d !== REST ? byId.get(d) : undefined;
            return (
              <Box
                key={i}
                sx={{
                  flex: 1, height: 8, borderRadius: '2px',
                  bgcolor: s ? shiftColors[s.color].solid : d === REST ? gray[200] : 'transparent',
                  border: d == null ? `1px dashed ${status.warning.solid}` : 'none',
                }}
              />
            );
          })}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {st.distribution.map((r) => {
            const empty = r.key === 'EMPTY';
            return (
              <Box key={r.key} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 3, py: 2, borderRadius: '8px', bgcolor: 'grey.50' }}>
                {r.shift && <ShiftChip size="compact" code={r.shift.code} color={r.shift.color} />}
                {r.key === REST && <RestIcon />}
                {empty && (
                  <Box sx={{ width: 28, height: 22, display: 'grid', placeItems: 'center', borderRadius: '6px', border: `1px dashed ${status.warning.solid}`, color: 'warning.dark' }}>
                    <Plus width={12} height={12} />
                  </Box>
                )}
                <Typography variant="body2" sx={{ flex: 1, fontWeight: 500, color: empty ? 'warning.dark' : 'grey.700' }}>
                  {r.shift?.name ?? (empty ? 'Sans horaire' : 'Repos')}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: empty ? 'warning.dark' : 'grey.900' }}>
                  {plural(r.days, 'jour')}
                  {r.minutes > 0 && <Box component="span" sx={{ fontWeight: 400, color: 'grey.500' }}> · {fmtDuration(r.minutes)}</Box>}
                </Typography>
              </Box>
            );
          })}
          {!st.distribution.length && <Typography variant="body2" color="text.secondary">Choisissez un horaire puis cliquez sur les jours.</Typography>}
        </Box>
      </Box>
    </Box>
  );
}
