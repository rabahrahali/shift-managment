import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Divider, IconButton, Link, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import SidePanel from '../../../components/SidePanel';
import ShiftChip from '../../../components/ShiftChip';
import StatusBadge from '../../../components/StatusBadge';
import { RestIcon } from '../../../components/ShiftPalette';
import { toast } from '../../../components/toast';
import { useAppStore } from '../../../store/useAppStore';
import { usePunchStore } from '../../../store/usePunchStore';
import { fmtDate, fmtLongDate, fmtRange, isOvernight, startOfMonth, sundayOf } from '../../../domain/time';
import type { Employee, Shift } from '../../../data/types';
import { PanelCard } from '../../planning/ShiftOptions';
import PunchSection, { PanelNote, PunchForm } from '../../planning/PunchSection';
import type { PunchDraft, PunchErrors } from '../../planning/PunchSection';
import { checkPunchDraft, startPunchDraft } from '../../planning/punchDraft';
import { usePlanningUi } from '../../planning/usePlanningUi';
import { dayOrigin, dayStatus } from './profileDay';
import type { ProfileDay } from './profileDay';

interface Props {
  employee: Employee;
  day: ProfileDay;
  onPrev: () => void;
  onNext: () => void;
  /** Drawer (desktop): closes it. Without it the detail is an inline card (mobile). */
  onClose?: () => void;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const shiftSub = (s: Shift) => `${fmtRange(s).replace('–', ' – ')}${isOvernight(s) ? ' (+1)' : ''}${s.breakMin ? ` · pause ${s.breakMin} min` : ''}`;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box sx={{ mt: 5 }}>
    <Typography variant="subtitle2" sx={{ color: 'grey.900', mb: 2 }}>{title}</Typography>
    {children}
  </Box>
);

/** "Origine · Modèle « … » · jour 12 du cycle" */
const Fact = ({ label, value }: { label: string; value: string }) => (
  <Box sx={{ display: 'flex', gap: 4, justifyContent: 'space-between', fontSize: 12, lineHeight: '18px', mt: 2 }}>
    <Box sx={{ color: 'grey.600', flexShrink: 0 }}>{label}</Box>
    <Box sx={{ color: 'grey.900', fontWeight: 500, textAlign: 'right' }}>{value}</Box>
  </Box>
);

