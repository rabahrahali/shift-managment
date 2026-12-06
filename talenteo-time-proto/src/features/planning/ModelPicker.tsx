import { Box, ButtonBase, Typography } from '@mui/material';
import { gray, shiftColors } from '../../theme';
import { REST } from '../../data/types';
import type { PlanningModel, Shift } from '../../data/types';

interface Props { models: PlanningModel[]; shifts: Shift[]; onPick: (m: PlanningModel) => void }

/** List of active models with a mini preview of their first week. */
export default function ModelPicker({ models, shifts, onPick }: Props) {
  const byId = new Map(shifts.map((s) => [s.id, s]));
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {models.map((m) => (
        <ButtonBase
          key={m.id}
          onClick={() => onPick(m)}
          sx={{ justifyContent: 'space-between', gap: 3, px: 3, py: 3, border: 1, borderColor: 'grey.200', borderRadius: '8px', textAlign: 'left', '&:hover': { bgcolor: 'grey.50' } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }} noWrap>{m.name}</Typography>
            <Typography variant="caption" color="text.secondary">Cycle de {m.cycleDays} jours</Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: '3px', flexShrink: 0 }} aria-hidden>
            {m.days.slice(0, 7).map((d, i) => {
              const s = d && d !== REST ? byId.get(d) : undefined;
              return <Box key={i} sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: s ? shiftColors[s.color].solid : gray[200] }} />;
            })}
          </Box>
        </ButtonBase>
      ))}
      {!models.length && <Typography variant="body2" color="text.secondary">Aucun modèle actif.</Typography>}
    </Box>
  );
}
