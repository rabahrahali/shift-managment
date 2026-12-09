import { Box, ButtonBase, Checkbox, Typography } from '@mui/material';
import dayjs from 'dayjs';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { cellView, restAlert } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import GridCell from './GridCell';
import { usePlanningUi } from './usePlanningUi';

interface Props {
  employees: Employee[];
  day: string;
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
}

/** Mobile: one row per employee with their cell for `day` (week and month views). */
export default function DayEmployeeList({ employees, day, idx, onCell }: Props) {
  const { selection, checked, set } = usePlanningUi();
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden' }}>
      {employees.map((emp) => {
        const view = cellView(idx, emp, day);
        const selected = selection?.type === 'cell' && selection.employeeId === emp.id && selection.date === day;
        return (
          <Box key={emp.id} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 3, py: 1.5, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
            <Checkbox sx={{ p: 0 }} checked={checked.includes(emp.id)} inputProps={{ 'aria-label': `Sélectionner ${emp.name}` }}
              onChange={() => set({ checked: checked.includes(emp.id) ? checked.filter((x) => x !== emp.id) : [...checked, emp.id] })} />
            <EmployeeAvatar name={emp.name} src={emp.avatarUrl} size={32} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>{emp.name}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>{emp.role} · {emp.team}</Typography>
            </Box>
            <ButtonBase data-cell={`${emp.id}_${day}`} aria-label={`${emp.name}, ${dayjs(day).format('dddd D MMMM')}`} sx={{ width: 120, flexShrink: 0, display: 'block', textAlign: 'left', borderRadius: '8px' }} onClick={() => onCell(emp, day, view)}>
              <GridCell view={view} selected={selected} conflict={!!restAlert(idx, emp, day)} />
            </ButtonBase>
          </Box>
        );
      })}
      {employees.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 6, textAlign: 'center' }}>Aucun employé trouvé.</Typography>}
    </Box>
  );
}
