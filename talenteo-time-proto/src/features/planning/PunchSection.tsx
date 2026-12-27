import { useState } from 'react';
import type { ReactNode } from 'react';
import { Box, Button, Divider, IconButton, TextField, Typography } from '@mui/material';
import {
  AlertCircle, ArrowCircleBrokenLeft, ArrowCircleBrokenRight, ClockCheck, Edit05, Fingerprint04,
  FlipBackward, Loading01, MarkerPin02, MessagePlusSquare, PauseCircle, Plus, RefreshCcw01, Trash01,
} from '@untitled-ui/icons-react';
import StatusBadge from '../../components/StatusBadge';
import type { BadgeTone } from '../../components/StatusBadge';
import { fmtDuration } from '../../domain/time';
import { fmtDiff, fmtPunch } from '../../domain/punches';
import type { PunchStatus, PunchSummary } from '../../domain/punches';
import { brand, status as statusColors } from '../../theme';
import { InfoComment, InfoDetails, InfoList, InfoRow, PanelAction, PanelNote, PanelSection } from './panelParts';

const PUNCH_STATUS: Record<PunchStatus, [BadgeTone, string]> = {
  upcoming: ['gray', 'À venir'],
  inProgress: ['success', 'En poste'],
  present: ['success', 'Présent'],
  late: ['warning', 'Retard'],
  early: ['warning', 'Départ anticipé'],
  autoOut: ['orange', 'Pointage de sortie automatique'],
  missing: ['warning', 'Pointage manquant'],
  none: ['grayBlue', 'Aucun pointage'],
};

/** "Statut  [badge]" — first row of the punches, also used alone on rest days, holidays and leave. */
export const StatusRow = ({ tone, label }: { tone: BadgeTone; label: string }) => (
  <InfoRow icon={<Loading01 />} label="Statut" value={<StatusBadge tone={tone}>{label}</StatusBadge>} />
);

/** Warning card "Aucun pointage enregistré". */
const NoPunchAlert = ({ firstName }: { firstName: string }) => (
  <Box role="status" sx={{ display: 'flex', alignItems: 'flex-start', gap: 4, border: `1px solid ${statusColors.warning.border}`, bgcolor: statusColors.warning.bg, borderRadius: '12px', p: 4 }}>
    {/* Untitled "Featured icon outline" (20 px icon with two faint rings at 27 and 35 px). */}
    <Box aria-hidden sx={{
      width: 20, height: 20, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 999, color: statusColors.warning.solid,
      boxShadow: `0 0 0 3.5px color-mix(in srgb, ${statusColors.warning.solid} 30%, transparent), 0 0 0 7.5px color-mix(in srgb, ${statusColors.warning.solid} 10%, transparent)`,
      '& svg': { width: 20, height: 20 },
    }}><AlertCircle /></Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>Aucun pointage enregistré</Typography>
      <Typography variant="body2" sx={{ color: 'grey.700', mt: 1 }}>
        {firstName} n’a ni arrivée ni départ enregistrés. Déclarez une absence ou un congé si nécessaire.
      </Typography>
    </Box>
  </Box>
);

interface Props {
  punches: PunchSummary;
  site: string;
  firstName: string;
  /** Shows "+ Ajouter" (hidden on future days and while the form is open). */
  onAdd?: () => void;
  /** Replaces the status badge (e.g. "HS +1 h 30", "1 manquant" on the employee profile). */
  badge?: [BadgeTone, string];
}

/** "Pointages": Statut, Arrivée / Départ (source + comment), Pause, Temps travaillé, Écart. */
export default function PunchSection({ punches: p, site, firstName, onAdd, badge }: Props) {
  const [tone, label] = badge ?? PUNCH_STATUS[p.status];
  const action = onAdd && p.status !== 'upcoming' && <PanelAction icon={<Plus />} onClick={onAdd}>Ajouter</PanelAction>;
  const source = (manual: boolean): [ReactNode, string][] => [
    manual ? [<Edit05 key="i" />, 'Saisie manuelle'] : [<Fingerprint04 key="i" />, 'Badgeuse'],
    [<MarkerPin02 key="s" />, site],
  ];

  if (p.status === 'upcoming') {
    return <PanelSection title="Pointages" action={action}><PanelNote>Journée à venir : les pointages apparaîtront ici.</PanelNote></PanelSection>;
  }
  if (p.status === 'none') {
    return (
      <PanelSection title="Pointages" badge={<StatusBadge tone={tone}>{label}</StatusBadge>} action={action}>
        <NoPunchAlert firstName={firstName} />
      </PanelSection>
    );
  }

  const done = p.in !== undefined && p.out !== undefined;
  // A note on the punch first, else the reason of the manual entry.
  const inComment = p.inComment ?? (p.manualIn ? p.comment : undefined);
  const outComment = p.outComment ?? (p.manualOut && !p.manualIn ? p.comment : undefined);
  return (
    <PanelSection title="Pointages" action={action}>
      <InfoList>
        <StatusRow tone={tone} label={label} />
        <InfoRow icon={<ArrowCircleBrokenRight />} iconColor={statusColors.success.text} label={p.multi ? 'Première arrivée' : 'Arrivée'}
          value={p.in === undefined ? '—' : fmtPunch(p.in)}>
          {p.in !== undefined && <InfoDetails items={source(p.manualIn)} />}
          {p.in !== undefined && inComment && <InfoComment>{inComment}</InfoComment>}
        </InfoRow>
        <InfoRow icon={<ArrowCircleBrokenLeft />} iconColor={statusColors.error.text} label={p.multi ? 'Dernier départ' : 'Départ'}
          value={p.out === undefined ? '—' : fmtPunch(p.out)}>
          {p.out !== undefined && (p.autoOut
            ? <InfoDetails items={[[<Fingerprint04 key="i" />, 'Automatique'], [<MarkerPin02 key="s" />, 'Fin de l’horaire prévu']]} />
            : <InfoDetails items={source(p.manualOut)} />)}
          {p.out !== undefined && outComment && <InfoComment>{outComment}</InfoComment>}
        </InfoRow>
        <InfoRow icon={<PauseCircle />} label="Pause"
          value={p.multi && p.splitMin ? `Coupure ${fmtDuration(p.splitMin)}` : done && p.breakMin ? `${p.breakMin} min` : '—'} />
        <InfoRow icon={<ClockCheck />} label="Temps travaillé"
          value={`${p.worked === undefined ? (p.status === 'inProgress' ? 'en cours' : '—') : fmtDuration(p.worked)} / ${fmtDuration(p.plannedMin)}`} />
        <InfoRow icon={<RefreshCcw01 />} label="Écart" value={p.gap === undefined ? '—' : p.gap === 0 ? '0 min' : fmtDiff(p.gap)} />
      </InfoList>
    </PanelSection>
  );
}

