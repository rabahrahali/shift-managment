import { Box } from '@mui/material';
import { Plane } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import { brand, status } from '../../theme';
import { fmtRange, isOvernight } from '../../domain/time';
import type { Absence } from '../../data/types';
import { leaveRange } from './myDay';
import type { MyDay } from './myDay';

interface Props {
  day: MyDay;
  /**
   * row: week agenda row (shifts side by side, multi-day leave on one line with the days counted).
   * stack: desktop month cell (shifts one under the other).
   * code: phone month (code or icon only).
   */
  size: 'row' | 'stack' | 'code';
  selected?: boolean;
}

/** Leave over several days, in the week agenda: icon, type + dates, days counted on the right. */
function LeaveRow({ absence, selected }: { absence: Absence; selected?: boolean }) {
  const t = status.success;
  return (
    <Box aria-label={`Congé · ${absence.type}`} sx={{
      width: '100%', minWidth: 0, borderRadius: '8px', bgcolor: t.bg, border: `1px solid ${t.border}`, color: t.text,
      display: 'flex', alignItems: 'center', gap: 2, px: 2.5, fontSize: 12, lineHeight: '18px',
      ...(selected && { outline: `2px solid ${brand.focus}`, outlineOffset: 1 }),
    }}>
      <Box component={Plane} sx={{ width: 16, height: 16, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{absence.type}</Box>
        <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{leaveRange(absence)}</Box>
      </Box>
      <Box sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}>{absence.daysCounted} j décomptés</Box>
    </Box>
  );
}

/** One day of "Mon planning": shift chip(s) or a day status chip. Nothing when no planning is published. */
export default function MyDayChip({ day, size, selected }: Props) {
  if (day.kind === 'shift') {
    if (size === 'code') {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
          {day.shifts.map((s) => <ShiftChip key={s.id} code={s.code} color={s.color} size="compact" selected={selected} sx={{ minWidth: 36 }} />)}
        </Box>
      );
    }
    const row = size === 'row';
    return (
      <Box sx={{ display: 'flex', flexDirection: row ? 'row' : 'column', gap: 1, width: '100%', height: row ? '100%' : 'auto' }}>
        {day.shifts.map((s) => (
          <ShiftChip key={s.id} code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} selected={selected}
            sx={row ? { height: '100%', flex: 1, minWidth: 0 } : undefined} />
        ))}
      </Box>
    );
  }
  if (day.kind === 'none') return null;
  // On the phone month, rest days stay empty: the grey weekend background already says it.
  if (size === 'code' && day.kind === 'rest') return null;
  if (size === 'row' && day.kind === 'leave' && day.absence.from !== day.absence.to) return <LeaveRow absence={day.absence} selected={selected} />;

  const sub = day.kind === 'leave' ? day.absence.type : day.kind === 'holiday' ? day.name : undefined;
  return (
    <DayStatusChip
      status={day.kind}
      sub={size === 'code' ? undefined : sub}
      iconOnly={size === 'code'}
      stacked
      selected={selected}
      sx={size === 'code' ? { width: 36, minHeight: 24, px: 0, py: 0.5 } : size === 'row' ? { height: '100%', alignItems: 'flex-start', minHeight: 0 } : { minHeight: 0 }}
    />
  );
}
