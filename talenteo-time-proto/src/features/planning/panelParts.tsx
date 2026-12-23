import type { ReactNode } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import { gray, shiftColors } from '../../theme';

/** Section of the cell panel: "Horaire prévu  ✎ Modifier", "Pointages  + Ajouter"… */
export function PanelSection({ title, badge, action, children }: { title: string; badge?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <Box component="section" sx={{ mt: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minHeight: 20, mb: 4 }}>
        <Typography component="h3" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'grey.900' }}>{title}</Typography>
        {badge}
        <Box sx={{ flex: 1 }} />
        {action}
      </Box>
      {children}
    </Box>
  );
}

/** Tertiary colour button of a section header ("Modifier", "Ajouter", "Déclarer"). */
export function PanelAction({ icon, children, onClick, label }: { icon?: ReactNode; children: ReactNode; onClick: () => void; label?: string }) {
  return (
    <ButtonBase onClick={onClick} aria-label={label}
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 1.5, borderRadius: '6px', px: 0.5, mx: -0.5,
        fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'brand.text', fontFamily: 'inherit',
        '& svg': { width: 20, height: 20 }, '&:hover': { textDecoration: 'underline' },
        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'brand.focus', outlineOffset: 2 },
      }}>
      {icon}{children}
    </ButtonBase>
  );
}

/** Info note (blue) used for the empty states of the panel: "Aucun congé ni absence déclaré pour ce jour." */
export function PanelNote({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <Box sx={{ border: `1px solid ${shiftColors.blue.border}`, bgcolor: shiftColors.blue.bg, borderRadius: '12px', p: 4 }}>
      <Typography variant="body2" component="div" sx={{ color: 'grey.700' }}>{children}</Typography>
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Box>
  );
}

/** Bordered list of rows ("Statut", "Arrivée", "Pause"…). */
export function InfoList({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', overflow: 'hidden', '& > *:not(:last-child)': { borderBottom: `1px solid ${gray[200]}` } }}>
      {children}
    </Box>
  );
}

/** One row: icon · label · value (or badge), with optional details below (source, comment). */
export function InfoRow({ icon, iconColor, label, value, children }: {
  icon: ReactNode; iconColor?: string; label: string; value?: ReactNode; children?: ReactNode;
}) {
  return (
    <Box sx={{ px: 4, py: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minHeight: 22 }}>
        <Box aria-hidden sx={{ display: 'flex', color: iconColor ?? 'grey.500', '& svg': { width: 20, height: 20 } }}>{icon}</Box>
        <Typography variant="body2" sx={{ flex: 1, minWidth: 0, color: 'grey.600' }}>{label}</Typography>
        {typeof value === 'string'
          ? <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900', whiteSpace: 'nowrap', textAlign: 'right' }}>{value}</Typography>
          : value}
      </Box>
      {children}
    </Box>
  );
}

/** "Badgeuse · Site d'Alger" under a punch: small icons + text. */
export function InfoDetails({ items }: { items: [ReactNode, string][] }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, fontSize: 12, lineHeight: '18px', color: 'grey.600', '& svg': { width: 14, height: 14, flexShrink: 0 } }}>
      {items.map(([icon, text], i) => (
        <Box key={text} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
          {i > 0 && <span aria-hidden>·</span>}
          {icon}{text}
        </Box>
      ))}
    </Box>
  );
}

/** Quoted comment under a punch. */
export function InfoComment({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ bgcolor: gray[50], borderRadius: '8px', px: 2.5, py: 2, fontSize: 12, lineHeight: '18px', color: 'grey.700' }}>« {children} »</Box>
  );
}
