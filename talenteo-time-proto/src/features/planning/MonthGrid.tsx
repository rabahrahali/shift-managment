import type { ReactNode } from 'react';
import { Fragment, useEffect, useRef } from 'react';
import { Box, Checkbox, Tooltip, Typography } from '@mui/material';
import { Flag01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { brand, brandTint, gray } from '../../theme';
import { HOLIDAYS, TODAY, fmtDuration, isWeekend } from '../../domain/time';
import { cellView, monthHours, restAlert } from '../../domain/planning';
import type { CellView, PlanningIndex } from '../../domain/planning';
import type { Employee } from '../../data/types';
import MonthCell from './MonthCell';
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
const EMPLOYEE_COL = 176;
const DAY_COL = 26;
const HOURS_COL = 80;

/** Month grid: one narrow column per day with shift codes, monthly hours on the right. */
export default function MonthGrid({ employees, days, idx, onCell, onPaint, onDay, footer, groups }: Props) {
  const { selection, pending, paintId, checked, collapsed, set } = usePlanningUi();
  const groupList = groups ?? [{ key: '', label: '', short: '', count: employees.length, employees }];
  const painting = useRef(false);
  useEffect(() => {
    const stop = () => { painting.current = false; };
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, []);

  // Only a day selection (click on the column header) highlights the whole column; a cell selection highlights the cell alone.
  const activeDate = selection?.type === 'day' ? selection.date : undefined;
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const allChecked = employees.length > 0 && employees.every((e) => checked.includes(e.id));
  const someChecked = !allChecked && employees.some((e) => checked.includes(e.id));
  const colBg = (d: string) => (d === activeDate ? brandTint : HOLIDAYS[d] ? gray[50] : 'transparent');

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
              <Box component="th" sx={{ ...th, ...stickySx, zIndex: 3, pl: 4, textAlign: 'left' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Checkbox sx={{ p: 0 }} checked={allChecked} indeterminate={someChecked} inputProps={{ 'aria-label': 'Sélectionner tous les employés' }}
                    onChange={() => set({ checked: allChecked || someChecked ? [] : employees.map((e) => e.id) })} />
                  Employé
                </Box>
              </Box>
              {days.map((d) => {
                const today = d === TODAY;
                const holiday = HOLIDAYS[d];
                const header = (
                  <Box component="th" key={d} onClick={() => onDay(d)} tabIndex={0}
                    aria-label={`Voir la journée du ${dayjs(d).format('dddd D MMMM')}${today ? ' (aujourd’hui)' : ''}${holiday ? ` (${holiday})` : ''}`}
                    aria-current={today ? 'date' : undefined}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDay(d); } }}
                    sx={{
                      ...th, p: 0, position: 'relative', textAlign: 'center', cursor: 'pointer', borderLeft: `1px solid ${gray[100]}`, bgcolor: colBg(d),
                      borderBottom: th.borderBottom,
                      '&:hover': { bgcolor: brandTint }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                    }}>
                    <Box sx={{ color: today ? 'brand.text' : isWeekend(d) ? 'grey.400' : 'grey.500', fontWeight: today ? 700 : 600, lineHeight: '18px' }}>{dayjs(d).format('dd')}</Box>
                    <Box sx={{
                      mx: 'auto', mt: 0.5, width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center',
                      fontWeight: 600, color: today ? 'common.white' : 'grey.700', bgcolor: today ? 'primary.main' : 'transparent',
                    }}>
                      {dayjs(d).format('DD')}
                    </Box>
                    {holiday && <Box component={Flag01} sx={{ position: 'absolute', top: 4, right: 2, width: 9, height: 9, color: 'grey.500' }} />}
                  </Box>
                );
                return holiday ? <Tooltip key={d} title={`Jour férié · ${holiday}`}>{header}</Tooltip> : header;
              })}
              <Box component="th" sx={{ ...th, textAlign: 'right', pr: 4 }}>Heures</Box>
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
                  <Box component="td" sx={{ ...stickySx, pl: 4, pr: 2, height: 52 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
                      <Checkbox sx={{ p: 0 }} checked={checked.includes(emp.id)} onChange={() => set({ checked: toggle(checked, emp.id) })} inputProps={{ 'aria-label': `Sélectionner ${emp.name}` }} />
                      <EmployeeAvatar name={emp.name} src={emp.avatarUrl} size={28} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }} noWrap>{emp.name}</Typography>
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{emp.role} · {emp.team}</Typography>
                      </Box>
                    </Box>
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
                          p: '2px 1px', verticalAlign: 'middle', borderLeft: `1px solid ${gray[100]}`, bgcolor: colBg(date),
                          cursor: paintId ? (canPaint ? 'copy' : 'not-allowed') : 'pointer',
                          '&:hover > *': { filter: 'brightness(0.96)' }, '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
                        }}
                      >
                        <MonthCell view={view} selected={selected} conflict={!!restAlert(idx, emp, date)} />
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
