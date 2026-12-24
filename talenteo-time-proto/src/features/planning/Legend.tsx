import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import PlanningStatusIcon from '../../components/PlanningStatusIcon';
import { gray, hatch, status, white } from '../../theme';

const swatch = (sx: object) => <Box aria-hidden sx={{ width: 16, height: 12, borderRadius: '3px', flexShrink: 0, ...sx }} />;

// "Schedule legend" (border style = publication, fills = day status) + the time tracking markers.
const items: [ReactNode, string][] = [
  [swatch({ bgcolor: gray[50], border: `1px solid ${gray[200]}` }), 'Publié'],
  [swatch({ bgcolor: gray[50], border: `1px dashed ${gray[500]}` }), 'Brouillon'],
  [swatch({ bgcolor: status.success.bg, border: `1px solid ${status.success.border}` }), 'Congé / absence validé'],
  [swatch({ background: hatch, border: `1px solid ${gray[200]}` }), 'Hors contrat'],
  [swatch({ bgcolor: white, border: `1px dashed ${gray[300]}` }), 'Non planifié'],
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
