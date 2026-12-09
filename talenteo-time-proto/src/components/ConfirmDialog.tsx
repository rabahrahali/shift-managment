import type { ReactNode } from 'react';
import { Box, Button, Dialog, IconButton, Typography } from '@mui/material';
import { XClose } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { brand, status } from '../theme';

interface Props {
  open: boolean;
  onClose: () => void;
  icon: ReactNode;
  tone?: 'error' | 'warning' | 'brand';
  title: ReactNode;
  text: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  confirmTone?: 'primary' | 'error';
  cancelLabel?: string;
  /** Desktop width in px (default 400). */
  width?: number;
}

const tones = {
  error: { bg: status.error.bg, fg: status.error.text },
  warning: { bg: status.warning.bg, fg: status.warning.text },
  brand: { bg: brand.bg, fg: brand.text },
};

/** Small confirmation (archive, delete, discard…): centred on desktop; on mobile it sits at the bottom with stacked buttons. */
export default function ConfirmDialog({
  open, onClose, icon, tone = 'error', title, text, confirmLabel, onConfirm, confirmTone = 'primary', cancelLabel = 'Annuler', width = 400,
}: Props) {
  const isMobile = useIsMobile();
  const t = tones[tone];
  return (
    <Dialog open={open} onClose={onClose} maxWidth={false}
      sx={isMobile ? { '& .MuiDialog-container': { alignItems: 'flex-end' } } : undefined}
      PaperProps={{ sx: { width, maxWidth: 'calc(100vw - 32px)', m: 4 } }}>
      <Box sx={{ p: isMobile ? 4 : 6 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 4 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: '10px', bgcolor: t.bg, color: t.fg, display: 'grid', placeItems: 'center', '& svg': { width: 24, height: 24 } }}>
            {icon}
          </Box>
          <IconButton onClick={onClose} aria-label="Fermer" sx={{ mt: -2, mr: -2 }}><XClose /></IconButton>
        </Box>
        <Typography variant="h3" sx={{ mb: 1, fontSize: 18, lineHeight: '28px' }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{text}</Typography>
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
