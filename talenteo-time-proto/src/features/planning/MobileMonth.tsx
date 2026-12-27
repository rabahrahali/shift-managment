import { Box, ButtonBase, Typography } from '@mui/material';
import dayjs from 'dayjs';
import HeadcountTile from '../../components/HeadcountTile';
import type { ReactNode } from 'react';
import { brandTint, gray, status } from '../../theme';
import { HOLIDAYS, TODAY, isWeekend } from '../../domain/time';
import { cellView, dayAlerts, restAlert } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import AlertCard from './AlertCard';
import DayEmployeeList from './DayEmployeeList';
import { usePlanningUi } from './usePlanningUi';
import type { EmployeeGroup } from './grouping';

interface Props {
  employees: Employee[];
  days: string[]; // every day of the month
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
  onDay: (date: string) => void;
  groups?: EmployeeGroup[];
  /** Pagination, at the bottom of the employee card (under the legend). */
  footer?: ReactNode;
}

const dots = [
  { key: 'unplanned', label: 'Non planifié', color: status.warning.solid },
  { key: 'conflict', label: 'Conflit', color: status.error.solid },
  { key: 'absence', label: 'Absence', color: status.success.solid },
] as const;
type DotKey = (typeof dots)[number]['key'];

const Dot = ({ color }: { color: string }) => <Box component="span" sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: color, display: 'inline-block' }} />;

/** Mobile month: a calendar with status dots, then the chosen day's employees and alerts. Tap the chosen day again for its panel. */
export default function MobileMonth({ employees, days, idx, onCell, onDay, groups, footer }: Props) {
  const { mobileDay, set } = usePlanningUi();
  const day = days.includes(mobileDay) ? mobileDay : days.includes(TODAY) ? TODAY : days[0];
  const lead = dayjs(days[0]).day(); // weeks start on Sunday
  const weekdays = Array.from({ length: 7 }, (_, i) => dayjs(days[0]).day(i).format('dd'));

  const flags = (d: string): DotKey[] => {
    const views = employees.map((e) => cellView(idx, e, d));
    const out: DotKey[] = [];
    if (views.some((v) => v.kind === 'unplanned')) out.push('unplanned');
    if (employees.some((e) => restAlert(idx, e, d))) out.push('conflict');
    if (views.some((v) => v.kind === 'leave')) out.push('absence');
    return out;
  };

  const views = employees.map((e) => cellView(idx, e, day));
  const planned = views.filter((v) => v.kind === 'shift').length;
  const absent = views.filter((v) => v.kind === 'leave').length;
  const unplanned = views.filter((v) => v.kind === 'unplanned').length;
  const alerts = dayAlerts(idx, employees, day);
  const title = dayjs(day).format('dddd D MMMM');

  return (
    <>
      <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
        {/* Figma "Month grid" (9411:95365): 30 px weekday row, 48 px cells ruled top/right, date 24 px, 4 px dots. */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', height: 30, pt: 2 }}>
          {weekdays.map((w) => <Box key={w} sx={{ textAlign: 'center', fontSize: 12, lineHeight: '18px', color: 'grey.500' }}>{w}</Box>)}
        </Box>
        <Box role="grid" aria-label="Jours du mois" sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {Array.from({ length: lead }, (_, i) => <Box key={`b${i}`} sx={{ borderRight: 1, borderTop: 1, borderColor: 'grey.200' }} />)}
          {days.map((d, i) => {
            const on = d === day;
            const f = flags(d);
            const col = (lead + i) % 7;
            return (
              <ButtonBase
                key={d} role="gridcell" aria-selected={on}
                aria-label={`${dayjs(d).format('dddd D MMMM')}${HOLIDAYS[d] ? `, ${HOLIDAYS[d]}` : ''}${f.length ? ` : ${f.map((k) => dots.find((x) => x.key === k)!.label.toLowerCase()).join(', ')}` : ''}`}
                onClick={() => (on ? onDay(d) : set({ mobileDay: d }))}
                sx={{
                  flexDirection: 'column', justifyContent: 'center', gap: '3px', height: 48, pt: 1, pb: 1.5,
                  borderRight: col < 6 ? `1px solid ${gray[200]}` : 0, borderTop: `1px solid ${gray[200]}`,
                  bgcolor: on ? brandTint : isWeekend(d) || HOLIDAYS[d] ? gray[50] : 'transparent',
                }}
              >
                <Box sx={{
                  width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600,
                  bgcolor: d === TODAY ? 'brand.solid' : 'transparent', color: d === TODAY ? 'common.white' : 'grey.700',
                }}>{dayjs(d).format('D')}</Box>
                <Box sx={{ display: 'flex', gap: '2px', height: 4 }}>
                  {f.map((k) => <Dot key={k} color={dots.find((x) => x.key === k)!.color} />)}
                </Box>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', gap: 4, mt: 2, mb: 5, flexWrap: 'wrap' }}>
        {dots.map((x) => (
          <Box key={x.key} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, fontSize: 12, color: 'grey.600' }}><Dot color={x.color} />{x.label}</Box>
        ))}
      </Box>

      <Typography variant="h3" sx={{ mb: 3 }}>{title.charAt(0).toUpperCase() + title.slice(1)}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2, mb: 3 }}>
        <HeadcountTile label="Planifiés" value={planned} />
        <HeadcountTile label="Absents" value={absent} variant="success" />
        <HeadcountTile label="Non planifiés" value={unplanned} variant="warning" />
      </Box>
      <DayEmployeeList groups={groups} employees={employees} day={day} idx={idx} onCell={onCell} header footer={footer} />

      {alerts.length > 0 && (
        <>
          <Typography variant="subtitle2" sx={{ mt: 6, mb: 3 }}>Alertes du jour</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {alerts.map((a) => <AlertCard key={`${a.employeeId}-${a.title}`} alert={a} />)}
          </Box>
        </>
      )}
    </>
  );
}
