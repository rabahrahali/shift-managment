import type { ReactNode } from 'react';
import { useState } from 'react';
import { Box, Button, Link, Typography } from '@mui/material';
import { Briefcase01, CalendarPlus01, Edit05, MarkerPin04, Passcode, Trash01, Users01 } from '@untitled-ui/icons-react';
import SidePanel from '../../components/SidePanel';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import type { BadgeTone } from '../../components/StatusBadge';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { RestIcon } from '../../components/ShiftPalette';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { usePunchStore } from '../../store/usePunchStore';
import { fmtDate, fmtLongDate, fmtRange, isOvernight } from '../../domain/time';
import { cellView } from '../../domain/planning';
import type { PlanningIndex } from '../../domain/planning';
import { entryId } from '../../domain/schedule';
import { punchMinutes, punchParts, punchSummary } from '../../domain/punches';
import type { ManualPunch } from '../../domain/punches';
import type { Employee, Shift } from '../../data/types';
import type { DayValue } from '../../domain/schedule';
import ModelPicker from './ModelPicker';
import ShiftOptions, { PanelCard, PanelIconButton } from './ShiftOptions';
import PunchSection, { PanelNote, PunchForm } from './PunchSection';
import type { PunchDraft, PunchErrors } from './PunchSection';

interface Props {
  employee: Employee | null;
  date: string;
  idx: PlanningIndex;
  until: string; // end of the visible week
  onClose: () => void;
}

/** detail = consultation (default) · edit = change the day's shifts (drafts) · punch = add a punch by hand */
type Mode = 'detail' | 'edit' | 'punch';

const Section = ({ title, hint, badge, children }: { title: string; hint?: string; badge?: ReactNode; children: ReactNode }) => (
  <Box sx={{ mt: 5 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
      <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{title}</Typography>
      {badge}
    </Box>
    {hint && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>{hint}</Typography>}
    <Box sx={{ mt: 2 }}>{children}</Box>
  </Box>
);

const SUBTITLE: Record<Mode, string> = {
  detail: 'Détail de la journée',
  edit: 'Modification · les changements sont enregistrés en brouillon',
  punch: 'Ajout d’un pointage',
};

const shiftSub = (s: Shift) => `${fmtRange(s)}${isOvernight(s) ? ' (+1)' : ''}${s.breakMin ? ` · pause ${s.breakMin} min` : ''}`;
const chip = (s: Shift) => <ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 36, height: 24 }} />;

