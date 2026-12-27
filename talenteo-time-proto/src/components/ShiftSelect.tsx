import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, ButtonBase, Divider, Menu, MenuItem, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { CalendarPlus01, Check, ChevronDown, ChevronUp, Settings01, XClose } from '@untitled-ui/icons-react';
import { brand, focusRing, shadows } from '../theme';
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

const Lead = ({ s }: { s: Shift }) => (s.id === REST ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 36, flexShrink: 0 }} />);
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
  const highlight = open || attention;
  const pulse = attention && { animation: 'tal-select-pulse 1.2s ease-out 2', '@keyframes tal-select-pulse': { '0%': { boxShadow: '0 0 0 0 var(--tal-brand-ring)' }, '60%': { boxShadow: '0 0 0 8px var(--tal-brand-ring)' }, '100%': { boxShadow: focusRing } } };

  return (
    <>
      {selected ? (
        // State=Selected / Focused / Open / Disabled: white field with the shift chip, its name and hours;
        // ✕ clears it (chevron-up while the list is open). Wrapper + sibling buttons: no button inside a button.
        <Box
          ref={setAnchor}
          sx={{
            display: 'flex', alignItems: 'center', height: 40, borderRadius: '8px', overflow: 'hidden',
            border: 1, borderColor: highlight ? brand.focus : 'grey.300', bgcolor: disabled ? 'grey.50' : 'background.paper',
            boxShadow: shadows.xs, transition: 'border-color 150ms',
            '&:has(.Mui-focusVisible)': { borderColor: brand.focus },
            ...pulse,
            ...sx as object,
          }}
        >
          <ButtonBase
            disabled={disabled}
            onClick={() => onOpenChange(!open)}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={`Horaire à affecter : ${selected.name}`}
            sx={{ flex: 1, minWidth: 0, alignSelf: 'stretch', display: 'flex', alignItems: 'center', gap: 2, pl: 2, pr: open ? 0 : 1, textAlign: 'left', fontSize: 14, lineHeight: '20px' }}
          >
            <Lead s={selected} />
            <Box sx={{ flex: 1, minWidth: 0, fontWeight: 500, color: disabled ? 'grey.500' : 'grey.900', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{selected.name}</Box>
            <Box sx={{ color: disabled ? 'grey.500' : 'grey.600', whiteSpace: 'nowrap', flexShrink: 0 }}>{hours(selected)}</Box>
          </ButtonBase>
          {open ? (
            <Box component={ChevronUp} aria-hidden sx={{ width: 20, height: 20, color: 'grey.400', flexShrink: 0, mx: 3 }} />
          ) : !disabled && (
            <Tooltip title="Désélectionner l’horaire" arrow>
              <ButtonBase
                aria-label={`Désélectionner ${selected.name}`}
                onClick={() => { onChange(null); onOpenChange(false); }}
                sx={{ flexShrink: 0, mr: 3, ml: 1, p: '2px', borderRadius: '6px', color: 'grey.400', '&:hover': { bgcolor: 'grey.100', color: 'grey.600' }, '& svg': { width: 16, height: 16 } }}
              >
                <XClose />
              </ButtonBase>
            </Tooltip>
          )}
        </Box>
      ) : (
        // State=Placeholder: secondary button "Affecter un horaire" (calendar-plus · chevron).
        <Button
          ref={setAnchor}
          variant="outlined"
          disabled={disabled}
          onClick={() => onOpenChange(!open)}
          aria-haspopup="listbox"
          aria-expanded={open}
          startIcon={<CalendarPlus01 />}
          endIcon={open ? <ChevronUp /> : <ChevronDown />}
          sx={{
            height: 40, px: '14px', gap: 0, whiteSpace: 'nowrap', flexShrink: 0, justifyContent: 'center',
            '& .MuiButton-startIcon': { ml: 0, mr: 1 }, '& .MuiButton-endIcon': { ml: 1, mr: 0 },
            ...(highlight && { borderColor: brand.focus }),
            ...pulse,
            ...sx as object,
          }}
        >
          Affecter un horaire
        </Button>
      )}
      <Menu
        anchorEl={anchor} open={open && !!anchor} onClose={() => onOpenChange(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: Math.max(anchor?.clientWidth ?? 0, 320), maxWidth: 'calc(100vw - 32px)', maxHeight: 420 } }, list: { role: 'listbox', 'aria-label': 'Horaires actifs', sx: { p: 1, display: 'flex', flexDirection: 'column', gap: '2px' } } }}
      >
        {ordered.map((s) => (
          <MenuItem key={s.id} role="option" aria-selected={s.id === value} selected={s.id === value} onClick={() => pick(s.id)}
            sx={{ gap: 2, p: 2, borderRadius: '6px', minHeight: 40, fontSize: 14, '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'grey.50' } }}>
            <Lead s={s} />
            <Box sx={{ flex: 1, fontWeight: 500, color: 'grey.900', whiteSpace: 'nowrap', pr: 4 }}>{s.name}</Box>
            <Box sx={{ color: 'grey.600', whiteSpace: 'nowrap', fontSize: 14, flexShrink: 0 }}>{hours(s)}</Box>
            <Box sx={{ width: 20, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {s.id === value && <Box component={Check} sx={{ width: 20, height: 20, color: 'brand.text' }} />}
            </Box>
          </MenuItem>
        ))}
        <Divider sx={{ my: '2px !important', mx: -1 }} />
        <MenuItem onClick={() => { onOpenChange(false); navigate('/horaires'); }} sx={{ gap: 2, p: 2, minHeight: 36, borderRadius: '6px', fontSize: 14, color: 'grey.600', fontWeight: 500 }}>
          <Box component={Settings01} sx={{ width: 20, height: 20, color: 'grey.500' }} />Gérer les horaires de travail
        </MenuItem>
      </Menu>
    </>
  );
}
