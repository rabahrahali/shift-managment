import { Box, IconButton, MenuItem, TextField, Typography } from '@mui/material';
import { Users01, XClose } from '@untitled-ui/icons-react';
import type { Employee } from '../../data/types';
import { matches } from './assignForm';
import type { AssignForm } from './assignForm';

interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; employees: Employee[]; checked: string[] }

const uniq = (xs: string[]) => [...new Set(xs)].sort((a, b) => a.localeCompare(b, 'fr'));

/** Step 2 · Employés concernés. */
export default function AssignStepEmployees({ form, set, employees, checked }: Props) {
  const count = employees.filter((e) => matches(form, e, checked)).length;

  const multi = (label: string, key: 'departments' | 'teams', values: string[]) => {
    const value = form[key];
    const remove = (v: string) => set({ [key]: value.filter((x) => x !== v), excluded: [] });
    return (
      <TextField select label={label} value={value} fullWidth
        onChange={(e) => set({ [key]: e.target.value as unknown as string[], excluded: [] })}
        SelectProps={{
          multiple: true,
          displayEmpty: true,
          renderValue: (sel) => {
            const xs = sel as string[];
            if (!xs.length) return <Box component="span" sx={{ color: 'grey.500' }}>Tout</Box>;
            return (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, my: '-3px' }}>
                {xs.map((v) => (
                  <Box key={v} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, pl: 2, pr: 0.5, height: 24, borderRadius: '6px', border: 1, borderColor: 'grey.300', bgcolor: 'background.paper', fontSize: 14, fontWeight: 500, color: 'grey.700' }}>
                    {v}
                    <IconButton size="small" aria-label={`Retirer ${v}`} onMouseDown={(e) => e.stopPropagation()} onClick={() => remove(v)} sx={{ p: '2px', color: 'grey.400', '& svg': { width: 12, height: 12 } }}>
                      <XClose />
                    </IconButton>
                  </Box>
                ))}
              </Box>
            );
          },
        }}>
        {values.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
      </TextField>
    );
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Typography variant="subtitle2">Employés concernés</Typography>
      <TextField select label="Établissement" value={form.site} onChange={(e) => set({ site: e.target.value, excluded: [] })} fullWidth SelectProps={{ displayEmpty: true }}>
        <MenuItem value="">Tout</MenuItem>
        {uniq(employees.map((e) => e.site)).map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
      </TextField>
      {multi('Département', 'departments', uniq(employees.map((e) => e.department)))}
      {multi('Équipe de travail', 'teams', uniq(employees.map((e) => e.team)))}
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
