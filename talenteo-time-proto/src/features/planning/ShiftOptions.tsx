import type { ReactNode } from 'react';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { Plus, SwitchHorizontal01 } from '@untitled-ui/icons-react';
import ShiftChip from '../../components/ShiftChip';
import { RestIcon } from '../../components/ShiftPalette';
import { fmtRange, isOvernight } from '../../domain/time';
import { shiftsOverlap } from '../../domain/planning';
import { REST } from '../../data/types';
import type { Shift } from '../../data/types';
import type { DayValue } from '../../domain/schedule';

interface Props {
  options: Shift[]; // active shifts + Repos
  current: Shift[]; // shifts already on the day
  isRest: boolean;
  onApply: (v: DayValue) => void;
}

/** 36px outlined icon button with a tooltip (panel card actions). */
export const PanelIconButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <Tooltip title={label} arrow>
    <IconButton aria-label={label} onClick={onClick}
      sx={{ width: 36, height: 36, p: 0, border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', bgcolor: 'background.paper', boxShadow: 1, '&:hover': { bgcolor: 'grey.50' }, '& svg': { width: 20, height: 20 } }}>
      {children}
    </IconButton>
  </Tooltip>
);

/** Bordered 64px card: leading chip, title + subtitle, trailing actions. */
export const PanelCard = ({ lead, title, sub, subColor, badge, actions, muted }: {
  lead: ReactNode; title: ReactNode; sub?: ReactNode; subColor?: string; badge?: ReactNode; actions?: ReactNode; muted?: boolean;
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minHeight: 64, px: 4, py: 3, border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: muted ? 'grey.50' : 'background.paper' }}>
    <Box sx={{ display: 'flex', flexShrink: 0, opacity: muted ? 0.7 : 1 }}>{lead}</Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="subtitle2" noWrap sx={{ color: muted ? 'grey.500' : 'grey.900' }}>{title}</Typography>
      {sub && <Typography variant="caption" noWrap sx={{ display: 'block', color: subColor ?? 'text.secondary' }}>{sub}</Typography>}
    </Box>
    {badge && <Box sx={{ display: 'flex', flexShrink: 0 }}>{badge}</Box>}
    {actions && <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>{actions}</Box>}
  </Box>
);

/** "Horaires disponibles": + (2nd shift without overlap) and/or ⇄ (replace the day's shift). */
export default function ShiftOptions({ options, current, isRest, onApply }: Props) {
  const ordered = [...options.filter((s) => s.id !== REST), ...options.filter((s) => s.id === REST)];
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {ordered.map((s) => {
        const rest = s.id === REST;
        const already = rest ? isRest : current.some((c) => c.id === s.id);
        const clash = rest ? undefined : current.find((c) => c.id !== s.id && shiftsOverlap(c, s));
        const canAdd = !rest && !already && !clash && current.length === 1;
        const empty = !current.length && !isRest;
        const sub = already ? 'Déjà sur cette journée' : clash ? `Chevauche ${clash.name}` : rest ? 'Horaire système' : `${fmtRange(s)}${isOvernight(s) ? ' (+1)' : ''}`;
        const replace = () => onApply(rest ? { kind: 'rest', shiftIds: [] } : { kind: 'shift', shiftIds: [s.id] });
        return (
          <PanelCard
            key={s.id}
            muted={already}
            lead={rest ? <RestIcon /> : <ShiftChip size="compact" code={s.code} color={s.color} sx={{ minWidth: 36, height: 24 }} />}
            title={s.name}
            sub={sub}
            subColor={clash ? 'warning.dark' : undefined}
            actions={!already && (
              <>
                {canAdd && (
                  <PanelIconButton label={`Ajouter ${s.name}`} onClick={() => onApply({ kind: 'shift', shiftIds: [...current.map((c) => c.id), s.id] })}>
                    <Plus />
                  </PanelIconButton>
                )}
                {empty
                  ? <PanelIconButton label={`Affecter ${s.name}`} onClick={replace}><Plus /></PanelIconButton>
                  : <PanelIconButton label={`Remplacer par ${s.name}`} onClick={replace}><SwitchHorizontal01 /></PanelIconButton>}
              </>
            )}
          />
        );
      })}
    </Box>
  );
}
