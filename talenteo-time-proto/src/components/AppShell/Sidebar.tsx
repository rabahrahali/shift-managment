import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Box, ButtonBase, Collapse, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Tooltip, Typography } from '@mui/material';
import { Building07, Check, ChevronDown, ChevronSelectorVertical, LayoutLeft, Settings01, UserCircle } from '@untitled-ui/icons-react';
import { aiGradient, shadows } from '../../theme';
import { employeeNavItems, isEmployeePath, navItems } from './navItems';
import type { NavItem } from './navItems';
import ResetDataButton from './ResetDataButton';

export const SIDEBAR_WIDTH = 296;
export const SIDEBAR_COLLAPSED_WIDTH = 68;

interface Props { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }

const itemSx = (active: boolean, collapsed: boolean) => ({
  width: '100%', justifyContent: collapsed ? 'center' : 'flex-start', gap: 3, px: 3, py: 2,
  borderRadius: '8px', fontSize: 14, fontWeight: 600, textAlign: 'left',
  color: active ? 'brand.text' : 'grey.700', bgcolor: active ? 'brand.bg' : 'transparent',
  '&:hover': { bgcolor: active ? 'brand.bg' : 'grey.50' },
  '& svg': { width: 20, height: 20, color: active ? 'brand.text' : 'grey.500', flexShrink: 0 },
});

type Space = 'manager' | 'employee';
const spaces = {
  manager: { label: 'Mon entreprise', hint: 'Gérer les plannings de l’équipe', icon: Building07, home: '/planning' },
  employee: { label: 'Mon espace', hint: 'Voir mon planning', icon: UserCircle, home: '/mon-planning' },
} as const;

const ItemIcon = ({ icon }: { icon: NavItem['icon'] }) =>
  icon === 'ai'
    ? <Box sx={{ width: 18, height: 18, mx: '1px', borderRadius: '50%', background: aiGradient, flexShrink: 0 }} />
    : (() => { const I = icon; return <I />; })();

