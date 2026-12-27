import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { AlertTriangle } from '@untitled-ui/icons-react';
import { brand, shiftColors, status } from '../theme';
import type { ShiftColor } from '../data/types';
import type { PunchMark } from '../domain/punches';
import PlanningStatusIcon from './PlanningStatusIcon';

export interface ShiftChipProps {
  code: string;
  color: ShiftColor;
  size?: 'compact' | 'default';
  hours?: string;
  draft?: boolean;
  selected?: boolean;
  nextDay?: boolean;
  conflict?: boolean;
  /** Time tracking marker (planning week view): a "Planning status icon". */
  punch?: PunchMark;
  onClick?: () => void;
  sx?: SxProps<Theme>;
}

/**
 * "Shift chip". `compact` is the code-only chip (month view, palettes, lists);
 * `default` is the planning cell block: code + alerts on line 1, hours on line 2.
 * Published = solid border, Draft = dashed border in the colour's solid tone.
 */
export default function ShiftChip({
  code, color, size = 'default', hours, draft, selected, nextDay, conflict, punch, onClick, sx,
}: ShiftChipProps) {
  const c = shiftColors[color];
  const border = `1px ${draft ? 'dashed' : 'solid'} ${draft ? c.solid : c.border}`;
  // Selection ring: 2 px brand, 2 px away from the chip.
  const ring = selected ? { outline: `2px solid ${brand.focus}`, outlineOffset: 2 } : {};

  if (size === 'compact') {
    return (
      <Box
        component="span"
        onClick={onClick}
        sx={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, flexShrink: 0,
          minWidth: 28, height: 24, px: 1, borderRadius: '6px', border, bgcolor: c.bg, color: c.text,
          fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap', ...ring, ...sx as object,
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
        position: 'relative', width: '100%', minWidth: 0, minHeight: 48, borderRadius: '6px', border, bgcolor: c.bg, color: c.text,
        display: 'flex', flexDirection: 'column', gap: '2px', px: 1.5, py: 1, textAlign: 'left', cursor: onClick ? 'pointer' : 'inherit',
        ...ring, ...sx as object,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 18 }}>
        <Box component="span" sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap' }}>{code}</Box>
        {(conflict || punch) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {conflict && <Box component={AlertTriangle} role="img" aria-label="Conflit" sx={{ width: 12, height: 12, color: status.error.text }} />}
            {punch && <PlanningStatusIcon status={punch} />}
          </Box>
        )}
      </Box>
      {hours && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: 12, lineHeight: '18px' }}>
          <Box component="span" sx={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>{hours}</Box>
          {nextDay && <Box component="span" sx={{ fontWeight: 600, flexShrink: 0, color: c.solid }}>+1</Box>}
        </Box>
      )}
    </Box>
  );
}