/** Cell side panel: day detail with punches (default), shift editing, manual punch entry. */
export default function CellPanel({ employee, date, idx, until, onClose }: Props) {
  const { shifts, models } = useAppStore();
  const isMobile = useIsMobile();
  const cellKey = employee ? `${employee.id}_${date}` : '';
  const manual = usePunchStore((s) => s.manual[cellKey]);
  const [state, setState] = useState<{ key: string; mode: Mode; draft?: PunchDraft; errors: PunchErrors }>({ key: cellKey, mode: 'detail', errors: {} });
  // Another cell was opened: back to the detail.
  if (state.key !== cellKey) setState({ key: cellKey, mode: 'detail', errors: {} });
  const mode = state.key === cellKey ? state.mode : 'detail';
  const setMode = (m: Mode) => setState((s) => ({ ...s, mode: m, errors: {} }));

  if (!employee) return <SidePanel open={false} onClose={onClose}>{null}</SidePanel>;

  const firstName = employee.name.split(' ')[0];
  const view = cellView(idx, employee, date);
  const entry = view.kind === 'shift' || view.kind === 'rest' || view.kind === 'unplanned' ? view.entry : undefined;
  const draft = entry?.status === 'draft';
  const current = view.kind === 'shift' ? view.shifts : [];
  const apply = (v: DayValue) => useAppStore.getState().setDay(employee.id, date, v);
  const options = shifts.filter((s) => s.active && !s.archived);
  const prev = entry?.previous;
  const prevLabel = !prev ? '' : prev.kind === 'rest' ? 'Repos' : prev.kind === 'unplanned' ? 'Non planifié'
    : prev.shiftIds.map((id) => idx.shifts.get(id)).filter(Boolean).map((s) => `${s!.name} · ${fmtRange(s!)}`).join(' + ');
  const punches = current.length ? punchSummary(employee, date, current, manual) : null;
  const editable = view.kind !== 'leave' && view.kind !== 'outOfContract';

  const applyModel = (modelId: string, name: string) => {
    const n = useAppStore.getState().applyModel({ modelId, employeeIds: [employee.id], startDate: date, until, anchor: 'commonDate', firstCycleDay: 1, keepManual: false });
    toast.success('Modèle appliqué en brouillon', `« ${name} » appliqué à ${employee.name} à partir du ${fmtDate(date, 'D MMM')} : ${n} jour${n > 1 ? 's' : ''} modifié${n > 1 ? 's' : ''}.`);
  };

  // ---- Manual punch ----
  const startPunch = () => {
    if (!punches) return;
    const a = punchParts(date, punches.in ?? punches.start);
    const b = punchParts(date, punches.out ?? punches.end);
    setState((s) => ({ ...s, mode: 'punch', errors: {}, draft: { inDate: a.date, inTime: a.time, outDate: b.date, outTime: b.time, comment: '' } }));
  };
  const savePunch = () => {
    const d = state.draft;
    if (!d || !punches) return;
    const errors: PunchErrors = {};
    if (!d.inDate) errors.inDate = 'Date requise';
    if (!d.inTime) errors.inTime = 'Heure requise';
    if (!d.outDate) errors.outDate = 'Date requise';
    if (!d.outTime) errors.outTime = 'Heure requise';
    if (!d.comment.trim()) errors.comment = 'Indiquez la raison de la saisie (elle est tracée).';
    const inMin = d.inDate && d.inTime ? punchMinutes(date, d.inDate, d.inTime) : undefined;
    const outMin = d.outDate && d.outTime ? punchMinutes(date, d.outDate, d.outTime) : undefined;
    if (inMin !== undefined && outMin !== undefined && outMin <= inMin) errors.outTime = 'Le départ doit suivre l’arrivée.';
    if (Object.keys(errors).length) { setState((s) => ({ ...s, errors })); return; }
    // Only what differs from the badge data is stored as manual.
    const p: ManualPunch = { comment: d.comment.trim() };
    const changedIn = inMin !== punches.in;
    const changedOut = outMin !== punches.out;
    if (changedIn) { p.inDate = d.inDate; p.inTime = d.inTime; }
    if (changedOut) { p.outDate = d.outDate; p.outTime = d.outTime; }
    usePunchStore.getState().savePunch(employee.id, date, p);
    const what = changedIn && changedOut ? 'arrivée et départ saisis' : changedIn ? 'arrivée saisie' : changedOut ? 'départ saisi' : 'commentaire ajouté';
    toast.success('Pointage enregistré', `${employee.name} · ${fmtDate(date, 'D MMM')} : ${what}. La saisie est tracée.`);
    setMode('detail');
  };

  // ---- Sections ----
  const planned = (() => {
    if (view.kind === 'outOfContract') return <PanelNote>Hors contrat : le contrat s’est terminé le {fmtDate(employee.contractEnd!, 'D MMM YYYY')}.</PanelNote>;
    if (view.kind === 'leave') {
      const under = idx.entries.get(entryId(employee.id, date));
      const replaced = under?.kind === 'shift' ? under.shiftIds.map((id) => idx.shifts.get(id)).filter((s): s is Shift => !!s) : [];
      return replaced.length
        ? replaced.map((s) => <PanelCard key={s.id} lead={chip(s)} title={s.name} sub={shiftSub(s)} badge={<StatusBadge tone="gray">Remplacé</StatusBadge>} />)
        : <PanelNote>Aucun horaire : remplacé par le congé.</PanelNote>;
    }
    if (view.kind === 'unplanned') return <PanelNote>Aucun horaire sur cette journée.</PanelNote>;
    const badge = <StatusBadge tone="gray">{draft ? 'Brouillon' : 'Publié'}</StatusBadge>;
    if (view.kind === 'rest') return <PanelCard lead={<RestIcon />} title="Repos" sub="Horaire système" badge={badge} />;
    return current.map((s) => <PanelCard key={s.id} lead={chip(s)} title={s.name} sub={shiftSub(s)} badge={badge} />);
  })();

  const noPunch = (tone: BadgeTone, label: string, text: string) => (
    <Section title="Pointages" badge={<StatusBadge tone={tone}>{label}</StatusBadge>}><PanelNote>{text}</PanelNote></Section>
  );
  const pointages = punches
    ? <PunchSection punches={punches} site={employee.site} firstName={firstName} onAdd={mode === 'detail' && view.kind !== 'outOfContract' ? startPunch : undefined} />
    : view.kind === 'leave' ? noPunch('success', 'Congé', `${firstName} est en congé : aucun pointage attendu.`)
      : view.kind === 'rest' ? noPunch('gray', 'Repos', 'Jour de repos : aucun pointage attendu.')
        : view.kind === 'unplanned' ? noPunch('gray', 'Non planifié', 'Aucun horaire planifié : aucun pointage attendu.')
          : null;

  const leaveBox = view.kind === 'outOfContract' ? null : view.kind === 'leave' ? (
    <PanelNote action={<Button variant="outlined" color="inherit" onClick={() => toast.success('Demande de congé', 'Elle s’ouvre dans le module Congés et absences (hors prototype).')}>Voir la demande</Button>}>
      <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }}>
        {view.absence.type} · du {fmtDate(view.absence.from, 'D')} au {fmtDate(view.absence.to, 'D MMM YYYY')} · {view.absence.daysCounted} j décomptés
      </Typography>
      {view.absence.validatedBy
        ? `Validé par ${view.absence.validatedBy}${view.absence.validatedOn ? ` le ${fmtDate(view.absence.validatedOn, 'DD/MM/YYYY')}` : ''}.`
        : 'Validé. Il ne se modifie pas depuis le planning.'}
    </PanelNote>
  ) : (
    <PanelNote action={(
      <Button variant="outlined" color="inherit" startIcon={<CalendarPlus01 />}
        onClick={() => toast.success('Déclarer un congé ou une absence', 'Le formulaire s’ouvre dans le module Congés et absences (hors prototype).')}>
        Déclarer un congé ou une absence
      </Button>
    )}>
      Aucun congé ni absence déclaré pour ce jour.
    </PanelNote>
  );

  const editContent = (
    <>
      <Section title="Horaire du jour">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {view.kind === 'unplanned' && <PanelNote>Aucun horaire sur cette journée.</PanelNote>}
          {(view.kind === 'rest' ? [null] : current).map((s) => (
            <PanelCard
              key={s?.id ?? 'rest'}
              lead={s ? chip(s) : <RestIcon />}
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
      <Section title="Horaires disponibles" hint="Ajoutez un 2e shift s’il n’y a pas de conflit d’horaires, ou remplacez le shift du jour.">
        <ShiftOptions options={options} current={current} isRest={view.kind === 'rest'} onApply={apply} />
      </Section>
      <Section title="Modèles de planning" hint="Appliquez un modèle à cet employé à partir de ce jour, en brouillon.">
        <ModelPicker models={models.filter((m) => m.status === 'active')} shifts={shifts} onPick={(m) => applyModel(m.id, m.name)} />
      </Section>
    </>
  );

  const footer = mode === 'edit'
    ? <Button variant="outlined" onClick={() => setMode('detail')}>Retour au détail</Button>
    : mode === 'punch'
      ? (
        <>
          <Button variant="outlined" onClick={() => setMode('detail')}>Annuler</Button>
          <Button variant="contained" onClick={savePunch}>Enregistrer</Button>
        </>
      )
      : (
        <>
          <Button variant="outlined" onClick={onClose}>Fermer</Button>
          {editable && <Button variant="contained" startIcon={<Edit05 />} onClick={() => setMode('edit')}>Modifier</Button>}
        </>
      );

  return (
    <SidePanel
      open
      onClose={onClose}
      header={(
        <>
          <Typography variant="h2" sx={{ fontSize: 20, lineHeight: '30px', '&::first-letter': { textTransform: 'uppercase' } }}>{fmtLongDate(date)}</Typography>
          <Typography variant="body2" color="text.secondary">{SUBTITLE[mode]}</Typography>
        </>
      )}
      footer={footer}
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

      {mode === 'edit' ? editContent : (
        <>
          <Section title="Horaire prévu">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{planned}</Box>
          </Section>
          {pointages}
          {mode === 'punch' && state.draft && (
            <PunchForm value={state.draft} errors={state.errors}
              onChange={(patch) => setState((s) => ({ ...s, draft: { ...s.draft!, ...patch }, errors: {} }))} />
          )}
          {mode === 'detail' && leaveBox && <Section title="Congés et absences">{leaveBox}</Section>}
        </>
      )}
    </SidePanel>
  );
}
