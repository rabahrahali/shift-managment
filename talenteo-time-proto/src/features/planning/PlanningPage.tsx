import { useEffect, useMemo, useState } from 'react';
import { Box, Button, IconButton, Tooltip } from '@mui/material';
import { CalendarPlus01, Send01 } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftSelect from '../../components/ShiftSelect';
import TablePagination from '../../components/TablePagination';
import { useIsMobile, useIsWideDesktop } from '../../hooks/useIsMobile';
import { useUiStore } from '../../store/useUiStore';
import { beginHistoryBatch, endHistoryBatch, useAppStore } from '../../store/useAppStore';
import { monthDays, weekDays } from '../../domain/time';
import { shadows } from '../../theme';
import { buildIndex } from '../../domain/planning';
import type { CellView } from '../../domain/planning';
import { currentAssignments } from '../../domain/usage';
import { REST } from '../../data/types';
import type { Employee } from '../../data/types';
import PlanningToolbar from './PlanningToolbar';
import WeekGrid from './WeekGrid';
import MobileDayList from './MobileDayList';
import MonthGrid from './MonthGrid';
import MobileMonth from './MobileMonth';
import CellPanel from './CellPanel';
import DayPanel from './DayPanel';
import AssignModelDialog from './AssignModelDialog';
import PublishDialog from './PublishDialog';
import DraftStatus from './DraftStatus';
import PaintCursor from './PaintCursor';
import { usePlanningUi } from './usePlanningUi';
import { groupEmployees, sortForGrouping } from './grouping';

