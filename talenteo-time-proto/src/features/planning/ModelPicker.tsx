import { Box, Typography } from '@mui/material';
import { CalendarCheck01 } from '@untitled-ui/icons-react';
import { gray, shiftColors } from '../../theme';
import { REST } from '../../data/types';
import type { PlanningModel, Shift } from '../../data/types';
import { PanelIconButton } from './ShiftOptions';

interface Props { models: PlanningModel[]; shifts: Shift[]; onPick: (m: PlanningModel) => void }

/** Active models: name, a dot preview of the first week, and an "Appliquer" icon button. */
export default function ModelPicker({ models, shifts, onPick }: Props) {
  const byId = new Map(shifts.map((s) => [s.id, s]));
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {models.map((m) => (
        <Box key={m.id} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 4, py: 3, border: 1, borderColor: 'grey.200', borderRadius: '12px' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle2" noWrap sx={{ color: 'grey.900' }}>{m.name}</Typography>
            <Box sx={{ display: 'flex', gap: '3px', mt: 1.5 }} aria-label={`Cycle de ${m.cycleDays} jours`} role="img">
              {m.days.slice(0, 7).map((d, i) => {
                const s = d && d !== REST ? byId.get(d) : undefined;
                return <Box key={i} sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: s ? shiftColors[s.color].border : gray[100] }} />;
              })}
            </Box>
          </Box>
          <PanelIconButton label={`Appliquer « ${m.name} »`} onClick={() => onPick(m)}><CalendarCheck01 /></PanelIconButton>
        </Box>
      ))}
      {!models.length && <Typography variant="body2" color="text.secondary">Aucun modèle actif.</Typography>}
    </Box>
  );
}
