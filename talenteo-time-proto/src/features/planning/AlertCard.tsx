import { Box, Typography } from '@mui/material';
import { AlertCircle, AlertTriangle } from '@untitled-ui/icons-react';
import { useIsMobile } from '../../hooks/useIsMobile';
import { status } from '../../theme';
import type { PlanningAlert } from '../../domain/planning';

/** Alert card used in the day and cell panels. */
export default function AlertCard({ alert }: { alert: PlanningAlert }) {
  const t = alert.tone === 'error' ? status.error : status.warning;
  const Icon = alert.tone === 'error' ? AlertCircle : AlertTriangle;
  const isMobile = useIsMobile();
  return (
    <Box role="alert" sx={{ border: `1px solid ${t.border}`, bgcolor: t.bg, borderRadius: '12px', p: isMobile ? 3 : 4, display: isMobile ? 'flex' : 'block', gap: 3, alignItems: 'flex-start' }}>
      <Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'background.paper', border: `1px solid ${t.border}`, color: t.text, mb: isMobile ? 0 : 3 }}>
        <Icon width={18} height={18} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{alert.title}</Typography>
        <Typography variant="body2" sx={{ color: 'grey.700' }}>{alert.message}</Typography>
      </Box>
    </Box>
  );
}
