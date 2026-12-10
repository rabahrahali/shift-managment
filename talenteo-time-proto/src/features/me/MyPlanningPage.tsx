import { useMemo, useState } from 'react';
import { Box, Button, IconButton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Calendar, ChevronLeft, ChevronRight, Clock, Users01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import type { KeyboardEvent, ReactNode } from 'react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { buildIndex } from '../../domain/planning';
import { CURRENT_USER } from '../../domain/history';
import {
  HOLIDAYS, TODAY, addDays, addMonths, fmtBreak, fmtDayHeader, fmtDuration, fmtLongDate, fmtMonth, fmtRange,
  fmtWeekRange, isWeekend, monthDays, startOfMonth, sundayOf, weekDays, workedMin,
} from '../../domain/time';
import { brand, gray } from '../../theme';
import { ME_ID, myDay, myDayLabel } from './myDay';
import type { MyDay } from './myDay';
import MyDayChip from './MyDayChip';

type View = 'week' | 'month';

const line = `1px solid ${gray[200]}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Weekend and holiday columns are tinted, like the manager planning. */
const dayBg = (d: string) => (HOLIDAYS[d] ? gray[100] : isWeekend(d) ? gray[50] : 'background.paper');

/**
 * "Mon planning" (employee space): the employee's own published schedule, read-only.
 * A detail card for the chosen day (today by default) above a week or month calendar.
 */
export default function MyPlanningPage() {
  const isMobile = useIsMobile();
  const { employees, schedule, shifts, absences } = useAppStore();
  const idx = useMemo(() => buildIndex({ schedule, shifts, absences }), [schedule, shifts, absences]);
  const me = employees.find((e) => e.id === ME_ID) ?? employees[0];

  const [view, setView] = useState<View>('week');
  const [weekStart, setWeekStart] = useState(sundayOf(TODAY));
  const [month, setMonth] = useState(startOfMonth(TODAY));
  const [selected, setSelected] = useState(TODAY);

  const dayOf = (d: string) => myDay(idx, me, d);
  const step = (n: number) => {
    if (view === 'month') {
      const m = addMonths(month, n);
      setMonth(m);
      setSelected(m === startOfMonth(TODAY) ? TODAY : m);
    } else {
      const w = addDays(weekStart, 7 * n);
      setWeekStart(w);
      setSelected(w === sundayOf(TODAY) ? TODAY : w);
    }
  };
  const goToday = () => { setWeekStart(sundayOf(TODAY)); setMonth(startOfMonth(TODAY)); setSelected(TODAY); };
  const onView = (v: View) => {
    if (!v || v === view) return;
    setView(v);
    if (v === 'month') setMonth(startOfMonth(selected));
    else setWeekStart(sundayOf(selected));
  };

  const dateNav = (
    <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', height: 40, overflow: 'hidden', flex: isMobile ? 1 : 'none', minWidth: 0 }}>
      <IconButton aria-label={view === 'month' ? 'Mois précédent' : 'Semaine précédente'} onClick={() => step(-1)} sx={{ borderRadius: 0, color: 'grey.700', px: 3 }}><ChevronLeft /></IconButton>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', px: 4, borderLeft: 1, borderRight: 1, borderColor: 'grey.300', fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>
        {view === 'month' ? fmtMonth(month) : fmtWeekRange(weekStart)}
      </Box>
      <IconButton aria-label={view === 'month' ? 'Mois suivant' : 'Semaine suivante'} onClick={() => step(1)} sx={{ borderRadius: 0, color: 'grey.700', px: 3 }}><ChevronRight /></IconButton>
    </Box>
  );
  const viewToggle = (
    <ToggleButtonGroup exclusive value={view} onChange={(_, v) => onView(v)} size="small" fullWidth={isMobile}
      sx={{ height: 40, '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 600, px: 4, color: 'grey.700', borderColor: 'grey.300', '&.Mui-selected': { bgcolor: 'grey.50', color: 'grey.900' } } }}>
      <ToggleButton value="week">Semaine</ToggleButton>
      <ToggleButton value="month">Mois</ToggleButton>
    </ToggleButtonGroup>
  );
  const today = <Button variant="outlined" onClick={goToday} sx={{ flexShrink: 0 }}>Aujourd’hui</Button>;

  const calendarProps = { dayOf, selected, onSelect: setSelected };

  return (
    <Box>
      <PageHeader title="Mon planning" crumbs={[{ label: 'Accueil' }, { label: 'Mon planning' }]} />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 4 : 6 }}>
        {isMobile ? (
          <>
            <Box sx={{ display: 'flex', gap: 2 }}>{dateNav}{today}</Box>
            {viewToggle}
          </>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            {dateNav}{today}<Box sx={{ ml: 'auto' }}>{viewToggle}</Box>
          </Box>
        )}
        <DayDetail date={selected} day={dayOf(selected)} team={me.team} isMobile={isMobile} />
        {view === 'week'
          ? (isMobile ? <WeekAgenda days={weekDays(weekStart)} {...calendarProps} /> : <WeekCalendar days={weekDays(weekStart)} {...calendarProps} />)
          : <MonthCalendar month={month} compact={isMobile} {...calendarProps} />}
      </Box>
    </Box>
  );
}

// ---- Day detail ----

function Detail({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', minWidth: 0, '& > svg': { width: 20, height: 20, color: 'grey.500', flexShrink: 0 } }}>
      {icon}
      <Box sx={{ fontSize: 14, lineHeight: '20px', minWidth: 0 }}>
        <Box sx={{ color: 'grey.600' }}>{label}</Box>
        <Box sx={{ color: 'grey.700', fontWeight: 500 }}>{value}</Box>
      </Box>
    </Box>
  );
}

function DayDetail({ date, day, team, isMobile }: { date: string; day: MyDay; team: string; isMobile: boolean }) {
  const when = date === TODAY ? 'Aujourd’hui' : fmtDayHeader(date);
  const lead = day.kind === 'shift'
    ? <ShiftChip code={day.shifts[0].code} color={day.shifts[0].color} size="compact" sx={{ minWidth: 36, height: 24 }} />
    : day.kind !== 'none' && <DayStatusChip status={day.kind} iconOnly sx={{ width: 36, minHeight: 24, px: 0, py: 0.5, flexShrink: 0 }} />;
  const worked = day.kind === 'shift' ? day.shifts.reduce((sum, s) => sum + workedMin(s), 0) : 0;

  return (
    <Box component="section" aria-label="Détail du jour" sx={{ border: line, borderRadius: '12px', bgcolor: 'background.paper', p: isMobile ? 4 : 5, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0 }}>
        {lead}
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: 16, lineHeight: '24px', fontWeight: 600, color: 'grey.900' }} noWrap>{when} · {myDayLabel(day)}</Typography>
          <Typography sx={{ fontSize: 14, lineHeight: '20px', color: 'grey.600' }} noWrap>{fmtLongDate(date)}</Typography>
        </Box>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', flexWrap: 'wrap', gap: isMobile ? 3 : '12px 32px' }}>
        {day.kind === 'shift' && (
          <>
            <Detail icon={<Clock />} label="Horaire" value={day.shifts.map((s) => `${fmtRange(s).replace(/–/g, ' – ')}${s.breakMin ? ` · pause ${fmtBreak(s.breakMin)}` : ''}`).join(' + ')} />
            <Detail icon={<Calendar />} label="Temps de travail" value={fmtDuration(worked)} />
          </>
        )}
        {day.kind === 'leave' && (
          <Detail icon={<Calendar />} label="Absence" value={`${day.absence.type} · du ${dayjs(day.absence.from).format('D MMM')} au ${dayjs(day.absence.to).format('D MMM')}`} />
        )}
        {day.kind === 'holiday' && <Detail icon={<Calendar />} label="Jour férié" value={day.name} />}
        <Detail icon={<Users01 />} label="Équipe" value={`${team} · ${CURRENT_USER} (responsable)`} />
      </Box>
    </Box>
  );
}

// ---- Calendars ----

interface CalendarProps { dayOf: (d: string) => MyDay; selected: string; onSelect: (d: string) => void }

/** Click / Enter / Space picks the day shown in the detail card. */
const pickable = (d: string, onSelect: (d: string) => void) => ({
  role: 'button', tabIndex: 0,
  onClick: () => onSelect(d),
  onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d); } },
});
const cellSx = {
  cursor: 'pointer', '&:hover': { filter: 'brightness(0.98)' },
  '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
} as const;

/** Desktop week: one column per day, header on top. */
function WeekCalendar({ days, dayOf, selected, onSelect }: CalendarProps & { days: string[] }) {
  return (
    <Box sx={{ border: line, borderRadius: '12px', overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', bgcolor: 'background.paper' }}>
      {days.map((d, i) => {
        const note = d === TODAY ? 'Aujourd’hui' : HOLIDAYS[d] ? `Férié · ${HOLIDAYS[d]}` : isWeekend(d) ? 'Week-end' : '';
        return (
          <Box key={d} sx={{ height: 56, p: 2, display: 'flex', flexDirection: 'column', justifyContent: 'center', bgcolor: dayBg(d), borderBottom: line, borderRight: i < 6 ? line : 0, minWidth: 0 }}>
            <Typography sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, color: d === TODAY ? 'brand.text' : 'grey.700' }} noWrap>{fmtDayHeader(d)}</Typography>
            {note && <Typography sx={{ fontSize: 12, lineHeight: '18px', color: d === TODAY ? 'brand.text' : 'grey.600' }} noWrap>{note}</Typography>}
          </Box>
        );
      })}
      {days.map((d, i) => (
        <Box key={d} {...pickable(d, onSelect)} aria-label={fmtLongDate(d)} aria-pressed={d === selected}
          sx={{ ...cellSx, height: 96, px: 1, py: 1.5, display: 'flex', bgcolor: dayBg(d), borderRight: i < 6 ? line : 0, minWidth: 0 }}>
          <MyDayChip day={dayOf(d)} size="full" selected={d === selected} />
        </Box>
      ))}
    </Box>
  );
}

function DateBadge({ date, size, muted }: { date: string; size: number; muted?: boolean }) {
  const today = date === TODAY;
  return (
    <Box sx={{
      width: today ? size : 'auto', minWidth: today ? size : 0, height: today ? size : 18, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0,
      fontSize: 12, lineHeight: '18px', fontWeight: today ? 600 : 500,
      color: today ? 'common.white' : muted ? 'grey.500' : 'grey.700', bgcolor: today ? 'primary.main' : 'transparent',
    }}>
      {dayjs(date).format('D')}
    </Box>
  );
}

/** Phone week: one row per day, the date on the left. */
function WeekAgenda({ days, dayOf, selected, onSelect }: CalendarProps & { days: string[] }) {
  return (
    <Box sx={{ border: line, borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      {days.map((d, i) => (
        <Box key={d} {...pickable(d, onSelect)} aria-label={fmtLongDate(d)} aria-pressed={d === selected}
          sx={{ ...cellSx, display: 'flex', height: 64, bgcolor: dayBg(d), borderBottom: i < 6 ? line : 0 }}>
          <Box sx={{ width: 56, flexShrink: 0, borderRight: line, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
            <Typography sx={{ fontSize: 12, lineHeight: '18px', color: d === TODAY ? 'brand.text' : 'grey.600' }}>{dayjs(d).format('dd')}</Typography>
            <DateBadge date={d} size={24} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, px: 1, py: 1.5, display: 'flex' }}>
            <MyDayChip day={dayOf(d)} size="full" selected={d === selected} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

/** Month: Sunday → Saturday weeks; days of the next/previous month are greyed and empty. */
function MonthCalendar({ month, compact, dayOf, selected, onSelect }: CalendarProps & { month: string; compact: boolean }) {
  const days = monthDays(month);
  const first = sundayOf(days[0]);
  const last = addDays(sundayOf(days[days.length - 1]), 6);
  const cells: string[] = [];
  for (let d = first; d <= last; d = addDays(d, 1)) cells.push(d);
  const inMonth = (d: string) => d.startsWith(month.slice(0, 7));
  const heads = weekDays(first);

  return (
    <Box sx={{ border: line, borderRadius: '12px', overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', bgcolor: 'background.paper' }}>
      {heads.map((d, i) => compact ? (
        <Typography key={d} sx={{ py: 2, textAlign: 'center', fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600' }}>{dayjs(d).format('dd')}</Typography>
      ) : (
        <Box key={d} sx={{ height: 56, p: 2, display: 'flex', alignItems: 'flex-start', bgcolor: isWeekend(d) ? gray[50] : 'background.paper', borderBottom: line, borderRight: i < 6 ? line : 0 }}>
          <Typography sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, color: 'grey.700' }}>{cap(dayjs(d).format('ddd').replace('.', ''))}</Typography>
        </Box>
      ))}
      {cells.map((d, i) => {
        const own = inMonth(d);
        const content = own && <MyDayChip day={dayOf(d)} size={compact ? 'code' : 'full'} selected={d === selected} />;
        return (
          <Box key={d} {...(own ? pickable(d, onSelect) : {})} aria-label={own ? fmtLongDate(d) : undefined} aria-pressed={own ? d === selected : undefined}
            sx={{
              ...(own ? cellSx : {}), minWidth: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column',
              borderTop: line, borderLeft: i % 7 ? line : 0, bgcolor: own ? dayBg(d) : gray[50],
              ...(compact
                ? { height: 60, alignItems: 'center', gap: 1, py: 1.5 }
                // Desktop: the date on the left, the chip fills the rest of the row (Figma 9636:101814).
                : { height: 64, flexDirection: 'row', alignItems: 'stretch', gap: 2, p: 2, '& > :first-of-type': { alignSelf: 'flex-start' } }),
            }}>
            <DateBadge date={d} size={compact ? 22 : 24} muted={!own} />
            {content}
          </Box>
        );
      })}
    </Box>
  );
}
