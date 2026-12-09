import type { ReactNode } from 'react';
import { Box, Button, Link, Typography } from '@mui/material';
import { Briefcase01, MarkerPin04, Passcode, Trash01, Users01 } from '@untitled-ui/icons-react';
import SidePanel from '../../components/SidePanel';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { RestIcon } from '../../components/ShiftPalette';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { fmtDate, fmtLongDate, fmtRange, isOvernight } from '../../domain/time';
import { cellView } from '../../domain/planning';
import type { PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import type { DayValue } from '../../domain/schedule';
import ModelPicker from './ModelPicker';
import ShiftOptions, { PanelCard, PanelIconButton } from './ShiftOptions';

interface Props {
  employee: Employee | null;
  date: string;
  idx: PlanningIndex;
  until: string; // end of the visible week
  onClose: () => void;
}

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <Box sx={{ mt: 5 }}>
    <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{title}</Typography>
    {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>{hint}</Typography>}
    <Box sx={{ mt: 2 }}>{children}</Box>
  </Box>
);

/** Cell side panel: employee, today's shift, available shifts, models. */
export default function CellPanel({ employee, date, idx, until, onClose }: Props) {
  const { shifts, models } = useAppStore();
  const isMobile = useIsMobile();
  if (!employee) return <SidePanel open={false} onClose={onClose}>{null}</SidePanel>;

  const view = cellView(idx, employee, date);
  const entry = view.kind === 'shift' || view.kind === 'rest' || view.kind === 'unplanned' ? view.entry : undefined;
  const draft = entry?.status === 'draft';
  const current = view.kind === 'shift' ? view.shifts : [];
  const apply = (v: DayValue) => useAppStore.getState().setDay(employee.id, date, v);
  const options = shifts.filter((s) => s.active && !s.archived);
  const prev = entry?.previous;
  const prevLabel = !prev ? '' : prev.kind === 'rest' ? 'Repos' : prev.kind === 'unplanned' ? 'Non planifié'
    : prev.shiftIds.map((id) => idx.shifts.get(id)).filter(Boolean).map((s) => `${s!.name} · ${fmtRange(s!)}`).join(' + ');

  const applyModel = (modelId: string, name: string) => {
    const n = useAppStore.getState().applyModel({ modelId, employeeIds: [employee.id], startDate: date, until, anchor: 'commonDate', firstCycleDay: 1, keepManual: false });
    toast.success('Modèle appliqué en brouillon', `« ${name} » appliqué à ${employee.name} à partir du ${fmtDate(date, 'D MMM')} : ${n} jour${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}.`);
  };

  const note = (text: ReactNode, color = 'text.secondary') => (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', px: 4, py: 3 }}>
      <Typography variant="body2" sx={{ color }}>{text}</Typography>
    </Box>
  );

  return (
    <SidePanel
      open
      onClose={onClose}
      header={(
        <>
          <Typography variant="h2" sx={{ fontSize: 20, lineHeight: '30px', '&::first-letter': { textTransform: 'uppercase' } }}>{fmtLongDate(date)}</Typography>
          <Typography variant="body2" color="text.secondary">Cellule sélectionnée{draft ? ' · modifications en brouillon' : ''}</Typography>
        </>
      )}
      footer={<Button variant="outlined" onClick={onClose}>Fermer</Button>}
    >
      <Box sx={{ display: 'flex', gap: isMobile ? 3 : 5, alignItems: 'flex-start', border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 4 }}>
        <EmployeeAvatar name={employee.name} src={employee.avatarUrl} size={isMobile ? 48 : 72} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: isMobile ? 18 : 20, lineHeight: isMobile ? '28px' : '30px', fontWeight: 600, color: 'grey.900' }}>{employee.name}</Typography>
            {employee.contractEnd && employee.contractEnd < date
              ? <StatusBadge tone="gray" size="md">Inactif</StatusBadge>
              : <StatusBadge tone="success" size="md">Actif</StatusBadge>}
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 1, mt: 2 }}>
            {([[Passcode, employee.matricule], [Briefcase01, employee.role], [Users01, employee.team], [MarkerPin04, employee.site]] as const).map(([Icon, label]) => (
              <Box key={label} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, minWidth: 0, color: 'grey.600', fontSize: 14, lineHeight: '20px', fontWeight: 500 }}>
                <Icon width={20} height={20} style={{ flexShrink: 0, color: 'var(--tal-gray-400)' }} />
                <Box component="span" sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      <Section title="Horaire du jour">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {view.kind === 'outOfContract' && note(`Hors contrat : le contrat s’est terminé le ${fmtDate(employee.contractEnd!, 'D MMM YYYY')}.`)}
          {view.kind === 'leave' && note(`${view.absence.type} validé · ${fmtDate(view.absence.from, 'D')}–${fmtDate(view.absence.to, 'D MMM')} (${view.absence.daysCounted} j décomptés). Il ne se modifie pas depuis le planning.`, 'success.dark')}
          {view.kind === 'unplanned' && note('Aucun horaire sur cette journée.')}
          {(view.kind === 'rest' ? [null] : current).map((s) => (
            <PanelCard
              key={s?.id ?? 'rest'}
              lead={s ? <ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 36, height: 24 }} /> : <RestIcon />}
              title={s?.name ?? 'Repos'}
              badge={draft && <StatusBadge tone="gray">Brouillon</StatusBadge>}
              sub={s ? `${fmtRange(s)}${isOvernight(s) ? ' (+1)' : ''}` : 'Horaire système'}
              actions={(
                <PanelIconButton label={`Retirer ${s?.name ?? 'Repos'}`}
                  onClick={() => apply(s && current.length > 1 ? { kind: 'shift', shiftIds: current.filter((c) => c.id !== s.id).map((c) => c.id) } : { kind: 'unplanned', shiftIds: [] })}>
                  <Trash01 />
                </PanelIconButton>
              )}
            />
          ))}
        </Box>
        {draft && prev && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 2 }}>
            <Typography variant="caption" color="text.secondary">Publié : {prevLabel}</Typography>
            <Link component="button" type="button" underline="hover" onClick={() => apply(prev as DayValue)} sx={{ fontSize: 12, fontWeight: 600, color: 'brand.text' }}>Rétablir</Link>
          </Box>
        )}
      </Section>

      {view.kind !== 'leave' && view.kind !== 'outOfContract' && (
        <>
          <Section title="Horaires disponibles" hint="Ajoutez un 2e shift s’il n’y a pas de conflit d’horaires, ou remplacez le shift du jour.">
            <ShiftOptions options={options} current={current} isRest={view.kind === 'rest'} onApply={apply} />
          </Section>
          <Section title="Modèles de planning" hint="Appliquez un modèle à cet employé à partir de ce jour, en brouillon.">
            <ModelPicker models={models.filter((m) => m.status === 'active')} shifts={shifts} onPick={(m) => applyModel(m.id, m.name)} />
          </Section>
        </>
      )}
    </SidePanel>
  );
}
