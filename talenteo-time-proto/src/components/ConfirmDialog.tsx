import type { ReactNode } from 'react';
import { Box, Button, Dialog, IconButton, Typography } from '@mui/material';
import { XClose } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { brand, gray, shadows, status, white } from '../theme';

interface Props {
  open: boolean;
  onClose: () => void;
  icon: ReactNode;
  /** 'gray': Untitled UI "modern" featured icon (white tile, grey border). */
  tone?: 'error' | 'warning' | 'brand' | 'gray';
  title: ReactNode;
  text: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  confirmTone?: 'primary' | 'error';
  cancelLabel?: string;
  /** Desktop width in px (default 400). */
  width?: number;
  /** 'inline': icon left of the title on desktop (Untitled UI horizontal modal header). */
  layout?: 'stacked' | 'inline';
}

const tones = {
  error: { bg: status.error.bg, fg: status.error.text },
  warning: { bg: status.warning.bg, fg: status.warning.text },
  brand: { bg: brand.bg, fg: brand.text },
  gray: { bg: white, fg: gray[700] },
};

/** Small confirmation (archive, delete, discard…): centred on desktop; on mobile it sits at the bottom with stacked buttons. */
export default function ConfirmDialog({
  open, onClose, icon, tone = 'error', title, text, confirmLabel, onConfirm, confirmTone = 'primary', cancelLabel = 'Annuler', width = 400, layout = 'stacked',
}: Props) {
  const isMobile = useIsMobile();
  const t = tones[tone];
  const inline = layout === 'inline' && !isMobile;
  const iconTile = (
    <Box sx={{
      width: 48, height: 48, flexShrink: 0, borderRadius: '10px', bgcolor: t.bg, color: t.fg, display: 'grid', placeItems: 'center', '& svg': { width: 24, height: 24 },
      ...(tone === 'gray' && { border: 1, borderColor: 'grey.200', boxShadow: `${shadows.xs}, inset 0 0 0 1px rgba(10, 13, 18, 0.18), inset 0 -2px 0 rgba(10, 13, 18, 0.05)` }),
    }}>
      {icon}
    </Box>
  );
  return (
    <Dialog open={open} onClose={onClose} maxWidth={false}
      sx={isMobile ? { '& .MuiDialog-container': { alignItems: 'flex-end' } } : undefined}
      PaperProps={{ sx: { width, maxWidth: 'calc(100vw - 32px)', m: 4 } }}>
      <Box sx={{ p: isMobile ? 4 : 6, position: 'relative' }}>
        {inline ? (
          <>
            <IconButton onClick={onClose} aria-label="Fermer" sx={{ position: 'absolute', top: 12, right: 12, width: 44, height: 44, color: 'grey.400' }}><XClose /></IconButton>
            <Box sx={{ display: 'flex', gap: 4, alignItems: 'flex-start', pr: 8 }}>
              {iconTile}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h3" sx={{ mb: 1, fontSize: 18, lineHeight: '28px' }}>{title}</Typography>
                <Typography variant="body2" color="text.secondary">{text}</Typography>
              </Box>
            </Box>
          </>
        ) : (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
              {iconTile}
              <IconButton onClick={onClose} aria-label="Fermer" sx={{ mt: -2, mr: -2 }}><XClose /></IconButton>
            </Box>
            <Typography variant="h3" sx={{ mb: 1, fontSize: 18, lineHeight: '28px' }}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{text}</Typography>
          </>
        )}
        <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column-reverse' : 'row', gap: 3, mt: isMobile ? 6 : '52px' }}>
          <Button variant="outlined" fullWidth onClick={onClose}>{cancelLabel}</Button>
          <Button
            variant="contained"
            color={confirmTone === 'error' ? 'error' : 'primary'}
            fullWidth
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </Box>
      </Box>
    </Dialog>
  );
}
