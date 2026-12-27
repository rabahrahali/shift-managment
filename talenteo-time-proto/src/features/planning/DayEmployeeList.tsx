import { Fragment } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { cellView, restAlert, weekHours } from '../../domain/planning';
import { sundayOf, weekDays } from '../../domain/time';
import { punchMark } from '../../domain/punches';
import { usePunchStore } from '../../store/usePunchStore';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import GridCell from './GridCell';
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
}

/** Mobile: one row per employee with their cell for `day` (week and month views). */
export default function DayEmployeeList({ employees, day, idx, onCell, groups }: Props) {
  const { selection, collapsed } = usePlanningUi();
  const manual = usePunchStore((s) => s.manual);
  const week = weekDays(sundayOf(day)); // hours shown under the role: the week of the chosen day
  const groupList = groups ?? [{ key: '', label: '', short: '', count: employees.length, employees }];
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden' }}>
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
            <ButtonBase data-cell={`${emp.id}_${day}`} aria-label={`${emp.name}, ${dayjs(day).format('dddd D MMMM')}`} sx={{ width: 136, flexShrink: 0, alignSelf: 'stretch', display: 'block', textAlign: 'left', p: 2, borderRadius: 0, '& > *': { minHeight: 48 } }} onClick={() => onCell(emp, day, view)}>
              <GridCell view={view} selected={selected} conflict={!!restAlert(idx, emp, day)} list
                punch={view.kind === 'shift' ? punchMark(emp, day, view.shifts, manual[`${emp.id}_${day}`]) : undefined} />
            </ButtonBase>
          </Box>
        );
      })}
        </Fragment>
      ))}
      {employees.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 6, textAlign: 'center' }}>Aucun employé trouvé.</Typography>}
    </Box>
  );
}
