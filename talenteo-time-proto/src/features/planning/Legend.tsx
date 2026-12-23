import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { AlertTriangle, CheckCircle, Clock, ClockRefresh, SlashCircle01 } from '@untitled-ui/icons-react';
import { gray, hatch, status } from '../../theme';

const swatch = (sx: object) => <Box sx={{ width: 14, height: 14, borderRadius: '4px', ...sx }} />;

const items: [ReactNode, string][] = [
  [swatch({ bgcolor: gray[50], border: `1px solid ${gray[200]}` }), 'Publié'],
  [swatch({ border: `1px dashed ${gray[500]}` }), 'Brouillon'],
  [swatch({ bgcolor: status.success.bg, border: `1px solid ${status.success.border}` }), 'Congé / absence validé'],
  [swatch({ background: hatch, border: `1px solid ${gray[200]}` }), 'Hors contrat'],
  [swatch({ border: `1px dashed ${gray[300]}` }), 'Non planifié'],
  [<Box key="r" component={ClockRefresh} sx={{ width: 14, height: 14, color: status.warning.solid }} />, 'À vérifier'],
  [<Box key="c" component={AlertTriangle} sx={{ width: 14, height: 14, color: status.error.text }} />, 'Conflit'],
  [<Box key="n" component={SlashCircle01} sx={{ width: 14, height: 14, color: status.error.text }} />, 'Aucun pointage'],
  [<Box key="m" component={Clock} sx={{ width: 14, height: 14, color: status.warning.text }} />, 'Pointage manquant'],
  [<Box key="o" component={CheckCircle} sx={{ width: 14, height: 14, color: status.success.text }} />, 'En poste'],
];

export default function Legend() {
  return (
    <Box component="ul" aria-label="Légende" sx={{ display: 'flex', flexWrap: 'wrap', gap: 4, listStyle: 'none', m: 0, px: 4, py: 3, borderTop: 1, borderColor: 'grey.200' }}>
      {items.map(([icon, label]) => (
        <Box component="li" key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, fontSize: 12, color: 'grey.600' }}>
          {icon}{label}
        </Box>
      ))}
    </Box>
  );
}
