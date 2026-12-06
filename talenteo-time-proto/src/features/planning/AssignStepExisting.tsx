import { useState } from 'react';
import { Box, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material';
import DataTable from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import SearchField from '../../components/SearchField';
import StatusBadge from '../../components/StatusBadge';
import { fmtDate } from '../../domain/time';
import type { Employee } from '../../data/types';
import type { AssignForm } from './assignForm';

export interface ExistingRow { emp: Employee; currentModel?: string; since?: string; manual: boolean }

interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; rows: ExistingRow[]; summary: string }

/** Step 3 · Affectations existantes. */
export default function AssignStepExisting({ form, set, rows, summary }: Props) {
  const [search, setSearch] = useState('');
  const withModel = rows.filter((r) => r.currentModel);
  const withManual = withModel.filter((r) => r.manual).length;
  const q = search.trim().toLowerCase();
  const shown = rows.filter((r) => !q || `${r.emp.name} ${r.emp.matricule}`.toLowerCase().includes(q));
  const selected = rows.map((r) => r.emp.id).filter((id) => !form.excluded.includes(id));

  const columns: Column<ExistingRow>[] = [
    {
      key: 'emp', header: 'Employé', minWidth: 220,
      render: (r) => (
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', minWidth: 0 }}>
          <EmployeeAvatar name={r.emp.name} size={32} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>{r.emp.name}</Typography>
            <Typography variant="caption" color="text.secondary">Mat. {r.emp.matricule}</Typography>
          </Box>
        </Box>
      ),
    },
    { key: 'role', header: 'Poste', render: (r) => r.emp.role },
    { key: 'team', header: 'Équipe', render: (r) => r.emp.team },
    {
      key: 'model', header: 'Modèle actuel',
      render: (r) => (r.currentModel
        ? <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>{r.currentModel}{r.manual && <StatusBadge tone="warning">Modif. manuelles</StatusBadge>}</Box>
        : <Box component="span" sx={{ color: 'grey.400' }}>Aucun</Box>),
    },
    { key: 'since', header: 'Date de début', render: (r) => (r.since ? fmtDate(r.since, 'DD/MM/YYYY') : '—') },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <Typography variant="body2" color="text.secondary">{summary}</Typography>
      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Affectations existantes</Typography>
        <Typography variant="body2" color="text.secondary">
          {withModel.length
            ? `${withModel.length} employé${withModel.length > 1 ? 's ont' : ' a'} déjà un modèle sur la période, dont ${withManual} avec des modifications manuelles.`
            : 'Aucun de ces employés n’a de modèle sur la période.'}
        </Typography>
        <RadioGroup row value={form.keepManual ? 'keep' : 'replace'} onChange={(e) => set({ keepManual: e.target.value === 'keep' })} sx={{ mt: 2, gap: 6 }}>
          <FormControlLabel value="keep" control={<Radio size="small" />} label={<Typography variant="body2">Conserver les modifications manuelles</Typography>} />
          <FormControlLabel value="replace" control={<Radio size="small" />} label={<Typography variant="body2">Tout remplacer</Typography>} />
        </RadioGroup>
      </Box>
      <Typography variant="subtitle2">Employés à affecter</Typography>
      <SearchField value={search} onChange={setSearch} placeholder="Rechercher un employé" sx={{ maxWidth: 320 }} />
      <DataTable
        rows={shown}
        columns={columns}
        getRowId={(r) => r.emp.id}
        selectable
        selected={selected}
        onSelectedChange={(ids) => set({ excluded: rows.map((r) => r.emp.id).filter((id) => !ids.includes(id)) })}
        rowHeight={64}
        empty={<Typography variant="body2" color="text.secondary" sx={{ p: 6, textAlign: 'center' }}>Aucun employé trouvé.</Typography>}
      />
    </Box>
  );
}
