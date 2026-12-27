import { useEffect, useMemo, useState } from 'react';
import type { ComponentType, KeyboardEvent, ReactNode, SVGProps } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, IconButton, Link, Typography } from '@mui/material';
import { Calendar, ChevronLeft, ChevronRight, ClipboardCheck, Plus, Trash01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import ConfirmDialog from '../../../components/ConfirmDialog';
import DayStatusChip from '../../../components/DayStatusChip';
import ShiftChip from '../../../components/ShiftChip';
import StatusBadge from '../../../components/StatusBadge';
import type { BadgeTone } from '../../../components/StatusBadge';
import { toast } from '../../../components/toast';
import { useIsMobile, useIsWideDesktop } from '../../../hooks/useIsMobile';
import { useAppStore } from '../../../store/useAppStore';
import { usePunchStore } from '../../../store/usePunchStore';
import { useUiStore } from '../../../store/useUiStore';
import { buildIndex } from '../../../domain/planning';
import {
  PLANNING_HORIZON, TODAY, addDays, addMonths, fmtDate, fmtMonth, fmtRange, isOvernight, monthDays, startOfMonth, sundayOf, weekDays,
} from '../../../domain/time';
import { REST } from '../../../data/types';
import type { CycleDay, Employee, ModelAssignment, PlanningModel, Shift } from '../../../data/types';
import { brand, gray } from '../../../theme';
import AssignModelDialog from '../../planning/AssignModelDialog';
import { usePlanningUi } from '../../planning/usePlanningUi';
import CellPanel from '../../planning/CellPanel';
import LeaveBandPiece from '../../../components/LeaveBandPiece';
import PlanningStatusIcon from '../../../components/PlanningStatusIcon';
import { cellPunchIcon, monthCounts, periodStatus, profileDay } from './profileDay';
import type { PeriodStatus, ProfileDay } from './profileDay';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const PERIOD_BADGE: Record<PeriodStatus, [BadgeTone, string]> = {
  ended: ['gray', 'Terminé'],
  current: ['success', 'En cours'],
  upcoming: ['blueLight', 'À venir'],
  draft: ['brand', 'Brouillon · à publier'],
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
  const [selected, setSelected] = useState<string | null>(null);
  const [assign, setAssign] = useState({ open: false, key: 0, checked: [] as string[] });
  const [removing, setRemoving] = useState<ModelAssignment | null>(null);

  const dayOf = (d: string): ProfileDay => profileDay(idx, employee, d, manual[`${employee.id}_${d}`]);
  const counts = monthCounts(monthDays(month).filter((d) => d <= TODAY).map(dayOf));
  const periods = assignments.filter((a) => a.employeeId === employee.id).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const inMonth = (d: string) => d.startsWith(month.slice(0, 7));
  // Like the planning: from 1440px the day panel docks next to the page, below it slides over it.
  const wide = useIsWideDesktop();
  const setPanelDocked = useUiStore((s) => s.setPanelDocked);
  const docked = !!selected && wide;
  useEffect(() => { setPanelDocked(docked); }, [docked, setPanelDocked]);
  useEffect(() => () => setPanelDocked(false), [setPanelDocked]);
  const removingName = models.find((m) => m.id === removing?.modelId)?.name ?? 'Modèle';

  const goMonth = (m: string) => { setMonth(m); setSelected(null); };
  const pick = (d: string) => { if (!inMonth(d)) setMonth(startOfMonth(d)); setSelected(d); };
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
    <Box sx={{ display: 'flex', gap: isMobile ? 1.5 : 2, width: isMobile ? '100%' : 'auto' }}>
        <IconButton aria-label="Mois précédent" onClick={() => goMonth(addMonths(month, -1))} sx={navButton}><ChevronLeft /></IconButton>
        <Box aria-live="polite" sx={{ ...navButton, px: isMobile ? 2 : 4, flex: isMobile ? 1 : 'none', minWidth: 0, fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>{fmtMonth(month)}</Box>
        <IconButton aria-label="Mois suivant" onClick={() => goMonth(addMonths(month, 1))} sx={navButton}><ChevronRight /></IconButton>
      <Button variant="outlined" onClick={() => goMonth(startOfMonth(TODAY))} sx={{ flexShrink: 0 }}>Aujourd’hui</Button>
    </Box>
  );

  const openInPlanning = (d: string) => {
    usePlanningUi.getState().set({
      weekStart: sundayOf(d), month: startOfMonth(d), mobileDay: d,
      selection: { type: 'cell', employeeId: employee.id, date: d },
    });
    navigate('/planning');
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 8 : 10 }}>
      <Box component="section">
        <SectionHeader icon={ClipboardCheck} title="Modèles de planning assignés">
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
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <MonthGrid month={month} dayOf={dayOf} selected={selected} onPick={pick} compact={isMobile} />
          <Legend />
        </Box>
        {selected && (
          <CellPanel key={selected} employee={employee} date={selected} idx={idx} hideEmployee onClose={() => setSelected(null)}
            after={(
              <Link component="button" type="button" underline="always" onClick={() => openInPlanning(selected)}
                sx={{ display: 'block', mt: 6, textUnderlineOffset: 3, fontSize: 14, fontWeight: 600, color: 'brand.fg' }}>
                Ouvrir cette journée dans le planning
              </Link>
            )} />
        )}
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
const head = { ...cell, py: 3, fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600', bgcolor: gray[50], textAlign: 'left', whiteSpace: 'nowrap' } as const;
const visuallyHidden = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as const;

function ModelsTable({ periods, models, shifts, onView, onRemove }: {
  periods: ModelAssignment[]; models: PlanningModel[]; shifts: Shift[]; onView: (a: ModelAssignment) => void; onRemove: (a: ModelAssignment) => void;
}) {
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', overflowX: 'auto', boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)' }}>
      <Box component="table" sx={{ width: '100%', minWidth: 1100, borderCollapse: 'collapse', '& tbody tr:last-of-type td': { borderBottom: 0 } }}>
        <thead>
          <tr>
            {['Modèle', 'Durée du cycle', 'Cycle', 'Jour 1 du cycle', 'Date de début', 'Date de fin', 'Statut', 'Affecté par', 'Mis à jour le'].map((h) => <Box component="th" key={h} scope="col" sx={head}>{h}</Box>)}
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
                <Box component="td" sx={{ ...cell, minWidth: 170, fontWeight: 500, color: 'grey.900' }}>{m.name}</Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap', color: 'grey.600' }}>{m.cycleDays} jours</Box>
                <Box component="td" sx={cell}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {weeks.map((w, i) => (
                      <Box key={i} sx={{ display: 'flex', gap: 0.5 }}>
                        {w.map((d, j) => <CycleChip key={j} day={d} shifts={shifts} draft={st === 'draft'} />)}
                      </Box>
                    ))}
                  </Box>
                </Box>
                <Box component="td" sx={{ ...cell, color: 'grey.600' }}>{firstCode}</Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap', color: 'grey.600' }}>{fmtDate(a.startDate, 'DD/MM/YYYY')}</Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap', color: 'grey.600' }}>{a.endDate ? fmtDate(a.endDate, 'DD/MM/YYYY') : '—'}</Box>
                <Box component="td" sx={cell}><StatusBadge tone={tone}>{label}</StatusBadge></Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap', color: 'grey.600' }}>{st === 'draft' ? 'Vous' : a.author ?? 'Samir K. (RH)'}</Box>
                <Box component="td" sx={{ ...cell, whiteSpace: 'nowrap', color: 'grey.600' }}>{fmtDate(a.assignedOn ?? a.startDate, 'DD/MM/YYYY')}</Box>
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

