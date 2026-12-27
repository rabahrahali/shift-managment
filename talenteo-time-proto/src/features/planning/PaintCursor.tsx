import { useEffect, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { SlashCircle01 } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import { RestIcon } from '../../components/ShiftPalette';
import { fmtRange, isOvernight } from '../../domain/time';
import { shadows } from '../../theme';
import { REST } from '../../data/types';
import type { Shift } from '../../data/types';

/** Offset from the pointer tip, so the label never hides the cell under it. */
const OFFSET = { x: 16, y: 18 };

/**
 * Paint mode (desktop): a label with the selected shift follows the pointer as long as a shift is selected.
 * Over a day that can't take it (leave, out of contract) it turns into a "can't assign" hint; outside the
 * calendar it stays, faded, with a "not here" badge. Hidden only when the pointer leaves the window.
 */
export default function PaintCursor({ shift }: { shift: Shift }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'hidden' | 'ok' | 'blocked' | 'outside'>('hidden');

  useEffect(() => {
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const cell = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cell]');
      setState(!cell ? 'outside' : cell.dataset.paint === 'no' ? 'blocked' : 'ok');
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        // Flip to the left / above near the window edges.
        const x = e.clientX + OFFSET.x + el.offsetWidth > window.innerWidth ? e.clientX - OFFSET.x / 2 - el.offsetWidth : e.clientX + OFFSET.x;
        const y = e.clientY + OFFSET.y + el.offsetHeight > window.innerHeight ? e.clientY - OFFSET.y / 2 - el.offsetHeight : e.clientY + OFFSET.y;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
    };
    const hide = () => setState('hidden');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', hide);
    };
  }, []);

  const rest = shift.id === REST;
  const blocked = state === 'blocked';
  const outside = state === 'outside';
  return (
    <Box
      ref={ref}
      aria-hidden
      sx={{
        position: 'fixed', top: 0, left: 0, zIndex: 1600, pointerEvents: 'none',
        display: 'flex', alignItems: 'center', gap: 2, py: 1.5, pl: 1.5, pr: 3,
        bgcolor: 'background.paper', border: 1, borderRadius: '10px',
        borderColor: blocked || outside ? 'grey.300' : 'brand.border',
        boxShadow: outside ? shadows.sm : shadows.lg,
        opacity: state === 'hidden' ? 0 : 1, transition: 'opacity 120ms, border-color 120ms, box-shadow 120ms',
        // Outside the calendar: the card stays opaque, its content goes low contrast (grey chip, grey text).
        '& .paint-body': { filter: outside ? 'grayscale(1)' : 'none', opacity: outside ? 0.5 : 1, transition: 'opacity 120ms' },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      {outside && (
        <Box sx={{ position: 'absolute', top: -7, right: -7, width: 18, height: 18, borderRadius: '50%', display: 'grid', placeItems: 'center',
          bgcolor: 'background.paper', border: 1, borderColor: 'grey.300', color: 'grey.500' }}>
          <SlashCircle01 width={12} height={12} />
        </Box>
      )}
      <Box className="paint-body" sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {blocked
        ? <Box sx={{ width: 28, height: 22, display: 'grid', placeItems: 'center', color: 'grey.500' }}><SlashCircle01 width={16} height={16} /></Box>
        : rest ? <RestIcon /> : <ShiftChip size="compact" code={shift.code} color={shift.color} />}
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, lineHeight: '18px', fontWeight: 600, color: blocked ? 'grey.500' : 'grey.900', whiteSpace: 'nowrap' }}>
          {blocked ? 'Jour non modifiable' : shift.name}
        </Typography>
        {!blocked && !rest && (
          <Typography sx={{ fontSize: 11, lineHeight: '16px', color: 'grey.600', whiteSpace: 'nowrap' }}>
            {fmtRange(shift)}{isOvernight(shift) ? ' (+1)' : ''}
          </Typography>
        )}
      </Box>
      </Box>
    </Box>
  );
}
