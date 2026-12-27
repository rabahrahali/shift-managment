import { useState } from 'react';
import { Box, Button, Link, Typography } from '@mui/material';
import {
  Briefcase01, CalendarDate, ChevronRight, Clock, CoinsStacked01, Edit05, File06, Flag05, Loading01, LogOut01, MarkerPin04, Passcode, Plus, Trash01, UserCheck01, Users01,
} from '@untitled-ui/icons-react';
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
import { HOLIDAYS, addDays, fmtDate, fmtLongDate, fmtRange, isOvernight, isWeekend } from '../../domain/time';
import { cellView } from '../../domain/planning';
import type { PlanningIndex } from '../../domain/planning';
import { entryId } from '../../domain/schedule';
import { punchSummary } from '../../domain/punches';
import type { Employee, Shift } from '../../data/types';
import type { DayValue } from '../../domain/schedule';
import ModelPicker from './ModelPicker';
import ShiftOptions, { PanelCard, PanelIconButton } from './ShiftOptions';
import PunchSection, { PunchForm, StatusRow } from './PunchSection';
import { InfoComment, InfoList, InfoRow, PanelAction, PanelNote, PanelSection } from './panelParts';
import LeaveRequestDialog from './LeaveRequestDialog';
import type { PunchDraft, PunchErrors } from './PunchSection';
import { checkPunchDraft, startPunchDraft } from './punchDraft';

interface Props {
  employee: Employee | null;
  date: string;
  idx: PlanningIndex;
  until: string; // end of the visible week
  onClose: () => void;
}

/** detail = consultation (default) · edit = change the day's shifts (drafts) · punch = add a punch by hand */
type Mode = 'detail' | 'edit' | 'punch';

const cap = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);
/** Flag tile for public holidays, like the Repos icon. */
const HolidayIcon = () => (
  <Box aria-hidden sx={{ width: 36, height: 24, borderRadius: '6px', border: 1, borderColor: 'grey.200', bgcolor: 'grey.50', color: 'grey.600', display: 'grid', placeItems: 'center', '& svg': { width: 14, height: 14 } }}>
    <Flag05 />
  </Box>
);