const line = `1px solid ${gray[200]}`;

/** Ruled month grid like "Mon planning" (Figma 14270:134717): left-aligned dates, 48 px chips with the punch icon, leave bands. */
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
      sx={{ border: line, borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}>
      {weekDays(first).map((d, i) => (
        <Box key={d} aria-hidden sx={{ height: compact ? 32 : 40, px: compact ? 0.5 : 2, display: 'flex', alignItems: 'center', justifyContent: compact ? 'center' : 'flex-start', borderRight: i < 6 ? line : 0 }}>
          <Typography sx={{ fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>
            {compact ? dayjs(d).format('dd') : cap(dayjs(d).format('ddd').replace('.', ''))}
          </Typography>
        </Box>
      ))}
      {cells.map((d, i) => (own(d)
        ? <DayCell key={d} day={dayOf(d)} selected={d === selected} onPick={() => onPick(d)} compact={compact} first={i % 7 === 0} />
        : (
          <Box key={d} aria-hidden sx={{ borderTop: line, borderLeft: i % 7 ? line : 0, bgcolor: gray[50], minHeight: compact ? 64 : 94, p: compact ? 1 : 2, display: 'flex', justifyContent: compact ? 'center' : 'flex-start' }}>
            <DateMark date={d} size={compact ? 20 : 24} font={compact ? 12 : 14} muted />
          </Box>
        )))}
    </Box>
  );
}

function DateMark({ date, size, font, muted }: { date: string; size: number; font: number; muted?: boolean }) {
  const today = date === TODAY;
  return (
    <Box component="span" sx={{
      display: 'inline-grid', placeItems: 'center', flexShrink: 0, width: size, height: size, borderRadius: 999,
      fontSize: font, lineHeight: '18px', fontWeight: today ? 600 : 500,
      color: today ? 'common.white' : muted ? 'grey.500' : 'grey.700', bgcolor: today ? 'brand.solid' : 'transparent',
    }}>
      {dayjs(date).format('D')}
    </Box>
  );
}

/** Planned day content: shift chip(s) with the punch status icon, Repos, Férié, Hors contrat. Leave is a band. */
function DayContent({ day, compact }: { day: ProfileDay; compact: boolean }) {
  const { view } = day;
  if (view.kind === 'leave') return <LeaveBandPiece absence={view.absence} date={day.date} compact={compact} />;
  if (view.kind === 'shift') {
    const draft = view.entry.status === 'draft';
    const punch = cellPunchIcon(day) ?? undefined;
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: compact ? 0.5 : 1, width: '100%' }}>
        {view.shifts.map((s, i) => (compact
          ? <ShiftChip key={s.id} size="compact" code={s.code} color={s.color} draft={draft} sx={{ width: '100%', height: 24 }} />
          : <ShiftChip key={s.id} code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} draft={draft} punch={i === 0 ? punch : undefined} sx={{ height: 48 }} />))}
      </Box>
    );
  }
  const st = day.holiday && view.kind !== 'outOfContract' ? 'holiday' : view.kind === 'rest' ? 'rest' : view.kind === 'outOfContract' ? 'outOfContract' : null;
  if (!st) return null;
  return compact
    ? <DayStatusChip status={st} iconOnly compact sx={{ width: '100%', minHeight: 24, height: 24, px: 0, py: 0 }} />
    : <DayStatusChip status={st} sub={st === 'holiday' ? day.holiday : undefined} stacked sx={{ height: 48, alignItems: 'flex-start' }} />;
}

