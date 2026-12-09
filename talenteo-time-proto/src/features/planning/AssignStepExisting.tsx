import { useState } from 'react';
import type { ReactNode } from 'react';
import { Box, ButtonBase, Collapse, IconButton, Radio, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { Calendar, ChevronDown, ChevronUp, Clock } from '@untitled-ui/icons-react';
import DataTable from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import SearchField from '../../components/SearchField';
import StatusBadge from '../../components/StatusBadge';
import { useIsMobile } from '../../hooks/useIsMobile';
import { brand, status } from '../../theme';
import { fmtDate } from '../../domain/time';
import type { Employee, PlanningModel, Shift } from '../../data/types';
import { CycleDayChip } from './AssignStepModel';
import type { AssignForm } from './assignForm';

export interface ExistingRow { emp: Employee; currentModel?: string; manual: boolean; start: string; cycleDay: number }

interface Props { form: AssignForm; set: (p: Partial<AssignForm>) => void; rows: ExistingRow[]; model: PlanningModel; shifts: Shift[] }

const d = (iso: string) => fmtDate(iso, 'DD/MM/YYYY');
const dash = <Box component="span" sx={{ color: 'grey.400' }}>—</Box>;

const person = (e: Employee) => (
  <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', minWidth: 0 }}>
    <EmployeeAvatar name={e.name} src={e.avatarUrl} size={40} />
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }} noWrap>{e.name}</Typography>
      <Typography variant="body2" color="text.secondary">{e.matricule}</Typography>
    </Box>
  </Box>
);

