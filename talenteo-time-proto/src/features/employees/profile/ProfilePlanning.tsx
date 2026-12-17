import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Box, Button, ButtonBase, IconButton, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, Plus } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import DayStatusChip from '../../../components/DayStatusChip';
import ShiftChip from '../../../components/ShiftChip';
import StatusBadge from '../../../components/StatusBadge';
import type { BadgeTone } from '../../../components/StatusBadge';
import { useIsMobile } from '../../../hooks/useIsMobile';
import { useAppStore } from '../../../store/useAppStore';
import { usePunchStore } from '../../../store/usePunchStore';
import { buildIndex } from '../../../domain/planning';
import {
  PLANNING_HORIZON, TODAY, addDays, addMonths, fmtDuration, fmtMonth, fmtRange, isOvernight, monthDays, startOfMonth, sundayOf, weekDays,
} from '../../../domain/time';
import { REST } from '../../../data/types';
import type { CycleDay, Employee, ModelAssignment, PlanningModel, Shift } from '../../../data/types';
import { brand, brandTint, gray, status as statusColors } from '../../../theme';
import AssignModelDialog from '../../planning/AssignModelDialog';
import { usePlanningUi } from '../../planning/usePlanningUi';
import ProfileDayDetail from './ProfileDayDetail';
import { cellBadge, monthSummary, periodDates, periodStatus, profileDay, punchLine } from './profileDay';
import type { PeriodStatus, ProfileDay } from './profileDay';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const PERIOD_BADGE: Record<PeriodStatus, [BadgeTone, string]> = {
  ended: ['gray', 'Terminé'],
  current: ['success', 'En cours'],
  upcoming: ['blueLight', 'À venir'],
  draft: ['brand', 'Brouillon'],
};

/** Click / Enter / Space opens the day. */
const pickable = (onPick: () => void) => ({
  role: 'button', tabIndex: 0, onClick: onPick,
  onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(); } },
});

const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3, mb: 4, minHeight: 40 }}>
    <Typography component="h2" sx={{ fontSize: 18, lineHeight: '28px', fontWeight: 600, color: 'grey.900' }}>{children}</Typography>
    {action}
  </Box>
);