function DayCell({ day, selected, onPick, compact, first }: { day: ProfileDay; selected: boolean; onPick: () => void; compact: boolean; first: boolean }) {
  const icon = cellPunchIcon(day);
  const label = `${cap(dayjs(day.date).format('dddd D MMMM'))}${icon ? ` · ${PUNCH_LABEL[icon]}` : ''}`;
  return (
    <Box {...pickable(onPick)} aria-label={label} aria-pressed={selected} aria-current={day.date === TODAY ? 'date' : undefined}
      sx={{
        position: 'relative', minWidth: 0, display: 'flex', flexDirection: 'column', cursor: 'pointer',
        borderTop: line, borderLeft: first ? 0 : line, bgcolor: day.holiday ? gray[100] : 'background.paper',
        ...(compact ? { minHeight: 64, gap: 1, p: 1 } : { minHeight: 94, gap: 1.5, p: 2 }),
        // Selected day: 2 px brand frame over the cell lines.
        '&::after': selected ? { content: '""', position: 'absolute', inset: -1, border: `2px solid ${brand.focus}`, zIndex: 2, pointerEvents: 'none' } : undefined,
        '&:hover': { filter: 'brightness(0.98)' },
        '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
      }}>
      <Box sx={{ display: 'flex', justifyContent: compact ? 'center' : 'flex-start' }}><DateMark date={day.date} size={compact ? 20 : 24} font={compact ? 12 : 14} /></Box>
      <DayContent day={day} compact={compact} />
    </Box>
  );
}

const PUNCH_LABEL = { none: 'Aucun pointage', missing: 'Pointage manquant', onSite: 'En poste' } as const;

function Legend() {
  return (
    <Box component="ul" aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 2, listStyle: 'none', m: 0, p: 0, fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600' }}>
      {(Object.keys(PUNCH_LABEL) as (keyof typeof PUNCH_LABEL)[]).map((k) => (
        <Box component="li" key={k} sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
          <PlanningStatusIcon status={k} decorative />{PUNCH_LABEL[k]}
        </Box>
      ))}
      <Box component="li" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
        <Box aria-hidden sx={{ width: 16, height: 12, borderRadius: '3px', border: `1px dashed ${brand.focus}` }} />Brouillon
      </Box>
    </Box>
  );
}
