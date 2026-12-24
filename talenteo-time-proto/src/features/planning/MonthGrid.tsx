import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef } from 'react';
import { Box, Tooltip, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { brand, brandTint, gray } from '../../theme';
import { HOLIDAYS, TODAY, fmtDuration, isWeekend } from '../../domain/time';
import { cellView, monthHours, restAlert } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import MonthCell from './MonthCell';
import EmployeeCell from './EmployeeCell';
import { hoursColor } from './hours';
import Legend from './Legend';
import { usePlanningUi } from './usePlanningUi';
import GroupHeader from './GroupHeader';
import type { EmployeeGroup } from './grouping';

interface Props {
  employees: Employee[];
  days: string[]; // every day of the month
  idx: PlanningIndex;
  onCell: (emp: Employee, date: string, view: CellView) => void;
  onPaint: (emp: Employee, date: string, view: CellView) => void;
  onDay: (date: string) => void;
  /** Rendered at the bottom of the card, under the legend (pagination). */
  footer?: ReactNode;
  /** Rows split by "Regrouper par"; all rows in one block when omitted. */
  groups?: EmployeeGroup[];
}

const paintable = (v: CellView) => v.kind !== 'leave' && v.kind !== 'outOfContract';
// Sized so a 31-day month fits at 1440px with the sidebar open (it scrolls sideways below that).
const EMPLOYEE_COL = 200;
const DAY_COL = 26;
const HOURS_COL = 72;

/** Month grid: one narrow column per day with shift codes, monthly hours on the right. */
export default function MonthGrid({ employees, days, idx, onCell, onPaint, onDay, footer, groups }: Props) {
  const { selection, pending, paintId, collapsed } = usePlanningUi();
  const groupList = groups ?? [{ key: '', label: '', short: '', count: employees.length, employees }];
  const painting = useRef(false);
  useEffect(() => {
    const stop = () => { painting.current = false; };
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, []);

  // Only a day selection (click on the column header) highlights the whole column; a cell selection highlights the cell alone.
  const activeDate = selection?.type === 'day' ? selection.date : undefined;
  // Holiday columns grey (header and cells), weekend cells a lighter grey; the selected day wins.
  const colBg = (d: string, cell = false) => (d === activeDate ? brandTint : HOLIDAYS[d] ? gray[100] : cell && isWeekend(d) ? gray[50] : 'transparent');

  const stickySx = { position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper', borderRight: `1px solid ${gray[200]}` } as const;
  const th = { height: 56, borderBottom: `1px solid ${gray[200]}`, fontSize: 12, fontWeight: 600, color: 'grey.500', whiteSpace: 'nowrap' } as const;

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{
          width: '100%', minWidth: EMPLOYEE_COL + days.length * DAY_COL + HOURS_COL,
          borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', userSelect: paintId ? 'none' : 'auto',
        }}>
          <colgroup>
            <col style={{ width: EMPLOYEE_COL }} />
            {days.map((d) => <col key={d} />)}
            <col style={{ width: HOURS_COL }} />
          </colgroup>
          <thead>
            <tr>
              <Box component="th" sx={{ ...th, ...stickySx, zIndex: 3, px: 3, textAlign: 'left', fontWeight: 500, color: 'grey.600' }}>Employé</Box>
              {days.map((d) => {
                const today = d === TODAY;
                const holiday = HOLIDAYS[d];
                const header = (
                  <Box component="th" key={d} onClick={() => onDay(d)} tabIndex={0}
                    aria-label={`Voir la journée du ${dayjs(d).format('dddd D MMMM')}${today ? ' (aujourd’hui)' : ''}${holiday ? ` (${holiday})` : ''}`}
                    aria-current={today ? 'date' : undefined}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d); } }}
                    sx={{
                      ...th, p: 0, position: 'relative', textAlign: 'center', cursor: 'pointer', borderLeft: `1px solid ${gray[200]}`, bgcolor: colBg(d), ...(d === activeDate && { boxShadow: `inset 0 -2px 0 ${brand.focus}` }),
                      borderBottom: th.borderBottom,
                      '&:hover': { bgcolor: brandTint }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                    }}>
                    <Box sx={{ color: today ? 'brand.text' : 'grey.600', fontWeight: 400, lineHeight: '18px' }}>{dayjs(d).format('dd')}</Box>
                    <Box sx={{
                      mx: 'auto', mt: '2px', width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center',
                      fontWeight: 600, color: today ? 'common.white' : 'grey.700', bgcolor: today ? 'brand.text' : 'transparent',
                    }}>
                      {dayjs(d).format('DD')}
                    </Box>
                  </Box>
                );
                return holiday ? <Tooltip key={d} title={`Jour férié · ${holiday}`}>{header}</Tooltip> : header;
              })}
              <Box component="th" sx={{ ...th, textAlign: 'right', pl: 2, pr: 3, fontWeight: 500, color: 'grey.600' }}>Heures</Box>
            </tr>
          </thead>
          <tbody>
            {groupList.map((g) => (
              <Fragment key={g.key || 'all'}>
              {g.key && <GroupHeader group={g} colSpan={days.length + 2} />}
              {!collapsed.includes(g.key) && g.employees.map((emp) => {
              const h = monthHours(idx, emp, days);
              return (
                <Box component="tr" key={emp.id} sx={{ '& > td': { borderBottom: `1px solid ${gray[200]}` }, '&:last-of-type > td': { borderBottom: 0 } }}>
                  <Box component="td" sx={{ ...stickySx, px: 3, height: 60 }}>
                    <EmployeeCell emp={emp} />
                  </Box>
                  {days.map((date) => {
                    const view = cellView(idx, emp, date);
                    const selected = (selection?.type === 'cell' && selection.employeeId === emp.id && date === selection.date) || (pending?.employeeId === emp.id && pending.date === date);
                    const canPaint = !!paintId && paintable(view);
                    return (
                      <Box
                        component="td" key={date} data-cell={`${emp.id}_${date}`} data-paint={paintId ? (canPaint ? 'ok' : 'no') : undefined} tabIndex={0}
                        aria-label={`${emp.name}, ${dayjs(date).format('dddd D MMMM')}`}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (paintId) { if (canPaint) onPaint(emp, date, view); } else onCell(emp, date, view); } }}
                        onMouseDown={() => { if (canPaint) { painting.current = true; onPaint(emp, date, view); } }}
                        onMouseEnter={() => { if (canPaint && painting.current) onPaint(emp, date, view); }}
                        onClick={() => !paintId && onCell(emp, date, view)}
                        sx={{
                          p: '2px', verticalAlign: 'middle', borderLeft: `1px solid ${gray[200]}`, bgcolor: colBg(date, true),
                          cursor: paintId ? (canPaint ? 'copy' : 'not-allowed') : 'pointer',
                          '&:hover > *': { filter: 'brightness(0.96)' }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                        }}
                      >
                        <MonthCell view={view} selected={selected} conflict={!!restAlert(idx, emp, date)} holiday={!!HOLIDAYS[date]} />
                      </Box>
                    );
                  })}
                  <Box component="td" title={`${fmtDuration(h.worked)} planifiées / ${fmtDuration(h.target)} au contrat`}
                    sx={{ pl: 2, pr: 3, textAlign: 'right', whiteSpace: 'nowrap', fontSize: 14, lineHeight: '20px', fontWeight: 600, color: hoursColor(h) }}>
                    {fmtDuration(h.worked)}
                  </Box>
                </Box>
              );
            })}</Fragment>
            ))}
          </tbody>
        </Box>
      </Box>
      {employees.length === 0 && (
        <Box sx={{ py: 12, textAlign: 'center' }}>
          <Typography variant="subtitle2">Aucun employé trouvé</Typography>
          <Typography variant="body2" color="text.secondary">Modifiez la recherche ou les filtres.</Typography>
        </Box>
      )}
      <Legend />
      {footer}
    </Box>
  );
}
