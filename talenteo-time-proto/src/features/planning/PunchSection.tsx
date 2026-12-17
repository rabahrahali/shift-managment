import type { ReactNode } from 'react';
import { Box, Button, Divider, TextField, Typography } from '@mui/material';
import { CalendarCheck01, Clock, LogIn04, LogOut04, Plus } from '@untitled-ui/icons-react';
import StatusBadge from '../../components/StatusBadge';
import type { BadgeTone } from '../../components/StatusBadge';
import { fmtDuration } from '../../domain/time';
import { fmtDiff, fmtPunch } from '../../domain/punches';
import type { PunchStatus, PunchSummary } from '../../domain/punches';

const PUNCH_STATUS: Record<PunchStatus, [BadgeTone, string]> = {
  upcoming: ['gray', 'À venir'],
  inProgress: ['brand', 'En cours'],
  present: ['success', 'Présent'],
  late: ['warning', 'Retard'],
  early: ['warning', 'Départ anticipé'],
  missing: ['warning', 'Pointage manquant'],
  none: ['error', 'Aucun pointage'],
};

/** Bordered note used for the empty / info states of the panel sections. */
export const PanelNote = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', px: 4, py: 3 }}>
    <Typography variant="body2" color="text.secondary" component="div">{children}</Typography>
    {action && <Box sx={{ mt: 3 }}>{action}</Box>}
  </Box>
);

const Row = ({ icon, label, value, badge, strong }: { icon: ReactNode; label: string; value: string; badge?: ReactNode; strong?: boolean }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, px: 4, minHeight: 46, '&:not(:last-of-type)': { borderBottom: 1, borderColor: 'grey.200' } }}>
    <Box sx={{ display: 'flex', color: 'grey.500', '& svg': { width: 20, height: 20 } }}>{icon}</Box>
    <Typography variant="body2" sx={{ flex: 1, color: 'grey.600' }}>{label}</Typography>
    <Typography variant="body2" sx={{ fontWeight: strong ? 600 : 500, color: 'grey.900', whiteSpace: 'nowrap' }}>{value}</Typography>
    {badge}
  </Box>
);

const arrivalBadge = (p: PunchSummary) => {
  if (p.inDiff === undefined) return p.status === 'none' ? undefined : <StatusBadge tone="warning">Non pointé</StatusBadge>;
  return p.inDiff > p.toleranceIn ? <StatusBadge tone="warning">{fmtDiff(p.inDiff)}</StatusBadge> : <StatusBadge tone="success">À l’heure</StatusBadge>;
};

const departureBadge = (p: PunchSummary) => {
  if (p.outDiff === undefined) return p.status === 'missing' ? <StatusBadge tone="warning">Non pointé</StatusBadge> : undefined;
  if (p.outDiff < -p.toleranceOut) return <StatusBadge tone="warning">{fmtDiff(p.outDiff)}</StatusBadge>;
  if (p.outDiff > p.toleranceOut) return <StatusBadge tone="brand">{fmtDiff(p.outDiff)}</StatusBadge>; // heures sup.
  if (p.outDiff > 0) return <StatusBadge tone="gray">{fmtDiff(p.outDiff)}</StatusBadge>;
  return <StatusBadge tone="success">À l’heure</StatusBadge>;
};

/** "Source : badgeuse · Site d'Alger · sortie non pointée" */
const sourceLine = (p: PunchSummary, site: string) => {
  const parts = [p.manualIn && p.manualOut ? 'Source : saisie manuelle' : `Source : badgeuse · ${site}`];
  if (p.manualIn !== p.manualOut) parts.push(p.manualIn ? 'arrivée saisie manuellement' : 'départ saisi manuellement');
  if (p.status === 'missing') parts.push(p.in === undefined ? 'entrée non pointée' : 'sortie non pointée');
  return parts.join(' · ');
};

interface Props {
  punches: PunchSummary;
  site: string;
  firstName: string;
  /** Shows "+ Ajouter un pointage" (hidden on future days and while the form is open). */
  onAdd?: () => void;
  /** Replaces the status badge (e.g. "HS +1 h 30", "1 manquant" on the employee profile). */
  badge?: [BadgeTone, string];
}

