import type { ReactNode } from 'react';
import { Box, Drawer, IconButton } from '@mui/material';
import { XClose } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { shadows } from '../theme';

export const SIDE_PANEL_WIDTH = 400;

interface Props {
  open: boolean;
  onClose: () => void;
  /** Header content (title, links…); a close button is added on the right. */
  header?: ReactNode;
  /** Left of the header, before the content (e.g. ↑ ↓ row navigation). */
  headerStart?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  /** With a scrim (detail panels) or docked without one (planning, the page reserves the space). */
  modal?: boolean;
  width?: number;
}

/**
 * Right-hand panel on desktop (docked next to the calendar, or modal with a scrim).
 * On mobile it becomes a bottom sheet.
 */
export default function SidePanel({
  open, onClose, header, headerStart, footer, children, modal = false, width = SIDE_PANEL_WIDTH,
}: Props) {
  const isMobile = useIsMobile();

  const content = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box sx={{ px: isMobile ? 4 : 6, pt: isMobile ? 3 : 5, pb: 2, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
          {headerStart}
          <Box sx={{ flex: 1, minWidth: 0 }}>{!headerStart && header}</Box>
          <IconButton onClick={onClose} aria-label="Fermer le panneau" sx={{ mt: -1.5, mr: -2 }}><XClose /></IconButton>
        </Box>
        {headerStart && header && <Box sx={{ mt: 3 }}>{header}</Box>}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: isMobile ? 4 : 6, pb: 6, pt: 2 }}>{children}</Box>
      {footer && (
        <Box sx={{ flexShrink: 0, borderTop: 1, borderColor: 'grey.200', px: isMobile ? 4 : 6, py: 4, display: 'flex', justifyContent: 'flex-end', gap: 3 }}>
          {footer}
        </Box>
      )}
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        anchor="bottom"
        open={open}
        onClose={onClose}
        PaperProps={{ sx: { height: 'calc(100dvh - 64px)', borderRadius: '16px 16px 0 0', overflow: 'hidden' } }}
      >
        <Box sx={{ width: 36, height: 4, borderRadius: 999, bgcolor: 'grey.300', mx: 'auto', mt: 2, flexShrink: 0 }} />
        {content}
      </Drawer>
    );
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      variant={modal ? 'temporary' : 'persistent'}
      PaperProps={{ sx: { width, borderLeft: 1, borderColor: 'grey.200', boxShadow: shadows.xl } }}
    >
      {content}
    </Drawer>
  );
}
