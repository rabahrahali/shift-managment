import { Box } from '@mui/material';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { hoursColor } from './hours';
import { fmtDate, fmtDuration } from '../../domain/time';
import type { Employee } from '../../data/types';

interface Props {
  emp: Employee;
  /** Planned hours of the period; shown under the role (week view, mobile list). */
  hours?: { worked: number; target: number };
  /** Nothing planned on the days shown: "Cariste · Non planifié". */
  unplanned?: boolean;
}

/** Employee column of the planning: avatar, name, role (+ exit date / not planned) and the planned hours. */
export default function EmployeeCell({ emp, hours, unplanned }: Props) {
  const note = emp.contractEnd ? `Sortie le ${fmtDate(emp.contractEnd, 'DD/MM')}` : unplanned ? 'Non planifié' : '';
  return (
    <Box sx={{ display: 'flex', alignItems: hours ? 'flex-start' : 'center', gap: 3, minWidth: 0 }}>
      <EmployeeAvatar name={emp.name} src={emp.avatarUrl} size={40} />
      <Box sx={{ minWidth: 0, fontSize: 14, lineHeight: '20px' }}>
        <Box sx={{ fontWeight: 500, color: 'grey.900', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.name}</Box>
        <Box sx={{ color: 'grey.600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{emp.role}{note && ` · ${note}`}</Box>
        {hours && (
          <Box sx={{ pt: '2px', fontSize: 12, lineHeight: '18px', fontWeight: 600, color: hoursColor(hours) }}
            title={`${fmtDuration(hours.worked)} planifiées / ${fmtDuration(hours.target)} au contrat`}>
            {fmtDuration(hours.worked)}
          </Box>
        )}
      </Box>
    </Box>
  );
}
