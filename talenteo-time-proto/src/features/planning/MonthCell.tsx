import { Box } from '@mui/material';
import { Flag01, Moon01, Plus } from '@untitled-ui/icons-react';
import { brand, gray, shiftColors, status } from '../../theme';
import { absenceTone } from '../../components/absenceStyle';
import type { CellView } from '../../domain/planning';

interface Props {
  view: CellView;
  selected: boolean;
  /** Public holiday: rest and unplanned days show the flag chip. */
  holiday?: boolean;
}

// "Schedule cell · month": Shift chip Size=Compact (code only) or a Day status chip without its label, 24 px high.
const box = {
  position: 'relative', height: 24, borderRadius: '6px', display: 'grid', placeItems: 'center',
  fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden',
} as const;

/**
 * Month view cell: shift code, or an icon chip for rest and holiday; a leave is one hatched band over its days
 * (the cell spans them), an unplanned day a dashed "+" box down to the bottom of the row. Out of contract: the
 * cell itself is hatched, nothing inside.
 */
export default function MonthCell({ view, selected, holiday }: Props) {
  const ring = selected ? { outline: `2px solid ${brand.focus}`, outlineOffset: 1 } : {};
  const icon = { width: 12, height: 12 };
  const neutral = (draft = false) => ({ bgcolor: gray[50], color: gray[600], border: `1px ${draft ? 'dashed' : 'solid'} ${draft ? gray[500] : gray[200]}` });

  if (view.kind === 'outOfContract') return null;
  if (view.kind === 'leave') {
    const pending = view.absence.status === 'pending';
    const c = pending ? status.warning : absenceTone(view.absence.type);
    const stripe = `color-mix(in srgb, ${c.bg} 55%, ${c.border})`;
    return (
      <Box aria-label={view.absence.type}
        sx={{ ...box, ...ring, border: `1px solid ${c.border}`, background: `repeating-linear-gradient(-45deg, ${c.bg} 0 5px, ${stripe} 5px 8.5px)` }} />
    );
  }
  if (holiday && (view.kind === 'rest' || view.kind === 'unplanned')) {
    return <Box sx={{ ...box, ...ring, ...neutral(view.entry?.status === 'draft') }}><Flag01 {...icon} /></Box>;
  }
  if (view.kind === 'rest') {
    return <Box sx={{ ...box, ...ring, ...neutral(view.entry.status === 'draft') }}><Moon01 {...icon} /></Box>;
  }
  if (view.kind === 'unplanned') {
    return (
      <Box sx={{ ...box, ...ring, height: '100%', minHeight: 24, borderRadius: '4px', border: `1px dashed ${gray[300]}`, color: gray[500] }}>
        <Plus {...icon} />
      </Box>
    );
  }

  const [first, ...more] = view.shifts;
  if (!first) return null;
  const c = shiftColors[first.color];
  const draft = view.entry.status === 'draft';
  return (
    <Box sx={{ ...box, ...ring, bgcolor: c.bg, color: c.text, border: `1px ${draft ? 'dashed' : 'solid'} ${draft ? c.solid : c.border}` }}>
      {first.code}
      {more.length > 0 && <Box component="span" sx={{ position: 'absolute', top: 0, right: 2, fontSize: 9, lineHeight: '12px' }}>+{more.length}</Box>}
    </Box>
  );
}
