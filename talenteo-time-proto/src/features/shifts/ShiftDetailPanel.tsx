import { useState } from 'react';
import { Box, Button, IconButton, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import { ChevronDown, ChevronUp, ClockRewind, Users01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import SidePanel from '../../components/SidePanel';
import ShiftChip from '../../components/ShiftChip';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { useAppStore } from '../../store/useAppStore';
import { fmtDate, fmtDuration, fmtRange, workedMin } from '../../domain/time';
import { plural, shiftAssignedEmployees, shiftHeadcount } from '../../domain/usage';
import type { HistoryEntry, Shift } from '../../data/types';

interface Props {
  shiftId: string | null;
  ids: string[]; // visible rows, for ↑ ↓ navigation
  onNavigate: (id: string) => void;
  onClose: () => void;
  onEdit: (s: Shift) => void;
}

const fmtStamp = (d: string) => dayjs(d).format(d.includes('T') ? 'D MMMM YYYY HH:mm' : 'D MMMM YYYY');

function Timeline({ entries }: { entries: HistoryEntry[] }) {
  if (!entries.length) return <Typography variant="body2" color="text.secondary">Aucune modification enregistrée.</Typography>;
  return (
    <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {entries.map((h, i) => {
        const [noteLabel, noteValue] = h.note?.split(' : ') ?? [];
        return (
          <Box component="li" key={i} sx={{ position: 'relative', pl: 7, pb: i < entries.length - 1 ? 6 : 0 }}>
            <Box sx={{ position: 'absolute', left: 0, top: 4, width: 12, height: 12, borderRadius: '50%', bgcolor: 'primary.main' }} />
            {i < entries.length - 1 && <Box sx={{ position: 'absolute', left: 5.5, top: 20, bottom: 0, width: '1px', bgcolor: 'grey.200' }} />}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="subtitle2">{h.title}</Typography>
              <Typography variant="body2" color="text.secondary">{fmtStamp(h.date)}</Typography>
            </Box>
            {h.changes.map((c) => <Typography key={c} variant="body2" color="text.secondary" sx={{ mt: 1 }}>{c}</Typography>)}
            {h.note && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, bgcolor: 'grey.50', borderRadius: '8px', px: 3, py: 2, my: 2 }}>
                <Typography variant="body2" color="text.secondary">{noteValue ? noteLabel : 'Note'}</Typography>
                <Typography variant="subtitle2">{noteValue ?? h.note}</Typography>
              </Box>
            )}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Auteur : {h.author}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}

/** Shift detail: assigned employees + history timeline. */
export default function ShiftDetailPanel({ shiftId, ids, onNavigate, onClose, onEdit }: Props) {
  const { shifts, models, assignments, employees } = useAppStore();
  const [tab, setTab] = useState<'employees' | 'history'>('employees');
  const [last, setLast] = useState<Shift | null>(null);
  const current = shifts.find((s) => s.id === shiftId) ?? null;
  if (current && current !== last) setLast(current); // keep content during the closing animation
  const shift = current ?? last;
  if (!shift) return null;

  const total = shiftHeadcount(shift.id, models, assignments);
  const assigned = shiftAssignedEmployees(shift.id, models, assignments, employees);
  const idx = ids.indexOf(shift.id);

  return (
    <SidePanel
      open={!!current}
      onClose={onClose}
      modal
      width={540}
      headerStart={(
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Horaire précédent"><span><IconButton disabled={idx <= 0} onClick={() => onNavigate(ids[idx - 1])} aria-label="Horaire précédent" sx={{ border: 1, borderColor: 'grey.200' }}><ChevronUp /></IconButton></span></Tooltip>
          <Tooltip title="Horaire suivant"><span><IconButton disabled={idx < 0 || idx >= ids.length - 1} onClick={() => onNavigate(ids[idx + 1])} aria-label="Horaire suivant"><ChevronDown /></IconButton></span></Tooltip>
        </Box>
      )}
      header={(
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="h2" sx={{ fontSize: 20, lineHeight: '30px' }}>{shift.name}</Typography>
            <ShiftChip size="compact" code={shift.code} color={shift.color} />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {fmtRange(shift)} · {fmtDuration(workedMin(shift))} travaillées
          </Typography>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ mt: 4, borderBottom: 1, borderColor: 'grey.200', '& .MuiTab-root': { flexDirection: 'row', gap: 2, '& svg': { width: 18, height: 18, mb: '0 !important' } } }}>
            <Tab value="employees" icon={<Users01 />} iconPosition="start" label={`Employés affectés (${total})`} />
            <Tab value="history" icon={<ClockRewind />} iconPosition="start" label="Historique" />
          </Tabs>
        </>
      )}
      footer={(
        <>
          <Button variant="outlined" onClick={onClose}>Annuler</Button>
          {!shift.archived && <Button variant="contained" onClick={() => onEdit(shift)}>Modifier l’horaire</Button>}
        </>
      )}
    >
      <Box sx={{ pt: 3 }}>
        {tab === 'history' ? <Timeline entries={shift.history} /> : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {total === 0 && <Typography variant="body2" color="text.secondary">Cet horaire n’est utilisé dans aucun modèle affecté.</Typography>}
            {assigned.map(({ employee, model, since }) => (
              <Box key={`${employee.id}-${model.id}`} sx={{ display: 'flex', gap: 3, p: 4, border: 1, borderColor: 'grey.200', borderRadius: '12px' }}>
                <EmployeeAvatar name={employee.name} src={employee.avatarUrl} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2">{employee.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{employee.role} · {employee.team}</Typography>
                  <Typography variant="body2" sx={{ mt: 1, color: 'grey.700' }}>Affecté via « {model.name} » depuis le {fmtDate(since, 'D MMM YYYY')}.</Typography>
                </Box>
              </Box>
            ))}
            {total > assigned.length && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                + {plural(total - assigned.length, 'autre employé', 'autres employés')} sur d’autres sites
              </Typography>
            )}
          </Box>
        )}
      </Box>
    </SidePanel>
  );
}
