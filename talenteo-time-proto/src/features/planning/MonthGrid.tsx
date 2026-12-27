import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef } from 'react';
import { Box, Tooltip, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { brand, brandTint, gray, hatch } from '../../theme';
import { HOLIDAYS, TODAY } from '../../domain/time';
import { cellView, monthHours } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import MonthCell from './MonthCell';
import EmployeeCell from './EmployeeCell';
import Legend from './Legend';
import { usePlanningUi } from './usePlanningUi';
import GroupHeader from './GroupHeader';
import type { EmployeeGroup } from './grouping';
import { spanFill } from './columnFill';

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
// "Planning · Mois (aligné semaine)": same employee column and row height as the week, 48 px per day
// (the month scrolls sideways inside the card).
const EMPLOYEE_COL = 240;
const DAY_COL = 48;

/** Month grid: one column per day with shift codes, the month's hours under each employee. */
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
  // Public holidays are grey (header and cells); weekends stay white, like the week. The selected day wins.
  const colBg = (d: string) => (d === activeDate ? brandTint : HOLIDAYS[d] ? gray[100] : 'transparent');

  const stickySx = { position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper', borderRight: `1px solid ${gray[200]}` } as const;
  const th = { height: 56, borderBottom: `1px solid ${gray[200]}`, fontSize: 12, fontWeight: 600, color: 'grey.500', whiteSpace: 'nowrap' } as const;

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{
          width: '100%', minWidth: EMPLOYEE_COL + days.length * DAY_COL,
          borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', userSelect: paintId ? 'none' : 'auto',
        }}>
          <colgroup>
            <col style={{ width: EMPLOYEE_COL }} />
            {days.map((d) => <col key={d} />)}
          </colgroup>
          <thead>
            <tr>
              <Box component="th" sx={{ ...th, ...stickySx, zIndex: 3, px: 6, textAlign: 'left', fontWeight: 500, color: 'grey.600' }}>Employé</Box>
              {days.map((d) => {
                const today = d === TODAY;
                const holiday = HOLIDAYS[d];
                const header = (
                  <Box component="th" key={d} onClick={() => onDay(d)} tabIndex={0}
                    aria-label={`Voir la journée du ${dayjs(d).format('dddd D MMMM')}${today ? ' (aujourd’hui)' : ''}${holiday ? ` (${holiday})` : ''}`}
                    aria-current={today ? 'date' : undefined}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d); } }}
                    sx={{
                      ...th, p: 0, position: 'relative', textAlign: 'center', cursor: 'pointer', borderLeft: `1px solid ${gray[200]}`, bgcolor: colBg(d),
                      borderBottom: th.borderBottom,
                      '&:hover': { bgcolor: brandTint }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                    }}>
                    <Box sx={{ color: today ? 'brand.fg' : 'grey.600', fontWeight: 400, lineHeight: '18px' }}>{dayjs(d).format('dd')}</Box>
                    <Box sx={{
                      mx: 'auto', mt: '2px', width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center',
                      fontWeight: 600, color: today ? 'common.white' : 'grey.700', bgcolor: today ? 'brand.solid' : 'transparent', lineHeight: '18px',
                    }}>
                      {dayjs(d).format('DD')}
                    </Box>
                  </Box>
                );
                return holiday ? <Tooltip key={d} title={`Jour férié · ${holiday}`}>{header}</Tooltip> : header;
              })}
            </tr>
          </thead>
          <tbody>
            {groupList.map((g) => (
              <Fragment key={g.key || 'all'}>
              {g.key && <GroupHeader group={g} colSpan={days.length + 1} />}
              {!collapsed.includes(g.key) && g.employees.map((emp) => {
              const h = monthHours(idx, emp, days);
              // A leave spans its days in one band (as in the week).
              const cells: { date: string; view: CellView; span: number }[] = [];
              for (const d of days) {
                const view = cellView(idx, emp, d);
                const last = cells[cells.length - 1];
                if (view.kind === 'leave' && last?.view.kind === 'leave' && last.view.absence === view.absence) last.span++;
                else cells.push({ date: d, view, span: 1 });
              }
              return (
                <Box component="tr" key={emp.id} sx={{ '& > td': { borderBottom: `1px solid ${gray[200]}` }, '&:last-of-type > td': { borderBottom: 0 } }}>
                  <Box component="td" sx={{ ...stickySx, px: 6, py: 4, height: 90, verticalAlign: 'top' }}>
                    <EmployeeCell emp={emp} hours={h} unplanned={cells.every((c) => c.view.kind === 'unplanned')} />
                  </Box>
                  {cells.map(({ date, view, span }) => {
                    const selected = (selection?.type === 'cell' && selection.employeeId === emp.id && date === selection.date) || (pending?.employeeId === emp.id && pending.date === date);
                    const canPaint = !!paintId && paintable(view);
                    const out = view.kind === 'outOfContract';
                    return (
                      <Box
                        component="td" key={date} colSpan={span} data-cell={`${emp.id}_${date}`} data-paint={paintId ? (canPaint ? 'ok' : 'no') : undefined} tabIndex={0}
                        aria-label={`${emp.name}, ${dayjs(date).format('dddd D MMMM')}`}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (paintId) { if (canPaint) onPaint(emp, date, view); } else onCell(emp, date, view); } }}
                        onMouseDown={() => { if (canPaint) { painting.current = true; onPaint(emp, date, view); } }}
                        onMouseEnter={() => { if (canPaint && painting.current) onPaint(emp, date, view); }}
                        onClick={() => !paintId && onCell(emp, date, view)}
                        sx={{
                          // "Schedule cell · month": the chip sits at the top (16 px), 2 px from the sides.
                          pt: '16px', px: '2px', pb: '2px', height: 90, verticalAlign: 'top', borderLeft: `1px solid ${gray[200]}`,
                          ...spanFill(days, colBg, date, span), ...(out && { background: hatch }),
                          cursor: paintId ? (canPaint ? 'copy' : 'not-allowed') : 'pointer',
                          '&:hover > *': { filter: 'brightness(0.96)' }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                          ...(selected && out && { outline: `2px solid ${brand.focus}`, outlineOffset: -2 }),
                        }}
                      >
                        <MonthCell view={view} selected={selected} holiday={!!HOLIDAYS[date]} />
                      </Box>
                    );
                  })}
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
