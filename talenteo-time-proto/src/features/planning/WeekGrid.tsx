import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef } from 'react';
import { Box, Checkbox, Typography } from '@mui/material';
import dayjs from 'dayjs';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { brand, brandTint, gray } from '../../theme';
import { TODAY, fmtDuration, isWeekend, fmtDayHeader } from '../../domain/time';
import { cellView, restAlert, weekHours } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import { punchMark } from '../../domain/punches';
import { usePunchStore } from '../../store/usePunchStore';
import GridCell from './GridCell';
import Legend from './Legend';
import { usePlanningUi } from './usePlanningUi';
import GroupHeader from './GroupHeader';
import type { EmployeeGroup } from './grouping';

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
  const { selection, pending, paintId, checked, collapsed, set } = usePlanningUi();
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
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const allChecked = employees.length > 0 && employees.every((e) => checked.includes(e.id));
  const someChecked = !allChecked && employees.some((e) => checked.includes(e.id));

  const stickySx = { position: 'sticky', left: 0, zIndex: 2, bgcolor: 'background.paper', borderRight: `1px solid ${gray[200]}` } as const;
  const th = { height: 56, px: 2, borderBottom: `1px solid ${gray[200]}`, textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'grey.500', whiteSpace: 'nowrap' } as const;

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper' }}>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table" sx={{ width: '100%', minWidth: 1040, borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed', userSelect: paintId ? 'none' : 'auto' }}>
          <colgroup>
            <col style={{ width: 240 }} />
            {days.map((d) => <col key={d} />)}
            <col style={{ width: 88 }} />
          </colgroup>
          <thead>
            <tr>
              <Box component="th" sx={{ ...th, ...stickySx, zIndex: 3, pl: 4 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Checkbox sx={{ p: 0 }} checked={allChecked} indeterminate={someChecked} inputProps={{ 'aria-label': 'Sélectionner tous les employés' }}
                    onChange={() => set({ checked: allChecked || someChecked ? [] : employees.map((e) => e.id) })} />
                  Employé
                </Box>
              </Box>
              {days.map((d) => {
                const today = d === TODAY;
                const active = d === activeDate;
                return (
                  <Box component="th" key={d} onClick={() => onDay(d)} tabIndex={0} aria-label={`Voir la journée du ${dayjs(d).format('dddd D MMMM')}`}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d); } }}
                    aria-current={today ? 'date' : undefined}
                    sx={{
                      ...th, cursor: 'pointer', borderLeft: `1px solid ${gray[100]}`, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                      bgcolor: active ? brandTint : 'background.paper', '&:hover': { bgcolor: brandTint },
                    }}>
                    <Box sx={{ color: today ? 'brand.text' : 'grey.700', fontWeight: today ? 700 : 500 }}>{fmtDayHeader(d)}</Box>
                    {today ? (
                      <Box component="span" sx={{ display: 'inline-block', mt: 0.5, px: 1.5, borderRadius: 999, bgcolor: brand.main, color: 'common.white', fontSize: 11, fontWeight: 600, lineHeight: '18px' }}>
                        Aujourd’hui
                      </Box>
                    ) : (
                      <Box sx={{ color: 'grey.500', fontWeight: 400 }}>{isWeekend(d) ? 'Week-end' : ' '}</Box>
                    )}
                  </Box>
                );
              })}
              <Box component="th" sx={{ ...th, textAlign: 'right', pr: 4 }}>Heures</Box>
            </tr>
          </thead>
          <tbody>
            {groupList.map((g) => (
              <Fragment key={g.key || 'all'}>
              {g.key && <GroupHeader group={g} colSpan={days.length + 2} />}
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
                        <Box component="td" sx={{ ...stickySx, pl: 4, pr: 2, height: 60 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0 }}>
                            <Checkbox sx={{ p: 0 }} checked={checked.includes(emp.id)} onChange={() => set({ checked: toggle(checked, emp.id) })} inputProps={{ 'aria-label': `Sélectionner ${emp.name}` }} />
                            <EmployeeAvatar name={emp.name} src={emp.avatarUrl} size={32} />
                            <Box sx={{ minWidth: 0 }}>
                              <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }} noWrap>{emp.name}</Typography>
                              <Typography variant="body2" color="text.secondary" noWrap>{emp.role} · {emp.team}</Typography>
                            </Box>
                          </Box>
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
                              sx={{ p: 1, verticalAlign: 'top', borderLeft: `1px solid ${gray[100]}`, cursor: paintId ? (canPaint ? 'copy' : 'not-allowed') : 'pointer', bgcolor: date === activeDate ? brandTint : 'transparent', '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 } }}
                            >
                              <GridCell view={view} selected={selected} conflict={!!restAlert(idx, emp, date)} span={span}
                                punch={view.kind === 'shift' ? punchMark(emp, date, view.shifts, manual[`${emp.id}_${date}`]) : undefined} />
                            </Box>
                          );
                        })}
                        <Box component="td" sx={{ pr: 4, textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <Typography variant="subtitle2" sx={{ color: h.worked > h.target ? 'warning.dark' : 'grey.900' }}>{fmtDuration(h.worked)}</Typography>
                          <Typography variant="caption" color="text.secondary">/ {fmtDuration(h.target)}</Typography>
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
