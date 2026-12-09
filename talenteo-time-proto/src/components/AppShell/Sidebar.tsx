import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Box, ButtonBase, Collapse, IconButton, Tooltip, Typography } from '@mui/material';
import { Building07, ChevronDown, ChevronSelectorVertical, LayoutLeft, Settings01 } from '@untitled-ui/icons-react';
import { aiGradient, shadows } from '../../theme';
import { navItems } from './navItems';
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

const ItemIcon = ({ icon }: { icon: NavItem['icon'] }) =>
  icon === 'ai'
    ? <Box sx={{ width: 18, height: 18, mx: '1px', borderRadius: '50%', background: aiGradient, flexShrink: 0 }} />
    : (() => { const I = icon; return <I />; })();

export default function Sidebar({ collapsed = false, onToggle, onNavigate }: Props) {
  const { pathname } = useLocation();
  const [timeOpen, setTimeOpen] = useState(true);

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

      {/* Company switcher (visual only) */}
      <ButtonBase
        onClick={collapsed ? onToggle : undefined}
        sx={{
          ...itemSx(false, collapsed), border: 1, borderColor: 'grey.200', boxShadow: shadows.xs, py: 2.5,
          justifyContent: collapsed ? 'center' : 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
          <Building07 />{!collapsed && 'Mon entreprise'}
        </Box>
        {!collapsed && <ChevronSelectorVertical />}
      </ButtonBase>

      <Box component="nav" sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        {navItems.map((item) => {
          const isTime = !!item.children;
          const active = isTime && item.children!.some((c) => pathname.startsWith(c.to));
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
                    {item.children!.map((c) => (
                      <ButtonBase
                        key={c.to}
                        component={NavLink}
                        to={c.to}
                        onClick={onNavigate}
                        sx={{
                          justifyContent: 'flex-start', px: 3, py: 2, borderRadius: '8px', fontSize: 14, fontWeight: 600,
                          color: 'grey.700', '&:hover': { bgcolor: 'grey.50' },
                          '&.active': { color: 'brand.text', bgcolor: 'grey.50' },
                        }}
                      >
                        {c.label}
                      </ButtonBase>
                    ))}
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
