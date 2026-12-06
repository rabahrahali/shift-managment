import { Alert, Box, IconButton, Snackbar } from '@mui/material';
import { AlertCircle, CheckCircle, XClose } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { shadows, status } from '../theme';
import { useToastStore } from './toast';

/** Mounted once in App. */
export default function Toaster() {
  const { current, hide } = useToastStore();
  const isMobile = useIsMobile();
  const s = current?.tone === 'error' ? status.error : status.success;

  return (
    <Snackbar
      key={current?.id}
      open={!!current}
      autoHideDuration={5000}
      onClose={(_, reason) => reason !== 'clickaway' && hide()}
      anchorOrigin={isMobile ? { vertical: 'top', horizontal: 'center' } : { vertical: 'bottom', horizontal: 'right' }}
      sx={{ zIndex: (t) => t.zIndex.snackbar + 10 }}
    >
      <Alert
        role="status"
        icon={(
          <Box sx={{ width: 32, height: 32, borderRadius: '50%', bgcolor: 'background.paper', border: `1px solid ${s.border}`, color: s.text, display: 'grid', placeItems: 'center', '& svg': { width: 18, height: 18 } }}>
            {current?.tone === 'error' ? <AlertCircle /> : <CheckCircle />}
          </Box>
        )}
        action={<IconButton size="small" onClick={hide} aria-label="Fermer"><XClose /></IconButton>}
        sx={{
          width: isMobile ? 'calc(100vw - 32px)' : 400, bgcolor: s.bg, color: 'text.primary',
          border: `1px solid ${s.border}`, borderRadius: '12px', boxShadow: shadows.lg, alignItems: 'flex-start', p: 4,
          '& .MuiAlert-icon': { p: 0, mr: 3, opacity: 1 }, '& .MuiAlert-message': { p: 0, pt: 0.5 }, '& .MuiAlert-action': { p: 0, mr: -1 },
        }}
      >
        <Box sx={{ fontSize: 14, fontWeight: 600, lineHeight: '20px' }}>{current?.title}</Box>
        {current?.text && <Box sx={{ fontSize: 14, lineHeight: '20px', color: 'grey.700', mt: 0.5 }}>{current.text}</Box>}
      </Alert>
    </Snackbar>
  );
}
