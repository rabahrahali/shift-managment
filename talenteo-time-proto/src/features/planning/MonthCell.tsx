import { Box } from '@mui/material';
import { AlertTriangle, Flag01, Moon01, Plane, Plus } from '@untitled-ui/icons-react';
import { brand, gray, hatch, shiftColors, status } from '../../theme';
import { absenceTone } from '../../components/absenceStyle';
import type { CellView } from '../../domain/planning';

interface Props {
  view: CellView;
  selected: boolean;
  conflict: boolean;
  /** Public holiday: rest and unplanned days show the flag chip. */
  holiday?: boolean;
}

// "Schedule cell · month": Shift chip Size=Compact (code only) or a Day status chip without its label.
const box = {
  position: 'relative', height: 24, borderRadius: '6px', display: 'grid', placeItems: 'center',
  fontSize: 12, lineHeight: '18px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden',
} as const;

/** Month view cell: shift code only, or an icon for rest, holiday, leave and unplanned days. */
export default function MonthCell({ view, selected, conflict, holiday }: Props) {
  const ring = selected ? { outline: `2px solid ${brand.focus}`, outlineOffset: 1 } : {};
  const icon = { width: 12, height: 12 };
  const neutral = (draft = false) => ({ bgcolor: gray[50], color: gray[600], border: `1px ${draft ? 'dashed' : 'solid'} ${draft ? gray[500] : gray[200]}` });

  if (view.kind === 'outOfContract') return <Box sx={{ ...box, ...ring, background: hatch }} />;
  if (view.kind === 'leave') {
    const c = absenceTone(view.absence.type);
    return (
      <Box sx={{ ...box, ...ring, bgcolor: c.bg, border: `1px solid ${c.border}`, color: c.text }}>
        <Plane {...icon} />
      </Box>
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
      <Box sx={{ ...box, ...ring, border: `1px dashed ${gray[300]}`, color: gray[400] }}>
        <Plus width={12} height={12} />
      </Box>
    );
  }

  const [first, ...more] = view.shifts;
  if (!first) return null;
  const c = shiftColors[first.color];
  const draft = view.entry.status === 'draft';
  return (
    <Box sx={{ ...box, ...ring, bgcolor: c.bg, color: c.text, border: `1px ${draft ? 'dashed' : 'solid'} ${draft ? c.text : c.border}` }}>
      {conflict
        ? <AlertTriangle width={13} height={13} color={status.error.text} />
        : <>{first.code}{more.length > 0 && <Box component="span" sx={{ position: 'absolute', top: 0, right: 2, fontSize: 9, lineHeight: '12px' }}>+{more.length}</Box>}</>}
    </Box>
  );
}
