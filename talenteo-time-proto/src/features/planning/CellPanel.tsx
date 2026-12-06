import type { ReactNode } from 'react';
import { Box, Button, Link, Typography } from '@mui/material';
import SidePanel from '../../components/SidePanel';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { RestIcon } from '../../components/ShiftPalette';
import { toast } from '../../components/toast';
import { useAppStore } from '../../store/useAppStore';
import { addDays, fmtDate, fmtLongDate, fmtRange, isOvernight } from '../../domain/time';
import { cellView, restAlert } from '../../domain/planning';
import type { PlanningAlert, PlanningIndex } from '../../domain/planning';
import { REST } from '../../data/types';
import type { Employee } from '../../data/types';
import type { DayValue } from '../../domain/schedule';
import AlertCard from './AlertCard';
import ModelPicker from './ModelPicker';
import ShiftOptions from './ShiftOptions';

interface Props {
  employee: Employee | null;
  date: string;
  idx: PlanningIndex;
  until: string; // end of the visible week
  onClose: () => void;
  onViewDay: () => void;
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <Box sx={{ mt: 6 }}>
    <Typography variant="subtitle2" sx={{ mb: hint ? 0.5 : 2 }}>{title}</Typography>
    {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 3 }}>{hint}</Typography>}
    {children}
  </Box>
);

/** Cell side panel: today's shift, alerts, available shifts, models. */
export default function CellPanel({ employee, date, idx, until, onClose, onViewDay }: Props) {
  const { shifts, models } = useAppStore();
  if (!employee) return <SidePanel open={false} onClose={onClose}>{null}</SidePanel>;

  const view = cellView(idx, employee, date);
  const entry = view.kind === 'shift' || view.kind === 'rest' || view.kind === 'unplanned' ? view.entry : undefined;
  const draft = entry?.status === 'draft';
  const current = view.kind === 'shift' ? view.shifts : [];
  const apply = (v: DayValue) => useAppStore.getState().setDay(employee.id, date, v);
  const alerts = [restAlert(idx, employee, date), restAlert(idx, employee, addDays(date, 1))].filter((a): a is PlanningAlert => !!a);
  const options = shifts.filter((s) => s.active && !s.archived);
  const prev = entry?.previous;
  const prevLabel = !prev ? '' : prev.kind === 'rest' ? 'Repos' : prev.kind === 'unplanned' ? 'Non planifié'
    : prev.shiftIds.map((id) => idx.shifts.get(id)).filter(Boolean).map((s) => `${s!.name} · ${fmtRange(s!)}`).join(' + ');

  const applyModel = (modelId: string, name: string) => {
    const n = useAppStore.getState().applyModel({ modelId, employeeIds: [employee.id], startDate: date, until, anchor: 'commonDate', firstCycleDay: 1, keepManual: false });
    toast.success('Modèle appliqué en brouillon', `« ${name} » appliqué à ${employee.name} du ${fmtDate(date, 'D')} au ${fmtDate(until, 'D MMM')} : ${n} jour${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}.`);
  };

  return (
    <SidePanel
      open
      onClose={onClose}
      header={(
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Typography variant="caption" sx={{ color: 'brand.text', fontWeight: 600 }}>Cellule sélectionnée</Typography>
          <Link component="button" type="button" onClick={onViewDay} underline="hover" sx={{ fontSize: 12, fontWeight: 600, color: 'grey.600' }}>Voir la journée</Link>
        </Box>
      )}
      footer={<Button variant="outlined" onClick={onClose}>Fermer</Button>}
    >
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
        <EmployeeAvatar name={employee.name} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{employee.name}</Typography>
          <Typography variant="body2" color="text.secondary">{employee.role} · {employee.team}</Typography>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ mt: 3, color: 'grey.700' }}>{fmtLongDate(date)}</Typography>

      <Section title="Horaire du jour">
        <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {view.kind === 'outOfContract' && <Typography variant="body2" color="text.secondary">Hors contrat : le contrat s’est terminé le {fmtDate(employee.contractEnd!, 'D MMM YYYY')}.</Typography>}
          {view.kind === 'leave' && <Typography variant="body2" sx={{ color: 'success.dark' }}>{view.absence.type} validé · {fmtDate(view.absence.from, 'D')}–{fmtDate(view.absence.to, 'D MMM')} ({view.absence.daysCounted} j décomptés). Il ne se modifie pas depuis le planning.</Typography>}
          {view.kind === 'unplanned' && <Typography variant="body2" color="text.secondary">Aucun horaire sur cette journée.</Typography>}
          {(view.kind === 'rest' ? [null] : current).map((s) => (
            <Box key={s?.id ?? REST} sx={{ display: 'flex', alignItems: 'flex-start', gap: 3 }}>
              {s ? <ShiftChip size="compact" code={s.code} color={s.color} /> : <RestIcon />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2">{s?.name ?? 'Repos'}</Typography>
                {s && <Typography variant="caption" color="text.secondary">{fmtRange(s)}{isOvernight(s) ? ' (+1)' : ''}</Typography>}
              </Box>
              {draft && <StatusBadge tone="gray">Brouillon</StatusBadge>}
              <Button size="small" variant="outlined"
                onClick={() => apply(s && current.length > 1 ? { kind: 'shift', shiftIds: current.filter((c) => c.id !== s.id).map((c) => c.id) } : { kind: 'unplanned', shiftIds: [] })}>
                Retirer
              </Button>
            </Box>
          ))}
        </Box>
        {draft && prev && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 2 }}>
            <Typography variant="caption" color="text.secondary">Publié : {prevLabel}</Typography>
            <Link component="button" type="button" underline="hover" onClick={() => apply(prev as DayValue)} sx={{ fontSize: 12, fontWeight: 600, color: 'brand.text' }}>Rétablir</Link>
          </Box>
        )}
      </Section>

      {alerts.length > 0 && (
        <Section title="Alertes">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{alerts.map((a) => <AlertCard key={a.date} alert={a} />)}</Box>
        </Section>
      )}

      {view.kind !== 'leave' && view.kind !== 'outOfContract' && (
        <>
          <Section title="Horaires disponibles" hint="Ajoutez un 2e horaire s’il n’y a pas de conflit, ou remplacez l’horaire du jour.">
            <ShiftOptions options={options} current={current} isRest={view.kind === 'rest'} onApply={apply} />
          </Section>
          <Section title="Modèles de planning" hint="Appliquez le modèle à cet employé à partir de ce jour, en brouillon.">
            <ModelPicker models={models.filter((m) => m.status === 'active')} shifts={shifts} onPick={(m) => applyModel(m.id, m.name)} />
          </Section>
        </>
      )}
    </SidePanel>
  );
}
