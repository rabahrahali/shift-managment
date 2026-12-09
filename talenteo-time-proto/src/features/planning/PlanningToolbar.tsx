import { useState } from 'react';
import { Badge, Box, Button, ButtonBase, IconButton, MenuItem, Popover, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, FilterLines } from '@untitled-ui/icons-react';
import SearchField from '../../components/SearchField';
import { useIsMobile, useIsWideDesktop } from '../../hooks/useIsMobile';
import { status } from '../../theme';
import { TODAY, addDays, addMonths, fmtMonth, fmtWeekRange, startOfMonth, sundayOf } from '../../domain/time';
import type { Employee } from '../../data/types';
import { usePlanningUi } from './usePlanningUi';

interface Props { employees: Employee[]; withoutPlanning: number }

const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b, 'fr'));

export default function PlanningToolbar({ employees, withoutPlanning }: Props) {
  const isMobile = useIsMobile();
  const wide = useIsWideDesktop();
  const { view, weekStart, month, mobileDay, selection, search, filters, set } = usePlanningUi();
  // Less room (≤1279px, or side panel docked): the warning shrinks to its count so the toolbar stays on one line.
  const tight = !isMobile && (!wide || !!selection);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = [filters.site, filters.department, filters.team].filter(Boolean).length;

  const goWeek = (start: string) => set({ weekStart: start, mobileDay: start, selection: null });
  const goMonth = (m: string) => set({ month: m, mobileDay: m === startOfMonth(TODAY) ? TODAY : m, selection: null });
  const goToday = () => set({ weekStart: sundayOf(TODAY), month: startOfMonth(TODAY), mobileDay: TODAY, selection: null });
  const step = (n: number) => (view === 'month' ? goMonth(addMonths(month, n)) : goWeek(addDays(weekStart, 7 * n)));
  // Switching view keeps the same dates in sight: the chosen day (or the week) decides the month, and back.
  const onView = (v: 'week' | 'month') => {
    if (v === view) return;
    const anchor = selection?.date ?? mobileDay;
    if (v === 'month') set({ view: v, month: startOfMonth(anchor >= weekStart && anchor <= addDays(weekStart, 6) ? anchor : addDays(weekStart, 3)) });
    else set({ view: v, weekStart: sundayOf(anchor.startsWith(month.slice(0, 7)) ? anchor : month) });
  };
  const select = (label: string, key: 'site' | 'department' | 'team', options: string[]) => (
    <TextField select label={label} value={filters[key]} onChange={(e) => set({ filters: { ...filters, [key]: e.target.value } })} fullWidth size="small">
      <MenuItem value="">Tous</MenuItem>
      {options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
    </TextField>
  );

  const filterButton = isMobile ? (
    <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Filtres" sx={{ border: 1, borderColor: 'grey.300', color: 'grey.700' }}>
      <Badge color="primary" variant="dot" invisible={!active}><FilterLines /></Badge>
    </IconButton>
  ) : (
    <Button variant="outlined" endIcon={<ChevronDown />} onClick={(e) => setAnchor(e.currentTarget)}>Filtres{active ? ` (${active})` : ''}</Button>
  );

  const warningLabel = `${withoutPlanning} employé${withoutPlanning > 1 ? 's' : ''} sans planning`;
  const warning = withoutPlanning > 0 && (
    <Tooltip title={tight ? warningLabel : ''} arrow>
    <ButtonBase
      aria-label={tight ? warningLabel : undefined}
      onClick={() => set({ filters: { ...filters, withoutPlanning: !filters.withoutPlanning } })}
      aria-pressed={filters.withoutPlanning}
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 1.5, px: 2.5, height: 28, borderRadius: 999, fontSize: 12, fontWeight: 500,
        bgcolor: status.warning.bg, color: status.warning.text, border: `1px solid ${filters.withoutPlanning ? status.warning.text : status.warning.border}`,
      }}
    >
      <AlertTriangle width={14} height={14} />{tight ? withoutPlanning : warningLabel}
    </ButtonBase>
    </Tooltip>
  );

  const dateNav = (
    <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', height: 40, overflow: 'hidden', flex: isMobile ? 1 : 'none' }}>
      <IconButton aria-label={view === 'month' ? 'Mois précédent' : 'Semaine précédente'} onClick={() => step(-1)} sx={{ borderRadius: 0, color: 'grey.700' }}><ChevronLeft /></IconButton>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', px: 4, borderLeft: 1, borderRight: 1, borderColor: 'grey.300', fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>{view === 'month' ? fmtMonth(month) : fmtWeekRange(weekStart)}</Box>
      <IconButton aria-label={view === 'month' ? 'Mois suivant' : 'Semaine suivante'} onClick={() => step(1)} sx={{ borderRadius: 0, color: 'grey.700' }}><ChevronRight /></IconButton>
    </Box>
  );

  const viewToggle = (
    <ToggleButtonGroup exclusive value={view} onChange={(_, v) => v && onView(v)} size="small" fullWidth={isMobile}
      sx={{ height: 40, '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 600, px: 4, color: 'grey.700', borderColor: 'grey.300', '&.Mui-selected': { bgcolor: 'grey.50', color: 'grey.900' } } }}>
      <ToggleButton value="week">Semaine</ToggleButton>
      <ToggleButton value="month">Mois</ToggleButton>
    </ToggleButtonGroup>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: isMobile ? 4 : 6 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 3 }}>
        <SearchField value={search} onChange={(v) => set({ search: v })} placeholder={isMobile ? 'Nom ou matricule' : 'Rechercher un employé ou un matricule'} sx={isMobile ? { flex: 1 } : { flex: '1 1 200px', minWidth: tight ? 180 : 200, maxWidth: 320, mr: 1 }} />
        {filterButton}
        {!isMobile && warning}
        {!isMobile && <Box sx={{ ml: 'auto' }}>{dateNav}</Box>}
        {!isMobile && <Button variant="outlined" onClick={goToday}>Aujourd’hui</Button>}
        {!isMobile && viewToggle}
      </Box>
      {isMobile && (
        <>
          <Box sx={{ display: 'flex', gap: 2 }}>{dateNav}<Button variant="outlined" onClick={goToday}>Aujourd’hui</Button></Box>
          {viewToggle}
          {warning && <Box>{warning}</Box>}
        </>
      )}
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { p: 4, mt: 1, width: 300, display: 'flex', flexDirection: 'column', gap: 4 } } }}>
        {select('Établissement', 'site', uniq(employees.map((e) => e.site)))}
        {select('Département', 'department', uniq(employees.map((e) => e.department)))}
        {select('Équipe', 'team', uniq(employees.map((e) => e.team)))}
        <Button variant="text" onClick={() => set({ filters: { site: '', department: '', team: '', withoutPlanning: false } })}>Réinitialiser les filtres</Button>
      </Popover>
    </Box>
  );
}