/** "Pointages": status badge, Arrivée / Départ / Pause / Temps travaillé, source, add button. */
export default function PunchSection({ punches: p, site, firstName, onAdd, badge }: Props) {
  const [tone, label] = badge ?? PUNCH_STATUS[p.status];
  const done = p.in !== undefined && p.out !== undefined;
  const add = onAdd && (
    <Button fullWidth variant="outlined" color="inherit" startIcon={<Plus />} onClick={onAdd} sx={{ mt: 3 }}>Ajouter un pointage</Button>
  );

  let body: ReactNode;
  if (p.status === 'upcoming') body = <PanelNote>Journée à venir : les pointages apparaîtront ici.</PanelNote>;
  else if (p.status === 'none') {
    body = (
      <PanelNote>
        <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>Aucun pointage enregistré</Typography>
        {firstName} n’a ni arrivée ni départ enregistrés. Déclarez une absence ou un congé si nécessaire.
      </PanelNote>
    );
  } else {
    body = (
      <>
        <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden' }}>
          <Row icon={<LogIn04 />} label="Arrivée" value={p.in === undefined ? '—' : fmtPunch(p.in)} badge={arrivalBadge(p)} />
          <Row icon={<LogOut04 />} label="Départ" value={p.out === undefined ? '—' : fmtPunch(p.out)} badge={departureBadge(p)} />
          <Row icon={<Clock />} label="Pause" value={done && p.breakMin ? `${p.breakMin} min` : '—'} />
          <Row icon={<CalendarCheck01 />} label="Temps travaillé" strong
            value={`${p.worked === undefined ? (p.status === 'inProgress' ? 'en cours' : '—') : fmtDuration(p.worked)} / ${fmtDuration(p.plannedMin)}`} />
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>{sourceLine(p, site)}</Typography>
        {p.comment && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Commentaire : « {p.comment} »</Typography>}
      </>
    );
  }

  return (
    <Box sx={{ mt: 5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>Pointages</Typography>
        <StatusBadge tone={tone}>{label}</StatusBadge>
      </Box>
      <Box sx={{ mt: 2 }}>{body}</Box>
      {p.status !== 'upcoming' && add}
    </Box>
  );
}

// ---- "Nouveau pointage" form ----

export interface PunchDraft { inDate: string; inTime: string; outDate: string; outTime: string; comment: string }
export type PunchErrors = Partial<Record<keyof PunchDraft, string>>;

const DateTimeRow = ({ label, date, time, onDate, onTime, errorDate, errorTime }: {
  label: string; date: string; time: string; onDate: (v: string) => void; onTime: (v: string) => void; errorDate?: string; errorTime?: string;
}) => (
  <Box>
    <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.700', mb: 1.5 }}>{label}</Typography>
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      {/* Native pickers: the browser adds its own calendar / clock icon. */}
      <TextField type="date" value={date} onChange={(e) => onDate(e.target.value)} error={!!errorDate} helperText={errorDate}
        inputProps={{ 'aria-label': `${label} · date` }} sx={{ flex: '1 1 150px', minWidth: 0 }} />
      <TextField type="time" value={time} onChange={(e) => onTime(e.target.value)} error={!!errorTime} helperText={errorTime}
        inputProps={{ 'aria-label': `${label} · heure` }} sx={{ flex: '1 0 136px', maxWidth: 200 }} />
    </Box>
  </Box>
);

/** Card with Arrivée / Départ (date + heure) and the mandatory comment. */
export function PunchForm({ value, errors, onChange }: { value: PunchDraft; errors: PunchErrors; onChange: (patch: Partial<PunchDraft>) => void }) {
  return (
    <Box sx={{ mt: 5 }}>
      <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>Nouveau pointage</Typography>
      <Box sx={{ mt: 2, border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <DateTimeRow label="Arrivée" date={value.inDate} time={value.inTime} onDate={(inDate) => onChange({ inDate })} onTime={(inTime) => onChange({ inTime })}
          errorDate={errors.inDate} errorTime={errors.inTime} />
        <Divider />
        <DateTimeRow label="Départ" date={value.outDate} time={value.outTime} onDate={(outDate) => onChange({ outDate })} onTime={(outTime) => onChange({ outTime })}
          errorDate={errors.outDate} errorTime={errors.outTime} />
        <TextField label="Commentaire *" multiline minRows={3} value={value.comment} onChange={(e) => onChange({ comment: e.target.value })}
          placeholder="Ex. : oubli de badge en sortie, confirmé par le chef d’équipe." error={!!errors.comment} helperText={errors.comment} />
      </Box>
    </Box>
  );
}
