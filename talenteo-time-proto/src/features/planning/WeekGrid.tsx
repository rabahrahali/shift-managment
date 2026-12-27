import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import dayjs from 'dayjs';
import { brand, brandTint, gray } from '../../theme';
import { HOLIDAYS, TODAY, isWeekend, fmtMonthShort, fmtWeekday } from '../../domain/time';
import { cellView, restAlert, weekHours } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import { punchMark } from '../../domain/punches';
import { usePunchStore } from '../../store/usePunchStore';
import GridCell from './GridCell';
import EmployeeCell from './EmployeeCell';
import Legend from './Legend';
import { usePlanningUi } from './usePlanningUi';
import GroupHeader from './GroupHeader';
import type { EmployeeGroup } from './grouping';
import { spanFill } from './columnFill';

interface Props {
  employees: Employee[];
  days: string[];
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

/** Week grid: sticky employee column, one column per day, hours column */
export default function WeekGrid({ employees, days, idx, onCell, onPaint, onDay, footer, groups }: Props) {
  const { selection, pending, paintId, collapsed } = usePlanningUi();
  const groupList = groups ?? [{ key: '', label: '', short: '', count: employees.length, employees }];
  const manual = usePunchStore((s) => s.manual);
  const painting = useRef(false);
  useEffect(() => {
    const stop = () => { painting.current = false; };
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, []);

  // Only a day selection (click on the column header) highlights the whole column; a cell selection highlights the cell alone.
  const activeDate = selection?.type === 'day' ? selection.date : undefined;
  // Public holidays are grey (header and cells); weekends stay white (rest days show the Repos chip).
  const colBg = (d: string) => (d === activeDate ? brandTint : HOLIDAYS[d] ? gray[100] : 'transparent');

  const stickySx = { position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper', borderRight: `1px solid ${gray[200]}` } as const;
  const th = { height: 56, px: 2, py: '6px', borderBottom: `1px solid ${gray[200]}`, textAlign: 'left', fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap' } as const;

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ width: '100%', minWidth: 1000, borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', userSelect: paintId ? 'none' : 'auto' }}>
          <colgroup>
            <col style={{ width: 240 }} />
            {days.map((d) => <col key={d} />)}
          </colgroup>
          <thead>
            <tr>
              <Box component="th" sx={{ ...th, ...stickySx, zIndex: 3, px: 6, fontWeight: 500, color: 'grey.600' }}>Employé</Box>
              {days.map((d) => {
                const today = d === TODAY;
                const holiday = HOLIDAYS[d];
                // "Schedule day header" · Week: date, then a note (Aujourd'hui, Férié · name, Week-end).
                const note = today ? 'Aujourd’hui' : holiday ? `Férié · ${holiday}` : isWeekend(d) ? 'Week-end' : '';
                return (
                  <Box component="th" key={d} onClick={() => onDay(d)} tabIndex={0} aria-label={`Voir la journée du ${dayjs(d).format('dddd D MMMM')}`}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d); } }}
                    aria-current={today ? 'date' : undefined}
                    sx={{
                      ...th, position: 'relative', cursor: 'pointer', borderLeft: `1px solid ${gray[200]}`, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                      bgcolor: colBg(d), '&:hover': { bgcolor: brandTint },
                    }}>
                    {/* "Dim 15 nov.": weekday and month regular, the date number semibold (in a brand circle today). */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: 24, fontWeight: 400, color: today ? 'brand.fg' : 'grey.600', whiteSpace: 'nowrap' }}>
                      <span>{fmtWeekday(d)}</span>
                      <Box component="span" sx={{
                        fontWeight: 600, ...(today
                          ? { minWidth: 24, height: 24, px: '6px', borderRadius: '999px', bgcolor: 'brand.solid', color: '#fff', display: 'grid', placeItems: 'center' }
                          : { color: 'grey.700' }),
                      }}>{dayjs(d).format('D')}</Box>
                      <span>{fmtMonthShort(d)}</span>
                    </Box>
                    {note && <Box sx={{ fontWeight: 400, color: today ? 'brand.fg' : 'grey.600', overflow: 'hidden', textOverflow: 'ellipsis' }}>{note}</Box>}
                  </Box>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {groupList.map((g) => (
              <Fragment key={g.key || 'all'}>
              {g.key && <GroupHeader group={g} colSpan={days.length + 1} />}
              {!collapsed.includes(g.key) && g.employees.map((emp) => {
                    const h = weekHours(idx, emp, days);
                    const cells: { date: string; view: CellView; span: number }[] = [];
                    for (const d of days) {
                      const view = cellView(idx, emp, d);
                      const last = cells[cells.length - 1];
                      if (view.kind === 'leave' && last?.view.kind === 'leave' && last.view.absence === view.absence) last.span++;
                      else cells.push({ date: d, view, span: 1 });
                    }
                    return (
                      <Box component="tr" key={emp.id} sx={{ '& > td': { borderBottom: `1px solid ${gray[200]}` }, '&:last-of-type > td': { borderBottom: 0 } }}>
                        <Box component="td" sx={{ ...stickySx, px: 6, py: 4, verticalAlign: 'top' }}>
                          <EmployeeCell emp={emp} hours={h} unplanned={cells.every((c) => c.view.kind === 'unplanned')} />
                        </Box>
                        {cells.map(({ date, view, span }) => {
                          const selected = (selection?.type === 'cell' && selection.employeeId === emp.id && date === selection.date) || (pending?.employeeId === emp.id && pending.date === date);
                          const canPaint = !!paintId && paintable(view);
                          return (
                            <Box
                              component="td" key={date} colSpan={span} data-cell={`${emp.id}_${date}`} data-paint={paintId ? (canPaint ? 'ok' : 'no') : undefined} tabIndex={0}
                              aria-label={`${emp.name}, ${dayjs(date).format('dddd D MMMM')}`}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (paintId) { if (canPaint) onPaint(emp, date, view); } else onCell(emp, date, view); } }}
                              onMouseDown={() => { if (canPaint) { painting.current = true; onPaint(emp, date, view); } }}
                              onMouseEnter={() => { if (canPaint && painting.current) onPaint(emp, date, view); }}
                              onClick={() => !paintId && onCell(emp, date, view)}
                              sx={{ px: 1, py: 1.5, verticalAlign: 'top', borderLeft: `1px solid ${gray[200]}`, cursor: paintId ? (canPaint ? 'copy' : 'not-allowed') : 'pointer', ...spanFill(days, colBg, date, span), '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 } }}
                            >
                              <GridCell view={view} selected={selected} conflict={!!restAlert(idx, emp, date)}
                                punch={view.kind === 'shift' ? punchMark(emp, date, view.shifts, manual[`${emp.id}_${date}`]) : undefined} />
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
