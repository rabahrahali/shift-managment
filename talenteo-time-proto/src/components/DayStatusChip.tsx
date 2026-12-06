import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { Moon01, Plane, Plus } from '@untitled-ui/icons-react';
import { brand, gray, hatch, status, white } from '../theme';

export type DayStatus = 'rest' | 'leave' | 'outOfContract' | 'unplanned';

interface Props {
  status: DayStatus;
  /** Leave: second line (e.g. "16 → 17 nov."). */
  sub?: string;
  draft?: boolean;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

const look: Record<DayStatus, { bg: string; color: string; border: string; label: string }> = {
  rest: { bg: gray[50], color: gray[600], border: gray[200], label: 'Repos' },
  leave: { bg: status.success.bg, color: status.success.text, border: status.success.border, label: 'Congé' },
  outOfContract: { bg: hatch, color: gray[500], border: gray[200], label: 'Hors contrat' },
  unplanned: { bg: white, color: gray[400], border: gray[300], label: 'Non planifié' },
};

/** Planning cell for days without a shift: Repos, Congé, Hors contrat, Non planifié. */
export default function DayStatusChip({ status: s, sub, draft, selected, compact, onClick, sx }: Props) {
  const l = look[s];
  const dashed = draft || s === 'unplanned';
  const Icon = s === 'rest' ? Moon01 : s === 'leave' ? Plane : s === 'unplanned' ? Plus : null;

  return (
    <Box
      onClick={onClick}
      aria-label={l.label}
      sx={{
        width: '100%', minWidth: 0, minHeight: compact ? 28 : 46, borderRadius: '8px', background: l.bg,
        border: `1px ${dashed ? 'dashed' : 'solid'} ${draft ? l.color : l.border}`, color: l.color,
        display: 'flex', alignItems: 'center', justifyContent: s === 'unplanned' || s === 'outOfContract' ? 'center' : 'flex-start',
        gap: 1.5, px: 2, py: 1, fontSize: 12, lineHeight: '18px', fontWeight: 500, cursor: onClick ? 'pointer' : 'inherit',
        transition: 'background-color 120ms',
        ...(s === 'unplanned' && onClick && { '&:hover': { bgcolor: brand.bg, color: brand.text, borderColor: brand.border } }),
        ...(selected && { outline: `2px solid ${brand.focus}`, outlineOffset: 1 }),
        ...sx as object,
      }}
    >
      {Icon && <Box component={Icon} sx={{ width: s === 'unplanned' ? 16 : 14, height: s === 'unplanned' ? 16 : 14, flexShrink: 0 }} />}
      {s === 'outOfContract' && l.label}
      {(s === 'rest' || s === 'leave') && (
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.label}</Box>
          {sub && !compact && <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 400 }}>{sub}</Box>}
        </Box>
      )}
    </Box>
  );
}
