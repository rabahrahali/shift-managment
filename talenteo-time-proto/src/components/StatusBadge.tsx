import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { brand, gray, status } from '../theme';

export type BadgeTone = 'success' | 'gray' | 'blueLight' | 'warning' | 'error' | 'brand';

const tones: Record<BadgeTone, { bg: string; text: string; border: string }> = {
  success: status.success,
  warning: status.warning,
  error: status.error,
  blueLight: status.blueLight,
  gray: { bg: gray[50], text: gray[700], border: gray[200] },
  brand: { bg: brand.bg, text: brand.text, border: brand.border },
};

interface Props { tone?: BadgeTone; children: ReactNode; icon?: ReactNode; size?: 'sm' | 'md'; sx?: SxProps<Theme> }

/** Pill badge: Actif (success), Inactif / Archivé / Brouillon (gray), Modification (blueLight), alerts (warning). */
export default function StatusBadge({ tone = 'gray', children, icon, size = 'sm', sx }: Props) {
  const t = tones[tone];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 1, borderRadius: 999, border: `1px solid ${t.border}`,
        bgcolor: t.bg, color: t.text, px: size === 'sm' ? 2 : 2.5, py: size === 'sm' ? '1px' : 0.5,
        fontSize: 12, lineHeight: '18px', fontWeight: 500, whiteSpace: 'nowrap',
        '& svg': { width: 12, height: 12 }, ...sx as object,
      }}
    >
      {icon}{children}
    </Box>
  );
}
