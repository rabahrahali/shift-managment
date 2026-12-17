import { useMemo, useState } from 'react';
import type { ComponentType, KeyboardEvent, ReactNode, SVGProps } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, IconButton, Link, Typography } from '@mui/material';
import { Calendar, ChevronLeft, ChevronRight, Clock, LayoutRight, Plus, RefreshCcw01, SlashCircle01, Trash01, UserCheck01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import ConfirmDialog from '../../../components/ConfirmDialog';
import DayStatusChip from '../../../components/DayStatusChip';
import ShiftChip from '../../../components/ShiftChip';
import StatusBadge from '../../../components/StatusBadge';
import type { BadgeTone } from '../../../components/StatusBadge';
import { toast } from '../../../components/toast';
import { useIsMobile } from '../../../hooks/useIsMobile';
import { useAppStore } from '../../../store/useAppStore';
import { usePunchStore } from '../../../store/usePunchStore';
import { buildIndex } from '../../../domain/planning';
import {
  PLANNING_HORIZON, TODAY, addDays, addMonths, fmtDate, fmtMonth, fmtRange, isOvernight, monthDays, startOfMonth, sundayOf, weekDays,
} from '../../../domain/time';
import { REST } from '../../../data/types';
import type { CycleDay, Employee, ModelAssignment, PlanningModel, Shift } from '../../../data/types';
import { brand, brandTint, gray, status as statusColors } from '../../../theme';
import AssignModelDialog from '../../planning/AssignModelDialog';
import { usePlanningUi } from '../../planning/usePlanningUi';
import ProfileDayDetail from './ProfileDayDetail';
import { cellPunchIcon, monthCounts, periodDates, periodStatus, profileDay, punchLine } from './profileDay';
import type { PeriodStatus, ProfileDay } from './profileDay';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const DETAIL_WIDTH = 300;
const PERIOD_BADGE: Record<PeriodStatus, [BadgeTone, string]> = {
  ended: ['gray', 'Terminé'],
  current: ['success', 'En cours'],
  upcoming: ['blueLight', 'À venir'],
  draft: ['brand', 'Brouillon · à publier'],
};
/** Punch status icons of the cells, in the legend order. */
const PUNCH_ICON: Record<'none' | 'missing' | 'onSite', [Icon, string, string]> = {
  none: [SlashCircle01, statusColors.error.text, 'Aucun pointage'],
  missing: [Clock, statusColors.warning.text, 'Pointage manquant'],
  onSite: [UserCheck01, statusColors.success.text, 'En poste'],
};

/** Click / Enter / Space opens the day. */
const pickable = (onPick: () => void) => ({
  role: 'button', tabIndex: 0, onClick: onPick,
  onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } },
});

/** Icon tile + title, actions on the right. */
function SectionHeader({ icon: Ico, title, children }: { icon: Icon; title: string; children?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', mb: 5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1, minWidth: 220 }}>
        <Box aria-hidden sx={{ width: 40, height: 40, borderRadius: '8px', display: 'grid', placeItems: 'center', bgcolor: brand.bg, color: brand.text, flexShrink: 0, '& svg': { width: 20, height: 20 } }}>
          <Ico />
        </Box>
        <Typography component="h2" sx={{ fontSize: 18, lineHeight: '28px', fontWeight: 600, color: 'grey.900' }}>{title}</Typography>
      </Box>
      {children}
    </Box>
  );
}

