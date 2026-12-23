import { Box } from '@mui/material';
import { Plane } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import { brand, status } from '../../theme';
import { fmtDate, fmtRange, isOvernight } from '../../domain/time';
import type { CellView } from '../../domain/planning';
import type { PunchMark } from '../../domain/punches';

interface Props {
  view: CellView;
  selected: boolean;
  conflict: boolean;
  span?: number; // leave spanning several days
  punch?: PunchMark;
}

/** Content of one planning cell. */
export default function GridCell({ view, selected, conflict, span = 1, punch }: Props) {
  if (view.kind === 'outOfContract') return <DayStatusChip status="outOfContract" selected={selected} sx={{ minHeight: 46 }} />;

  if (view.kind === 'leave') {
    const a = view.absence;
    return (
      <Box
        sx={{
          minHeight: 46, borderRadius: '8px', border: `1px solid ${status.success.border}`, bgcolor: status.success.bg, color: status.success.text,
          display: 'flex', alignItems: 'center', gap: 2, px: 2, py: 1, fontSize: 12, lineHeight: '18px',
          ...(selected && { outline: `2px solid ${brand.focus}`, outlineOffset: 1 }),
        }}
      >
        <Plane width={14} height={14} style={{ flexShrink: 0 }} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.type}</Box>
          <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {fmtDate(a.from, 'D')}–{fmtDate(a.to, 'D MMM')}
          </Box>
        </Box>
        {span > 1 && <Box sx={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{a.daysCounted} j décomptés</Box>}
      </Box>
    );
  }

  if (view.kind === 'rest') return <DayStatusChip status="rest" draft={view.entry.status === 'draft'} selected={selected} sx={{ alignItems: 'flex-start' }} />;
  if (view.kind === 'unplanned') return <DayStatusChip status="unplanned" draft={view.entry?.status === 'draft'} selected={selected} onClick={() => undefined} />;

  const draft = view.entry.status === 'draft';
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      {view.shifts.map((s, i) => (
        <ShiftChip
          key={s.id}
          code={s.code}
          color={s.color}
          hours={fmtRange(s)}
          nextDay={isOvernight(s)}
          draft={draft}
          selected={selected}
          conflict={conflict && i === 0}
          punch={i === 0 ? punch : undefined}
          sx={view.shifts.length > 1 ? { py: 0.5 } : undefined}
        />
      ))}
    </Box>
  );
}
