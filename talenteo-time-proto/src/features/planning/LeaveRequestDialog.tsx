import { useId, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import { CalendarPlus02, Coins01, File06, UploadCloud02, XClose } from '@untitled-ui/icons-react';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { CURRENT_USER } from '../../domain/history';
import { HOLIDAYS, TODAY, addDays, daysBetween, fmtDate, isWeekend } from '../../domain/time';
import type { Employee } from '../../data/types';
import { brand, brandTint, gray } from '../../theme';

const LEAVE_TYPES = ['Absence injustifiée', 'Congé annuel', 'Absence maladie', 'Récupération', 'Congé sans solde', 'Autorisation d’absence'];
/** Types that use the leave balance. */
const COUNTED = new Set(['Congé annuel']);

const workday = (d: string) => !isWeekend(d) && !HOLIDAYS[d];
const workdays = (from: string, to: string) => (from && to && from <= to ? daysBetween(from, to).filter(workday).length : 0);
/** First working day after the leave. */
const returnDate = (to: string) => {
  let d = addDays(to, 1);
  while (!workday(d)) d = addDays(d, 1);
  return d;
};

interface Props {
  open: boolean;
  employee: Employee;
  date: string;
  /** "Absence injustifiée" when the day has no punch, else "Congé annuel". */
  defaultType: string;
  defaultNote?: string;
  onClose: () => void;
}

type Errors = Partial<Record<'type' | 'from' | 'to', string>>;

/** "Ajouter une demande" from the cell panel: the manager declares a leave or an absence (validated at once). */
export default function LeaveRequestDialog({ open, employee, date, defaultType, defaultNote = '', onClose }: Props) {
  const isMobile = useIsMobile();
  const titleId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const employees = useAppStore((s) => s.employees);
  const [f, setF] = useState({ type: defaultType, replacementId: '', from: date, to: date, back: returnDate(date), note: defaultNote, file: '' });
  const [errors, setErrors] = useState<Errors>({});
  const counted = workdays(f.from, f.to);
  const consumed = COUNTED.has(f.type) ? counted : 0;
  const set = (patch: Partial<typeof f>) => {
    setErrors({});
    setF((x) => {
      const next = { ...x, ...patch };
      // Moving the end moves the return date along with it.
      if (patch.to !== undefined || patch.from !== undefined) next.back = next.to && next.to >= next.from ? returnDate(next.to) : x.back;
      return next;
    });
  };

  const save = () => {
    const e: Errors = {};
    if (!f.type) e.type = 'Choisissez un type.';
    if (!f.from) e.from = 'Date requise';
    if (!f.to) e.to = 'Date requise';
    else if (f.from && f.to < f.from) e.to = 'La fin doit suivre le début.';
    if (Object.keys(e).length) { setErrors(e); return; }
    useAppStore.getState().addAbsence({
      employeeId: employee.id, from: f.from, to: f.to, type: f.type, daysCounted: Math.max(counted, 1),
      validatedBy: CURRENT_USER, validatedOn: TODAY, replacementId: f.replacementId || undefined, note: f.note.trim() || undefined, attachment: f.file || undefined,
    });
    const span = f.from === f.to ? `le ${fmtDate(f.from, 'D MMM')}` : `du ${fmtDate(f.from, 'D')} au ${fmtDate(f.to, 'D MMM')}`;
    toast.success('Demande enregistrée', `${f.type} · ${employee.name} ${span}. Elle remplace l’horaire de ces jours.`);
    onClose();
  };

  const pad = isMobile ? 4 : 6;
  return (
    <Dialog open={open} onClose={onClose} maxWidth={false} scroll={isMobile ? 'body' : 'paper'} aria-labelledby={titleId}
      PaperProps={{
        sx: isMobile
          ? { width: 'calc(100vw - 32px)', maxWidth: 'none', m: '16px auto', borderRadius: '16px', verticalAlign: 'top' }
          : { width: 534, maxWidth: 'calc(100vw - 64px)', maxHeight: 'calc(100dvh - 64px)', m: 0, borderRadius: '16px', display: 'flex', flexDirection: 'column' },
      }}>
      <Box sx={{ px: pad, pt: pad, flexShrink: 0, position: 'relative', display: 'flex', flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'flex-start' : 'center', gap: 4 }}>
        <Box aria-hidden sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: '10px', bgcolor: brandTint, color: brand.focus, display: 'grid', placeItems: 'center', '& svg': { width: 24, height: 24 } }}>
          <CalendarPlus02 />
        </Box>
        <Typography variant="h2" id={titleId} sx={{ fontSize: 18, lineHeight: '28px', pr: 8 }}>Ajouter une demande</Typography>
        <IconButton onClick={onClose} aria-label="Fermer" sx={{ position: 'absolute', top: isMobile ? 8 : 16, right: isMobile ? 8 : 16, color: 'grey.400' }}><XClose /></IconButton>
      </Box>

      <Box sx={{ px: pad, py: 5, display: 'flex', flexDirection: 'column', gap: 4, ...(!isMobile && { flex: 1, minHeight: 0, overflowY: 'auto' }) }}>
        <TextField select label="Employé" required value={employee.id} disabled fullWidth>
          <MenuItem value={employee.id}>{employee.name}</MenuItem>
        </TextField>
        <TextField select label="Type de congé" required value={f.type} onChange={(e) => set({ type: e.target.value })} error={!!errors.type} helperText={errors.type} fullWidth>
          {LEAVE_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
        </TextField>
        <TextField select label="Remplaçant" value={f.replacementId} onChange={(e) => set({ replacementId: e.target.value })} fullWidth>
          <MenuItem value=""><em>Aucun</em></MenuItem>
          {employees.filter((e) => e.id !== employee.id && e.team === employee.team).map((e) => <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>)}
        </TextField>
        <Box sx={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 4 : 3 }}>
          <TextField type="date" label="Date de début" required value={f.from} onChange={(e) => set({ from: e.target.value })} error={!!errors.from} helperText={errors.from} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField type="date" label="Date de fin" required value={f.to} onChange={(e) => set({ to: e.target.value })} error={!!errors.to} helperText={errors.to} InputLabelProps={{ shrink: true }} fullWidth />
        </Box>
        <TextField type="date" label="Date de retour" value={f.back} onChange={(e) => set({ back: e.target.value })} InputLabelProps={{ shrink: true }} fullWidth />
        <TextField label="Solde consommé" value={consumed} fullWidth
          InputProps={{ readOnly: true, startAdornment: <Box component={Coins01} aria-hidden sx={{ width: 20, height: 20, color: 'grey.500', mr: 2, flexShrink: 0 }} /> }}
          helperText={COUNTED.has(f.type) ? `${counted} jour${counted > 1 ? 's' : ''} ouvré${counted > 1 ? 's' : ''} décompté${counted > 1 ? 's' : ''} du solde.` : 'Ce type ne décompte pas le solde de congés.'} />
        <TextField label="Description" multiline minRows={4} value={f.note} onChange={(e) => set({ note: e.target.value })} fullWidth />

        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.700', mb: 1.5 }}>Ajouter un fichier</Typography>
          <input ref={fileRef} type="file" hidden accept=".doc,.docx,.pdf" onChange={(e) => set({ file: e.target.files?.[0]?.name ?? '' })} />
          {f.file ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, border: 1, borderColor: 'grey.200', borderRadius: '12px', px: 4, py: 3 }}>
              <Box sx={{ display: 'flex', color: 'grey.500' }}><File06 width={20} height={20} /></Box>
              <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0, color: 'grey.900', fontWeight: 500 }}>{f.file}</Typography>
              <IconButton aria-label="Retirer le fichier" size="small" onClick={() => set({ file: '' })}><XClose width={16} height={16} /></IconButton>
            </Box>
          ) : (
            <ButtonBase onClick={() => fileRef.current?.click()}
              sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 1, border: `1px solid ${gray[200]}`, borderRadius: '12px', px: 6, py: 4, textAlign: 'center',
                '&.Mui-focusVisible': { outline: `2px solid ${brand.focus}`, outlineOffset: 2 } }}>
              <Box sx={{ width: 40, height: 40, borderRadius: '8px', border: 1, borderColor: 'grey.200', display: 'grid', placeItems: 'center', color: 'grey.600', mb: 2 }}><UploadCloud02 width={20} height={20} /></Box>
              <Typography variant="body2" sx={{ color: 'brand.text', fontWeight: 600 }}>Cliquez pour importer</Typography>
              <Typography variant="body2" sx={{ color: 'grey.600' }}>ou glissez-déposez votre fichier</Typography>
              <Typography variant="caption" sx={{ color: 'grey.600' }}>Formats acceptés : DOC, DOCX, PDF (max. 5 Mo)</Typography>
            </ButtonBase>
          )}
        </Box>
      </Box>

      <Box sx={{ flexShrink: 0, px: pad, pt: 2, pb: pad, display: 'flex', justifyContent: 'flex-end', gap: 3 }}>
        <Button variant="outlined" onClick={onClose} sx={{ flex: isMobile ? 1 : 'none' }}>Annuler</Button>
        <Button variant="contained" onClick={save} sx={{ flex: isMobile ? 1 : 'none' }}>Sauvegarder</Button>
      </Box>
    </Dialog>
  );
}
