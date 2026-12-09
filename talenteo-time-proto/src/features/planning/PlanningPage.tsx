import { useEffect, useMemo, useRef } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { CalendarPlus01, Send01, XClose } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftPalette from '../../components/ShiftPalette';
import { useIsMobile, useIsWideDesktop } from '../../hooks/useIsMobile';
import { useUiStore } from '../../store/useUiStore';
import { beginHistoryBatch, endHistoryBatch, useAppStore } from '../../store/useAppStore';
import { brand, focusRing } from '../../theme';
import { fmtDate, monthDays, weekDays } from '../../domain/time';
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

export default function PlanningPage() {
  const isMobile = useIsMobile();
  const wide = useIsWideDesktop();
  const { shifts, schedule, absences, employees, assignments } = useAppStore();
  const ui = usePlanningUi();
  const { view, weekStart, month, selection, paintId, pending, search, filters, set } = ui;
  const barRef = useRef<HTMLDivElement>(null);

  const idx = useMemo(() => buildIndex({ shifts, schedule, absences }), [shifts, schedule, absences]);
  const days = view === 'month' ? monthDays(month) : weekDays(weekStart);
  const lastDay = days[days.length - 1];
  const drafts = schedule.filter((e) => e.status === 'draft').length;
  const assigned = new Set(currentAssignments(assignments).map((a) => a.employeeId));
  const withoutPlanning = employees.filter((e) => !assigned.has(e.id));

  const visible = employees.filter((e) => {
    const q = search.trim().toLowerCase();
    return (!q || `${e.name} ${e.matricule}`.toLowerCase().includes(q))
      && (!filters.site || e.site === filters.site)
      && (!filters.department || e.department === filters.department)
      && (!filters.team || e.team === filters.team)
      && (!filters.withoutPlanning || !assigned.has(e.id));
  });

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

  // The + of an empty cell points to the assignment bar instead of opening the panel:
  // the shift picked next is assigned to that cell, then paint mode continues.
  const openCell = (emp: Employee, date: string, v?: CellView) => {
    if (v?.kind === 'unplanned') {
      set({ pending: { employeeId: emp.id, date }, selection: null, paintId: null });
      barRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
  const pendingName = pending && employees.find((e) => e.id === pending.employeeId)?.name;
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
  const grid = isMobile
    ? (view === 'month'
      ? <MobileMonth employees={visible} days={days} idx={idx} onDay={onDay} onCell={onMobileCell} />
      : <MobileDayList employees={visible} days={days} idx={idx} onDay={onDay} onCell={onMobileCell} />)
    : (view === 'month'
      ? <MonthGrid employees={visible} days={days} idx={idx} onCell={openCell} onPaint={paint} onDay={onDay} />
      : <WeekGrid employees={visible} days={days} idx={idx} onCell={openCell} onPaint={paint} onDay={onDay} />);
  // From 1440px the panel docks next to the page (the sidebar collapses to make room);
  // below, it floats over the grid so the header and toolbar keep their layout.
  const panelOpen = !!selection && wide;
  const setPanelDocked = useUiStore((s) => s.setPanelDocked);
  useEffect(() => { setPanelDocked(panelOpen); }, [panelOpen, setPanelDocked]);
  useEffect(() => () => setPanelDocked(false), [setPanelDocked]);

  return (
    <Box>
      <PageHeader
        title="Planning"
        actions={(
          <>
            {!isMobile && <DraftStatus short={!wide || panelOpen} />}
            <Button variant="outlined" startIcon={<CalendarPlus01 />} sx={{ flex: isMobile ? 1 : 'none', whiteSpace: 'nowrap', ...(isMobile && { px: 3 }) }} onClick={() => set({ assign: { open: true, key: Date.now() } })}>Affecter un modèle</Button>
            <Button variant="contained" startIcon={<Send01 />} disabled={!drafts} onClick={() => set({ publishOpen: true })} sx={{ flex: isMobile ? 1 : 'none' }}>
              Publier
            </Button>
            {isMobile && <DraftStatus />}
          </>
        )}
      />
      <PlanningToolbar employees={employees} withoutPlanning={withoutPlanning.length} />

      <Box ref={barRef} sx={{
        border: 1, borderColor: paintId || pending ? brand.focus : 'grey.200', borderRadius: '12px', p: isMobile ? 3 : '12px 16px', mb: isMobile ? 4 : 6,
        transition: 'border-color 150ms, box-shadow 150ms', boxShadow: pending ? focusRing : 'none',
        ...(pending && { animation: 'tal-bar-pulse 1.2s ease-out 2', '@keyframes tal-bar-pulse': { '0%': { boxShadow: '0 0 0 0 var(--tal-brand-ring)' }, '60%': { boxShadow: '0 0 0 8px var(--tal-brand-ring)' }, '100%': { boxShadow: focusRing } } }),
      }}>
        {/* Fixed-height title row: entering or leaving paint mode never moves the layout. */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, height: 20, mb: 2 }}>
          <Typography variant="subtitle2" noWrap sx={{ minWidth: 0 }}>
            Affecter un horaire
            {pending && (
              <Box component="span" sx={{ fontWeight: 500, color: 'brand.text' }}>
                {' '}· {pendingName}, {fmtDate(pending.date, 'ddd D MMM')}
              </Box>
            )}
          </Typography>
          {(paintShift || pending) && (
            <Button size="small" variant="outlined" startIcon={<XClose />} onClick={() => set({ paintId: null, pending: null })}
              sx={{ flexShrink: 0, height: 32, py: 0, px: '10px', my: '-6px', fontSize: 14, color: 'grey.700', borderColor: 'grey.300', bgcolor: 'background.paper', '& .MuiButton-startIcon svg': { width: 16, height: 16 } }}>
              {pending ? 'Annuler' : 'Terminer'}
            </Button>
          )}
        </Box>
        <ShiftPalette shifts={shifts.filter((s) => s.active && !s.archived)} value={paintId} onChange={pickShift} visible={isMobile ? 2 : !wide || panelOpen ? 5 : 6} compact={isMobile} />
      </Box>
      {grid}
      {paintShift && !isMobile && <PaintCursor key={paintShift.id} shift={paintShift} />}

      <CellPanel
        employee={selection?.type === 'cell' ? employees.find((e) => e.id === selection.employeeId) ?? null : null}
        date={selection?.date ?? ''}
        idx={idx}
        until={lastDay}
        onClose={close}
      />
      <DayPanel date={selection?.type === 'day' ? selection.date : null} employees={visible} idx={idx} onClose={close} />
      <AssignModelDialog key={ui.assign.key} open={ui.assign.open} initialStart={ui.assign.startDate} until={lastDay} onClose={() => set({ assign: { ...ui.assign, open: false } })} />
      <PublishDialog open={ui.publishOpen} onClose={() => set({ publishOpen: false })} />
    </Box>
  );
}
