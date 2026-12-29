import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import PlanningStatusIcon from '../../components/PlanningStatusIcon';
import { gray } from '../../theme';

const swatch = (sx: object) => <Box aria-hidden sx={{ width: 16, height: 12, borderRadius: '3px', flexShrink: 0, ...sx }} />;

// "Schedule legend" (dashed border = draft) + the time tracking markers (Figma 10312:191641).
const items: [ReactNode, string][] = [
  [swatch({ bgcolor: gray[50], border: `1px dashed ${gray[500]}` }), 'Brouillon'],
  [<PlanningStatusIcon key="n" status="none" decorative />, 'Aucun pointage'],
  [<PlanningStatusIcon key="m" status="missing" decorative />, 'Pointage manquant'],
  [<PlanningStatusIcon key="o" status="onSite" decorative />, 'En poste'],
];

export default function Legend() {
  return (
    <Box component="ul" aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, listStyle: 'none', m: 0, px: 6, py: 3, borderTop: 1, borderColor: 'grey.200' }}>
      {items.map(([icon, label]) => (
        <Box component="li" key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, fontSize: 12, lineHeight: '18px', fontWeight: 500, color: 'grey.600' }}>
          {icon}{label}
        </Box>
      ))}
    </Box>
  );
}
