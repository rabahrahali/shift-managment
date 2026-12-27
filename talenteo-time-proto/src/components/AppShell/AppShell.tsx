import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Drawer } from '@mui/material';
import { useIsCompactDesktop, useIsMobile } from '../../hooks/useIsMobile';
import { useUiStore } from '../../store/useUiStore';
import Sidebar, { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from './Sidebar';
import TopBar from './TopBar';
import { SIDE_PANEL_WIDTH } from '../SidePanel';

export default function AppShell() {
  const isMobile = useIsMobile();
  const { sidebarCollapsed, toggleSidebar, panelDocked: docked, wideContent } = useUiStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Between 769 and 1279px the sidebar starts collapsed to leave room for the content.
  // Expanding it there lasts for the session only; the saved preference is for wide screens.
  const compact = useIsCompactDesktop();
  const [compactOpen, setCompactOpen] = useState(false);
  // While a side panel is docked (planning), the sidebar collapses too; expanding it lasts until the panel closes.
  // The month view (wide content) collapses it the same way.
  const panelDocked = docked || wideContent;
  const [dockOpen, setDockOpen] = useState(false);
  const [wasDocked, setWasDocked] = useState(panelDocked);
  if (wasDocked !== panelDocked) { setWasDocked(panelDocked); setDockOpen(false); }
  const collapsed = compact ? !compactOpen : panelDocked ? !dockOpen : sidebarCollapsed;
  const toggle = compact ? () => setCompactOpen((o) => !o) : panelDocked ? () => setDockOpen((o) => !o) : toggleSidebar;
  const width = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isMobile ? (
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} PaperProps={{ sx: { width: SIDEBAR_WIDTH } }}>
          <Sidebar onNavigate={() => setDrawerOpen(false)} />
        </Drawer>
      ) : (
        <Box
          component="aside"
          sx={{
            width, flexShrink: 0, position: 'sticky', top: 0, height: '100dvh',
            borderRight: 1, borderColor: 'grey.200', transition: 'width 150ms ease', overflow: 'hidden',
          }}
        >
          <Sidebar collapsed={collapsed} onToggle={toggle} />
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', pr: docked ? `${SIDE_PANEL_WIDTH}px` : 0, transition: 'padding 200ms' }}>
        <TopBar isMobile={isMobile} onMenu={() => setDrawerOpen(true)} />
        <Box component="main" sx={{ flex: 1, minWidth: 0, px: isMobile ? 4 : 8, pt: isMobile ? 5 : 8, pb: 10 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