/** Planning tab of the employee profile: model periods, then the month with planned shifts and punches. */
export default function ProfilePlanning({ employee }: { employee: Employee }) {
  const isMobile = useIsMobile();
  const { schedule, shifts, absences, assignments, models } = useAppStore();
  const manual = usePunchStore((s) => s.manual);
  const idx = useMemo(() => buildIndex({ schedule, shifts, absences }), [schedule, shifts, absences]);
  const [month, setMonth] = useState(startOfMonth(TODAY));
  const [selected, setSelected] = useState<string | null>(null);
  const [assign, setAssign] = useState({ open: false, key: 0, checked: [] as string[] });
  const periodsRef = useRef<HTMLDivElement>(null);
  // The running period is the one in view when the cards scroll sideways (phone).
  useEffect(() => {
    const box = periodsRef.current;
    const current = box?.querySelector<HTMLElement>('[data-current]');
    if (box && current) box.scrollLeft = current.offsetLeft - box.offsetLeft - parseFloat(getComputedStyle(box).paddingLeft);
  }, [employee.id]);

  const dayOf = (d: string): ProfileDay => profileDay(idx, employee, d, manual[`${employee.id}_${d}`]);
  const days = monthDays(month).map(dayOf);
  const sum = monthSummary(days);
  const periods = assignments.filter((a) => a.employeeId === employee.id).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const inMonth = (d: string) => d.startsWith(month.slice(0, 7));
  // On a phone the detail stays under the calendar: today (or the 1st) until a day is picked.
  const shown = selected ?? (isMobile ? (inMonth(TODAY) ? TODAY : month) : null);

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

  const toolbar = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box sx={{ display: 'flex', gap: isMobile ? 1.5 : 2, flex: isMobile ? '1 1 100%' : 'none' }}>
        <IconButton aria-label="Mois précédent" onClick={() => goMonth(addMonths(month, -1))} sx={navButton}><ChevronLeft /></IconButton>
        <Box sx={{ ...navButton, px: isMobile ? 2 : 4, flex: isMobile ? 1 : 'none', minWidth: 0, fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }} aria-live="polite">{fmtMonth(month)}</Box>
        <IconButton aria-label="Mois suivant" onClick={() => goMonth(addMonths(month, 1))} sx={navButton}><ChevronRight /></IconButton>
        <Button variant="outlined" onClick={() => { goMonth(startOfMonth(TODAY)); if (!isMobile) setSelected(null); }} sx={{ flexShrink: 0 }}>Aujourd’hui</Button>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, ml: isMobile ? 0 : 'auto', flexWrap: 'wrap', fontSize: 14, lineHeight: '20px', color: 'grey.600' }}>
        <span>Prévu <b style={{ color: 'var(--tal-gray-900)' }}>{fmtDuration(sum.planned)}</b></span>
        <span aria-hidden>·</span>
        <span>Pointé <b style={{ color: 'var(--tal-gray-900)' }}>{fmtDuration(sum.worked)}</b></span>
        <span aria-hidden>·</span>
        <span>HS <b style={{ color: 'var(--tal-gray-900)' }}>{fmtDuration(sum.overtime)}</b></span>
        {sum.late > 0 && <StatusBadge tone="warning">{sum.late} retard{sum.late > 1 ? 's' : ''}</StatusBadge>}
      </Box>
    </Box>
  );

  const detailDay = shown ? dayOf(shown) : null;
  const detail = detailDay && (
    <ProfileDayDetail
      employee={employee}
      day={detailDay}
      onPrev={() => pick(addDays(detailDay.date, -1))}
      onNext={() => pick(addDays(detailDay.date, 1))}
      onClose={isMobile ? undefined : () => setSelected(null)}
    />
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 6 : 8 }}>
      <Box component="section">
        <SectionTitle action={!isMobile && <Button variant="contained" startIcon={<Plus />} onClick={openAssign}>Affecter un modèle</Button>}>
          Périodes de planning
        </SectionTitle>
        {periods.length ? (
          <Box ref={periodsRef} sx={{ display: 'flex', gap: 3, overflowX: 'auto', pb: 1, mx: isMobile ? -4 : 0, px: isMobile ? 4 : 0, scrollSnapType: 'x mandatory' }}>
            {periods.map((a) => {
              const m = models.find((x) => x.id === a.modelId);
              return m && <PeriodCard key={a.id} assignment={a} model={m} shifts={shifts} isMobile={isMobile}
                onClick={() => goMonth(startOfMonth(periodStatus(a) === 'ended' ? a.endDate! : a.startDate > TODAY ? a.startDate : TODAY))} />;
            })}
          </Box>
        ) : (
          <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', px: 4, py: 3 }}>
            <Typography variant="body2" color="text.secondary">Aucun modèle affecté : le planning de {employee.name.split(' ')[0]} se remplit jour par jour.</Typography>
          </Box>
        )}
        {isMobile && <Button fullWidth variant="contained" startIcon={<Plus />} onClick={openAssign} sx={{ mt: 4 }}>Affecter un modèle</Button>}
      </Box>

      <Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 4 : 5 }}>
        {isMobile && <SectionTitle>Calendrier et pointages</SectionTitle>}
        {toolbar}
        <MonthGrid month={month} dayOf={dayOf} selected={selected ?? (isMobile ? shown : null)} onPick={pick} compact={isMobile} />
        <Legend />
        {isMobile && detail}
      </Box>
      {!isMobile && detail}

      <AssignModelDialog key={assign.key} open={assign.open} initialStart={addDays(TODAY, 1)} until={PLANNING_HORIZON} onClose={closeAssign} />
    </Box>
  );
}

const navButton = {
  height: 40, minWidth: 40, display: 'grid', placeItems: 'center', border: 1, borderColor: 'grey.300', borderRadius: '8px',
  color: 'grey.700', bgcolor: 'background.paper', boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)',
} as const;

// ---- Periods ----

function CycleChip({ day, shifts, draft }: { day: CycleDay; shifts: Shift[]; draft: boolean }) {
  const s = day && day !== REST ? shifts.find((x) => x.id === day) : undefined;
  if (s) return <ShiftChip size="compact" code={s.code} color={s.color} draft={draft} sx={{ minWidth: 24, height: 24, px: 1 }} />;
  return <DayStatusChip status="rest" iconOnly compact draft={draft} sx={{ width: 30, minHeight: 24, height: 24, px: 0, py: 0, borderRadius: '6px', flexShrink: 0 }} />;
}