/** Day detail of the employee profile planning: planned schedule, origin, punches, manual punch entry. */
export default function ProfileDayDetail({ employee, day, onPrev, onNext, onClose }: Props) {
  const navigate = useNavigate();
  const { assignments, models } = useAppStore();
  const [form, setForm] = useState<{ date: string; draft: PunchDraft; errors: PunchErrors } | null>(null);
  const editing = form?.date === day.date ? form : null; // another day was opened: the form closes
  const { view, punches } = day;
  const firstName = employee.name.split(' ')[0];
  const status = dayStatus(day);
  const origin = dayOrigin(day, employee, assignments, models);

  const save = () => {
    if (!editing || !punches) return;
    const r = checkPunchDraft(day.date, editing.draft, punches);
    if ('errors' in r) { setForm({ ...editing, errors: r.errors }); return; }
    usePunchStore.getState().savePunch(employee.id, day.date, r.punch);
    toast.success('Pointage enregistré', `${employee.name} · ${fmtDate(day.date, 'D MMM')} : ${r.what}. La saisie est tracée.`);
    setForm(null);
  };

  const openInPlanning = () => {
    usePlanningUi.getState().set({
      weekStart: sundayOf(day.date), month: startOfMonth(day.date), mobileDay: day.date,
      selection: { type: 'cell', employeeId: employee.id, date: day.date },
    });
    navigate('/planning');
  };

  const planned = (() => {
    switch (view.kind) {
      case 'shift':
        return view.shifts.map((s) => (
          <PanelCard key={s.id} lead={<ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 36, height: 24 }} />} title={s.name} sub={shiftSub(s)}
            badge={view.entry.status === 'draft' && <StatusBadge tone="gray">Brouillon</StatusBadge>} />
        ));
      case 'rest': return <PanelCard lead={<RestIcon />} title="Repos" sub={day.holiday ? `Férié · ${day.holiday}` : 'Aucun travail prévu'} />;
      case 'leave': {
        const a = view.absence;
        return (
          <PanelNote>
            <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }}>
              {a.type} · du {fmtDate(a.from, 'D')} au {fmtDate(a.to, 'D MMM YYYY')} · {a.daysCounted} j décomptés
            </Typography>
            {a.validatedBy ? `Validé par ${a.validatedBy}${a.validatedOn ? ` le ${fmtDate(a.validatedOn, 'DD/MM/YYYY')}` : ''}.` : 'Congé validé.'}
          </PanelNote>
        );
      }
      case 'outOfContract': return <PanelNote>Hors contrat : le contrat s’est terminé le {fmtDate(employee.contractEnd!, 'D MMM YYYY')}.</PanelNote>;
      default: return <PanelNote>{day.holiday ? `Jour férié · ${day.holiday}. ` : ''}Aucun horaire sur cette journée.</PanelNote>;
    }
  })();

  const noPunch = view.kind === 'leave' ? `${firstName} est en congé : aucun pointage attendu.`
    : view.kind === 'rest' ? 'Jour de repos : aucun pointage attendu.'
      : view.kind === 'unplanned' ? 'Aucun horaire planifié : aucun pointage attendu.'
        : null;

  const body = (
    <>
      <Section title="Horaire prévu">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>{planned}</Box>
        {origin && <Fact label="Origine" value={origin} />}
        {punches && <Fact label="Tolérances" value={`retard ${punches.toleranceIn} min · départ ${punches.toleranceOut} min`} />}
      </Section>
      {punches
        ? <PunchSection punches={punches} site={employee.site} firstName={firstName}
            onAdd={editing ? undefined : () => setForm({ date: day.date, draft: startPunchDraft(day.date, punches), errors: {} })} />
        : noPunch && <Section title="Pointages"><PanelNote>{noPunch}</PanelNote></Section>}
      {editing && (
        <PunchForm value={editing.draft} errors={editing.errors}
          onChange={(patch) => setForm({ ...editing, draft: { ...editing.draft, ...patch }, errors: {} })} />
      )}
      {!editing && (
        <Link component="button" type="button" underline="hover" onClick={openInPlanning}
          sx={{ display: 'block', mt: 5, fontSize: 14, fontWeight: 600, color: 'brand.text' }}>
          Ouvrir cette journée dans le planning
        </Link>
      )}
    </>
  );

  const punchActions = editing && (
    <>
      <Button variant="outlined" onClick={() => setForm(null)}>Annuler</Button>
      <Button variant="contained" onClick={save}>Enregistrer</Button>
    </>
  );

  const heading = (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, color: 'brand.text' }}>Journée sélectionnée</Typography>
        <Typography component="h2" sx={{ fontSize: 18, lineHeight: '28px', fontWeight: 600, color: 'grey.900' }}>{cap(fmtLongDate(day.date))}</Typography>
        {status && <StatusBadge tone={status[0]} sx={{ mt: 1 }}>{status[1]}</StatusBadge>}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, mt: -1 }}>
        <IconButton aria-label="Jour précédent" onClick={onPrev}><ChevronLeft /></IconButton>
        <IconButton aria-label="Jour suivant" onClick={onNext}><ChevronRight /></IconButton>
      </Box>
    </Box>
  );

  if (onClose) {
    return (
      <SidePanel open modal onClose={onClose} width={420} header={heading} footer={punchActions || undefined}>
        <Box sx={{ mt: -5 }}>{body}</Box>
      </SidePanel>
    );
  }

  return (
    <Box component="section" aria-label={`Détail du ${dayjs(day.date).format('D MMMM')}`}
      sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', p: 4 }}>
      {heading}
      <Divider sx={{ mt: 4, mx: -4 }} />
      <Box sx={{ mt: -1 }}>{body}</Box>
      {punchActions && <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 3, mt: 4 }}>{punchActions}</Box>}
    </Box>
  );
}
