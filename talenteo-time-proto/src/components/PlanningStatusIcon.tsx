import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { Check, Clock, XClose } from '@untitled-ui/icons-react';
import type { PunchMark } from '../domain/punches';

/** Solid status colours (bg-*-solid): readable with a white icon in light and dark mode. */
const LOOK: Record<PunchMark, { Icon: typeof Check; bg: string; label: string }> = {
  none: { Icon: XClose, bg: '#D92D20', label: 'Aucun pointage' },
  missing: { Icon: Clock, bg: '#DC6803', label: 'Pointage manquant' },
  onSite: { Icon: Check, bg: '#079455', label: 'En poste' },
};

/**
 * "Planning status icon": 16 px solid marker for the time tracking status of a shift
 * (Aucun pointage ✕ · Pointage manquant clock · En poste ✓). Fixed size: do not scale it.
 */
export default function PlanningStatusIcon({ status, decorative, sx }: { status: PunchMark; decorative?: boolean; sx?: SxProps<Theme> }) {
  const { Icon, bg, label } = LOOK[status];
  return (
    <Box component="span" role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
      sx={{ display: 'inline-grid', placeItems: 'center', width: 16, height: 16, flexShrink: 0, borderRadius: '4px', bgcolor: bg, color: '#FFFFFF', ...sx as object }}>
      <Icon width={10} height={10} strokeWidth={2.5} />
    </Box>
  );
}
