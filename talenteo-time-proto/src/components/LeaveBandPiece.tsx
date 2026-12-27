import { Box } from '@mui/material';
import dayjs from 'dayjs';
import { gray, status } from '../theme';
import { absenceTone, fmtAbsenceDates } from './absenceStyle';
import type { Absence } from '../data/types';

interface Props {
  absence: Absence;
  date: string;
  /** Phone month: 24 px, no text. */
  compact?: boolean;
  /** Cell padding the piece bleeds into, in px (8 desktop, 4 phone). */
  pad?: number;
}

/**
 * One month cell's piece of a leave band (Mon planning, employee profile): the band runs across the days of the week
 * row, each piece bleeding into the cell padding and over the column line, with "Congé" and the dates (or "En attente")
 * on the first piece only.
 */
export default function LeaveBandPiece({ absence: a, date, compact = false, pad = compact ? 4 : 8 }: Props) {
  const d = dayjs(date);
  const start = date === a.from || d.day() === 0 || d.date() === 1;
  const end = date === a.to || d.day() === 6 || d.add(1, 'day').date() === 1;
  const pending = a.status === 'pending';
  const c = pending ? status.warning : absenceTone(a.type);
  const stripe = `color-mix(in srgb, ${c.bg} 55%, ${c.border})`;
  const r = '6px';
  return (
    <Box aria-label={`${a.type}${pending ? ' · en attente' : ''}`} sx={{
      position: 'relative', zIndex: 1, height: compact ? 24 : 48, minWidth: 0, flexShrink: 0,
      ml: start ? 0 : `-${pad + 1}px`, mr: end ? 0 : `-${pad}px`,
      border: `1px solid ${c.border}`, borderLeftWidth: start ? 1 : 0, borderRightWidth: end ? 1 : 0,
      borderRadius: `${start ? r : 0} ${end ? r : 0} ${end ? r : 0} ${start ? r : 0}`,
      // Fixed attachment keeps the stripes continuous from one piece to the next.
      background: `repeating-linear-gradient(-45deg, ${c.bg} 0 5px, ${stripe} 5px 8.5px) fixed`,
      display: 'flex', flexDirection: 'column', justifyContent: 'center', px: start ? 2.5 : 0,
      fontSize: 12, lineHeight: '18px', color: gray[900], whiteSpace: 'nowrap', overflow: 'hidden',
    }}>
      {start && !compact && (
        <>
          <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>Congé</Box>
          <Box sx={{ color: pending ? gray[900] : gray[600], overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {pending ? 'En attente' : fmtAbsenceDates(a).replace(/ ?– ?/, ' – ')}
          </Box>
        </>
      )}
    </Box>
  );
}
