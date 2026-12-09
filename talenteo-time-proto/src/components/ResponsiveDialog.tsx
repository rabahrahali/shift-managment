import { useId } from 'react';
import type { ReactNode } from 'react';
import { Box, Dialog, Drawer, IconButton, Typography } from '@mui/material';
import { XClose } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';

interface Props {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Featured icon shown left of the title. */
  icon?: ReactNode;
  /** Desktop width in px (e.g. 640, 800, 960). */
  width?: number;
  /** Extra content pinned under the title (tabs, steps, search…). */
  headerExtra?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * MUI Dialog on desktop; full-width bottom sheet on mobile (64px from the top, rounded top
 * corners, sticky header and footer, scrolling body).
 */
export default function ResponsiveDialog({
  open, onClose, title, description, icon, width = 640, headerExtra, footer, children,
}: Props) {
  const isMobile = useIsMobile();
  const titleId = useId();

  const content = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Box sx={{ px: isMobile ? 4 : 6, pt: isMobile ? 4 : 6, pb: headerExtra ? 0 : 5, borderBottom: 1, borderColor: 'grey.200', flexShrink: 0 }}>
        <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
          {icon && (
            <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: '10px', border: 1, borderColor: 'grey.200', boxShadow: 1, display: 'grid', placeItems: 'center', color: 'grey.700', '& svg': { width: 24, height: 24 } }}>
              {icon}
            </Box>
          )}
          <Box sx={{ flex: 1, minWidth: 0, pt: icon ? 0.5 : 0 }}>
            <Typography variant="h2" id={titleId}>{title}</Typography>
            {description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{description}</Typography>}
          </Box>
          <IconButton onClick={onClose} aria-label="Fermer" sx={{ mt: -2, mr: -2 }}><XClose /></IconButton>
        </Box>
        {headerExtra && <Box sx={{ mt: 5 }}>{headerExtra}</Box>}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: isMobile ? 4 : 6, py: 5 }}>{children}</Box>
      {footer && (
        <Box sx={{
          flexShrink: 0, borderTop: 1, borderColor: 'grey.200', px: isMobile ? 4 : 6, py: 4,
          display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap', justifyContent: 'flex-end',
        }}>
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
        PaperProps={{ role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, sx: { height: 'calc(100dvh - 64px)', borderRadius: '16px 16px 0 0', overflow: 'hidden', width: '100%', maxWidth: 640, mx: 'auto' } }}
      >
        <Box sx={{ width: 36, height: 4, borderRadius: 999, bgcolor: 'grey.300', mx: 'auto', mt: 2, flexShrink: 0 }} />
        {content}
      </Drawer>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      aria-labelledby={titleId}
      PaperProps={{ sx: { width, maxWidth: 'calc(100vw - 64px)', maxHeight: 'calc(100dvh - 64px)', m: 0 } }}
    >
      {content}
    </Dialog>
  );
}