function PeriodCard({ assignment: a, model, shifts, isMobile, onClick }: {
  assignment: ModelAssignment; model: PlanningModel; shifts: Shift[]; isMobile: boolean; onClick: () => void;
}) {
  const st = periodStatus(a);
  const [tone, label] = PERIOD_BADGE[st];
  const weeks: CycleDay[][] = [];
  for (let i = 0; i < model.days.length; i += 7) weeks.push(model.days.slice(i, i + 7));
  return (
    <ButtonBase onClick={onClick} aria-label={`${model.name} · ${label} · ${periodDates(a)}`} data-current={st === 'current' || undefined}
      sx={{
        flex: `0 0 ${isMobile ? 240 : 300}px`, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start', gap: 1.5,
        p: st === 'current' ? '14px' : '15px', textAlign: 'left', borderRadius: '12px', bgcolor: 'background.paper',
        border: st === 'current' ? `2px solid ${brand.focus}` : `1px solid ${gray[200]}`,
        '&:hover': { borderColor: st === 'current' ? brand.focus : gray[300] }, '&.Mui-focusVisible': { outline: `2px solid ${brand.focus}`, outlineOffset: 2 },
      }}>
      <StatusBadge tone={tone}>{label}</StatusBadge>
      <Typography sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'grey.900' }}>{model.name}</Typography>
      <Typography sx={{ fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>{periodDates(a)} · cycle {model.cycleDays} j</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, pt: 1 }}>
        {weeks.map((w, i) => (
          <Box key={i} sx={{ display: 'flex', gap: 0.5 }}>
            {w.map((d, j) => <CycleChip key={j} day={d} shifts={shifts} draft={st === 'draft'} />)}
          </Box>
        ))}
      </Box>
    </ButtonBase>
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
          {compact ? dayjs(d).format('dd') : `${cap(dayjs(d).format('ddd'))}`}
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

/** Planned day content: shift block(s), Repos, Congé, Férié, Hors contrat. */
function DayContent({ day, compact }: { day: ProfileDay; compact: boolean }) {
  const { view } = day;
  if (view.kind === 'shift') {
    const draft = view.entry.status === 'draft';
    return (
      <Box sx={{ display: 'flex', flexDirection: compact ? 'row' : 'column', flexWrap: 'wrap', justifyContent: 'center', gap: 0.5, width: '100%' }}>
        {view.shifts.map((s) => (compact
          ? <ShiftChip key={s.id} size="compact" code={s.code} color={s.color} draft={draft} sx={{ minWidth: 0, px: 1 }} />
          : <ShiftChip key={s.id} code={s.code} color={s.color} hours={fmtRange(s)} nextDay={isOvernight(s)} draft={draft} sx={{ borderRadius: '6px', px: 1.5, py: 1 }} />))}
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
  const badge = cellBadge(day);
  const line = punchLine(day);
  const label = `${cap(dayjs(day.date).format('dddd D MMMM'))}${badge ? ` · ${badge.label}` : ''}`;
  const ring = selected
    ? { border: `2px solid ${brand.focus}`, bgcolor: brandTint, p: compact ? '1px' : '5px' }
    : { border: `1px solid ${gray[200]}`, bgcolor: 'background.paper', p: compact ? 0.5 : 1.5 };
  const base = {
    ...pickable(onPick), 'aria-label': label, 'aria-pressed': selected, 'aria-current': day.date === TODAY ? 'date' as const : undefined,
  };

  if (compact) {
    const dot = badge && badge.tone !== 'brand' ? (badge.tone === 'error' ? statusColors.error.solid : statusColors.warning.solid) : null;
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
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 22 }}>
        <DateMark date={day.date} size={24} />
        {badge && <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>}
      </Box>
      <DayContent day={day} compact={false} />
      {line && (
        <Typography noWrap title={line} sx={{ fontSize: 12, lineHeight: '18px', color: day.punches?.status === 'none' ? 'error.main' : 'grey.600' }}>{line}</Typography>
      )}
    </Box>
  );
}

const LEGEND: [BadgeTone, string][] = [
  ['success', 'À l’heure'], ['warning', 'Retard'], ['warning', 'Pointage manquant'], ['error', 'Absence injustifiée'],
  ['brand', 'En cours'], ['gray', 'Férié'], ['success', 'Congé'],
];

function Legend() {
  return (
    <Box aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
      {LEGEND.map(([tone, label]) => <StatusBadge key={label} tone={tone}>{label}</StatusBadge>)}
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>
        <Box aria-hidden sx={{ width: 16, height: 11, borderRadius: '3px', border: `1px dashed ${brand.focus}` }} />Brouillon
      </Box>
    </Box>
  );
}
