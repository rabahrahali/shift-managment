import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { brand, gray, status } from '../theme';
import { absenceTone } from './absenceStyle';
import type { Absence } from '../data/types';
import StatusBadge from './StatusBadge';

interface Props {
  absence: Absence;
  selected?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * "Absence band": a leave or absence from Congés et absences, laid over the days it covers
 * (it wins over the shift). Hatched block with the type and the status (Validé); the dates are not
 * written, the band covers the days. A pending request shows an "En attente" badge instead (Figma "Absence band": approved bands are as tall as a shift). Read-only.
 */
export default function AbsenceBand({ absence: a, selected, sx }: Props) {
  const pending = a.status === 'pending';
  // Approved: the type's colour (leave green, sickness purple…). Pending: warning.
  const c = pending ? status.warning : absenceTone(a.type);
  // Diagonal stripes: the tone's 50 background with a slightly stronger stripe (≈ the 100 step).
  const stripe = `color-mix(in srgb, ${c.bg} 55%, ${c.border})`;
  return (
    <Box
      sx={{
        position: 'relative', minHeight: pending ? 76 : 48, borderRadius: '6px', border: `1px solid ${c.border}`,
        background: `repeating-linear-gradient(-45deg, ${c.bg} 0 5px, ${stripe} 5px 8.5px)`,
        display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 1.5, fontSize: 12, lineHeight: '18px', overflow: 'hidden',
        ...(selected && { outline: `2px solid ${brand.focus}`, outlineOffset: 2 }),
        ...sx as object,
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ fontWeight: 600, color: gray[900], overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.type}</Box>
        {!pending && <Box sx={{ color: gray[700], overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Validé</Box>}
        {pending && (
          <Box sx={{ pt: 1, display: 'flex' }}>
            <StatusBadge tone="warning" dot sx={{ pl: 1.5, pr: 2 }}>En attente</StatusBadge>
          </Box>
        )}
      </Box>
    </Box>
  );
}
