import { Box, ButtonBase } from '@mui/material';
import dayjs from 'dayjs';
import { brandTint, gray } from '../../theme';
import { TODAY } from '../../domain/time';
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
      <Box role="tablist" aria-label="Jours de la semaine" sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', border: 1, borderColor: 'grey.200', borderRadius: '8px', overflow: 'hidden', mb: 4, bgcolor: 'background.paper' }}>
        {days.map((d) => {
          const on = d === day;
          return (
            <ButtonBase
              key={d} role="tab" aria-selected={on}
              onClick={() => (on ? onDay(d) : set({ mobileDay: d }))}
              // "Schedule day header" · Month: weekday, date (brand circle today); the chosen day is tinted.
              sx={{ flexDirection: 'column', height: 56, py: 1, gap: '2px', bgcolor: on ? brandTint : 'background.paper', '&:not(:last-of-type)': { borderRight: `1px solid ${gray[200]}` } }}
            >
              <Box sx={{ fontSize: 12, lineHeight: '18px', color: d === TODAY ? 'brand.text' : 'grey.600' }}>{dayjs(d).format('dd')}</Box>
              <Box sx={{
                width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600,
                bgcolor: d === TODAY ? 'brand.text' : 'transparent', color: d === TODAY ? 'common.white' : 'grey.700',
              }}>{dayjs(d).format('D')}</Box>
            </ButtonBase>
          );
        })}
      </Box>
      <DayEmployeeList groups={groups} employees={employees} day={day} idx={idx} onCell={onCell} />
    </>
  );
}

