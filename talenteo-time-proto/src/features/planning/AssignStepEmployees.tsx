import { Box, MenuItem, TextField, Typography } from '@mui/material';
import { Users01 } from '@untitled-ui/icons-react';
import type { Employee } from '../../data/types';
import { matches } from './assignForm';
import type { AssignForm } from './assignForm';

interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; employees: Employee[]; checked: string[] }

const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b, 'fr'));

/** Step 2 · Employés concernés. */
export default function AssignStepEmployees({ form, set, employees, checked }: Props) {
  const count = employees.filter((e) => matches(form, e, checked)).length;
  const select = (label: string, key: 'site' | 'department' | 'team' | 'role', values: string[]) => (
    <TextField select label={label} value={form[key]} onChange={(e) => set({ [key]: e.target.value, excluded: [] })} fullWidth>
      <MenuItem value="">Tout</MenuItem>
      {values.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
    </TextField>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Typography variant="subtitle2">Employés concernés</Typography>
      {select('Établissement', 'site', uniq(employees.map((e) => e.site)))}
      {select('Département', 'department', uniq(employees.map((e) => e.department)))}
      {select('Équipe de travail', 'team', uniq(employees.map((e) => e.team)))}
      {select('Poste', 'role', uniq(employees.map((e) => e.role)))}
      <TextField select label="Employés" value={form.onlyChecked ? 'checked' : 'all'} onChange={(e) => set({ onlyChecked: e.target.value === 'checked', excluded: [] })} fullWidth>
        <MenuItem value="all">Tous les employés correspondants</MenuItem>
        <MenuItem value="checked" disabled={!checked.length}>Employés cochés dans le planning ({checked.length})</MenuItem>
      </TextField>
      <Box aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 2, color: count ? 'brand.text' : 'warning.dark' }}>
        <Users01 width={20} height={20} />
        <Typography variant="body2" sx={{ fontWeight: 600, color: 'inherit' }}>
          {count ? `${count} employé${count > 1 ? 's' : ''} correspond${count > 1 ? 'ent' : ''} à ces critères.` : 'Aucun employé ne correspond à ces critères.'}
        </Typography>
      </Box>
    </Box>
  );
}
