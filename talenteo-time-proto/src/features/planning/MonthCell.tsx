import { Box } from '@mui/material';
import { AlertTriangle, Moon01, Plane, Plus } from '@untitled-ui/icons-react';
import { brand, gray, hatch, shiftColors, status } from '../../theme';
import type { CellView } from '../../domain/planning';

interface Props {
  view: CellView;
  selected: boolean;
  conflict: boolean;
}

const box = {
  position: 'relative', height: 28, borderRadius: '6px', display: 'grid', placeItems: 'center',
  fontSize: 10, lineHeight: '14px', fontWeight: 600, letterSpacing: '-0.2px', whiteSpace: 'nowrap', overflow: 'hidden',
} as const;

/** Month view cell: shift code only, or an icon for rest, leave and unplanned days. */
export default function MonthCell({ view, selected, conflict }: Props) {
  const ring = selected ? { outline: `2px solid ${brand.focus}`, outlineOffset: 1 } : {};
  const icon = { width: 14, height: 14 };

  if (view.kind === 'outOfContract') return <Box sx={{ ...box, ...ring, background: hatch }} />;
  if (view.kind === 'leave') {
    return (
      <Box sx={{ ...box, ...ring, bgcolor: status.success.bg, border: `1px solid ${status.success.border}`, color: status.success.text }}>
        <Plane {...icon} />
      </Box>
    );
  }
  if (view.kind === 'rest') {
    const draft = view.entry.status === 'draft';
    return (
      <Box sx={{ ...box, ...ring, color: gray[500], border: draft ? `1px dashed ${gray[400]}` : '1px solid transparent' }}>
        <Moon01 {...icon} />
      </Box>
    );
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
        : <>{first.code}{more.length > 0 && <Box component="span" sx={{ position: 'absolute', top: 0, right: 2, fontSize: 9 }}>+{more.length}</Box>}</>}
    </Box>
  );
}
