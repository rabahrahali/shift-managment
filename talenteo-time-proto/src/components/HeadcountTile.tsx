import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { gray, shadows, status } from '../theme';

interface Props {
  label: string;
  value: ReactNode;
  /** Small text next to the number, e.g. "dont 1 brouillon". */
  sub?: string;
  variant?: 'neutral' | 'success' | 'warning';
  /** "Metric item" · Simple: white bordered card, 30 px number (publish summary). */
  card?: boolean;
}

const looks = {
  neutral: { bg: gray[50], label: gray[600], value: gray[900] },
  success: { bg: status.success.bg, label: status.success.text, value: status.success.text },
  warning: { bg: status.warning.bg, label: status.warning.text, value: status.warning.text },
};

/** Small tile with a label and a big number (Effectif du jour, publish summary…). */
export default function HeadcountTile({ label, value, sub, variant = 'neutral', card }: Props) {
  const l = looks[variant];
  if (card) {
    return (
      <Box sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'grey.200', borderRadius: '12px', boxShadow: shadows.xs, p: 5, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 500, color: 'grey.600' }}>{label}</Box>
        <Box sx={{ fontSize: 30, lineHeight: '38px', fontWeight: 600, color: 'grey.900' }}>{value}</Box>
      </Box>
    );
  }
  return (
    <Box sx={{ bgcolor: l.bg, borderRadius: '8px', px: 3, py: 2.5, minWidth: 0 }}>
      <Box sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 500, color: l.label, mb: 1 }}>{label}</Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, flexWrap: 'wrap' }}>
        <Box sx={{ fontSize: 18, lineHeight: '28px', fontWeight: 600, color: l.value }}>{value}</Box>
        {sub && <Box sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'brand.text' }}>{sub}</Box>}
      </Box>
    </Box>
  );
}