const shiftSub = (s: Shift) => `${fmtRange(s).replace('–', ' – ')}${isOvernight(s) ? ' (+1)' : ''}${s.breakMin ? ` · pause ${s.breakMin} min` : ''}`;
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
  const [declaring, setDeclaring] = useState(false);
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
    setState((s) => ({ ...s, mode: 'punch', errors: {}, draft: startPunchDraft(date, punches) }));
  };
  const savePunch = () => {
    if (!state.draft || !punches) return;
    const r = checkPunchDraft(date, state.draft, punches);
    if ('errors' in r) { setState((s) => ({ ...s, errors: r.errors })); return; }
    usePunchStore.getState().savePunch(employee.id, date, r.punch);
    toast.success('Pointage enregistré', `${employee.name} · ${fmtDate(date, 'D MMM')} : ${r.what}. La saisie est tracée.`);
    setMode('detail');
  };

  // ---- Sections ----
  const holiday = HOLIDAYS[date];
  const published = <StatusBadge tone="gray" sx={{ borderRadius: '6px' }}>{draft ? 'Brouillon' : 'Publié'}</StatusBadge>;
  const planned = (() => {
    if (view.kind === 'outOfContract') return <PanelNote>Hors contrat : le contrat s’est terminé le {fmtDate(employee.contractEnd!, 'D MMM YYYY')}.</PanelNote>;
    if (view.kind === 'leave') {
      const under = idx.entries.get(entryId(employee.id, date));
      const replaced = under?.kind === 'shift' ? under.shiftIds.map((id) => idx.shifts.get(id)).filter((s): s is Shift => !!s) : [];
      return replaced.length
        ? replaced.map((s) => <PanelCard key={s.id} lead={chip(s)} title={s.name} sub={`${fmtRange(s).replace('–', ' – ')} · remplacé par le congé`} badge={<StatusBadge tone="gray" sx={{ borderRadius: '6px' }}>Publié</StatusBadge>} />)
        : <PanelNote>Aucun horaire : remplacé par le congé.</PanelNote>;
    }
    if (view.kind === 'unplanned') {
      return holiday
        ? <PanelCard lead={<HolidayIcon />} title="Jour férié" sub={`${holiday} · jour chômé et payé`} />
        : <PanelNote>Aucun horaire planifié pour ce jour.</PanelNote>;
    }
    if (view.kind === 'rest') {
      return holiday
        ? <PanelCard lead={<HolidayIcon />} title="Jour férié" sub={`${holiday} · jour chômé et payé`} badge={published} />
        : <PanelCard lead={<RestIcon />} title="Jour de repos" sub={isWeekend(date) ? 'Repos hebdomadaire' : 'Horaire système'} badge={published} />;
    }
    return current.map((s) => <PanelCard key={s.id} lead={chip(s)} title={s.name} sub={shiftSub(s)} badge={published} />);
  })();

  // Days without a shift: a status row and a note, no punch expected.
  const quietDay: [BadgeTone, string, string] | null =
    view.kind === 'leave' ? ['indigo', 'En congé', 'Aucun pointage attendu pendant le congé.']
      : view.kind === 'rest' || (view.kind === 'unplanned' && holiday)
        ? holiday ? ['pink', 'Jour férié', 'Aucun pointage attendu.'] : isWeekend(date) ? ['blueLight', 'Weekend', 'Aucun pointage attendu.'] : ['purple', 'Jour de repos', 'Aucun pointage attendu.']
        : null;
  const pointages = punches
    ? <PunchSection punches={punches} site={employee.site} firstName={firstName} onAdd={mode === 'detail' ? startPunch : undefined} />
    : quietDay ? (
      <PanelSection title="Pointages">
        <InfoList><StatusRow tone={quietDay[0]} label={quietDay[1]} /></InfoList>
        <Box sx={{ mt: 4 }}><PanelNote>{quietDay[2]}</PanelNote></Box>
      </PanelSection>
    ) : view.kind === 'unplanned'
      ? <PanelSection title="Pointages"><PanelNote>Aucun pointage attendu sans horaire planifié.</PanelNote></PanelSection>
      : null;

  const openRequest = () => toast.success('Demande de congé', 'Elle s’ouvre dans le module Congés et absences (hors prototype).');
  const leaveSection = view.kind === 'outOfContract' ? null : view.kind === 'leave' ? (() => {
    const a = view.absence;
    const back = (() => { let d = addDays(a.to, 1); while (isWeekend(d) || HOLIDAYS[d]) d = addDays(d, 1); return d; })();
    const period = a.from === a.to ? `Le ${fmtDate(a.from, 'D MMM YYYY')}` : `Du ${fmtDate(a.from, a.from.slice(0, 7) === a.to.slice(0, 7) ? 'D' : 'D MMM')} au ${fmtDate(a.to, 'D MMM YYYY')}`;
    const pending = a.status === 'pending';
    return (
      <PanelSection title="Congés et absences" action={<PanelAction icon={<Edit05 />} onClick={openRequest}>Modifier</PanelAction>}>
        <InfoList>
          <InfoRow icon={<LogOut01 />} label="Type" value={<StatusBadge tone="indigo">{a.type}</StatusBadge>} />
          <InfoRow icon={<Loading01 />} label="Statut" value={<StatusBadge tone={pending ? 'warning' : 'success'} dot>{pending ? 'En attente' : 'Validé'}</StatusBadge>} />
          <InfoRow icon={<CalendarDate />} label="Période" value={period} />
          <InfoRow icon={<CalendarDate />} label="Date de retour" value={cap(fmtDate(back, 'ddd D MMM YYYY'))} />
          <InfoRow icon={<Clock />} label="Durée" value={`${a.daysCounted} jour${a.daysCounted > 1 ? 's' : ''} décompté${a.daysCounted > 1 ? 's' : ''}`} />
          {a.balanceAfter !== undefined && <InfoRow icon={<CoinsStacked01 />} label="Solde restant" value={`${a.balanceAfter} jours`} />}
          {a.validatedBy && <InfoRow icon={<UserCheck01 />} label="Validé par" value={`${a.validatedBy}${a.validatedOn ? ` · ${fmtDate(a.validatedOn, 'DD/MM/YYYY')}` : ''}`} />}
          {a.note && <InfoRow icon={<File06 />} label="Description"><InfoComment>{a.note}</InfoComment></InfoRow>}
          <Box sx={{ px: 4, py: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <PanelAction onClick={openRequest}>Voir la demande<ChevronRight /></PanelAction>
          </Box>
        </InfoList>
      </PanelSection>
    );
  })() : (
    <PanelSection title="Congés et absences" action={<PanelAction icon={<Plus />} onClick={() => setDeclaring(true)}>Déclarer</PanelAction>}>
      <PanelNote>Aucun congé ni absence déclaré pour ce jour.</PanelNote>
    </PanelSection>
  );

  const editContent = (
    <>
      <PanelSection title="Horaire du jour">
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
      </PanelSection>
      <PanelSection title="Horaires disponibles">
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: -2, mb: 3 }}>Ajoutez un 2e shift s’il n’y a pas de conflit d’horaires, ou remplacez le shift du jour.</Typography>
        <ShiftOptions options={options} current={current} isRest={view.kind === 'rest'} onApply={apply} />
      </PanelSection>
      <PanelSection title="Modèles de planning">
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: -2, mb: 3 }}>Appliquez un modèle à cet employé à partir de ce jour, en brouillon.</Typography>
        <ModelPicker models={models.filter((m) => m.status === 'active')} shifts={shifts} onPick={(m) => applyModel(m.id, m.name)} />
      </PanelSection>
    </>
  );

  const footer = mode === 'edit'
    ? <Button variant="outlined" onClick={() => setMode('detail')}>Retour au détail</Button>
    : mode === 'punch'
      ? (
        <>
          <Button variant="outlined" onClick={() => setMode('detail')}>Annuler</Button>
          <Button variant="contained" onClick={savePunch}>Sauvegarder</Button>
        </>
      )
      : <Button variant="outlined" onClick={onClose}>Fermer</Button>;

  return (
    <SidePanel
      open
      onClose={onClose}
      header={(
        <Typography variant="h2" sx={{ fontSize: 20, lineHeight: '30px', '&::first-letter': { textTransform: 'uppercase' } }}>{fmtLongDate(date)}</Typography>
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
          {mode === 'punch' && state.draft ? (
            <PunchForm value={state.draft} errors={state.errors}
              onChange={(patch) => setState((s) => ({ ...s, draft: { ...s.draft!, ...patch }, errors: {} }))} />
          ) : (
            <>
              <PanelSection title="Horaire prévu"
                action={editable && <PanelAction icon={<Edit05 />} onClick={() => setMode('edit')}>{view.kind === 'unplanned' ? 'Affecter' : 'Modifier'}</PanelAction>}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{planned}</Box>
              </PanelSection>
              {pointages}
              {leaveSection}
            </>
          )}
        </>
      )}
      {declaring && (
        <LeaveRequestDialog open employee={employee} date={date} onClose={() => setDeclaring(false)}
          defaultType={punches?.status === 'none' ? 'Absence injustifiée' : 'Congé annuel'}
          defaultNote={punches?.status === 'none' ? `Aucun pointage ni justificatif reçu pour la journée du ${fmtDate(date, 'DD/MM')}.` : ''} />
      )}
    </SidePanel>
  );
}
