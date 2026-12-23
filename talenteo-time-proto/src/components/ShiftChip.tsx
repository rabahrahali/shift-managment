import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { AlertTriangle, CheckCircle, Clock, SlashCircle01 } from '@untitled-ui/icons-react';
import { brand, shiftColors, status } from '../theme';
import type { ShiftColor } from '../data/types';
import type { PunchMark } from '../domain/punches';

const PUNCH_MARK: Record<PunchMark, [typeof CheckCircle, string, string]> = {
  none: [SlashCircle01, status.error.text, 'Aucun pointage'],
  missing: [Clock, status.warning.text, 'Pointage manquant'],
  onSite: [CheckCircle, status.success.text, 'En poste'],
};

export interface ShiftChipProps {
  code: string;
  color: ShiftColor;
  size?: 'compact' | 'default';
  hours?: string;
  draft?: boolean;
  selected?: boolean;
  nextDay?: boolean;
  conflict?: boolean;
  /** Punch icon (planning week view). */
  punch?: PunchMark;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

/**
 * Shift code chip. `compact` is the small square used in palettes, lists and tables;
 * `default` is the planning cell block (code on line 1, hours on line 2).
 */
export default function ShiftChip({
  code, color, size = 'default', hours, draft, selected, nextDay, conflict, punch, onClick, sx,
}: ShiftChipProps) {
  const c = shiftColors[color];
  const border = `1px ${draft ? 'dashed' : 'solid'} ${draft ? c.text : c.border}`;
  const outline = selected ? { outline: `2px solid ${brand.focus}`, outlineOffset: 1 } : {};

  if (size === 'compact') {
    return (
      <Box
        component="span"
        onClick={onClick}
        sx={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, flexShrink: 0,
          minWidth: 28, height: 22, px: 1.5, borderRadius: '6px', border, bgcolor: c.bg, color: c.text,
          fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap', ...outline, ...sx as object,
        }}
      >
        {code}
        {nextDay && <Box component="span" sx={{ fontSize: 10, fontWeight: 500 }}>+1</Box>}
      </Box>
    );
  }

  return (
    <Box
      onClick={onClick}
      sx={{
        position: 'relative', width: '100%', minWidth: 0, borderRadius: '8px', border, bgcolor: c.bg, color: c.text,
        px: 2, py: 1.5, textAlign: 'left', cursor: onClick ? 'pointer' : 'inherit', ...outline, ...sx as object,
      }}
    >
      <Box sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, pr: (conflict ? 4 : 0) + (punch ? 4 : 0) }}>{code}</Box>
      {hours && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: 12, lineHeight: '18px' }}>
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>{hours}</Box>
          {nextDay && <Box component="span" sx={{ fontSize: 10, fontWeight: 600, flexShrink: 0 }}>+1</Box>}
        </Box>
      )}
      {punch && (
        <Box
          component={PUNCH_MARK[punch][0]}
          role="img"
          aria-label={PUNCH_MARK[punch][2]}
          sx={{ position: 'absolute', top: 6, right: conflict ? 22 : 6, width: 14, height: 14, color: PUNCH_MARK[punch][1] }}
        />
      )}
      {conflict && (
        <Box
          component={AlertTriangle}
          aria-label="Conflit"
          sx={{ position: 'absolute', top: 6, right: 6, width: 14, height: 14, color: status.error.text }}
        />
      )}
    </Box>
  );
}
