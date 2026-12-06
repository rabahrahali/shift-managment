import { Box, Button, Typography } from '@mui/material';
import { Plus } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import { RestIcon } from '../../components/ShiftPalette';
import { fmtRange, isOvernight } from '../../domain/time';
import { shiftsOverlap } from '../../domain/planning';
import { REST } from '../../data/types';
import type { Shift } from '../../data/types';
import type { DayValue } from '../../domain/schedule';

interface Props {
  options: Shift[]; // active shifts + Repos
  current: Shift[]; // shifts already on the day
  isRest: boolean;
  onApply: (v: DayValue) => void;
}

/** "Horaires disponibles": + Ajouter (2nd shift without overlap) and/or Remplacer. */
export default function ShiftOptions({ options, current, isRest, onApply }: Props) {
  const ordered = [...options.filter((s) => s.id !== REST), ...options.filter((s) => s.id === REST)];
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {ordered.map((s) => {
        const rest = s.id === REST;
        const already = rest ? isRest : current.some((c) => c.id === s.id);
        const clash = rest ? undefined : current.find((c) => c.id !== s.id && shiftsOverlap(c, s));
        const canAdd = !rest && !already && !clash && current.length === 1;
        const empty = !current.length && !isRest;
        const sub = already ? 'Déjà sur cette journée' : clash ? `Chevauche ${clash.name}` : rest ? 'Horaire système' : `${fmtRange(s)}${isOvernight(s) ? ' (+1)' : ''}`;
        return (
          <Box key={s.id} sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 3, bgcolor: already ? 'grey.50' : 'background.paper' }}>
            <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start', opacity: already ? 0.7 : 1 }}>
              {rest ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} />}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2">{s.name}</Typography>
                <Typography variant="caption" sx={{ color: clash ? 'warning.dark' : 'text.secondary' }}>{sub}</Typography>
              </Box>
            </Box>
            {!already && (
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2, mt: 2 }}>
                {canAdd && (
                  <Button size="small" variant="outlined" startIcon={<Plus />} sx={{ color: 'brand.text', borderColor: 'brand.border' }}
                    onClick={() => onApply({ kind: 'shift', shiftIds: [...current.map((c) => c.id), s.id] })}>
                    Ajouter
                  </Button>
                )}
                <Button size="small" variant="outlined"
                  onClick={() => onApply(rest ? { kind: 'rest', shiftIds: [] } : { kind: 'shift', shiftIds: [s.id] })}>
                  {empty ? 'Affecter' : 'Remplacer'}
                </Button>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
