import { useState } from 'react';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { Box, Checkbox, Divider, IconButton, Menu, MenuItem, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { ArrowDown, ArrowUp, ChevronSelectorVertical, DotsVertical } from '@untitled-ui/icons-react';
import { brand, gray, shadows, status, white } from '../theme';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  width?: number | string;
  minWidth?: number;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
}

export interface RowAction<T> {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  onClick: (row: T) => void;
  danger?: boolean;
  dividerBefore?: boolean;
}

export interface SortState { key: string; dir: 'asc' | 'desc' }

interface Props<T> {
  rows: T[];
  columns: Column<T>[]; // the first column is pinned on mobile and carries the checkbox
  getRowId: (row: T) => string;
  selectable?: boolean;
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  sort?: SortState;
  onSortChange?: (s: SortState) => void;
  onRowClick?: (row: T) => void;
  activeRowId?: string | null;
  actions?: (row: T) => RowAction<T>[];
  rowHeight?: number;
  empty?: ReactNode;
  /** Rendered inside the card, above the table (e.g. a count). */
  header?: ReactNode;
  /** Rendered inside the card, under the table (e.g. pagination). */
  footer?: ReactNode;
  /** Horizontal cell padding in px (default 16). */
  cellPx?: number;
  /** 'selector': unsorted sortable columns show ⇅ (Untitled UI table), sorted ones an arrow. */
  sortIcon?: 'arrow' | 'selector';
}

const stickyLeft = { position: 'sticky', left: 0, zIndex: 1, bgcolor: 'inherit', boxShadow: { xs: `inset -1px 0 0 ${gray[200]}`, md: 'none' } } as const;
const stickyRight = { position: 'sticky', right: 0, zIndex: 1, bgcolor: 'inherit' } as const;

/** Column table in a 12px bordered card: select-all (indeterminate), sort arrow, ⋮ row menu. */
export default function DataTable<T>({
  rows, columns, getRowId, selectable, selected = [], onSelectedChange, sort, onSortChange,
  onRowClick, activeRowId, actions, rowHeight = 64, empty, header: cardHeader, footer, cellPx, sortIcon = 'arrow',
}: Props<T>) {
  const px = cellPx !== undefined ? { px: `${cellPx}px` } : {};
  const [menu, setMenu] = useState<{ el: HTMLElement; row: T } | null>(null);
  const ids = rows.map(getRowId);
  const allChecked = ids.length > 0 && ids.every((id) => selected.includes(id));
  const someChecked = !allChecked && ids.some((id) => selected.includes(id));
  const toggle = (id: string) =>
    onSelectedChange?.(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const menuRowId = menu ? getRowId(menu.row) : null;

  const header = (c: Column<T>) => {
    if (!c.sortable) return c.header;
    const active = sort?.key === c.key;
    const Arrow = !active && sortIcon === 'selector' ? ChevronSelectorVertical : active && sort?.dir === 'desc' ? ArrowUp : ArrowDown;
    const iconSize = Arrow === ChevronSelectorVertical ? 12 : 14;
    return (
      <Box
        component="button"
        onClick={() => onSortChange?.({ key: c.key, dir: active && sort?.dir === 'asc' ? 'desc' : 'asc' })}
        sx={{ all: 'unset', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 1, color: active ? 'grey.700' : 'inherit', '& svg': { color: active ? 'grey.700' : 'grey.400' } }}
      >
        {c.header}<Box component={Arrow} sx={{ width: iconSize, height: iconSize }} />
      </Box>
    );
  };

  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden', bgcolor: white, boxShadow: shadows.xs }}>
      {cardHeader}
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={{ minWidth: '100%', borderCollapse: 'separate' }}>
          <TableHead>
            <TableRow sx={{ bgcolor: white }}>
              {columns.map((c, i) => (
                <TableCell key={c.key} align={c.align} sx={{ width: c.width, minWidth: c.minWidth, whiteSpace: 'nowrap', ...px, ...(i === 0 && stickyLeft) }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: c.align === 'right' ? 'flex-end' : 'flex-start' }}>
                    {i === 0 && selectable && (
                      <Checkbox
                        checked={allChecked}
                        indeterminate={someChecked}
                        onChange={() => onSelectedChange?.(allChecked || someChecked ? [] : ids)}
                        inputProps={{ 'aria-label': 'Tout sélectionner' }}
                        sx={{ p: 0 }}
                      />
                    )}
                    {header(c)}
                  </Box>
                </TableCell>
              ))}
              {actions && <TableCell sx={{ width: 64, ...stickyRight }} />}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => {
              const id = getRowId(row);
              const highlighted = id === activeRowId || id === menuRowId || selected.includes(id);
              return (
                <TableRow
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  sx={{
                    height: rowHeight, cursor: onRowClick ? 'pointer' : 'default', bgcolor: highlighted ? gray[50] : white,
                    '&:hover': { bgcolor: gray[50] }, '&:last-of-type td': { borderBottom: 0 },
                  }}
                >
                  {columns.map((c, i) => (
                    <TableCell key={c.key} align={c.align} sx={i === 0 ? { ...stickyLeft, ...px, color: 'grey.900', fontWeight: 500, whiteSpace: 'nowrap' } : { ...px, whiteSpace: 'nowrap' }}>
                      {i === 0 && selectable ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                          <Checkbox
                            checked={selected.includes(id)}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggle(id)}
                            inputProps={{ 'aria-label': 'Sélectionner la ligne' }}
                            sx={{ p: 0 }}
                          />
                          {c.render(row)}
                        </Box>
                      ) : c.render(row)}
                    </TableCell>
                  ))}
                  {actions && (
                    <TableCell align="right" sx={stickyRight}>
                      <IconButton
                        size="small"
                        aria-label="Actions"
                        aria-haspopup="menu"
                        onClick={(e) => { e.stopPropagation(); setMenu({ el: e.currentTarget, row }); }}
                        sx={{ border: '2px solid', borderColor: menuRowId === id ? brand.focus : 'transparent', color: menuRowId === id ? 'brand.text' : 'grey.400' }}
                      >
                        <DotsVertical />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Box>
      {rows.length === 0 && empty}
      {footer}
      <Menu
        anchorEl={menu?.el}
        open={!!menu}
        onClose={() => setMenu(null)}
        onClick={(e) => e.stopPropagation()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
      >
        {menu && actions?.(menu.row).flatMap((a) => [
          ...(a.dividerBefore ? [<Divider key={`${a.label}-divider`} sx={{ my: '4px !important' }} />] : []),
          <MenuItem
            key={a.label}
            onClick={() => { const r = menu.row; setMenu(null); a.onClick(r); }}
            sx={a.danger ? { color: status.error.text, '& svg': { color: status.error.text } } : { '& svg': { color: 'grey.500' } }}
          >
            <a.icon />{a.label}
          </MenuItem>,
        ])}
      </Menu>
    </Box>
  );
}
