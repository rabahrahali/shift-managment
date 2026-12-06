import { useEffect, useMemo, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { CalendarPlus01, Send01, XClose } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftPalette from '../../components/ShiftPalette';
import Placeholder from '../../components/Placeholder';
import { SIDE_PANEL_WIDTH } from '../../components/SidePanel';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { brand } from '../../theme';
import { weekDays } from '../../domain/time';
import { buildIndex } from '../../domain/planning';
import type { CellView } from '../../domain/planning';
import { currentAssignments } from '../../domain/usage';
import { REST } from '../../data/types';
import type { Employee } from '../../data/types';
import PlanningToolbar from './PlanningToolbar';
import WeekGrid from './WeekGrid';
import MobileDayList from './MobileDayList';
import CellPanel from './CellPanel';
import DayPanel from './DayPanel';
import AssignModelDialog from './AssignModelDialog';
import PublishDialog from './PublishDialog';
import { usePlanningUi } from './usePlanningUi';

export default function PlanningPage() {
  const isMobile = useIsMobile();
  const { shifts, schedule, absences, employees, assignments } = useAppStore();
  const ui = usePlanningUi();
  const { weekStart, selection, paintId, search, filters, set } = ui;
  const [view, setView] = useState<'week' | 'month'>('week');

  const idx = useMemo(() => buildIndex({ shifts, schedule, absences }), [shifts, schedule, absences]);
  const days = weekDays(weekStart);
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
      ui.set(ui.paintId ? { paintId: null } : { selection: null });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openCell = (emp: Employee, date: string) => set({ selection: { type: 'cell', employeeId: emp.id, date } });
  const paint = (emp: Employee, date: string, v: CellView) => {
    if (!paintId) return;
    const already = paintId === REST ? v.kind === 'rest' : v.kind === 'shift' && v.shifts.length === 1 && v.shifts[0].id === paintId;
    if (!already) useAppStore.getState().setDay(emp.id, date, paintId === REST ? { kind: 'rest', shiftIds: [] } : { kind: 'shift', shiftIds: [paintId] });
  };
  const close = () => set({ selection: null });
  const paintShift = shifts.find((s) => s.id === paintId);
  const panelOpen = !!selection && !isMobile;

  return (
    <Box sx={{ pr: panelOpen ? `${SIDE_PANEL_WIDTH - 16}px` : 0, transition: 'padding 200ms' }}>
      <PageHeader
        title="Planning"
        actions={(
          <>
            <Button variant="outlined" startIcon={<CalendarPlus01 />} onClick={() => set({ assign: { open: true, key: Date.now() } })}>Affecter un modèle</Button>
            <Button variant="contained" startIcon={<Send01 />} disabled={!drafts} onClick={() => set({ publishOpen: true })} sx={{ flex: isMobile ? 1 : 'none' }}>
              Publier{drafts ? ` (${drafts})` : ''}
            </Button>
          </>
        )}
      />
      <PlanningToolbar employees={employees} withoutPlanning={withoutPlanning.length} view={view} onView={setView} />

      {view === 'month' ? <Placeholder text="La vue Mois est bientôt disponible. Utilisez la vue Semaine pour tester les parcours." /> : (
        <>
          <Box sx={{ border: 1, borderColor: paintId ? brand.focus : 'grey.200', borderRadius: '12px', p: isMobile ? 3 : 4, mb: 4, transition: 'border-color 150ms' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="subtitle2">Affecter un horaire</Typography>
              {paintShift && (
                <Button size="small" variant="text" startIcon={<XClose />} onClick={() => set({ paintId: null })}>Terminer</Button>
              )}
            </Box>
            <ShiftPalette shifts={shifts.filter((s) => s.active && !s.archived)} value={paintId} onChange={(id) => set({ paintId: id, selection: null })} visible={isMobile ? 2 : 6} compact={isMobile} />
            {paintShift && (
              <Typography variant="caption" sx={{ display: 'block', mt: 2, color: 'brand.text' }}>
                Mode affectation : « {paintShift.name} ». {isMobile ? 'Touchez' : 'Cliquez ou glissez sur'} les cellules pour l’affecter en brouillon. Échap pour terminer.
              </Typography>
            )}
          </Box>
          {isMobile
            ? <MobileDayList employees={visible} days={days} idx={idx} onDay={(d) => set({ selection: { type: 'day', date: d } })}
                onCell={(emp, date, v) => (paintId ? paint(emp, date, v) : openCell(emp, date))} />
            : <WeekGrid employees={visible} days={days} idx={idx} onCell={openCell} onPaint={paint} onDay={(d) => set({ selection: { type: 'day', date: d }, paintId: null })} />}
        </>
      )}

      <CellPanel
        employee={selection?.type === 'cell' ? employees.find((e) => e.id === selection.employeeId) ?? null : null}
        date={selection?.date ?? ''}
        idx={idx}
        until={days[6]}
        onClose={close}
        onViewDay={() => selection && set({ selection: { type: 'day', date: selection.date } })}
      />
      <DayPanel date={selection?.type === 'day' ? selection.date : null} employees={visible} idx={idx} onClose={close} />
      <AssignModelDialog key={ui.assign.key} open={ui.assign.open} initialStart={ui.assign.startDate} until={days[6]} onClose={() => set({ assign: { ...ui.assign, open: false } })} />
      <PublishDialog open={ui.publishOpen} onClose={() => set({ publishOpen: false })} />
    </Box>
  );
}
