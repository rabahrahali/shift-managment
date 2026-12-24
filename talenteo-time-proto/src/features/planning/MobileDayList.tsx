import { Box, ButtonBase } from '@mui/material';
import dayjs from 'dayjs';
import { brand, brandTint, gray } from '../../theme';
import { TODAY, isWeekend } from '../../domain/time';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import DayEmployeeList from './DayEmployeeList';
import { usePlanningUi } from './usePlanningUi';
import type { EmployeeGroup } from './grouping';

interface Props {
  employees: Employee[];
  days: string[];
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
  onDay: (date: string) => void;
  groups?: EmployeeGroup[];
}

/** Mobile: a day strip, then one row per employee for the chosen day. Tap the chosen day again to open its panel. */
export default function MobileDayList({ employees, days, idx, onCell, onDay, groups }: Props) {
  const { mobileDay, set } = usePlanningUi();
  const day = days.includes(mobileDay) ? mobileDay : days[0];

  return (
    <>
      <Box role="tablist" aria-label="Jours de la semaine" sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', mb: 3 }}>
        {days.map((d) => {
          const on = d === day;
          return (
            <ButtonBase
              key={d} role="tab" aria-selected={on}
              onClick={() => (on ? onDay(d) : set({ mobileDay: d }))}
              sx={{ flexDirection: 'column', py: 2, gap: 0.5, bgcolor: on ? brandTint : isWeekend(d) ? gray[50] : 'background.paper', borderBottom: on ? `2px solid ${brand.focus}` : '2px solid transparent' }}
            >
              <Box sx={{ fontSize: 12, color: d === TODAY ? 'brand.text' : 'grey.500' }}>{dayjs(d).format('dd')}</Box>
              <Box sx={{
                width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600,
                bgcolor: d === TODAY ? 'primary.main' : 'transparent', color: d === TODAY ? 'common.white' : 'grey.700',
              }}>{dayjs(d).format('D')}</Box>
            </ButtonBase>
          );
        })}
      </Box>
      <DayEmployeeList groups={groups} employees={employees} day={day} idx={idx} onCell={onCell} />
    </>
  );
}