export default function PlanningPage() {
  const isMobile = useIsMobile();
  const wide = useIsWideDesktop();
  const { shifts, schedule, absences, employees, assignments } = useAppStore();
  const ui = usePlanningUi();
  const { view, weekStart, month, selection, paintId, pending, search, filters, set } = ui;
  const [selectOpen, setSelectOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const idx = useMemo(() => buildIndex({ shifts, schedule, absences }), [shifts, schedule, absences]);
  const days = view === 'month' ? monthDays(month) : weekDays(weekStart);
  const lastDay = days[days.length - 1];
  const drafts = schedule.filter((e) => e.status === 'draft').length;
  const assigned = new Set(currentAssignments(assignments).map((a) => a.employeeId));
  const withoutPlanning = employees.filter((e) => !assigned.has(e.id));

  const visible = sortForGrouping(employees.filter((e) => {
    const q = search.trim().toLowerCase();
    return (!q || `${e.name} ${e.matricule}`.toLowerCase().includes(q))
      && (!filters.site || e.site === filters.site)
      && (!filters.department || e.department === filters.department)
      && (!filters.team || e.team === filters.team)
      && (!filters.withoutPlanning || !assigned.has(e.id));
  }), ui.groupBy);

  useEffect(() => {
    // Escape leaves paint mode first, then closes the side panel (dialogs handle their own Escape).
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return;
      const ui = usePlanningUi.getState();
      if (ui.assign.open || ui.publishOpen) return;
      ui.set(ui.pending ? { pending: null } : ui.paintId ? { paintId: null } : { selection: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    // Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z): undo / redo planning edits, except while typing or in a dialog.
    const onKey = (ev: KeyboardEvent) => {
      if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
      const k = ev.key.toLowerCase();
      const redo = k === 'y' || (k === 'z' && ev.shiftKey);
      if (k !== 'z' && !redo) return;
      const t = ev.target as HTMLElement | null;
      if (t?.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return;
      ev.preventDefault();
      const store = useAppStore.getState();
      if (redo) store.redo(); else store.undo();
    };
    // A paint drag is one undo step: the batch ends when the pointer is released.
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerup', endHistoryBatch);
    window.addEventListener('keyup', endHistoryBatch);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerup', endHistoryBatch);
      window.removeEventListener('keyup', endHistoryBatch);
    };
  }, []);

  // The + of an empty cell opens the shift select instead of the panel:
  // the shift picked next is assigned to that cell, then paint mode continues.
  const openCell = (emp: Employee, date: string, v?: CellView) => {
    if (v?.kind === 'unplanned') {
      set({ pending: { employeeId: emp.id, date }, selection: null, paintId: null });
      setSelectOpen(true);
      return;
    }
    set({ selection: { type: 'cell', employeeId: emp.id, date }, pending: null });
  };
  const pickShift = (id: string | null) => {
    if (id && pending) {
      beginHistoryBatch();
      useAppStore.getState().setDay(pending.employeeId, pending.date, id === REST ? { kind: 'rest', shiftIds: [] } : { kind: 'shift', shiftIds: [id] });
      endHistoryBatch();
    }
    set({ paintId: id, selection: null, pending: null });
  };
  // Closing the list without a pick cancels the pending cell.
  const onSelectOpen = (o: boolean) => { setSelectOpen(o); if (!o && usePlanningUi.getState().pending) set({ pending: null }); };
  const paint = (emp: Employee, date: string, v: CellView) => {
    // Leave days and days outside the contract can't be painted (the mobile lists rely on this too).
    if (!paintId || v.kind === 'leave' || v.kind === 'outOfContract') return;
    const already = paintId === REST ? v.kind === 'rest' : v.kind === 'shift' && v.shifts.length === 1 && v.shifts[0].id === paintId;
    if (already) return;
    beginHistoryBatch();
    useAppStore.getState().setDay(emp.id, date, paintId === REST ? { kind: 'rest', shiftIds: [] } : { kind: 'shift', shiftIds: [paintId] });
  };
  const close = () => set({ selection: null });
  const paintShift = shifts.find((s) => s.id === paintId);
  const onDay = (d: string) => set({ selection: { type: 'day', date: d }, paintId: null });
  const onMobileCell = (emp: Employee, date: string, v: CellView) => (paintId ? paint(emp, date, v) : openCell(emp, date, v));
  // Pagination of the employee rows (search / filters can shrink the list: clamp the page).
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const pageEmployees = visible.slice(current * pageSize, (current + 1) * pageSize);
  const groups = groupEmployees(pageEmployees, visible, ui.groupBy);
  const pagination = visible.length > 0 && (
    <TablePagination page={current} pageSize={pageSize} total={visible.length} onPageChange={setPage} pageSizes={[5, 10, 25, 50]}
      onPageSizeChange={(s) => { setPageSize(s); setPage(0); }} />
  );
  const grid = isMobile
    ? (
      <>
        {view === 'month'
          ? <MobileMonth groups={groups} employees={pageEmployees} days={days} idx={idx} onDay={onDay} onCell={onMobileCell} footer={pagination} />
          : <MobileDayList groups={groups} employees={pageEmployees} days={days} idx={idx} onDay={onDay} onCell={onMobileCell} />}
        {pagination && view !== 'month' && <Box sx={{ mt: 4, border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: 'background.paper', '& > *': { borderTop: 0 } }}>{pagination}</Box>}
      </>
    )
    : (view === 'month'
      ? <MonthGrid groups={groups} employees={pageEmployees} days={days} idx={idx} onCell={openCell} onPaint={paint} onDay={onDay} footer={pagination} />
      : <WeekGrid groups={groups} employees={pageEmployees} days={days} idx={idx} onCell={openCell} onPaint={paint} onDay={onDay} footer={pagination} />);
  // From 1440px the panel docks next to the page (the sidebar collapses to make room);
  // below, it floats over the grid so the header and toolbar keep their layout.
  const panelOpen = !!selection && wide;
  const setPanelDocked = useUiStore((s) => s.setPanelDocked);
  useEffect(() => { setPanelDocked(panelOpen); }, [panelOpen, setPanelDocked]);
  useEffect(() => () => setPanelDocked(false), [setPanelDocked]);
  // Month view (Figma "Planning · Mois"): the sidebar collapses to its icon rail to give the 31 days room.
  const setWideContent = useUiStore((s) => s.setWideContent);
  useEffect(() => { setWideContent(view === 'month' && !isMobile); }, [view, isMobile, setWideContent]);
  useEffect(() => () => setWideContent(false), [setWideContent]);

  return (
    <Box>
      <PageHeader
        title="Planning"
        actions={(
          <>
            <DraftStatus short={!wide || panelOpen} />
            {isMobile ? (
              // Mobile (Figma): draft pill + history left, icon-only "Affecter un modèle" and a small Publier right.
              <Box sx={{ display: 'flex', gap: 2, ml: 'auto' }}>
                <Tooltip title="Affecter un modèle" arrow>
                  <IconButton aria-label="Affecter un modèle" onClick={() => set({ assign: { open: true, key: Date.now() } })}
                    sx={{ width: 36, height: 36, borderRadius: '8px', border: 1, borderColor: 'grey.300', bgcolor: 'background.paper', color: 'grey.700', boxShadow: shadows.xs, '& svg': { width: 20, height: 20 } }}>
                    <CalendarPlus01 />
                  </IconButton>
                </Tooltip>
                <Button variant="contained" size="small" disabled={!drafts} onClick={() => set({ publishOpen: true })} sx={{ height: 36 }}>Publier</Button>
              </Box>
            ) : (
              <>
                <Button variant="outlined" startIcon={<CalendarPlus01 />} sx={{ whiteSpace: 'nowrap' }} onClick={() => set({ assign: { open: true, key: Date.now() } })}>Affecter un modèle</Button>
                <Button variant="contained" startIcon={<Send01 />} disabled={!drafts} onClick={() => set({ publishOpen: true })}>
                  Publier
                </Button>
              </>
            )}
          </>
        )}
      />
      <PlanningToolbar
        compact={panelOpen}
        employees={employees}
        withoutPlanning={withoutPlanning.length}
        shiftSelect={(
          <ShiftSelect
            shifts={shifts.filter((s) => s.active && !s.archived)}
            value={paintId}
            onChange={pickShift}
            open={selectOpen}
            onOpenChange={onSelectOpen}
            attention={!!pending}
            sx={paintId ? (isMobile ? { width: '100%' } : { width: 240, flexShrink: 0 }) : (isMobile ? { alignSelf: 'flex-start' } : undefined)}
          />
        )}
      />

      {grid}
      {paintShift && !isMobile && <PaintCursor key={paintShift.id} shift={paintShift} />}

      <CellPanel
        employee={selection?.type === 'cell' ? employees.find((e) => e.id === selection.employeeId) ?? null : null}
        date={selection?.date ?? ''}
        idx={idx}
        onClose={close}
      />
      <DayPanel date={selection?.type === 'day' ? selection.date : null} employees={visible} idx={idx} onClose={close} />
      <AssignModelDialog key={ui.assign.key} open={ui.assign.open} initialStart={ui.assign.startDate} until={lastDay} onClose={() => set({ assign: { ...ui.assign, open: false } })} />
      <PublishDialog open={ui.publishOpen} onClose={() => set({ publishOpen: false })} />
    </Box>
  );
}
