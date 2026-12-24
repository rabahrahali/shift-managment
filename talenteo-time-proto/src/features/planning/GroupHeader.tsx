import { Box, ButtonBase } from '@mui/material';
import { ChevronDown } from '@untitled-ui/icons-react';
import { brand, gray } from '../../theme';
import type { EmployeeGroup } from './grouping';
import { usePlanningUi } from './usePlanningUi';

interface Props {
  group: EmployeeGroup;
  /** Inside the week / month table: the number of columns to span. Omit for the mobile lists. */
  colSpan?: number;
  /** Mobile lists use the short label. */
  short?: boolean;
}

/** "Schedule group row": Siège Alger · Production — Atelier A  4 employés. Click folds / unfolds the group. */
export default function GroupHeader({ group, colSpan, short }: Props) {
  const { collapsed, set } = usePlanningUi();
  const open = !collapsed.includes(group.key);
  const label = short ? group.short : group.label;
  const toggle = () => set({ collapsed: open ? [...collapsed, group.key] : collapsed.filter((k) => k !== group.key) });

  const button = (
    <ButtonBase onClick={toggle} aria-expanded={open} aria-label={`${label}, ${group.count} employé${group.count > 1 ? 's' : ''} : ${open ? 'replier' : 'déplier'}`}
      sx={{
        display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 2, px: 4, py: 2, minHeight: 40, fontSize: 14, lineHeight: '20px',
        width: colSpan ? 'auto' : '100%', maxWidth: '100%', '&:focus-visible': { outline: `2px solid ${brand.focus}`, outlineOffset: -2 },
      }}>
      <Box component={ChevronDown} aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, color: 'grey.500', transition: 'transform .15s', transform: open ? 'none' : 'rotate(-90deg)' }} />
      <Box sx={{ fontWeight: 600, color: 'grey.900', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Box>
      <Box sx={{ color: 'grey.600', whiteSpace: 'nowrap', flexShrink: 0 }}>{group.count} employé{group.count > 1 ? 's' : ''}</Box>
    </ButtonBase>
  );

  if (!colSpan) return <Box sx={{ bgcolor: gray[50], borderBottom: 1, borderColor: 'grey.200', '&:last-child': { borderBottom: 0 } }}>{button}</Box>;
  return (
    <tr>
      <Box component="td" colSpan={colSpan} sx={{ p: 0, bgcolor: gray[50], borderBottom: `1px solid ${gray[200]}`, 'tr:last-of-type > &': { borderBottom: 0 } }}>
        {/* The label stays in view when the grid scrolls sideways. */}
        <Box sx={{ position: 'sticky', left: 0, display: 'inline-flex', maxWidth: '100%' }}>{button}</Box>
      </Box>
    </tr>
  );
}
