import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { Flag01, Moon01, Plane, Plus } from '@untitled-ui/icons-react';
import { brand, gray, hatch, status, white } from '../theme';

export type DayStatus = 'rest' | 'leave' | 'holiday' | 'outOfContract' | 'unplanned';

interface Props {
  status: DayStatus;
  /** Leave: second line (e.g. "16 → 17 nov."). */
  sub?: string;
  draft?: boolean;
  selected?: boolean;
  compact?: boolean;
  /** Icon only (narrow month cells); the label stays in aria-label. */
  iconOnly?: boolean;
  /** Icon and label on the first line, detail under them (employee calendar). */
  stacked?: boolean;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

const look: Record<DayStatus, { bg: string; color: string; border: string; label: string }> = {
  rest: { bg: gray[50], color: gray[600], border: gray[200], label: 'Repos' },
  leave: { bg: status.success.bg, color: status.success.text, border: status.success.border, label: 'Congé' },
  holiday: { bg: gray[50], color: gray[600], border: gray[200], label: 'Férié' },
  outOfContract: { bg: hatch, color: gray[500], border: gray[200], label: 'Hors contrat' },
  unplanned: { bg: white, color: gray[400], border: gray[300], label: 'Non planifié' },
};

/** Planning cell for days without a shift: Repos, Congé, Hors contrat, Non planifié. */
export default function DayStatusChip({ status: s, sub, draft, selected, compact, iconOnly, stacked, onClick, sx }: Props) {
  const l = look[s];
  const dashed = draft || s === 'unplanned';
  const Icon = s === 'rest' ? Moon01 : s === 'leave' ? Plane : s === 'holiday' ? Flag01 : s === 'unplanned' ? Plus : null;

  return (
    <Box
      onClick={onClick}
      aria-label={l.label}
      sx={{
        width: '100%', minWidth: 0, minHeight: compact ? 28 : 46, borderRadius: '8px', background: l.bg,
        border: `1px ${dashed ? 'dashed' : 'solid'} ${draft ? l.color : l.border}`, color: l.color,
        display: 'flex', alignItems: 'center', justifyContent: iconOnly || s === 'unplanned' || s === 'outOfContract' ? 'center' : 'flex-start',
        gap: 1.5, px: 2, py: 1, fontSize: 12, lineHeight: '18px', fontWeight: 500, cursor: onClick ? 'pointer' : 'inherit',
        transition: 'background-color 120ms',
        ...(s === 'unplanned' && onClick && { '&:hover': { bgcolor: brand.bg, color: brand.text, borderColor: brand.border } }),
        ...(selected && { outline: `2px solid ${brand.focus}`, outlineOffset: 1 }),
        ...sx as object,
      }}
    >
      {stacked && !iconOnly && (s === 'rest' || s === 'leave' || s === 'holiday') ? (
        <Box sx={{ minWidth: 0, width: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 600, minWidth: 0 }}>
            {Icon && <Box component={Icon} sx={{ width: 12, height: 12, flexShrink: 0 }} />}
            <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.label}</Box>
          </Box>
          {sub && <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', opacity: 0.85 }}>{sub}</Box>}
        </Box>
      ) : <>
      {Icon && <Box component={Icon} sx={{ width: s === 'unplanned' ? 16 : 14, height: s === 'unplanned' ? 16 : 14, flexShrink: 0 }} />}
      {s === 'outOfContract' && l.label}
      {!iconOnly && (s === 'rest' || s === 'leave' || s === 'holiday') && (
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.label}</Box>
          {sub && !compact && <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 400 }}>{sub}</Box>}
        </Box>
      )}
      </>}
    </Box>
  );
}
