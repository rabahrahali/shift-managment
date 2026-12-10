import { Avatar, Box, Divider, IconButton, Tooltip, Typography } from '@mui/material';
import { DotsGrid, HelpCircle, Menu01 } from '@untitled-ui/icons-react';
import { useLocation } from 'react-router-dom';
import { aiGradient } from '../../theme';
import { useAppStore } from '../../store/useAppStore';
import { ME_ID } from '../../features/me/myDay';
import EmployeeAvatar from '../EmployeeAvatar';
import { isEmployeePath } from './navItems';
import ThemeToggle from './ThemeToggle';

interface Props { isMobile: boolean; onMenu: () => void }

export const TOPBAR_HEIGHT = 72;

export default function TopBar({ isMobile, onMenu }: Props) {
  // In "Mon espace" the signed-in person is the employee, not the planner.
  const me = useAppStore((s) => s.employees.find((e) => e.id === ME_ID));
  const employeeSpace = isEmployeePath(useLocation().pathname) && !!me;
  return (
    <Box
      component="header"
      sx={{
        height: isMobile ? 64 : TOPBAR_HEIGHT, flexShrink: 0, display: 'flex', alignItems: 'center', gap: isMobile ? 0 : 2,
        px: isMobile ? 4 : 8, borderBottom: 1, borderColor: 'grey.200', bgcolor: 'background.paper',
        position: 'sticky', top: 0, zIndex: (t) => t.zIndex.appBar,
      }}
    >
      {isMobile && (
        <IconButton onClick={onMenu} aria-label="Ouvrir le menu" sx={{ ml: -2, color: 'grey.700' }}><Menu01 /></IconButton>
      )}
      <Box sx={{ flex: 1 }} />
      <ThemeToggle />
      <Tooltip title="Aide"><IconButton aria-label="Aide"><HelpCircle /></IconButton></Tooltip>
      <Tooltip title="Talenteo AI">
        <IconButton aria-label="Talenteo AI">
          <Box sx={{ width: 18, height: 18, borderRadius: '50%', background: aiGradient }} />
        </IconButton>
      </Tooltip>
      <Tooltip title="Applications"><IconButton aria-label="Applications"><DotsGrid /></IconButton></Tooltip>
      <Divider orientation="vertical" flexItem sx={{ my: 4, mx: isMobile ? 1.5 : 1 }} />
      <Typography sx={{ fontSize: isMobile ? 20 : 22, fontWeight: 700, letterSpacing: '-1px', color: 'brand.text', fontStyle: 'italic' }}>
        eTalent.
      </Typography>
      <Divider orientation="vertical" flexItem sx={{ my: 4, mx: isMobile ? 1.5 : 1 }} />
      {employeeSpace ? <EmployeeAvatar name={me.name} src={me.avatarUrl} size={isMobile ? 32 : 36} /> : <Avatar sx={{ width: isMobile ? 32 : 36, height: isMobile ? 32 : 36, flexShrink: 0, fontSize: 14, fontWeight: 600, bgcolor: 'brand.bg', color: 'brand.text' }}>SK</Avatar>}
    </Box>
  );
}