// ---- "Modifier les heures travaillées" form ----

export interface PunchDraft {
  inDate: string; inTime: string; outDate: string; outTime: string; comment: string;
  /** Note on one punch (comment button next to the time). */
  inNote?: string; outNote?: string;
  cleared?: boolean;
}
export type PunchErrors = Partial<Record<keyof PunchDraft, string>>;

function PunchFields({ label, date, time, note, onDate, onTime, onNote, errorDate, errorTime }: {
  label: string; date: string; time: string; note: string; onDate: (v: string) => void; onTime: (v: string) => void; onNote: (v: string) => void;
  errorDate?: string; errorTime?: string;
}) {
  const [noteOpen, setNoteOpen] = useState(!!note);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.700' }}>{label}</Typography>
      {/* Native pickers: the browser adds its own calendar / clock icon. */}
      <TextField type="date" value={date} onChange={(e) => onDate(e.target.value)} error={!!errorDate} helperText={errorDate}
        inputProps={{ 'aria-label': `${label} · date` }} fullWidth />
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
        <TextField type="time" value={time} onChange={(e) => onTime(e.target.value)} error={!!errorTime} helperText={errorTime}
          inputProps={{ 'aria-label': `${label} · heure` }} sx={{ width: '50%', minWidth: 140 }} />
        <IconButton aria-label={`Commentaire sur ${label.toLowerCase()}`} aria-pressed={noteOpen} onClick={() => setNoteOpen((o) => !o)}
          sx={{ width: 40, height: 40, border: 1, borderColor: noteOpen ? 'brand.focus' : 'grey.300', borderRadius: '8px', color: noteOpen ? 'brand.text' : 'grey.600', '& svg': { width: 20, height: 20 } }}>
          <MessagePlusSquare />
        </IconButton>
      </Box>
      {noteOpen && (
        <TextField value={note} onChange={(e) => onNote(e.target.value)} placeholder={`Note sur ${label.toLowerCase()} (visible dans le détail)`}
          inputProps={{ 'aria-label': `Commentaire sur ${label.toLowerCase()}` }} autoFocus={!note} fullWidth />
      )}
    </Box>
  );
}

/** Correction of the day's punches: Arrivée / Départ (date + heure), mandatory comment, Supprimer. */
export function PunchForm({ value, errors, onChange }: { value: PunchDraft; errors: PunchErrors; onChange: (patch: Partial<PunchDraft>) => void }) {
  return (
    <Box component="section" sx={{ mt: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, mb: 4 }}>
        <Box aria-hidden sx={{ width: 40, height: 40, borderRadius: '8px', display: 'grid', placeItems: 'center', bgcolor: brand.bg, color: brand.text, '& svg': { width: 20, height: 20 } }}>
          <Edit05 />
        </Box>
        <Typography component="h3" sx={{ fontSize: 16, lineHeight: '24px', fontWeight: 600, color: 'grey.900' }}>Modifier les heures travaillées</Typography>
      </Box>
      <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', p: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {value.cleared ? (
          <PanelNote action={<Button variant="outlined" color="inherit" startIcon={<FlipBackward />} onClick={() => onChange({ cleared: false })}>Rétablir</Button>}>
            Les pointages de la journée seront supprimés à l’enregistrement.
          </PanelNote>
        ) : (
          <>
            <PunchFields label="Arrivée" date={value.inDate} time={value.inTime} note={value.inNote ?? ''} onNote={(inNote) => onChange({ inNote })}
              onDate={(inDate) => onChange({ inDate })} onTime={(inTime) => onChange({ inTime })}
              errorDate={errors.inDate} errorTime={errors.inTime} />
            <Divider />
            <PunchFields label="Départ" date={value.outDate} time={value.outTime} note={value.outNote ?? ''} onNote={(outNote) => onChange({ outNote })}
              onDate={(outDate) => onChange({ outDate })} onTime={(outTime) => onChange({ outTime })}
              errorDate={errors.outDate} errorTime={errors.outTime} />
          </>
        )}
        <TextField label="Commentaire" required multiline minRows={3} value={value.comment} onChange={(e) => onChange({ comment: e.target.value })}
          placeholder="Ex. : départ non badgé, oubli de badge confirmé par le chef d’équipe." error={!!errors.comment} helperText={errors.comment} />
        {!value.cleared && (
          <>
            <Divider />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="outlined" color="error" startIcon={<Trash01 />} onClick={() => onChange({ cleared: true })}>Supprimer</Button>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
}
