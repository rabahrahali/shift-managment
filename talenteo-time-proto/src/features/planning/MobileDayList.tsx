import { Box, ButtonBase, Checkbox, Typography } from '@mui/material';
import dayjs from 'dayjs';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { brand, brandTint, gray } from '../../theme';
import { TODAY, isWeekend } from '../../domain/time';
import { cellView, restAlert } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import GridCell from './GridCell';
import { usePlanningUi } from './usePlanningUi';

interface Props {
  employees: Employee[];
  days: string[];
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
  onDay: (date: string) => void;
}

/** Mobile: a day strip, then one row per employee for the chosen day. Tap the chosen day again to open its panel. */
export default function MobileDayList({ employees, days, idx, onCell, onDay }: Props) {
  const { mobileDay, selection, checked, set } = usePlanningUi();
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
      <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden' }}>
        {employees.map((emp) => {
          const view = cellView(idx, emp, day);
          const selected = selection?.type === 'cell' && selection.employeeId === emp.id && selection.date === day;
          return (
            <Box key={emp.id} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 3, py: 1.5, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
              <Checkbox sx={{ p: 0 }} checked={checked.includes(emp.id)} inputProps={{ 'aria-label': `Sélectionner ${emp.name}` }}
                onChange={() => set({ checked: checked.includes(emp.id) ? checked.filter((x) => x !== emp.id) : [...checked, emp.id] })} />
              <EmployeeAvatar name={emp.name} size={32} />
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
    </>
  );
}

