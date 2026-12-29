import { useState } from 'react';
import type { ReactNode } from 'react';
import { Badge, Box, Button, Divider, FormControlLabel, IconButton, Menu, MenuItem, Popover, Switch, TextField, Tooltip } from '@mui/material';
import { AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, FilterLines, SearchLg, Settings04 } from '@untitled-ui/icons-react';
import SearchField from '../../components/SearchField';
import { useIsMobile } from '../../hooks/useIsMobile';
import { shadows, status } from '../../theme';
import { TODAY, addDays, addMonths, fmtMonth, fmtWeekRange, startOfMonth, sundayOf } from '../../domain/time';
import type { Employee } from '../../data/types';
import { usePlanningUi } from './usePlanningUi';
import { GROUP_KEY, GROUP_OPTIONS } from './grouping';
import type { GroupBy } from './grouping';

interface Props {
  employees: Employee[];
  withoutPlanning: number;
  /** The "Sélecteur d’horaire", placed next to Filtres. */
  shiftSelect: ReactNode;
  /** Side panel docked: the search shrinks to an icon button (Figma "Planning · Jour sélectionné"). */
  compact?: boolean;
}

export const VIEW_KEY = 'talenteo-planning-view';

const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b, 'fr'));

export default function PlanningToolbar({ employees, withoutPlanning, shiftSelect, compact }: Props) {
  const isMobile = useIsMobile();
  const { view, weekStart, month, mobileDay, selection, search: search_, filters, groupBy, set } = usePlanningUi();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [viewAnchor, setViewAnchor] = useState<HTMLElement | null>(null);
  const [groupAnchor, setGroupAnchor] = useState<HTMLElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const active = [filters.site, filters.department, filters.team].filter(Boolean).length + Number(filters.withoutPlanning);

  const goWeek = (start: string) => set({ weekStart: start, mobileDay: start, selection: null });
  const goMonth = (m: string) => set({ month: m, mobileDay: m === startOfMonth(TODAY) ? TODAY : m, selection: null });
  const goToday = () => set({ weekStart: sundayOf(TODAY), month: startOfMonth(TODAY), mobileDay: TODAY, selection: null });
  const step = (n: number) => (view === 'month' ? goMonth(addMonths(month, n)) : goWeek(addDays(weekStart, 7 * n)));
  // Switching view keeps the same dates in sight: the chosen day (or the week) decides the month, and back.
  const onView = (v: 'week' | 'month') => {
    setViewAnchor(null);
    if (v === view) return;
    localStorage.setItem(VIEW_KEY, v); // the choice is remembered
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

  // Icon-only Filtres; the dot also flags employees without a planning.
  const filterButton = (
    <Tooltip title="Filtres">
      <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label={`Filtres${active ? ` (${active} actif${active > 1 ? 's' : ''})` : ''}`}
        sx={{ width: 40, height: 40, border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', boxShadow: shadows.xs, flexShrink: 0 }}>
        <Badge color={active ? 'primary' : 'warning'} variant="dot" invisible={!active && !withoutPlanning}><FilterLines width={20} height={20} /></Badge>
      </IconButton>
    </Tooltip>
  );

  // "Regrouper par": Aucun regroupement · Établissement · Département · Équipe.
  const onGroup = (g: GroupBy) => {
    setGroupAnchor(null);
    localStorage.setItem(GROUP_KEY, g); // the choice is remembered
    set({ groupBy: g, collapsed: [] });
  };
  const groupLabel = GROUP_OPTIONS.find((o) => o.value === groupBy)!.label;
  const groupButton = (
    <>
      <Tooltip title="Regrouper par">
        <IconButton onClick={(e) => setGroupAnchor(e.currentTarget)} aria-haspopup="menu" aria-expanded={!!groupAnchor} aria-label={`Regrouper par : ${groupLabel}`}
          sx={{ width: 40, height: 40, border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', boxShadow: shadows.xs, flexShrink: 0 }}>
          <Settings04 width={20} height={20} />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={groupAnchor} open={!!groupAnchor} onClose={() => setGroupAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: isMobile ? 'right' : 'left' }} transformOrigin={{ vertical: 'top', horizontal: isMobile ? 'right' : 'left' }}
        MenuListProps={{ 'aria-label': 'Regrouper par' }} slotProps={{ paper: { sx: { mt: 1, width: 240 } } }}>
        <Box sx={{ px: 4, pt: 2, pb: 1.5, fontSize: 12, lineHeight: '18px', fontWeight: 600, color: 'grey.600' }}>Regrouper par</Box>
        {GROUP_OPTIONS.map((o) => (
          <MenuItem key={o.value} selected={o.value === groupBy} onClick={() => onGroup(o.value)} sx={{ gap: 2, mx: 1.5, borderRadius: '6px', fontSize: 14, fontWeight: o.value === groupBy ? 600 : 500 }}>
            <Box sx={{ flex: 1 }}>{o.label}</Box>
            {o.value === groupBy && <Box component={Check} sx={{ width: 20, height: 20, color: 'brand.text' }} />}
          </MenuItem>
        ))}
      </Menu>
    </>
  );

  const dateNav = (
    <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', height: 40, overflow: 'hidden', flex: isMobile ? 1 : 'none', boxShadow: shadows.xs }}>
      <IconButton aria-label={view === 'month' ? 'Mois précédent' : 'Semaine précédente'} onClick={() => step(-1)} sx={{ borderRadius: 0, color: 'grey.700', px: 3 }}><ChevronLeft /></IconButton>
      <Box sx={{ flex: 1, minWidth: isMobile ? 0 : 150, display: 'grid', placeItems: 'center', px: 4, borderLeft: 1, borderRight: 1, borderColor: 'grey.300', fontSize: 14, fontWeight: 600, color: 'grey.700', whiteSpace: 'nowrap' }}>{view === 'month' ? fmtMonth(month) : fmtWeekRange(weekStart)}</Box>
      <IconButton aria-label={view === 'month' ? 'Mois suivant' : 'Semaine suivante'} onClick={() => step(1)} sx={{ borderRadius: 0, color: 'grey.700', px: 3 }}><ChevronRight /></IconButton>
    </Box>
  );

  // "Vue" menu: Semaine · Mois.
  const viewList = (
    <Menu anchorEl={viewAnchor} open={!!viewAnchor} onClose={() => setViewAnchor(null)}
      anchorOrigin={{ vertical: 'bottom', horizontal: isMobile ? 'left' : 'right' }} transformOrigin={{ vertical: 'top', horizontal: isMobile ? 'left' : 'right' }}
      slotProps={{ paper: { sx: { mt: 1, minWidth: 180 } } }}>
      {(['week', 'month'] as const).map((v) => (
        <MenuItem key={v} selected={v === view} onClick={() => onView(v)} sx={{ gap: 2, mx: 1, borderRadius: '6px', fontSize: 14, fontWeight: 500 }}>
          <Box sx={{ flex: 1 }}>{v === 'week' ? 'Semaine' : 'Mois'}</Box>
          {v === view && <Box component={Check} sx={{ width: 20, height: 20, color: 'brand.text' }} />}
        </MenuItem>
      ))}
    </Menu>
  );
  const viewMenu = (
    <>
      <Button variant="outlined" endIcon={<ChevronDown />} onClick={(e) => setViewAnchor(e.currentTarget)} aria-haspopup="menu" aria-label={`Vue : ${view === 'month' ? 'Mois' : 'Semaine'}`}
        // Fixed width (fits "Semaine"): switching to "Mois" never shifts the toolbar.
        sx={{ flexShrink: 0, justifyContent: 'space-between', ...(isMobile ? { flex: 1, justifyContent: 'center' } : { width: 112 }) }}>
        {view === 'month' ? 'Mois' : 'Semaine'}
      </Button>
      {viewList}
    </>
  );
  const narrow = '@media (max-width: 359px)';
  const today = <Button variant="outlined" onClick={goToday} sx={{ flexShrink: 0, ...(isMobile && { height: 36, px: 3, [narrow]: { px: 2 } }) }}>Aujourd’hui</Button>;

  // Mobile "Navigation" row (tightened under 360 px so it fits a 320 px phone): "Novembre 2026 ▾" (Choix de la vue: Semaine · Mois), ‹ ›, Aujourd’hui.
  const tertiary = { height: 36, borderRadius: '8px', color: 'grey.600', '&:hover': { bgcolor: 'grey.50' } } as const;
  const mobileNav = (
    <Box sx={{ display: 'flex', alignItems: 'center' }}>
      <Button onClick={(e) => setViewAnchor(e.currentTarget)} aria-haspopup="menu" aria-label={`Choix de la vue : ${view === 'month' ? 'Mois' : 'Semaine'}`}
        endIcon={<ChevronDown />} sx={{ ...tertiary, px: 3, fontSize: 15, fontWeight: 600, textTransform: 'none', whiteSpace: 'nowrap', flexShrink: 0, [narrow]: { px: 1.5, fontSize: 14 }, '& .MuiButton-endIcon': { ml: 1 } }}>
        {fmtMonth(view === 'month' ? month : mobileDay)}
      </Button>
      <Box sx={{ flex: 1, minWidth: 4 }} />
      <IconButton aria-label={view === 'month' ? 'Mois précédent' : 'Semaine précédente'} onClick={() => step(-1)} sx={{ ...tertiary, width: 36, [narrow]: { width: 32 } }}><ChevronLeft width={20} height={20} /></IconButton>
      <IconButton aria-label={view === 'month' ? 'Mois suivant' : 'Semaine suivante'} onClick={() => step(1)} sx={{ ...tertiary, width: 36, [narrow]: { width: 32 } }}><ChevronRight width={20} height={20} /></IconButton>
      {today}
    </Box>
  );

  // Search: fills the free space, so the period controls stay on the same row (Figma 10312:191552); with the side panel docked it collapses to an icon button.
  const search = compact && !searchOpen && !search_ ? (
    <Tooltip title="Rechercher">
      <IconButton aria-label="Rechercher" onClick={() => setSearchOpen(true)}
        sx={{ width: 40, height: 40, border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', boxShadow: shadows.xs, flexShrink: 0 }}>
        <SearchLg width={20} height={20} />
      </IconButton>
    </Tooltip>
  ) : (
    <SearchField value={search_} onChange={(v) => set({ search: v })} placeholder="Rechercher" autoFocus={compact && searchOpen}
      onBlur={() => setSearchOpen(false)} sx={isMobile ? { flex: 1 } : { flex: compact ? '0 1 200px' : '1 1 160px', minWidth: 160 }} />
  );

  const warningLabel = `${withoutPlanning} employé${withoutPlanning > 1 ? 's' : ''} sans planning`;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mb: isMobile ? 4 : 6 }}>
      {isMobile ? (
        <>
          <Box sx={{ display: 'flex', gap: 2 }}>
            {search}
            {filterButton}
            {groupButton}
          </Box>
          {mobileNav}
          {shiftSelect}
          {viewList}
        </>
      ) : (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 16px' }}>
          {search}
          {filterButton}
          {groupButton}
          {shiftSelect}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, ml: 'auto' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>{dateNav}{today}</Box>
            {viewMenu}
          </Box>
        </Box>
      )}
      <Popover open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { p: 4, mt: 1, width: 300, display: 'flex', flexDirection: 'column', gap: 4 } } }}>
        {select('Établissement', 'site', uniq(employees.map((e) => e.site)))}
        {select('Département', 'department', uniq(employees.map((e) => e.department)))}
        {select('Équipe', 'team', uniq(employees.map((e) => e.team)))}
        {withoutPlanning > 0 && (
          <>
            <Divider />
            <FormControlLabel
              control={<Switch checked={filters.withoutPlanning} onChange={(e) => set({ filters: { ...filters, withoutPlanning: e.target.checked } })} />}
              label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, fontSize: 14, color: status.warning.text }}><AlertTriangle width={16} height={16} />{warningLabel}</Box>}
              sx={{ mx: 0, gap: 2 }}
            />
          </>
        )}
        <Button variant="text" onClick={() => set({ filters: { site: '', department: '', team: '', withoutPlanning: false } })}>Réinitialiser les filtres</Button>
      </Popover>
    </Box>
  );
}
