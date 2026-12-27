import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { cellView, restAlert, weekHours } from '../../domain/planning';
import { TODAY, fmtMonthShort, fmtWeekday, sundayOf, weekDays } from '../../domain/time';
import { punchMark } from '../../domain/punches';
import { usePunchStore } from '../../store/usePunchStore';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import GridCell from './GridCell';
import Legend from './Legend';
import EmployeeCell from './EmployeeCell';
import { usePlanningUi } from './usePlanningUi';
import GroupHeader from './GroupHeader';
import type { EmployeeGroup } from './grouping';

interface Props {
  employees: Employee[];
  day: string;
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
  /** Rows split by "Regrouper par". */
  groups?: EmployeeGroup[];
  /** "Employé | Dim 15 nov." header row, as the schedule header (month view). */
  header?: boolean;
  /** When set, the legend then this (pagination) close the card. */
  footer?: ReactNode;
}

// Day column: 136 px (Figma), down to 112 px on the narrowest phones so names keep room.
const DAY_W = 'clamp(112px, 40%, 136px)';

/** Mobile: one row per employee with their cell for `day` (week and month views). */
export default function DayEmployeeList({ employees, day, idx, onCell, groups, header, footer }: Props) {
  const { selection, collapsed } = usePlanningUi();
  const manual = usePunchStore((s) => s.manual);
  const week = weekDays(sundayOf(day)); // hours shown under the role: the week of the chosen day
  const groupList = groups ?? [{ key: '', label: '', short: '', count: employees.length, employees }];
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper', '& > ul': { borderTop: 0 } }}>
      {header && (
        // Figma "Week header" (9931:166882): Employé, then the chosen day (today: brand text, date in a circle, "Aujourd'hui").
        <Box sx={{ display: 'flex', height: 56, borderBottom: 1, borderColor: 'grey.200', fontSize: 12, lineHeight: '18px' }}>
          <Box sx={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', px: 4, borderRight: 1, borderColor: 'grey.200', fontWeight: 500, color: 'grey.600' }}>Employé</Box>
          <Box sx={{ width: DAY_W, flexShrink: 0, px: 2, py: '6px', color: day === TODAY ? 'brand.crumb' : 'grey.600' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 24, whiteSpace: 'nowrap' }}>
              <span>{fmtWeekday(day)}</span>
              <Box component="span" sx={{
                fontWeight: 600, ...(day === TODAY
                  ? { minWidth: 24, height: 24, px: '6px', borderRadius: '999px', bgcolor: 'brand.solid', color: 'common.white', display: 'grid', placeItems: 'center' }
                  : { color: 'grey.700' }),
              }}>{dayjs(day).format('D')}</Box>
              <span>{fmtMonthShort(day)}</span>
            </Box>
            {day === TODAY && <Box>Aujourd’hui</Box>}
          </Box>
        </Box>
      )}
      {groupList.map((g) => (
        <Fragment key={g.key || 'all'}>
        {g.key && <GroupHeader group={g} short />}
        {!collapsed.includes(g.key) && g.employees.map((emp) => {
        const view = cellView(idx, emp, day);
        const selected = selection?.type === 'cell' && selection.employeeId === emp.id && selection.date === day;
        return (
          // Figma mobile row (90 px): employee cell 16/8/16/16 with a divider, then the day cell (8 px, 120 px chip).
          <Box key={emp.id} sx={{ display: 'flex', alignItems: 'stretch', borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
            <Box sx={{ minWidth: 0, flex: 1, pt: 4, pb: 4, pl: 4, pr: 2, borderRight: 1, borderColor: 'grey.200' }}>
              <EmployeeCell emp={emp} hours={weekHours(idx, emp, week)} unplanned={view.kind === 'unplanned'} />
            </Box>
            <ButtonBase data-cell={`${emp.id}_${day}`} aria-label={`${emp.name}, ${dayjs(day).format('dddd D MMMM')}`} sx={{ width: DAY_W, flexShrink: 0, alignSelf: 'stretch', display: 'block', textAlign: 'left', p: 2, borderRadius: 0, '& > *': { minHeight: 48 } }} onClick={() => onCell(emp, day, view)}>
              <GridCell view={view} selected={selected} conflict={!!restAlert(idx, emp, day)} list
                punch={view.kind === 'shift' ? punchMark(emp, day, view.shifts, manual[`${emp.id}_${day}`]) : undefined} />
            </ButtonBase>
          </Box>
        );
      })}
        </Fragment>
      ))}
      {employees.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 6, textAlign: 'center' }}>Aucun employé trouvé.</Typography>}
      {footer !== undefined && <><Legend />{footer}</>}
    </Box>
  );
}
