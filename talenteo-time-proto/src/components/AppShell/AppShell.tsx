import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Drawer } from '@mui/material';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useUiStore } from '../../store/useUiStore';
import Sidebar, { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from './Sidebar';
import TopBar from './TopBar';

export default function AppShell() {
  const isMobile = useIsMobile();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const width = sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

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
          <Sidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <TopBar isMobile={isMobile} onMenu={() => setDrawerOpen(true)} />
        <Box component="main" sx={{ flex: 1, minWidth: 0, px: isMobile ? 4 : 8, pt: isMobile ? 5 : 6, pb: 10 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
