import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, ButtonBase, Divider, Menu, MenuItem, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { CalendarPlus01, Check, ChevronDown, ChevronUp, Settings01, XClose } from '@untitled-ui/icons-react';
import { brand, focusRing, gray, shadows, shiftColors } from '../theme';
import { REST } from '../data/types';
import type { Shift } from '../data/types';
import { fmtRange } from '../domain/time';
import ShiftChip from './ShiftChip';
import { RestIcon } from './ShiftPalette';

interface Props {
  shifts: Shift[]; // active, non-archived (Repos included)
  value: string | null;
  onChange: (id: string | null) => void;
  /** Controlled open state (the + of an empty cell opens the list). */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Highlight the trigger: a cell is waiting for a shift. */
  attention?: boolean;
  disabled?: boolean;
  sx?: SxProps<Theme>;
}

const Lead = ({ s }: { s: Shift }) => (s.id === REST ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 32 }} />);
const hours = (s: Shift) => (s.id === REST ? 'Horaire système' : fmtRange(s));

/**
 * "Sélecteur d’horaire" (Figma 9663:105408): picks the shift to assign in the planning.
 * Placeholder = consultation; a selected shift is painted on every clicked cell.
 * Picking the current shift again, or the ✕, goes back to consultation.
 * Selected: the trigger takes the shift's colours and the ✕ replaces the chevron
 * (Figma proposal 9706:102197, option A).
 */
export default function ShiftSelect({ shifts, value, onChange, open, onOpenChange, attention, disabled, sx }: Props) {
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const ordered = [...shifts].sort((a, b) => Number(b.id === REST) - Number(a.id === REST));
  const selected = ordered.find((s) => s.id === value);
  const pick = (id: string) => { onChange(id === value ? null : id); onOpenChange(false); };
  const Chevron = open ? ChevronUp : ChevronDown;
  // Tint of the selected shift (Repos: neutral grey).
  const tint = selected ? (selected.id === REST ? { bg: gray[50], border: gray[300], text: gray[700] } : shiftColors[selected.color]) : null;
  const highlight = open || attention;

  return (
    <>
      {/* Wrapper carries the field look; the trigger and the ✕ are sibling buttons (no button inside a button). */}
      <Box
        ref={setAnchor}
        sx={{
          display: 'flex', alignItems: 'center', minHeight: 40, borderRadius: '8px', overflow: 'hidden',
          border: 1, borderColor: highlight ? brand.focus : tint ? tint.border : 'grey.300', bgcolor: tint ? tint.bg : 'background.paper',
          boxShadow: highlight ? `${shadows.xs}, ${focusRing}` : shadows.xs,
          transition: 'border-color 150ms, box-shadow 150ms, background-color 150ms',
          '&:has(.Mui-focusVisible)': { borderColor: brand.focus, boxShadow: `${shadows.xs}, ${focusRing}` },
          ...(disabled && { bgcolor: 'grey.50', opacity: 0.6 }),
          ...(attention && { animation: 'tal-select-pulse 1.2s ease-out 2', '@keyframes tal-select-pulse': { '0%': { boxShadow: '0 0 0 0 var(--tal-brand-ring)' }, '60%': { boxShadow: '0 0 0 8px var(--tal-brand-ring)' }, '100%': { boxShadow: focusRing } } }),
          ...sx as object,
        }}
      >
        <ButtonBase
          disabled={disabled}
          onClick={() => onOpenChange(!open)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={selected ? `Horaire à affecter : ${selected.name}` : 'Affecter un horaire'}
          sx={{
            flex: 1, minWidth: 0, alignSelf: 'stretch', display: 'flex', alignItems: 'center', gap: 2, pl: 3, pr: selected ? 1 : 3, py: 2,
            textAlign: 'left', fontSize: 14, lineHeight: '20px', '&.Mui-disabled': { color: 'grey.500' },
          }}
        >
          {selected && tint ? (
            <>
              <Lead s={selected} />
              <Box sx={{ flex: 1, minWidth: 0, fontWeight: 500, color: tint.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selected.name}</Box>
              <Box sx={{ color: tint.text, opacity: 0.85, whiteSpace: 'nowrap', flexShrink: 0 }}>{hours(selected)}</Box>
            </>
          ) : (
            <>
              <Box component={CalendarPlus01} sx={{ width: 20, height: 20, color: 'grey.500', flexShrink: 0 }} />
              <Box sx={{ flex: 1, minWidth: 0, color: 'grey.500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Affecter un horaire…</Box>
              <Box component={Chevron} sx={{ width: 20, height: 20, color: 'grey.400', flexShrink: 0 }} />
            </>
          )}
        </ButtonBase>
        {selected && tint && (
          <Tooltip title="Désélectionner l’horaire" arrow>
            <ButtonBase
              disabled={disabled}
              aria-label={`Désélectionner ${selected.name}`}
              onClick={() => { onChange(null); onOpenChange(false); }}
              sx={{
                flexShrink: 0, mr: 2, ml: 0.5, p: '2px', borderRadius: '6px', color: tint.text,
                '&:hover': { bgcolor: tint.border }, '& svg': { width: 16, height: 16 },
              }}
            >
              <XClose />
            </ButtonBase>
          </Tooltip>
        )}
      </Box>
      <Menu
        anchorEl={anchor} open={open && !!anchor} onClose={() => onOpenChange(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: Math.max(anchor?.clientWidth ?? 0, 300), maxWidth: 'calc(100vw - 32px)', maxHeight: 420 } }, list: { role: 'listbox', 'aria-label': 'Horaires actifs', sx: { py: 1 } } }}
      >
        {ordered.map((s) => (
          <MenuItem key={s.id} role="option" aria-selected={s.id === value} selected={s.id === value} onClick={() => pick(s.id)}
            sx={{ gap: 2, mx: 1, borderRadius: '6px', minHeight: 40, fontSize: 14 }}>
            <Lead s={s} />
            <Box sx={{ flex: '1 0 auto', fontWeight: 500, color: 'grey.900', whiteSpace: 'nowrap', pr: 4 }}>{s.name}</Box>
            <Box sx={{ color: 'grey.500', whiteSpace: 'nowrap', fontSize: 14, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{hours(s)}</Box>
            <Box sx={{ width: 20, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {s.id === value && <Box component={Check} sx={{ width: 20, height: 20, color: 'brand.text' }} />}
            </Box>
          </MenuItem>
        ))}
        <Divider sx={{ my: 1 }} />
        <MenuItem onClick={() => { onOpenChange(false); navigate('/horaires'); }} sx={{ gap: 2, mx: 1, borderRadius: '6px', fontSize: 14, color: 'grey.700', fontWeight: 600 }}>
          <Box component={Settings01} sx={{ width: 16, height: 16, color: 'grey.500' }} />Gérer les horaires de travail
        </MenuItem>
      </Menu>
    </>
  );
}