/** Planning tab of the employee profile: assigned models, then the month with planned shifts, punches and the day detail. */
export default function ProfilePlanning({ employee }: { employee: Employee }) {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { schedule, shifts, absences, assignments, models } = useAppStore();
  const manual = usePunchStore((s) => s.manual);
  const idx = useMemo(() => buildIndex({ schedule, shifts, absences }), [schedule, shifts, absences]);
  const [month, setMonth] = useState(startOfMonth(TODAY));
  const [selected, setSelected] = useState<string | null>(TODAY);
  const [showDetail, setShowDetail] = useState(true);
  const [assign, setAssign] = useState({ open: false, key: 0, checked: [] as string[] });
  const [removing, setRemoving] = useState<ModelAssignment | null>(null);

  const dayOf = (d: string): ProfileDay => profileDay(idx, employee, d, manual[`${employee.id}_${d}`]);
  const counts = monthCounts(monthDays(month).filter((d) => d <= TODAY).map(dayOf));
  const periods = assignments.filter((a) => a.employeeId === employee.id).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const inMonth = (d: string) => d.startsWith(month.slice(0, 7));
  const fallback = inMonth(TODAY) ? TODAY : month;
  // On a phone the detail always sits under the calendar.
  const shown = selected ?? (isMobile ? fallback : null);
  const detailOpen = !!shown && (isMobile || showDetail);
  const removingName = models.find((m) => m.id === removing?.modelId)?.name ?? 'Modèle';

  const goMonth = (m: string) => { setMonth(m); setSelected(m === startOfMonth(TODAY) ? TODAY : null); };
  const pick = (d: string) => { if (!inMonth(d)) setMonth(startOfMonth(d)); setSelected(d); setShowDetail(true); };
  const toggleDetail = () => {
    if (detailOpen) { setShowDetail(false); return; }
    setShowDetail(true);
    if (!selected) setSelected(fallback);
  };
  const openAssign = () => {
    // The dialog targets the planning's checked employees: this one only, restored on close.
    const ui = usePlanningUi.getState();
    setAssign((a) => ({ open: true, key: a.key + 1, checked: ui.checked }));
    ui.set({ checked: [employee.id] });
  };
  const closeAssign = () => {
    usePlanningUi.getState().set({ checked: assign.checked });
    setAssign((a) => ({ ...a, open: false }));
  };
  const remove = () => {
    if (!removing) return;
    useAppStore.getState().removeDraftAssignment(removing.id);
    toast.success('Affectation retirée', `« ${removingName} » ne sera pas appliqué à ${employee.name}.`);
    setRemoving(null);
  };

  const monthNav = (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
      <Box sx={{ display: 'flex', gap: isMobile ? 1.5 : 2, flex: isMobile ? '1 1 100%' : 'none' }}>
        <IconButton aria-label="Mois précédent" onClick={() => goMonth(addMonths(month, -1))} sx={navButton}><ChevronLeft /></IconButton>
        <Box aria-live="polite" sx={{ ...navButton, px: isMobile ? 2 : 4, flex: isMobile ? 1 : 'none', minWidth: 0, fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>{fmtMonth(month)}</Box>
        <IconButton aria-label="Mois suivant" onClick={() => goMonth(addMonths(month, 1))} sx={navButton}><ChevronRight /></IconButton>
        <Button variant="outlined" onClick={() => goMonth(startOfMonth(TODAY))} sx={{ flexShrink: 0 }}>Aujourd’hui</Button>
      </Box>
      {!isMobile && (
        <Button variant="outlined" startIcon={<LayoutRight />} aria-pressed={detailOpen} onClick={toggleDetail}>
          {detailOpen ? 'Masquer le détail' : 'Afficher le détail'}
        </Button>
      )}
    </Box>
  );

  const detailDay = detailOpen && shown ? dayOf(shown) : null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 8 : 10 }}>
      <Box component="section">
        <SectionHeader icon={RefreshCcw01} title="Modèles de planning assignés">
          <Button variant="contained" startIcon={<Plus />} onClick={openAssign} fullWidth={isMobile}>Affecter un modèle</Button>
        </SectionHeader>
        {periods.length ? (
          <ModelsTable periods={periods} models={models} shifts={shifts} onView={(a) => navigate(`/modeles/${a.modelId}`)} onRemove={setRemoving} />
        ) : (
          <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', px: 4, py: 3 }}>
            <Typography variant="body2" color="text.secondary">Aucun modèle affecté : le planning de {employee.name.split(' ')[0]} se remplit jour par jour.</Typography>
          </Box>
        )}
      </Box>

      <Box component="section">
        <SectionHeader icon={Calendar} title="Calendrier et pointages">{monthNav}</SectionHeader>
        <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(2, minmax(0, 300px))', gap: isMobile ? 3 : 4, mb: 5 }}>
          <Kpi label="Absences" value={counts.absences} />
          <Kpi label="Pointages manquants" value={counts.missing} />
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: !isMobile && detailDay ? `minmax(0, 1fr) ${DETAIL_WIDTH}px` : 'minmax(0, 1fr)', gap: 4, alignItems: 'start' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <MonthGrid month={month} dayOf={dayOf} selected={detailDay ? shown : null} onPick={pick} compact={isMobile} />
            <Legend />
          </Box>
          {detailDay && (
            <ProfileDayDetail
              employee={employee}
              day={detailDay}
              onPrev={() => pick(addDays(detailDay.date, -1))}
              onNext={() => pick(addDays(detailDay.date, 1))}
              onClose={isMobile ? undefined : () => setShowDetail(false)}
            />
          )}
        </Box>
      </Box>

      <AssignModelDialog key={assign.key} open={assign.open} initialStart={addDays(TODAY, 1)} until={PLANNING_HORIZON} onClose={closeAssign} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        icon={<Trash01 />}
        tone="error"
        confirmTone="error"
        title="Retirer cette affectation ?"
        text={`« ${removingName} » est encore en brouillon : il ne sera pas appliqué à ${employee.name}. Le planning publié ne change pas.`}
        confirmLabel="Retirer"
        onConfirm={remove}
      />
    </Box>
  );
}

