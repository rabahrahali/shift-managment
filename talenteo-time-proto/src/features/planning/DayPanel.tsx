import { Box, Button, Typography } from '@mui/material';
import SidePanel from '../../components/SidePanel';
import HeadcountTile from '../../components/HeadcountTile';
import { fmtDate, fmtLongDate } from '../../domain/time';
import { cellView, dayAlerts } from '../../domain/planning';
import type { PlanningIndex } from '../../domain/planning';
import type { Employee, Shift } from '../../data/types';
import AlertCard from './AlertCard';

interface Props { date: string | null; employees: Employee[]; idx: PlanningIndex; onClose: () => void }

const divider = { borderTop: 1, borderColor: 'grey.200', mt: 6, pt: 6 } as const;

/** Day side panel: headcount per shift, absents, alerts. */
export default function DayPanel({ date, employees, idx, onClose }: Props) {
  if (!date) return <SidePanel open={false} onClose={onClose}>{null}</SidePanel>;

  const counts = new Map<string, { shift: Shift; n: number; drafts: number }>();
  const absents: { emp: Employee; label: string }[] = [];
  let unplanned = 0;
  for (const emp of employees) {
    const v = cellView(idx, emp, date);
    if (v.kind === 'leave') absents.push({ emp, label: `${v.absence.type} · ${fmtDate(v.absence.from, 'D')}–${fmtDate(v.absence.to, 'D MMM')}` });
    if (v.kind === 'unplanned') unplanned++;
    if (v.kind === 'shift') for (const s of v.shifts) {
      const c = counts.get(s.id) ?? { shift: s, n: 0, drafts: 0 };
      c.n++;
      if (v.entry.status === 'draft') c.drafts++;
      counts.set(s.id, c);
    }
  }
  const alerts = dayAlerts(idx, employees, date);

  return (
    <SidePanel
      open
      onClose={onClose}
      header={(
        <>
          <Typography variant="h2" sx={{ fontSize: 20, lineHeight: '30px', '&::first-letter': { textTransform: 'uppercase' } }}>{fmtLongDate(date)}</Typography>
          <Typography variant="body2" color="text.secondary">Jour sélectionné</Typography>
        </>
      )}
      footer={<Button variant="outlined" onClick={onClose}>Fermer</Button>}
    >
      <Typography variant="subtitle2" sx={{ color: 'grey.900', mb: 3 }}>Effectif du jour</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
        {[...counts.values()].map(({ shift, n, drafts }) => (
          <HeadcountTile key={shift.id} label={`${shift.name.replace("Journée standard", "Journée std")} (${shift.code})`} value={n} sub={drafts ? `dont ${drafts} brouillon${drafts > 1 ? 's' : ''}` : undefined} />
        ))}
        <HeadcountTile label="Absents" value={absents.length} variant="success" />
        <HeadcountTile label="Non planifiés" value={unplanned} variant="warning" />
      </Box>

      <Box sx={divider}>
        <Typography variant="subtitle2" sx={{ color: 'grey.900', mb: 2 }}>Absents</Typography>
        {absents.length ? absents.map(({ emp, label }) => (
          <Box key={emp.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1 }}>
            <Typography variant="body2" sx={{ color: 'grey.700' }}>{emp.name}</Typography>
            <Typography variant="body2" sx={{ color: 'success.dark', textAlign: 'right' }}>{label}</Typography>
          </Box>
        )) : <Typography variant="body2" color="text.secondary">Aucun absent.</Typography>}
      </Box>

      <Box sx={divider}>
        <Typography variant="subtitle2" sx={{ color: 'grey.900', mb: 3 }}>Alertes</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {alerts.length ? alerts.map((a) => <AlertCard key={a.employeeId + a.title} alert={a} />) : <Typography variant="body2" color="text.secondary">Aucune alerte.</Typography>}
        </Box>
      </Box>
    </SidePanel>
  );
}