/** Step 3 · Affectations existantes. */
export default function AssignStepExisting({ form, set, rows, model, shifts }: Props) {
  const isMobile = useIsMobile();
  const [search, setSearch] = useState('');
  const [adjustedOpen, setAdjustedOpen] = useState(true);
  const selected = rows.map((r) => r.emp.id).filter((id) => !form.excluded.includes(id));
  const adjusted = rows.filter((r) => r.start > form.startDate && selected.includes(r.emp.id));
  const withModel = rows.filter((r) => r.currentModel);
  const withManual = withModel.filter((r) => r.manual).length;
  const q = search.trim().toLowerCase();
  const shown = rows.filter((r) => !q || `${r.emp.name} ${r.emp.matricule}`.toLowerCase().includes(q));
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

  const radioCard = (keep: boolean, title: string, text: string) => {
    const on = form.keepManual === keep;
    return (
      <ButtonBase role="radio" aria-checked={on} onClick={() => set({ keepManual: keep })}
        sx={{ flex: 1, alignItems: 'flex-start', justifyContent: 'flex-start', gap: 2, p: on ? '15px' : 4, textAlign: 'left', borderRadius: '12px', border: on ? `2px solid ${brand.focus}` : '1px solid', borderColor: on ? brand.focus : 'grey.200' }}>
        <Radio checked={on} size="small" tabIndex={-1} sx={{ p: 0, mt: '2px' }} inputProps={{ 'aria-hidden': true }} />
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.700' }}>{title}</Typography>
          <Typography variant="body2" color="text.secondary">{text}</Typography>
        </Box>
      </ButtonBase>
    );
  };

  const current = (r: ExistingRow, badge: boolean): ReactNode => (r.currentModel
    ? <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>{r.currentModel}{badge && r.manual && <StatusBadge tone="brand">Modif. manuelles</StatusBadge>}</Box>
    : dash);

  const columns: Column<ExistingRow>[] = [
    { key: 'emp', header: 'Employé', minWidth: 220, render: (r) => person(r.emp) },
    { key: 'start', header: 'Date de début', render: (r) => d(r.start) },
    { key: 'role', header: 'Poste', render: (r) => r.emp.role },
    { key: 'team', header: 'Équipe de travail', render: (r) => r.emp.team },
    { key: 'model', header: 'Modèle actuel', render: (r) => current(r, true) },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', px: 4, py: 3, borderRadius: '8px', border: 1, borderColor: 'grey.200', bgcolor: 'grey.50' }}>
        <Box component={Calendar} sx={{ width: 16, height: 16, mt: '2px', flexShrink: 0, color: 'grey.700' }} />
        <Typography variant="body2" color="text.secondary">
          <Box component="strong" sx={{ fontWeight: 600, color: 'grey.900' }}>{model.name}</Box>
          {` · à partir du ${d(form.startDate)}${form.endDate ? ` jusqu’au ${d(form.endDate)}` : ''} · jour ${form.firstCycleDay} du cycle.`}
        </Typography>
      </Box>

      {adjusted.length > 0 && (
        <Box sx={{ borderRadius: '12px', border: `1px solid ${status.warning.border}`, bgcolor: status.warning.bg, p: 4 }}>
          <Box sx={{ display: 'flex', gap: 3, flexDirection: isMobile ? 'column' : 'row', alignItems: 'flex-start' }}>
            <Box sx={{ width: 28, height: 28, flexShrink: 0, borderRadius: 999, display: 'grid', placeItems: 'center', color: status.warning.solid, boxShadow: `0 0 0 4px ${status.warning.border}` }}>
              <Clock width={18} height={18} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'grey.900' }}>Dates de début ajustées</Typography>
              <Typography variant="body2" sx={{ color: 'grey.700' }}>
                {plural(adjusted.length, 'employé a', 'employés ont')} une date de recrutement postérieure au {d(form.startDate)}. Leur affectation commencera à leur date de recrutement.
              </Typography>
            </Box>
            {!isMobile && (
              <IconButton size="small" aria-expanded={adjustedOpen} aria-label={adjustedOpen ? 'Replier la liste' : 'Afficher la liste'} onClick={() => setAdjustedOpen(!adjustedOpen)} sx={{ color: 'grey.500' }}>
                {adjustedOpen ? <ChevronUp width={20} height={20} /> : <ChevronDown width={20} height={20} />}
              </IconButton>
            )}
          </Box>
          <Collapse in={adjustedOpen || isMobile}>
            <Box sx={{ mt: 4, borderRadius: '8px', border: 1, borderColor: 'grey.200', bgcolor: 'background.paper', overflowX: 'auto' }}>
              <Table size="small" sx={{ minWidth: 640, '& td, & th': { borderColor: 'grey.200', whiteSpace: 'nowrap' }, '& tr:last-of-type td': { borderBottom: 0 } }}>
                <TableHead>
                  <TableRow>
                    {['Employé', 'Date de recrutement', 'Début d’affectation', 'Jour du cycle', 'Modèle actuel'].map((h) => (
                      <TableCell key={h} sx={{ fontSize: 12, fontWeight: 500, color: 'grey.600', py: 3 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {adjusted.map((r) => (
                    <TableRow key={r.emp.id}>
                      <TableCell sx={{ py: 2 }}>{person(r.emp)}</TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>{d(r.emp.hireDate)}</TableCell>
                      <TableCell sx={{ fontWeight: 600, color: 'grey.900' }}>{d(r.start)}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', color: 'text.secondary' }}>
                          Jour {r.cycleDay}
                          <CycleDayChip model={model} day={r.cycleDay} shifts={shifts} />
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>{current(r, false)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </Collapse>
        </Box>
      )}

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 2 }}>Affectations existantes</Typography>
        <Typography variant="body2" color="text.secondary">
          {withModel.length
            ? `${plural(withModel.length, 'employé a', 'employés ont')} déjà un planning sur la période, dont ${withManual} avec des modifications manuelles.`
            : 'Aucun de ces employés n’a de planning sur la période.'}
        </Typography>
        <Box role="radiogroup" aria-label="Affectations existantes" sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 3, mt: 4 }}>
          {radioCard(true, 'Conserver les modifications manuelles', 'Les jours modifiés à la main restent tels quels.')}
          {radioCard(false, 'Tout remplacer', 'Tous les jours de la période suivent le nouveau modèle.')}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <Box sx={{ display: 'flex', alignItems: isMobile ? 'stretch' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 3 }}>
          <Typography variant="body2" sx={{ flex: 1, color: 'text.secondary' }}>
            <Box component="strong" sx={{ fontWeight: 600, color: 'grey.900' }}>Employés à affecter</Box>
            {` · ${plural(selected.length, 'sélectionné', 'sélectionnés')}`}
          </Typography>
          <SearchField value={search} onChange={setSearch} placeholder="Rechercher un employé" sx={{ width: isMobile ? '100%' : 320 }} />
        </Box>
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
    </Box>
  );
}