export default function Sidebar({ collapsed = false, onToggle, onNavigate }: Props) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [timeOpen, setTimeOpen] = useState(true);
  const [spaceAnchor, setSpaceAnchor] = useState<HTMLElement | null>(null);
  const space: Space = isEmployeePath(pathname) ? 'employee' : 'manager';
  const SpaceIcon = spaces[space].icon;
  const switchSpace = (k: Space) => {
    setSpaceAnchor(null);
    if (k !== space) { navigate(spaces[k].home); onNavigate?.(); }
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', px: collapsed ? 3 : 4, py: 5, gap: 5 }}>
      {/* Logo */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', px: collapsed ? 0 : 1 }}>
        <Typography sx={{ fontSize: 24, fontWeight: 700, letterSpacing: '-1px', color: 'brand.text' }}>
          {collapsed ? 'to.' : 'talenteo.'}
        </Typography>
        {onToggle && !collapsed && (
          <Tooltip title="Réduire le menu">
            <IconButton size="small" onClick={onToggle} aria-label="Réduire le menu"><LayoutLeft /></IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Space switcher: "Mon entreprise" (manager) ↔ "Mon espace" (employee) */}
      <ButtonBase
        onClick={(e) => setSpaceAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={!!spaceAnchor}
        aria-label={collapsed ? `Espace : ${spaces[space].label}` : undefined}
        sx={{
          ...itemSx(false, collapsed), border: 1, borderColor: 'grey.200', boxShadow: shadows.xs, py: 2.5, bgcolor: 'background.paper',
          justifyContent: collapsed ? 'center' : 'space-between', '&:hover': { bgcolor: 'grey.50' },
        }}
      >
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
          <SpaceIcon />{!collapsed && spaces[space].label}
        </Box>
        {!collapsed && <ChevronSelectorVertical />}
      </ButtonBase>
      <Menu
        anchorEl={spaceAnchor} open={!!spaceAnchor} onClose={() => setSpaceAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 1, width: collapsed ? 240 : spaceAnchor?.clientWidth, minWidth: 240 } } }}
      >
        {(Object.keys(spaces) as Space[]).map((k) => {
          const S = spaces[k];
          return (
            <MenuItem key={k} selected={k === space} onClick={() => switchSpace(k)} sx={{ gap: 3, py: 2.5 }}>
              <ListItemIcon sx={{ minWidth: 0, color: 'grey.500', '& svg': { width: 20, height: 20 } }}><S.icon /></ListItemIcon>
              <ListItemText primary={S.label} secondary={S.hint} slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 600, color: 'grey.700' } }, secondary: { sx: { fontSize: 12 } } }} />
              {k === space && <Box component={Check} sx={{ width: 20, height: 20, color: 'brand.text', flexShrink: 0 }} />}
            </MenuItem>
          );
        })}
      </Menu>

      <Box component="nav" sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {space === 'employee' && employeeNavItems.map((item) => {
          const active = !!item.to && pathname.startsWith(item.to);
          const button = item.to ? (
            <ButtonBase component={NavLink} to={item.to} onClick={onNavigate} sx={itemSx(active, collapsed)} aria-current={active ? 'page' : undefined}>
              <ItemIcon icon={item.icon} />{!collapsed && item.label}
            </ButtonBase>
          ) : (
            <ButtonBase sx={itemSx(false, collapsed)}><ItemIcon icon={item.icon} />{!collapsed && item.label}</ButtonBase>
          );
          return <Box key={item.label}>{collapsed ? <Tooltip title={item.label} placement="right">{button}</Tooltip> : button}</Box>;
        })}
        {space === 'manager' && navItems.map((item) => {
          if (item.to) {
            const linkActive = pathname.startsWith(item.to);
            const link = (
              <ButtonBase component={NavLink} to={item.to} onClick={onNavigate} sx={itemSx(linkActive, collapsed)} aria-current={linkActive ? 'page' : undefined}>
                <ItemIcon icon={item.icon} />
                {!collapsed && <Box sx={{ flex: 1 }}>{item.label}</Box>}
                {!collapsed && item.hasChildren && <Box component={ChevronDown} sx={{ width: '16px !important' }} />}
              </ButtonBase>
            );
            return <Box key={item.label}>{collapsed ? <Tooltip title={item.label} placement="right">{link}</Tooltip> : link}</Box>;
          }
          const isTime = !!item.children;
          const active = isTime && item.children!.some((c) => !!c.to && pathname.startsWith(c.to));
          const button = (
            <ButtonBase
              sx={itemSx(active, collapsed)}
              onClick={isTime ? () => (collapsed ? onToggle?.() : setTimeOpen((o) => !o)) : undefined}
              aria-expanded={isTime ? timeOpen : undefined}
            >
              <ItemIcon icon={item.icon} />
              {!collapsed && <Box sx={{ flex: 1 }}>{item.label}</Box>}
              {!collapsed && (item.hasChildren || isTime) && (
                <Box component={ChevronDown} sx={{ width: '16px !important', transform: isTime && timeOpen ? 'rotate(180deg)' : 'none' }} />
              )}
            </ButtonBase>
          );
          return (
            <Box key={item.label}>
              {collapsed ? <Tooltip title={item.label} placement="right">{button}</Tooltip> : button}
              {isTime && !collapsed && (
                <Collapse in={timeOpen}>
                  <Box sx={{ ml: 5.5, pl: 3, my: 1, borderLeft: 1, borderColor: 'grey.200', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    {item.children!.map((c) => {
                      const sx = {
                        justifyContent: 'flex-start', px: 3, py: 2, borderRadius: '8px', fontSize: 14, fontWeight: 600,
                        color: 'grey.700', '&:hover': { bgcolor: 'grey.50' },
                        '&.active': { color: 'brand.text', bgcolor: 'grey.50' },
                      } as const;
                      return c.to
                        ? <ButtonBase key={c.label} component={NavLink} to={c.to} onClick={onNavigate} sx={sx}>{c.label}</ButtonBase>
                        : <ButtonBase key={c.label} sx={sx}>{c.label}</ButtonBase>;
                    })}
                  </Box>
                </Collapse>
              )}
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <ResetDataButton collapsed={collapsed} sx={itemSx(false, collapsed)} />
        <ButtonBase sx={itemSx(false, collapsed)}>
          <Settings01 />{!collapsed && 'Paramètres'}
        </ButtonBase>
      </Box>
    </Box>
  );
}
