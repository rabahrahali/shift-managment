import { useState } from 'react';
import { Box, ButtonBase, Menu, MenuItem } from '@mui/material';
import { ChevronDown, Moon01 } from '@untitled-ui/icons-react';
import { brand, shadows } from '../theme';
import { REST } from '../data/types';
import type { Shift } from '../data/types';
import ShiftChip from './ShiftChip';

interface Props {
  shifts: Shift[]; // active, non-archived (Repos included)
  value: string | null;
  onChange: (id: string | null) => void;
  /** Items shown before the "+N Plus d'horaires" menu. */
  visible?: number;
  /** Mobile: one scrolling row, and the overflow button shows only "+N ⌄". */
  compact?: boolean;
}

const pillSx = (on: boolean) => ({
  display: 'inline-flex', alignItems: 'center', gap: 2, height: 32, pl: 1, pr: 3, borderRadius: '8px',
  border: on ? `2px solid ${brand.focus}` : '1px solid', borderColor: on ? brand.focus : 'grey.300', m: on ? 0 : '1px',
  bgcolor: 'background.paper', fontSize: 14, fontWeight: 500, color: 'grey.700', whiteSpace: 'nowrap', boxShadow: shadows.xs,
  '&:hover': { bgcolor: 'grey.50' },
});

export const RestIcon = () => (
  <Box component="span" sx={{ width: 30, height: 22, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '6px', border: 1, borderColor: 'grey.200', bgcolor: 'grey.50', color: 'grey.600' }}>
    <Moon01 width={12} height={12} />
  </Box>
);

/** "Horaires actifs" palette: pick one shift (or Repos) to paint days with. Click again to unselect. */
export default function ShiftPalette({ shifts, value, onChange, visible = 4, compact }: Props) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const ordered = [...shifts].sort((a, b) => Number(b.id === REST) - Number(a.id === REST));
  // Keep the selected shift visible even if it lives in the overflow menu.
  let shown = ordered.slice(0, visible);
  const selected = ordered.find((s) => s.id === value);
  if (selected && !shown.includes(selected)) shown = [...shown.slice(0, visible - 1), selected];
  const rest = ordered.filter((s) => !shown.includes(s));

  const item = (s: Shift) => (
    <ButtonBase key={s.id} sx={pillSx(value === s.id)} onClick={() => onChange(value === s.id ? null : s.id)} aria-pressed={value === s.id}>
      {s.id === REST ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} />}
      {s.name}
    </ButtonBase>
  );

  return (
    <Box role="toolbar" aria-label="Horaires actifs"
      sx={compact
        ? { display: 'flex', gap: 2, overflowX: 'auto', mx: -1, px: 1, py: '2px', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' }, '& > *': { flexShrink: 0 } }
        : { display: 'flex', flexWrap: 'wrap', gap: 2 }}>
      {shown.map(item)}
      {rest.length > 0 && (
        <>
          <ButtonBase sx={{ ...pillSx(false), ...(compact && { pr: 2 }) }} onClick={(e) => setAnchor(e.currentTarget)} aria-haspopup="menu" aria-label={`${rest.length} autres horaires`}>
            <Box component="span" sx={{ px: 1.5, height: 22, display: 'grid', placeItems: 'center', borderRadius: '6px', border: 1, borderColor: 'grey.200', fontSize: 12, fontWeight: 600 }}>
              +{rest.length}
            </Box>
            {!compact && 'Plus d’horaires'}
            <ChevronDown width={16} height={16} />
          </ButtonBase>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { maxHeight: 320, minWidth: 240 } } }}>
            {rest.map((s) => (
              <MenuItem key={s.id} onClick={() => { onChange(s.id); setAnchor(null); }}>
                {s.id === REST ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} />}
                {s.name}
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </Box>
  );
}
