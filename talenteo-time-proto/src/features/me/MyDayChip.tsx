import { Box } from '@mui/material';
import { Flag01, Moon01 } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import AbsenceBand from '../../components/AbsenceBand';
import { gray } from '../../theme';
import { fmtRange, isOvernight } from '../../domain/time';
import type { MyDay } from './myDay';

interface Props {
  day: MyDay;
  /**
   * row: week agenda row (48 px chips one under the other; a leave is an absence band).
   * stack: desktop month cell (48 px chips one under the other; the calendar draws the leave band).
   * code: phone month (24 px chips, code or icon only; the calendar draws the leave band).
   */
  size: 'row' | 'stack' | 'code';
  selected?: boolean;
}

/** Phone month: icon-only chip for rest and holiday days (Figma "Day status" Size=Compact). */
function IconChip({ day }: { day: 'rest' | 'holiday' }) {
  const Icon = day === 'rest' ? Moon01 : Flag01;
  return (
    <Box aria-label={day === 'rest' ? 'Repos' : 'Férié'} sx={{
      width: '100%', height: 24, borderRadius: '6px', bgcolor: gray[50], border: `1px solid ${gray[200]}`, color: gray[600],
      display: 'grid', placeItems: 'center',
    }}>
      <Icon width={12} height={12} />
    </Box>
  );
}

/** One day of "Mon planning": shift chip(s) or a day status chip. Nothing when no planning is published. */
export default function MyDayChip({ day, size, selected }: Props) {
  if (day.kind === 'shift') {
    if (size === 'code') {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, width: '100%' }}>
          {day.shifts.map((s) => (
            <ShiftChip key={s.id} code={s.code} color={s.color} size="compact" selected={selected} sx={{ width: '100%', height: 24 }} />
          ))}
        </Box>
      );
    }
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, width: '100%' }}>
        {day.shifts.map((s) => (
          <ShiftChip key={s.id} code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} selected={selected}
            sx={{ height: 48, width: '100%', minWidth: 0 }} />
        ))}
      </Box>
    );
  }
  if (day.kind === 'none') return null;
  if (day.kind === 'leave') {
    if (size !== 'row') return null;
    const a = day.absence;
    return (
      <AbsenceBand absence={a} selected={selected} sx={{ width: '100%' }}
        extra={a.from !== a.to ? `${a.daysCounted} j décomptés` : undefined} />
    );
  }
  if (size === 'code') return <IconChip day={day.kind} />;
  return (
    <DayStatusChip
      status={day.kind}
      sub={day.kind === 'holiday' ? day.name : undefined}
      stacked
      selected={selected}
      sx={{ height: 48, alignItems: 'flex-start', px: 2, py: 1 }}
    />
  );
}
