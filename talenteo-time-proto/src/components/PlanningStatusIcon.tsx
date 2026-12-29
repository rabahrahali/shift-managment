import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { CheckCircle, Clock, XCircle } from '@untitled-ui/icons-react';
import type { PunchMark } from '../domain/punches';
import { statusFg } from '../theme';

/** Outline icon in the fg-*-secondary colour, no background. */
const LOOK: Record<PunchMark, { Icon: typeof CheckCircle; color: string; label: string }> = {
  none: { Icon: XCircle, color: statusFg.error, label: 'Aucun pointage' },
  missing: { Icon: Clock, color: statusFg.warning, label: 'Pointage manquant' },
  onSite: { Icon: CheckCircle, color: statusFg.success, label: 'En poste' },
};

/**
 * "Planning status icon": 16 px outline icon for the time tracking status of a shift
 * (Aucun pointage x-circle · Pointage manquant clock · En poste check-circle). Stroke 1.67 px.
 */
export default function PlanningStatusIcon({ status, decorative, size = 16, sx }: { status: PunchMark; decorative?: boolean; size?: number; sx?: SxProps<Theme> }) {
  const { Icon, color, label } = LOOK[status];
  return (
    <Box component="span" role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
      sx={{ display: 'inline-grid', placeItems: 'center', width: size, height: size, flexShrink: 0, color, ...sx as object }}>
      {/* 24 px artwork drawn at 16 px: stroke 2.5 renders 1.67 px. */}
      <Icon width={size} height={size} strokeWidth={2.5} />
    </Box>
  );
}
