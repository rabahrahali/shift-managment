import { Box } from '@mui/material';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import { fmtRange, isOvernight } from '../../domain/time';
import type { MyDay } from './myDay';

interface Props {
  day: MyDay;
  /** full: fills the cell (week); block: code + hours (desktop month); code: code or icon only (mobile month). */
  size: 'full' | 'block' | 'code';
  selected?: boolean;
}

/** One day of "Mon planning": shift chip(s) or a day status chip. Nothing when no planning is published. */
export default function MyDayChip({ day, size, selected }: Props) {
  const fill = size === 'full' ? { height: '100%', alignItems: 'flex-start' } : {};

  if (day.kind === 'shift') {
    if (size === 'code') {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
          {day.shifts.map((s) => <ShiftChip key={s.id} code={s.code} color={s.color} size="compact" selected={selected} sx={{ minWidth: 36 }} />)}
        </Box>
      );
    }
    return (
      <Box sx={{ display: 'flex', gap: 1, width: '100%', height: size === 'full' ? '100%' : 'auto' }}>
        {day.shifts.map((s) => (
          <ShiftChip key={s.id} code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} selected={selected}
            sx={size === 'full' ? { height: '100%' } : undefined} />
        ))}
      </Box>
    );
  }
  if (day.kind === 'none') return null;
  // On the phone month, rest days stay empty: the grey weekend background already says it.
  if (size === 'code' && day.kind === 'rest') return null;

  const sub = day.kind === 'leave' ? day.absence.type : day.kind === 'holiday' ? day.name : undefined;
  return (
    <DayStatusChip
      status={day.kind}
      sub={size === 'code' ? undefined : sub}
      iconOnly={size === 'code'}
      stacked
      selected={selected}
      sx={size === 'code' ? { width: 36, minHeight: 24, px: 0, py: 0.5 } : { ...fill, minHeight: 0 }}
    />
  );
}
