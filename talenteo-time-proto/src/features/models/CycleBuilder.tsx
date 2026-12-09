import { Box, ButtonBase, Link, Typography } from '@mui/material';
import { Copy01, Plus } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import { useIsPhone } from '../../hooks/useIsMobile';
import { fmtRange, isOvernight } from '../../domain/time';
import { REST } from '../../data/types';
import type { CycleDay, Shift } from '../../data/types';

interface Props {
  days: CycleDay[];
  shifts: Shift[];
  invalid: number[]; // 1-based days flagged after a failed save
  painting: boolean;
  onDayClick: (index: number) => void;
  onCopyWeek1: (week: number) => void;
}

function DayCard({ n, day, shift, invalid, painting, onClick }: { n: number; day: CycleDay; shift?: Shift; invalid: boolean; painting: boolean; onClick: () => void }) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-label={`Jour ${n}`}
      sx={{
        display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', gap: 2, p: 2, minWidth: 0, borderRadius: '8px',
        border: 1, borderColor: invalid ? 'error.main' : 'grey.200', bgcolor: invalid ? 'error.light' : 'background.paper', textAlign: 'left',
        cursor: painting ? 'copy' : 'pointer', '&:hover': { borderColor: invalid ? 'error.main' : 'grey.300', bgcolor: invalid ? 'error.light' : 'grey.50' },
      }}
    >
      <Typography variant="caption" color={invalid ? 'error' : 'text.secondary'}>Jour {n}</Typography>
      {day === REST && <DayStatusChip status="rest" compact />}
      {shift && <ShiftChip code={shift.code} color={shift.color} hours={fmtRange(shift)} nextDay={isOvernight(shift)} />}
      {day == null && (
        <Box sx={{ height: 40, borderRadius: '8px', border: '1px dashed', borderColor: invalid ? 'error.main' : 'grey.300', color: invalid ? 'error.main' : 'grey.500', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, fontSize: 12, fontWeight: 500 }}>
          <Plus width={14} height={14} />Choisir
        </Box>
      )}
    </ButtonBase>
  );
}

/** One block per week of 7 day cards. Mobile: 360px scroll area, 2-column grid. */
export default function CycleBuilder({ days, shifts, invalid, painting, onDayClick, onCopyWeek1 }: Props) {
  const isMobile = useIsPhone(); // the scrolling 2-column layout is for phones only
  const byId = new Map(shifts.map((s) => [s.id, s]));
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, w) => w);

  const content = weeks.map((w) => (
    <Box key={w} sx={{ mb: 5, '&:last-of-type': { mb: 0 } }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="overline" sx={{ color: 'grey.600', lineHeight: '18px' }}>Semaine {w + 1}</Typography>
        {w > 0 && (
          <Link component="button" type="button" underline="hover" onClick={() => onCopyWeek1(w)} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, fontSize: 14, fontWeight: 600, color: 'brand.text' }}>
            <Copy01 width={16} height={16} />Copier la semaine 1
          </Link>
        )}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(7, minmax(0, 1fr))', gap: 2 }}>
        {days.slice(w * 7, w * 7 + 7).map((d, i) => {
          const index = w * 7 + i;
          return (
            <DayCard
              key={index} n={index + 1} day={d} shift={d && d !== REST ? byId.get(d) : undefined}
              invalid={invalid.includes(index + 1)} painting={painting} onClick={() => onDayClick(index)}
            />
          );
        })}
      </Box>
    </Box>
  ));

  if (!isMobile) return <Box>{content}</Box>;
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 4 }}>
      <Typography variant="subtitle2">Cycle de {days.length} jours</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>Faites défiler pour voir les {days.length} jours.</Typography>
      <Box
        sx={{
          height: 360, overflowY: 'scroll', pr: 2,
          scrollbarWidth: 'thin', scrollbarColor: (t) => `${t.palette.grey[300]} transparent`,
          '&::-webkit-scrollbar': { width: 6 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'grey.300', borderRadius: 3 },
        }}
      >
        {content}
      </Box>
    </Box>
  );
}
