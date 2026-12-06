import { useState } from 'react';
import { Badge, Box, Button, ButtonBase, IconButton, MenuItem, Popover, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { AlertTriangle, ChevronDown, ChevronLeft, ChevronRight, FilterLines } from '@untitled-ui/icons-react';
import SearchField from '../../components/SearchField';
import { useIsMobile } from '../../hooks/useIsMobile';
import { status } from '../../theme';
import { TODAY, addDays, fmtWeekRange } from '../../domain/time';
import type { Employee } from '../../data/types';
import { usePlanningUi } from './usePlanningUi';

interface Props { employees: Employee[]; withoutPlanning: number; view: 'week' | 'month'; onView: (v: 'week' | 'month') => void }

const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b, 'fr'));

export default function PlanningToolbar({ employees, withoutPlanning, view, onView }: Props) {
  const isMobile = useIsMobile();
  const { weekStart, search, filters, set } = usePlanningUi();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = [filters.site, filters.department, filters.team].filter(Boolean).length;

  const goWeek = (start: string) => set({ weekStart: start, mobileDay: start, selection: null });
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

  const warning = withoutPlanning > 0 && (
    <ButtonBase
      onClick={() => set({ filters: { ...filters, withoutPlanning: !filters.withoutPlanning } })}
      aria-pressed={filters.withoutPlanning}
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 1.5, px: 2.5, height: 28, borderRadius: 999, fontSize: 12, fontWeight: 500,
        bgcolor: status.warning.bg, color: status.warning.text, border: `1px solid ${filters.withoutPlanning ? status.warning.text : status.warning.border}`,
      }}
    >
      <AlertTriangle width={14} height={14} />{withoutPlanning} employé{withoutPlanning > 1 ? 's' : ''} sans planning
    </ButtonBase>
  );

  const dateNav = (
    <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', height: 40, overflow: 'hidden', flex: isMobile ? 1 : 'none' }}>
      <IconButton aria-label="Semaine précédente" onClick={() => goWeek(addDays(weekStart, -7))} sx={{ borderRadius: 0, color: 'grey.700' }}><ChevronLeft /></IconButton>
      <Box sx={{ flex: 1, display: 'grid', placeItems: 'center', px: 4, borderLeft: 1, borderRight: 1, borderColor: 'grey.300', fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>{fmtWeekRange(weekStart)}</Box>
      <IconButton aria-label="Semaine suivante" onClick={() => goWeek(addDays(weekStart, 7))} sx={{ borderRadius: 0, color: 'grey.700' }}><ChevronRight /></IconButton>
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
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: 4 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 3 }}>
        <SearchField value={search} onChange={(v) => set({ search: v })} placeholder={isMobile ? 'Nom ou matricule' : 'Rechercher un employé ou un matricule'} sx={isMobile ? { flex: 1 } : { flex: '1 1 220px', minWidth: 220, maxWidth: 320 }} />
        {filterButton}
        {!isMobile && warning}
        {!isMobile && <Box sx={{ ml: 'auto' }}>{dateNav}</Box>}
        {!isMobile && <Button variant="outlined" onClick={() => goWeek(TODAY)}>Aujourd’hui</Button>}
        {!isMobile && viewToggle}
      </Box>
      {isMobile && (
        <>
          <Box sx={{ display: 'flex', gap: 2 }}>{dateNav}<Button variant="outlined" onClick={() => goWeek(TODAY)}>Aujourd’hui</Button></Box>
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
