import { useMemo, useState } from 'react';
import { Box, Button, IconButton, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Calendar, CalendarCheck01, CalendarHeart01, CalendarMinus01, Check, ChevronLeft, ChevronRight, Clock, Flag01, Users01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import type { KeyboardEvent, ReactNode } from 'react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { buildIndex } from '../../domain/planning';
import { CURRENT_USER } from '../../domain/history';
import {
  HOLIDAYS, TODAY, addDays, addMonths, fmtBreak, fmtDuration, fmtLongDate, fmtMonth, fmtRange,
  fmtWeekRange, monthDays, shiftRanges, startOfMonth, sundayOf, weekDays, workedMin,
} from '../../domain/time';
import type { Absence, Shift } from '../../data/types';
import { brand, brandTint, gray, status } from '../../theme';
import { absenceTone, fmtAbsenceDates } from '../../components/absenceStyle';
import { ME_ID, myDay, myDayLabel } from './myDay';
import type { MyDay } from './myDay';
import MyDayChip from './MyDayChip';

type View = 'week' | 'month';

const line = `1px solid ${gray[200]}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Holidays are tinted; weekends stay white (Figma Mon planning 10089:313934). */
const dayBg = (d: string) => (HOLIDAYS[d] ? gray[100] : 'background.paper');
const DETAIL_WIDTH = 320;

/**
 * "Mon planning" (employee space): the employee's own published schedule, read-only.
 * Week (one row per day) or month calendar, with the chosen day's detail next to it (under it on a phone).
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
  const calendar = view === 'week'
    ? <WeekAgenda days={weekDays(weekStart)} {...calendarProps} />
    : <MonthCalendar month={month} compact={isMobile} {...calendarProps} />;
  const detail = <DayDetail key={selected} employeeId={me.id} date={selected} day={dayOf(selected)} team={me.team} isMobile={isMobile} />;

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
        {isMobile ? <>{calendar}{detail}</> : (
          <Box sx={{ display: 'grid', gridTemplateColumns: `minmax(0, 1fr) ${DETAIL_WIDTH}px`, gap: 4, alignItems: 'start' }}>
            {calendar}
            <Box sx={{ position: 'sticky', top: 16 }}>{detail}</Box>
          </Box>
        )}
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

/** "06:00 – 14:00" */
const spaced = (s: Shift) => fmtRange(s).replace(/–/g, ' – ');
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;
/** Time between the end of one shift and the start of the next (split day). */
const breakBetween = (shifts: Shift[]) => {
  const r = shifts.flatMap((s) => shiftRanges(s)).sort((a, b) => a[0] - b[0]);
  return r.slice(1).reduce((sum, [a], i) => sum + Math.max(0, a - r[i][1]), 0);
};
const shortDay = (d: string) => cap(dayjs(d).format('ddd D').replace('.', ''));

function LeaveDetails({ absence }: { absence: Absence }) {
  const single = absence.from === absence.to;
  const pending = absence.status === 'pending';
  const balance = absence.balanceAfter;
  return (
    <>
      <Detail icon={<CalendarHeart01 />} label="Type" value={single ? `${absence.type} · journée entière` : absence.type} />
      {single
        ? <Detail icon={<Calendar />} label="Décompte" value={`${plural(absence.daysCounted, 'jour')} décompté${absence.daysCounted > 1 ? 's' : ''}`} />
        : <Detail icon={<Calendar />} label="Période" value={`${shortDay(absence.from)} → ${shortDay(absence.to)} ${dayjs(absence.to).format('MMM')} · ${plural(absence.daysCounted, 'jour')} décomptés`} />}
      {pending
        ? <Detail icon={<Clock />} label="Statut" value={`En attente de validation par ${CURRENT_USER}`} />
        : absence.validatedBy && <Detail icon={<Check />} label="Validé par" value={`${absence.validatedBy}${absence.validatedOn ? ` · le ${dayjs(absence.validatedOn).format('D MMM YYYY')}` : ''}`} />}
      {balance !== undefined && (
        <Detail icon={<CalendarCheck01 />} label={pending ? 'Solde après validation' : 'Solde après congé'} value={`${plural(balance, 'jour')} restant${balance > 1 ? 's' : ''}`} />
      )}
    </>
  );
}

function DayDetail({ employeeId, date, day, team, isMobile }: { employeeId: string; date: string; day: MyDay; team: string; isMobile: boolean }) {
  const [confirm, setConfirm] = useState(false);
  const multi = day.kind === 'shift' && day.shifts.length > 1;
  const when = date === TODAY ? 'Aujourd’hui' : cap(dayjs(date).format('dddd D'));
  const leave = day.kind === 'leave';
  const title = leave ? cap(fmtLongDate(date)) : multi ? `${when} · ${day.shifts.length} horaires` : `${when} · ${myDayLabel(day)}`;
  const worked = day.kind === 'shift' ? day.shifts.reduce((sum, s) => sum + workedMin(s), 0) : 0;
  const lead = day.kind === 'shift'
    ? !multi && <ShiftChip code={day.shifts[0].code} color={day.shifts[0].color} size="compact" sx={{ minWidth: 36, height: 24 }} />
    : day.kind !== 'none' && day.kind !== 'leave' && <DayStatusChip status={day.kind} iconOnly sx={{ width: 36, minHeight: 24, px: 0, py: 0.5, flexShrink: 0 }} />;
  const badge = multi ? <StatusBadge tone="gray">{fmtDuration(worked)}</StatusBadge>
    : null;
  // Leave: the full date as title, then the type and its status (Figma 10089:314062).
  const sub = day.kind === 'leave' ? (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 14, lineHeight: '20px', color: 'grey.600' }}>
      {day.absence.type}
      {day.absence.status === 'pending' ? <StatusBadge tone="warning">En attente</StatusBadge> : <StatusBadge tone="success">Validé</StatusBadge>}
    </Box>
  ) : <Typography sx={{ fontSize: 14, lineHeight: '20px', color: 'grey.600' }}>{fmtLongDate(date)}</Typography>;
  const teamRow = <Detail icon={<Users01 />} label="Équipe" value={`${team} · ${CURRENT_USER} (responsable)`} />;

  const cancel = () => {
    if (day.kind !== 'leave') return;
    useAppStore.getState().cancelAbsence(employeeId, day.absence.from);
    setConfirm(false);
    toast.success('Demande annulée', `${day.absence.type} du ${dayjs(day.absence.from).format('D')} au ${dayjs(day.absence.to).format('D MMM')} : la demande est retirée.`);
  };

  return (
    <Box component="section" aria-label="Détail du jour" sx={{ border: line, borderRadius: '12px', bgcolor: 'background.paper', p: isMobile ? 4 : 5, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 3, minWidth: 0 }}>
        {lead}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontSize: 16, lineHeight: '24px', fontWeight: 600, color: 'grey.900' }}>{title}</Typography>
          {sub}
        </Box>
        {badge && <Box sx={{ flexShrink: 0 }}>{badge}</Box>}
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {day.kind === 'shift' && (multi ? (
          <>
            {day.shifts.map((s) => (
              <Box key={s.id} sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
                <ShiftChip code={s.code} color={s.color} size="compact" sx={{ minWidth: 36, height: 24 }} />
                <Box sx={{ fontSize: 14, lineHeight: '20px' }}>
                  <Box sx={{ color: 'grey.600' }}>{s.name}</Box>
                  <Box sx={{ color: 'grey.700', fontWeight: 500 }}>{spaced(s)} · {fmtDuration(workedMin(s))}</Box>
                </Box>
              </Box>
            ))}
            <Detail icon={<Calendar />} label="Temps de travail" value={`${fmtDuration(worked)} · coupure de ${fmtDuration(breakBetween(day.shifts))}`} />
            {teamRow}
          </>
        ) : (
          <>
            <Detail icon={<Clock />} label="Horaire" value={`${spaced(day.shifts[0])}${day.shifts[0].breakMin ? ` · pause ${fmtBreak(day.shifts[0].breakMin)}` : ''}`} />
            <Detail icon={<Calendar />} label="Temps de travail" value={fmtDuration(worked)} />
            {teamRow}
          </>
        ))}
        {day.kind === 'leave' && <LeaveDetails absence={day.absence} />}
        {day.kind === 'holiday' && <><Detail icon={<Flag01 />} label="Jour férié" value={day.name} />{teamRow}</>}
        {(day.kind === 'rest' || day.kind === 'none') && teamRow}
      </Box>
      {day.kind === 'leave' && day.absence.status === 'pending' && (
        <>
          <Button variant="outlined" color="inherit" fullWidth onClick={() => setConfirm(true)}>Annuler la demande</Button>
          <ConfirmDialog
            open={confirm}
            onClose={() => setConfirm(false)}
            icon={<CalendarMinus01 />}
            tone="error"
            confirmTone="error"
            title="Annuler la demande ?"
            text={`${day.absence.type} du ${dayjs(day.absence.from).format('D')} au ${dayjs(day.absence.to).format('D MMM')} : la demande sera retirée et ${CURRENT_USER} n’aura plus à la valider.`}
            confirmLabel="Annuler la demande"
            cancelLabel="Garder"
            onConfirm={cancel}
          />
        </>
      )}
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

function DateBadge({ date, size, font, muted }: { date: string; size: number; font: number; muted?: boolean }) {
  const today = date === TODAY;
  return (
    <Box sx={{
      width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0,
      fontSize: font, lineHeight: '18px', fontWeight: today || font === 12 ? 600 : 500,
      color: today ? 'common.white' : muted ? 'grey.500' : 'grey.700', bgcolor: today ? 'primary.main' : 'transparent',
    }}>
      {dayjs(date).format('D')}
    </Box>
  );
}

/** Week (desktop and phone): one row per day, the date on the left, chips one under the other (Figma 10089:313936). */
function WeekAgenda({ days, dayOf, selected, onSelect }: CalendarProps & { days: string[] }) {
  return (
    <Box sx={{ border: line, borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      {days.map((d, i) => {
        // A selected leave day tints its date column instead of ringing the band (Figma 10089:314200).
        const leaveSelected = d === selected && dayOf(d).kind === 'leave';
        return (
        <Box key={d} {...pickable(d, onSelect)} aria-label={fmtLongDate(d)} aria-pressed={d === selected} aria-current={d === TODAY ? 'date' : undefined}
          sx={{ ...cellSx, display: 'flex', minHeight: 64, bgcolor: dayBg(d), borderBottom: i < 6 ? line : 0 }}>
          <Box sx={{ width: 56, flexShrink: 0, borderRight: line, bgcolor: leaveSelected ? brandTint : 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.5, px: 0.5, py: 1 }}>
            <Typography sx={{ fontSize: 12, lineHeight: '18px', color: d === TODAY ? 'brand.text' : 'grey.600' }}>{dayjs(d).format('dd')}</Typography>
            <DateBadge date={d} size={24} font={12} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, px: 1, py: 1.5, display: 'flex', alignItems: 'center' }}>
            <MyDayChip day={dayOf(d)} size="row" selected={d === selected && !leaveSelected} />
          </Box>
        </Box>
        );
      })}
    </Box>
  );
}

/**
 * One cell's piece of a leave band: the band runs across the days of the week row (each piece bleeds into the cell
 * padding and over the column line), with the type and its status on the first piece only (desktop).
 */
function LeavePiece({ absence: a, date, compact }: { absence: Absence; date: string; compact: boolean }) {
  const dow = dayjs(date).day();
  const start = date === a.from || dow === 0 || dayjs(date).date() === 1;
  const end = date === a.to || dow === 6 || dayjs(date).add(1, 'day').date() === 1;
  const pending = a.status === 'pending';
  const c = pending ? status.warning : absenceTone(a.type);
  const stripe = `color-mix(in srgb, ${c.bg} 55%, ${c.border})`;
  const pad = compact ? 4 : 8;
  const r = '6px';
  return (
    <Box aria-label={`${a.type}${pending ? ' · en attente' : ''}`} sx={{
      position: 'relative', zIndex: 1, height: compact ? 24 : 48, minWidth: 0,
      ml: start ? 0 : `-${pad + 1}px`, mr: end ? 0 : `-${pad}px`,
      border: `1px solid ${c.border}`, borderLeftWidth: start ? 1 : 0, borderRightWidth: end ? 1 : 0,
      borderRadius: `${start ? r : 0} ${end ? r : 0} ${end ? r : 0} ${start ? r : 0}`,
      // Fixed attachment keeps the stripes continuous from one piece to the next.
      background: `repeating-linear-gradient(-45deg, ${c.bg} 0 5px, ${stripe} 5px 8.5px) fixed`,
      display: 'flex', flexDirection: 'column', justifyContent: 'center', px: start ? 2.5 : 0,
      fontSize: 12, lineHeight: '18px', color: gray[900], whiteSpace: 'nowrap', overflow: 'hidden',
    }}>
      {start && !compact && (
        <>
          <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>Congé</Box>
          <Box sx={{ color: pending ? gray[900] : gray[600], overflow: 'hidden', textOverflow: 'ellipsis' }}>{pending ? 'En attente' : fmtAbsenceDates(a).replace(/ ?– ?/, ' – ')}</Box>
        </>
      )}
    </Box>
  );
}

/** Month: Sunday → Saturday weeks; days of the next/previous month are greyed and empty (Figma 10089:315023). */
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
      {heads.map((d, i) => (
        <Box key={d} sx={{
          height: compact ? 32 : 40, px: compact ? 0.5 : 2, display: 'flex', alignItems: 'center', justifyContent: compact ? 'center' : 'flex-start',
          borderRight: i < 6 ? line : 0,
        }}>
          <Typography sx={{ fontSize: 12, lineHeight: '18px', color: 'grey.600' }}>
            {compact ? dayjs(d).format('dd') : cap(dayjs(d).format('ddd').replace('.', ''))}
          </Typography>
        </Box>
      ))}
      {cells.map((d, i) => {
        const own = inMonth(d);
        const day = own ? dayOf(d) : null;
        return (
          <Box key={d} {...(own ? pickable(d, onSelect) : {})} aria-label={own ? fmtLongDate(d) : undefined} aria-pressed={own ? d === selected : undefined}
            aria-current={d === TODAY ? 'date' : undefined}
            sx={{
              ...(own ? cellSx : {}), minWidth: 0, display: 'flex', flexDirection: 'column',
              borderTop: line, borderLeft: i % 7 ? line : 0, bgcolor: own ? dayBg(d) : gray[50],
              ...(compact ? { minHeight: 64, gap: 1, p: 1 } : { minHeight: 94, gap: 1.5, p: 2 }),
            }}>
            <Box sx={{ display: 'flex', justifyContent: compact ? 'center' : 'flex-start' }}>
              <DateBadge date={d} size={compact ? 20 : 24} font={compact ? 12 : 14} muted={!own} />
            </Box>
            {day && (day.kind === 'leave'
              ? <LeavePiece absence={day.absence} date={d} compact={compact} />
              : <MyDayChip day={day} size={compact ? 'code' : 'stack'} selected={d === selected} />)}
          </Box>
        );
      })}
    </Box>
  );
}