const navButton = {
  height: 40, minWidth: 40, display: 'grid', placeItems: 'center', border: 1, borderColor: 'grey.300', borderRadius: '8px',
  color: 'grey.700', bgcolor: 'background.paper', boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)',
} as const;

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', p: { xs: 4, md: 5 }, boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)' }}>
      <Typography sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 500, color: 'grey.600' }}>{label}</Typography>
      <Typography sx={{ fontSize: { xs: 24, md: 30 }, lineHeight: { xs: '32px', md: '38px' }, fontWeight: 600, mt: 2, color: 'grey.900' }}>{value}</Typography>
    </Box>
  );
}

// ---- Assigned models ----

function CycleChip({ day, shifts, draft }: { day: CycleDay; shifts: Shift[]; draft: boolean }) {
  const s = day && day !== REST ? shifts.find((x) => x.id === day) : undefined;
  if (s) return <ShiftChip size="compact" code={s.code} color={s.color} draft={draft} sx={{ minWidth: 24, height: 24, px: 1 }} />;
  return <DayStatusChip status="rest" iconOnly compact draft={draft} sx={{ width: 30, minHeight: 24, height: 24, px: 0, py: 0, borderRadius: '6px', flexShrink: 0 }} />;
}

const cell = { px: 6, py: 4, fontSize: 14, lineHeight: '20px', verticalAlign: 'middle', borderBottom: `1px solid ${gray[200]}` } as const;
const head = { ...cell, py: 3, fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600', bgcolor: gray[50], textAlign: 'left' } as const;
const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const;

function ModelsTable({ periods, models, shifts, onView, onRemove }: {
  periods: ModelAssignment[]; models: PlanningModel[]; shifts: Shift[]; onView: (a: ModelAssignment) => void; onRemove: (a: ModelAssignment) => void;
}) {
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', overflowX: 'auto', boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)' }}>
      <Box component="table" sx={{ width: '100%', minWidth: 860, borderCollapse: 'collapse', '& tbody tr:last-of-type td': { borderBottom: 0 } }}>
        <thead>
          <tr>
            {['Modèle', 'Cycle', 'Période', 'Statut', 'Affecté par'].map((h) => <Box component="th" key={h} scope="col" sx={head}>{h}</Box>)}
            <Box component="th" scope="col" sx={head}><Box component="span" sx={visuallyHidden}>Actions</Box></Box>
          </tr>
        </thead>
        <tbody>
          {periods.map((a) => {
            const m = models.find((x) => x.id === a.modelId);
            if (!m) return null;
            const st = periodStatus(a);
            const [tone, label] = PERIOD_BADGE[st];
            const weeks: CycleDay[][] = [];
            for (let i = 0; i < m.days.length; i += 7) weeks.push(m.days.slice(i, i + 7));
            const first = m.days[a.firstCycleDay - 1];
            const firstCode = !first || first === REST ? 'Repos' : shifts.find((s) => s.id === first)?.code ?? '—';
            return (
              <tr key={a.id}>
                <Box component="td" sx={{ ...cell, minWidth: 170 }}>
                  <Box sx={{ fontWeight: 500, color: 'grey.900' }}>{m.name}</Box>
                  <Box sx={{ color: 'grey.600' }}>Cycle de {m.cycleDays} jours</Box>
                </Box>
                <Box component="td" sx={cell}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {weeks.map((w, i) => (
                      <Box key={i} sx={{ display: 'flex', gap: 0.5 }}>
                        {w.map((d, j) => <CycleChip key={j} day={d} shifts={shifts} draft={st === 'draft'} />)}
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap' }}>
                  <Box sx={{ color: 'grey.900' }}>{periodDates(a)}</Box>
                  <Box sx={{ color: 'grey.600' }}>Jour {a.firstCycleDay} du cycle : {firstCode}</Box>
                </Box>
                <Box component="td" sx={cell}><StatusBadge tone={tone}>{label}</StatusBadge></Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap' }}>
                  <Box sx={{ color: 'grey.900' }}>{a.author ?? 'Samir K. (RH)'}</Box>
                  <Box sx={{ color: 'grey.600' }}>{st === 'draft' ? 'Créé' : 'Publié'} le {fmtDate(a.assignedOn ?? a.startDate, 'DD/MM/YYYY')}</Box>
                </Box>
                <Box component="td" sx={{ ...cell, textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <Link component="button" type="button" underline="hover" onClick={() => onView(a)} aria-label={`Voir le modèle ${m.name}`}
                    sx={{ fontSize: 14, fontWeight: 600, color: brand.text }}>Voir</Link>
                  {st === 'draft' && (
                    <Link component="button" type="button" underline="hover" onClick={() => onRemove(a)} aria-label={`Retirer l’affectation ${m.name}`}
                      sx={{ ml: 4, fontSize: 14, fontWeight: 600, color: 'grey.600' }}>Retirer</Link>
                  )}
                </Box>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}

// ---- Month ----

function MonthGrid({ month, dayOf, selected, onPick, compact }: {
  month: string; dayOf: (d: string) => ProfileDay; selected: string | null; onPick: (d: string) => void; compact: boolean;
}) {
  const all = monthDays(month);
  const first = sundayOf(all[0]);
  const last = addDays(sundayOf(all[all.length - 1]), 6);
  const cells: string[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  const own = (d: string) => d.startsWith(month.slice(0, 7));

  return (
    <Box role="group" aria-label={`Planning de ${fmtMonth(month)}`}
      sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', p: compact ? 1 : '10px', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: compact ? 0.5 : 1 }}>
      {weekDays(first).map((d) => (
        <Typography key={d} aria-hidden sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600', px: compact ? 0 : 1.5, pb: compact ? 1 : 0, textAlign: compact ? 'center' : 'left' }}>
          {compact ? dayjs(d).format('dd') : cap(dayjs(d).format('ddd'))}
        </Typography>
      ))}
      {cells.map((d) => (own(d)
        ? <DayCell key={d} day={dayOf(d)} selected={d === selected} onPick={() => onPick(d)} compact={compact} />
        : <Box key={d} aria-hidden sx={{ minHeight: compact ? 56 : 108, borderRadius: '8px', bgcolor: gray[50], border: 1, borderColor: 'grey.200', p: compact ? 0.5 : 1.5, fontSize: 12, lineHeight: '18px', fontWeight: 600, color: 'grey.400', textAlign: compact ? 'center' : 'left' }}>{dayjs(d).format('D')}</Box>
      ))}
    </Box>
  );
}

function DateMark({ date, size }: { date: string; size: number }) {
  const today = date === TODAY;
  return (
    <Box component="span" sx={{
      display: 'inline-grid', placeItems: 'center', flexShrink: 0, minWidth: today ? size : 0, height: today ? size : 18, borderRadius: 999,
      fontSize: 12, lineHeight: '18px', fontWeight: 600, color: today ? 'common.white' : 'grey.900', bgcolor: today ? 'brand.text' : 'transparent',
    }}>
      {dayjs(date).format('D')}
    </Box>
  );
}

/** Planned day content: shift block(s) with the punch icon, Repos, Congé, Férié, Hors contrat. */
function DayContent({ day, compact }: { day: ProfileDay; compact: boolean }) {
  const { view } = day;
  if (view.kind === 'shift') {
    const draft = view.entry.status === 'draft';
    const icon = cellPunchIcon(day);
    const [Ico, color] = icon ? PUNCH_ICON[icon] : [null, ''];
    return (
      <Box sx={{ display: 'flex', flexDirection: compact ? 'row' : 'column', flexWrap: 'wrap', justifyContent: 'center', gap: 0.5, width: '100%' }}>
        {view.shifts.map((s, i) => (compact
          ? <ShiftChip key={s.id} size="compact" code={s.code} color={s.color} draft={draft} sx={{ minWidth: 0, px: 1 }} />
          : (
            <Box key={s.id} sx={{ position: 'relative' }}>
              <ShiftChip code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} draft={draft} sx={{ borderRadius: '6px', px: 1.5, py: 1, pr: Ico && i === 0 ? 5 : 1.5 }} />
              {Ico && i === 0 && <Box component={Ico} aria-hidden sx={{ position: 'absolute', top: 6, right: 6, width: 14, height: 14, color }} />}
            </Box>
          )))}
      </Box>
    );
  }
  const st = view.kind === 'leave' ? 'leave' : day.holiday ? 'holiday' : view.kind === 'rest' ? 'rest' : view.kind === 'outOfContract' ? 'outOfContract' : null;
  if (!st) return null;
  const sub = view.kind === 'leave' ? view.absence.type : st === 'holiday' ? day.holiday : undefined;
  return compact
    ? <DayStatusChip status={st} iconOnly compact sx={{ width: 30, minHeight: 22, px: 0, py: 0.25, borderRadius: '6px' }} />
    : <DayStatusChip status={st} sub={sub} stacked={!!sub} compact={!sub} sx={{ borderRadius: '6px', minHeight: sub ? 46 : 28 }} />;
}

function DayCell({ day, selected, onPick, compact }: { day: ProfileDay; selected: boolean; onPick: () => void; compact: boolean }) {
  const icon = cellPunchIcon(day);
  const line = punchLine(day);
  const label = `${cap(dayjs(day.date).format('dddd D MMMM'))}${icon ? ` · ${PUNCH_ICON[icon][2]}` : ''}`;
  const ring = selected
    ? { border: `2px solid ${brand.focus}`, bgcolor: brandTint, p: compact ? '1px' : '5px' }
    : { border: `1px solid ${gray[200]}`, bgcolor: 'background.paper', p: compact ? 0.5 : 1.5 };
  const base = {
    ...pickable(onPick), 'aria-label': label, 'aria-pressed': selected, 'aria-current': day.date === TODAY ? 'date' as const : undefined,
  };

  if (compact) {
    // Phone: a dot under the chip carries the punch status.
    const dot = icon ? { none: statusColors.error.solid, missing: statusColors.warning.solid, onSite: statusColors.success.solid }[icon] : null;
    return (
      <Box {...base} sx={{
        ...ring, minHeight: 56, borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, cursor: 'pointer', minWidth: 0,
        '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: 1 },
      }}>
        <DateMark date={day.date} size={20} />
        <DayContent day={day} compact />
        {dot && <Box aria-hidden sx={{ width: 6, height: 6, borderRadius: 999, bgcolor: dot }} />}
      </Box>
    );
  }

  return (
    <Box {...base} sx={{
      ...ring, minHeight: 108, borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0, overflow: 'hidden', cursor: 'pointer',
      transition: 'border-color 120ms', '&:hover': { borderColor: selected ? brand.focus : gray[300] },
      '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: 1 },
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', minHeight: 22 }}><DateMark date={day.date} size={22} /></Box>
      <DayContent day={day} compact={false} />
      {line && <Typography noWrap title={line} sx={{ fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>{line}</Typography>}
    </Box>
  );
}

function Legend() {
  return (
    <Box aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 2, fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>
      {Object.values(PUNCH_ICON).map(([Ico, color, label]) => (
        <Box key={label} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
          <Box component={Ico} aria-hidden sx={{ width: 14, height: 14, color }} />{label}
        </Box>
      ))}
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
        <Box aria-hidden sx={{ width: 16, height: 11, borderRadius: '3px', border: `1px dashed ${brand.focus}` }} />Brouillon
      </Box>
    </Box>
  );
}
