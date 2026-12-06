import { useState } from 'react';
import { Button } from '@mui/material';
import { Clock, Edit01 } from '@untitled-ui/icons-react';
import ResponsiveDialog from '../../components/ResponsiveDialog';
import { toast } from '../../components/toast';
import { useAppStore } from '../../store/useAppStore';
import { validateShiftCode } from '../../domain/rules';
import type { Shift } from '../../data/types';
import { formFromShift, toInput } from './shiftForm';
import type { ShiftForm, ShiftFormErrors } from './shiftForm';
import ShiftFormFields from './ShiftFormFields';

interface Props { open: boolean; shift?: Shift; onClose: () => void }

const TIME = /^\d\d:\d\d$/;

const validate = (f: ShiftForm, shifts: Shift[], selfId?: string): ShiftFormErrors => {
  const e: ShiftFormErrors = {};
  if (!f.name.trim()) e.name = 'Le nom est obligatoire.';
  else if (shifts.some((s) => s.id !== selfId && !s.system && s.name.trim().toLowerCase() === f.name.trim().toLowerCase())) e.name = 'Un horaire porte déjà ce nom.';
  const code = validateShiftCode(f.code, shifts, selfId);
  if (code) e.code = code;
  if (!TIME.test(f.start)) e.start = 'Heure obligatoire.';
  if (!TIME.test(f.end)) e.end = 'Heure obligatoire.';
  else if (f.end === f.start) e.end = 'La fin doit être différente du début.';
  if (f.split) {
    if (!TIME.test(f.start2)) e.start2 = 'Heure obligatoire.';
    else if (TIME.test(f.end) && f.start2 <= f.end) e.start2 = 'Doit commencer après la 1re période.';
    if (!TIME.test(f.end2)) e.end2 = 'Heure obligatoire.';
  }
  return e;
};

/** "Nouvel horaire" / "Modifier l’horaire" dialog. Mount with a new `key` for each opening. */
export default function ShiftDialog({ open, shift, onClose }: Props) {
  const [form, setForm] = useState<ShiftForm>(() => formFromShift(shift));
  const [errors, setErrors] = useState<ShiftFormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const shifts = useAppStore((s) => s.shifts);

  const set = (patch: Partial<ShiftForm>) => {
    const next = { ...form, ...patch };
    setForm(next);
    if (submitted) setErrors(validate(next, shifts, shift?.id));
  };

  const save = () => {
    setSubmitted(true);
    const e = validate(form, shifts, shift?.id);
    setErrors(e);
    if (Object.keys(e).length) return;
    const saved = useAppStore.getState().saveShift(toInput(form, shift?.id));
    onClose();
    toast.success(shift ? 'Horaire modifié' : 'Horaire créé', shift
      ? `Les modifications de « ${saved.name} » sont enregistrées dans l’historique.`
      : `« ${saved.name} » (${saved.code}) est disponible dans les modèles et le planning.`);
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      icon={shift ? <Edit01 /> : <Clock />}
      title={shift ? 'Modifier l’horaire' : 'Nouvel horaire'}
      description={shift ? `« ${shift.name} » · les plannings déjà publiés ne changent pas.` : 'Définissez la plage horaire, la pause et les tolérances.'}
      width={720}
      footer={(
        <>
          <Button variant="outlined" onClick={onClose}>Annuler</Button>
          <Button variant="contained" onClick={save}>Enregistrer</Button>
        </>
      )}
    >
      <ShiftFormFields form={form} errors={errors} set={set} />
    </ResponsiveDialog>
  );
}
