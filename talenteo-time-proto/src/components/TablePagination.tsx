import { useState } from 'react';
import { Box, ButtonBase, Menu, MenuItem, Typography } from '@mui/material';
import { ArrowLeft, ArrowRight, Check, ChevronDown } from '@untitled-ui/icons-react';
import { useIsMobile } from '../hooks/useIsMobile';
import { focusRing, gray, shadows, white } from '../theme';

interface Props {
  page: number; // 0-based
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizes?: number[];
}

/** Page numbers with gaps: 1 2 3 … 8 9 10 (current page kept visible). */
const pageList = (count: number, current: number): (number | 'gap')[] => {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);
  const keep = new Set([0, 1, 2, count - 3, count - 2, count - 1, current - 1, current, current + 1].filter((p) => p >= 0 && p < count));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? ['gap' as const, p] : [p]));
};

const cell = {
  minHeight: 40, minWidth: 40, px: 2, fontSize: 14, fontWeight: 600, lineHeight: '20px', color: 'grey.700', gap: 2,
  bgcolor: white, borderRight: 1, borderColor: 'grey.300', '&:last-of-type': { borderRight: 0 },
  '&:hover:not(.Mui-disabled)': { bgcolor: gray[50], color: 'grey.800' },
  '&.Mui-disabled': { color: 'grey.400' },
  '&.Mui-focusVisible': { boxShadow: focusRing, zIndex: 1 },
  '& svg': { width: 20, height: 20 },
} as const;
const group = { display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', overflow: 'hidden', boxShadow: shadows.xs, flexShrink: 0 } as const;

/** Table footer (Untitled UI "Pagination"): rows per page · range · Précédent 1 2 3 … Suivant. */
export default function TablePagination({ page, pageSize, total, onPageChange, onPageSizeChange, pageSizes = [10, 25, 50] }: Props) {
  const isMobile = useIsMobile();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const count = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? page * pageSize + 1 : 0;
  const to = Math.min(total, (page + 1) * pageSize);

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, pt: 3, pb: 4, px: isMobile ? 4 : 6, borderTop: 1, borderColor: 'grey.200' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1, minWidth: 0 }}>
        <Box sx={group}>
          <ButtonBase aria-label="Lignes par page" aria-haspopup="listbox" onClick={(e) => setAnchor(e.currentTarget)} sx={{ ...cell, px: 4 }}>
            {pageSize}<ChevronDown />
          </ButtonBase>
        </Box>
        {!isMobile && <Typography variant="body2" sx={{ color: 'grey.700', whiteSpace: 'nowrap' }}>Lignes par page</Typography>}
        <Typography variant="body2" sx={{ color: 'grey.700', whiteSpace: 'nowrap' }}>
          <b style={{ fontWeight: 600 }}>{from}–{to}</b> de <b style={{ fontWeight: 600 }}>{total}</b>
        </Typography>
      </Box>
      <Box component="nav" aria-label="Pagination" sx={group}>
        <ButtonBase disabled={page === 0} onClick={() => onPageChange(page - 1)} aria-label="Page précédente" sx={{ ...cell, px: isMobile ? 2 : 4 }}>
          <ArrowLeft />{!isMobile && 'Précédent'}
        </ButtonBase>
        {!isMobile && pageList(count, page).map((p, i) => (p === 'gap'
          ? <Box key={`gap-${i}`} sx={{ ...cell, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>…</Box>
          : (
            <ButtonBase key={p} onClick={() => onPageChange(p)} aria-current={p === page ? 'page' : undefined}
              sx={{ ...cell, ...(p === page && { bgcolor: gray[50], color: 'grey.800' }) }}>
              {p + 1}
            </ButtonBase>
          )))}
        <ButtonBase disabled={page >= count - 1} onClick={() => onPageChange(page + 1)} aria-label="Page suivante" sx={{ ...cell, px: isMobile ? 2 : 4 }}>
          {!isMobile && 'Suivant'}<ArrowRight />
        </ButtonBase>
      </Box>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { minWidth: 96 } } }}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }} transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}>
        {pageSizes.map((s) => (
          <MenuItem key={s} selected={s === pageSize} onClick={() => { onPageSizeChange(s); setAnchor(null); }}>
            <Box sx={{ flex: 1 }}>{s}</Box>{s === pageSize && <Box component={Check} sx={{ color: 'brand.text' }} />}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
