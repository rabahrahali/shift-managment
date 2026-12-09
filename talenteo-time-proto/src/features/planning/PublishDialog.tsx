import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Box, Button, Checkbox, FormControlLabel, IconButton, Typography } from '@mui/material';
import { AlertTriangle, ArrowRight, ChevronDown, ChevronRight, Send01 } from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import ResponsiveDialog from '../../components/ResponsiveDialog';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import HeadcountTile from '../../components/HeadcountTile';
import SearchField from '../../components/SearchField';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import type { BadgeTone } from '../../components/StatusBadge';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { isFailMode, NETWORK_ERROR } from '../../hooks/useFailMode';
import { useAppStore } from '../../store/useAppStore';
import { fmtRange, workedMin, fmtDuration } from '../../domain/time';
import { buildIndex, restAlert } from '../../domain/planning';
import { changeType } from '../../domain/schedule';
import type { DayValue } from '../../domain/schedule';
import type { Employee, ScheduleEntry, Shift } from '../../data/types';
import { status } from '../../theme';

interface Props { open: boolean; onClose: () => void }

const typeTone: Record<ReturnType<typeof changeType>, BadgeTone> = { Ajout: 'success', Suppression: 'error', Modification: 'blueLight' };
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** "Publier les modifications": review drafts per employee, publish all or part of them. */
export default function PublishDialog({ open, onClose }: Props) {
  const isMobile = useIsMobile();
  const { schedule, shifts, absences, employees } = useAppStore();
  const drafts = useMemo(() => schedule.filter((e) => e.status === 'draft').sort((a, b) => a.date.localeCompare(b.date)), [schedule]);
  const idx = useMemo(() => buildIndex({ schedule, shifts, absences }), [schedule, shifts, absences]);
  const byId = useMemo(() => new Map(shifts.map((s) => [s.id, s])), [shifts]);

  // Unticked entries are remembered, so new drafts are ticked by default.
  const [unchecked, setUnchecked] = useState<string[]>([]);
  // Groups start open for a short list and closed for a long one; `toggled` flips that per employee.
  const [toggled, setToggled] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [notify, setNotify] = useState(true);

  const groups = employees
    .map((emp) => ({ emp, entries: drafts.filter((d) => d.employeeId === emp.id) }))
    .filter((g) => g.entries.length);
  const q = search.trim().toLowerCase();
  const shown = groups.filter((g) => !q || `${g.emp.name} ${g.emp.matricule}`.toLowerCase().includes(q));
  const selectedIds = drafts.map((d) => d.id).filter((id) => !unchecked.includes(id));
  const n = selectedIds.length;

  const toggle = (ids: string[], on: boolean) =>
    setUnchecked((u) => (on ? u.filter((id) => !ids.includes(id)) : [...new Set([...u, ...ids])]));
  const allIds = drafts.map((d) => d.id);

  const submit = () => {
    if (isFailMode()) {
      toast.error('Publication impossible', `Le planning n’a pas été publié. ${NETWORK_ERROR}`);
      return;
    }
    useAppStore.getState().publish(selectedIds);
    const people = new Set(drafts.filter((d) => selectedIds.includes(d.id)).map((d) => d.employeeId)).size;
    setUnchecked([]);
    onClose();
    toast.success('Planning publié', `${plural(n, 'modification')} publiée${n > 1 ? 's' : ''}${notify ? ` · ${plural(people, 'employé')} notifié${people > 1 ? 's' : ''}` : ''}.`);
  };

  const valueView = (v: DayValue, strong: boolean): ReactNode => {
    if (v.kind === 'rest') return <Typography variant="body2" color="text.secondary">Repos</Typography>;
    if (v.kind === 'unplanned' || !v.shiftIds.length) return <Typography variant="body2" sx={{ color: 'grey.400' }}>Non planifié</Typography>;
    const list = v.shiftIds.map((id) => byId.get(id)).filter((s): s is Shift => !!s);
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {list.map((s) => (
          <Box key={s.id} sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
            <ShiftChip size="compact" code={s.code} color={s.color} />
            <Typography variant="body2" noWrap sx={{ fontWeight: strong ? 600 : 400, color: strong ? 'grey.900' : 'grey.600' }}>
              {fmtRange(s)}
            </Typography>
          </Box>
        ))}
      </Box>
    );
  };

  const note = (emp: Employee, e: ScheduleEntry) => {
    const a = restAlert(idx, emp, e.date);
    if (!a) return null;
    return (
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', color: status.warning.text, bgcolor: status.warning.bg, borderRadius: '6px', px: 2, py: 1.5, mt: 2 }}>
        <AlertTriangle width={16} height={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <Typography variant="caption" sx={{ color: 'inherit' }}>{a.message}</Typography>
      </Box>
    );
  };

  const headerCheck = (ids: string[], label: string) => {
    const on = ids.filter((id) => !unchecked.includes(id)).length;
    return (
      <Checkbox size="small" checked={on === ids.length && ids.length > 0} indeterminate={on > 0 && on < ids.length}
        onChange={(_, c) => toggle(ids, c)} inputProps={{ 'aria-label': label }} sx={{ p: 1 }} />
    );
  };

  const grid = isMobile ? '32px 1fr' : '40px 110px 1fr 24px 1fr 120px';
  const workedLabel = (v: DayValue) => {
    const min = v.kind === 'shift' ? v.shiftIds.reduce((t, id) => { const s = byId.get(id); return t + (s ? workedMin(s) : 0); }, 0) : 0;
    return min ? fmtDuration(min) : '';
  };

  const summary = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 3 : 4 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: isMobile ? 2 : 3, maxWidth: isMobile ? 'none' : 400 }}>
        <HeadcountTile label="Employés" value={groups.length} />
        <HeadcountTile label="Jours modifiés" value={drafts.length} />
      </Box>
      <SearchField value={search} onChange={setSearch} placeholder="Rechercher un employé" sx={{ maxWidth: isMobile ? 'none' : 320 }} />
    </Box>
  );

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      icon={<Send01 />}
      title="Publier les modifications"
      description="Vérifiez les changements avant de les rendre visibles aux employés."
      width={960}
      headerExtra={isMobile ? undefined : <Box sx={{ pb: 4 }}>{summary}</Box>}
      footer={(
        <>
          {!isMobile && <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>{n} / {drafts.length} sélectionnée{n > 1 ? 's' : ''}</Typography>}
          <FormControlLabel
            control={<Checkbox size="small" checked={notify} onChange={(_, c) => setNotify(c)} />}
            label={<Typography variant="body2">Notifier les employés concernés</Typography>}
            sx={{ mr: isMobile ? 'auto' : 2, width: isMobile ? '100%' : 'auto', ...(isMobile && { mt: -1, mb: -1 }) }}
          />
          <Button variant="outlined" onClick={onClose} sx={{ flex: isMobile ? 1 : 'none' }}>Fermer</Button>
          <Button variant="contained" disabled={!n} onClick={submit} sx={{ flex: isMobile ? 1 : 'none', whiteSpace: 'nowrap' }}>
            Publier
          </Button>
        </>
      )}
    >
      {isMobile && <Box sx={{ mb: 4 }}>{summary}</Box>}
      {!drafts.length ? (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 10 }}>Aucune modification à publier.</Typography>
      ) : (
        <Box sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', overflow: 'hidden' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: grid, alignItems: 'center', px: 3, py: 2, bgcolor: 'grey.50', borderBottom: 1, borderColor: 'grey.200', fontSize: 12, fontWeight: 500, color: 'grey.600' }}>
            {headerCheck(allIds, 'Tout sélectionner')}
            {isMobile ? <span>{n} / {drafts.length} sélectionnées</span> : <><span>Employé / jour</span><span>Avant</span><span /><span>Après</span><span>Type</span></>}
          </Box>
          {shown.map(({ emp, entries }) => {
            const open = (drafts.length <= 20) !== toggled.includes(emp.id);
            const ids = entries.map((e) => e.id);
            return (
              <Box key={emp.id} sx={{ borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 3, py: 2.5 }}>
                  {headerCheck(ids, `Sélectionner ${emp.name}`)}
                  <IconButton size="small" aria-expanded={open} aria-label={open ? 'Replier' : 'Déplier'}
                    onClick={() => setToggled((t) => (t.includes(emp.id) ? t.filter((x) => x !== emp.id) : [...t, emp.id]))}>
                    {open ? <ChevronDown width={16} height={16} /> : <ChevronRight width={16} height={16} />}
                  </IconButton>
                  <EmployeeAvatar name={emp.name} src={emp.avatarUrl} size={32} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{emp.name}</Typography>
                    <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{emp.role} · {emp.team}</Typography>
                  </Box>
                  <StatusBadge tone="gray">{plural(entries.length, 'jour')}</StatusBadge>
                </Box>
                {open && entries.map((e) => {
                  const before = e.previous ?? { kind: 'unplanned', shiftIds: [] };
                  const t = changeType(e);
                  const date = dayjs(e.date).format('ddd DD/MM');
                  const label = date.charAt(0).toUpperCase() + date.slice(1);
                  const check = (
                    <Checkbox size="small" checked={!unchecked.includes(e.id)} onChange={(_, c) => toggle([e.id], c)}
                      inputProps={{ 'aria-label': `Sélectionner ${emp.name} ${label}` }} sx={{ p: 1 }} />
                  );
                  return isMobile ? (
                    <Box key={e.id} sx={{ display: 'grid', gridTemplateColumns: grid, px: 3, py: 3, borderTop: 1, borderColor: 'grey.100', bgcolor: 'grey.50' }}>
                      {check}
                      <Box sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
                          <StatusBadge tone={typeTone[t]}>{t}</StatusBadge>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                          {valueView(before, false)}
                          <ArrowRight width={16} height={16} color="currentColor" style={{ color: 'inherit', opacity: 0.5 }} />
                          {valueView(e, true)}
                        </Box>
                        {note(emp, e)}
                      </Box>
                    </Box>
                  ) : (
                    <Box key={e.id} sx={{ px: 3, py: 2.5, borderTop: 1, borderColor: 'grey.100', bgcolor: 'grey.50' }}>
                      <Box sx={{ display: 'grid', gridTemplateColumns: grid, alignItems: 'center' }}>
                        {check}
                        <Typography variant="body2" sx={{ fontWeight: 500, pl: 9 }}>{label}</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          {valueView(before, false)}
                          {workedLabel(before) && <Typography variant="caption" color="text.secondary">{workedLabel(before)}</Typography>}
                        </Box>
                        <Box sx={{ color: 'grey.400', display: 'flex' }}><ArrowRight width={16} height={16} /></Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          {valueView(e, true)}
                          {workedLabel(e) && <Typography variant="caption" sx={{ fontWeight: 600, color: 'grey.700' }}>{workedLabel(e)}</Typography>}
                        </Box>
                        <Box><StatusBadge tone={typeTone[t]}>{t}</StatusBadge></Box>
                      </Box>
                      <Box sx={{ pl: '150px' }}>{note(emp, e)}</Box>
                    </Box>
                  );
                })}
              </Box>
            );
          })}
          {!shown.length && <Typography variant="body2" color="text.secondary" sx={{ p: 6, textAlign: 'center' }}>Aucun employé trouvé.</Typography>}
        </Box>
      )}
    </ResponsiveDialog>
  );
}
