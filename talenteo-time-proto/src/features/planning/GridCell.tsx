import { Box } from '@mui/material';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import AbsenceBand from '../../components/AbsenceBand';
import { fmtRange, isOvernight } from '../../domain/time';
import type { CellView } from '../../domain/planning';
import type { PunchMark } from '../../domain/punches';

interface Props {
  view: CellView;
  selected: boolean;
  conflict: boolean;
  punch?: PunchMark;
  /** Mobile day list: leave as a compact chip instead of the band. */
  list?: boolean;
}

/** Content of one planning cell. */
export default function GridCell({ view, selected, conflict, punch, list }: Props) {
  if (view.kind === 'outOfContract') return <DayStatusChip status="outOfContract" selected={selected} sx={{ minHeight: 48 }} />;

  if (view.kind === 'leave') {
    // Mobile list: a "Congé" day status chip with the leave type; grid: the hatched Absence band.
    if (list) return <DayStatusChip status="leave" sub={view.absence.type} stacked selected={selected} sx={{ minHeight: 48 }} />;
    return <AbsenceBand absence={view.absence} selected={selected} />;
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
        />
      ))}
    </Box>
  );
}
