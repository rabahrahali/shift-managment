import { useMemo, useState } from 'react';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import { Archive, Copy01, Edit01, Plus, RefreshCw01, Trash01 } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import DataTable from '../../components/DataTable';
import type { Column, RowAction, SortState } from '../../components/DataTable';
import SearchField from '../../components/SearchField';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { fmtBreak, fmtDuration, fmtRange, isOvernight, workedMin } from '../../domain/time';
import { modelsUsingShift, plural, shiftHeadcount } from '../../domain/usage';
import type { Shift } from '../../data/types';
import ShiftDialog from './ShiftDialog';
import ShiftDetailPanel from './ShiftDetailPanel';
import { useShiftActions } from './useShiftActions';

export default function ShiftsPage() {
  const isMobile = useIsMobile();
  const { shifts: all, models, assignments } = useAppStore();
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; shift?: Shift; key: number }>({ open: false, key: 0 });
  const { requestArchive, requestDelete, dialogs } = useShiftActions((id) => detailId === id && setDetailId(null));

  const shifts = all.filter((s) => !s.system);
  const counts = { active: shifts.filter((s) => !s.archived).length, archived: shifts.filter((s) => s.archived).length };
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = shifts.filter((s) => (tab === 'archived') === s.archived && (!q || `${s.name} ${s.code}`.toLowerCase().includes(q)));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return list.sort((a, b) => dir * (sort.key === 'worked' ? workedMin(a) - workedMin(b) : a.name.localeCompare(b.name, 'fr')));
  }, [shifts, tab, search, sort]);

  const openEdit = (shift?: Shift) => setDialog({ open: true, shift, key: Date.now() });

  const columns: Column<Shift>[] = [
    {
      key: 'name', header: 'Horaire', sortable: true, minWidth: isMobile ? 170 : 240,
      render: (s) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
          <ShiftChip size="compact" code={s.code} color={s.color} />
          <Box component="span" title={s.name} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: isMobile ? 112 : 'none' }}>{s.name}</Box>
        </Box>
      ),
    },
    {
      key: 'range', header: 'Plage horaire',
      render: (s) => <>{fmtRange(s)}{isOvernight(s) && <Box component="span" sx={{ color: 'grey.400', ml: 1 }}>(+1)</Box>}</>,
    },
    { key: 'break', header: 'Pause', render: (s) => `${fmtBreak(s.breakMin)}${s.paidBreak && s.breakMin ? ' · payée' : ''}` },
    { key: 'worked', header: 'Temps travaillé', sortable: true, render: (s) => fmtDuration(workedMin(s)) },
    {
      key: 'used', header: 'Utilisé dans',
      render: (s) => {
        const n = modelsUsingShift(s.id, models).length;
        return n ? plural(n, 'modèle') : <Box component="span" sx={{ color: 'grey.400' }}>Aucun</Box>;
      },
    },
    {
      key: 'employees', header: 'Employés',
      render: (s) => {
        const n = shiftHeadcount(s.id, models, assignments);
        return n ? <StatusBadge tone="brand">{n}</StatusBadge> : <Box component="span" sx={{ color: 'grey.400' }}>—</Box>;
      },
    },
    {
      key: 'status', header: 'Statut',
      render: (s) => s.archived
        ? <StatusBadge tone="gray">Archivé</StatusBadge>
        : <StatusBadge tone={s.active ? 'success' : 'gray'}>{s.active ? 'Actif' : 'Inactif'}</StatusBadge>,
    },
  ];

  const actions = (s: Shift): RowAction<Shift>[] => s.archived
    ? [
      { label: 'Restaurer', icon: RefreshCw01, onClick: (x) => { useAppStore.getState().restoreShift(x.id); toast.success('Horaire restauré', `« ${x.name} » est de nouveau proposé.`); } },
      { label: 'Supprimer', icon: Trash01, onClick: requestDelete, danger: true, dividerBefore: true },
    ]
    : [
      { label: 'Modifier', icon: Edit01, onClick: openEdit },
      {
        label: 'Dupliquer', icon: Copy01,
        onClick: (x) => { const c = useAppStore.getState().duplicateShift(x.id); toast.success('Horaire dupliqué', `« ${c.name} » (${c.code}) a été créé.`); },
      },
      { label: 'Archiver', icon: Archive, onClick: requestArchive, dividerBefore: true },
      { label: 'Supprimer', icon: Trash01, onClick: requestDelete, danger: true, dividerBefore: true },
    ];

  return (
    <>
      <PageHeader title="Horaires de travail" actions={<Button variant="contained" startIcon={<Plus />} onClick={() => openEdit()}>Nouvel horaire</Button>} />

      <Tabs
        value={tab}
        onChange={(_, v) => { setTab(v); setSelected([]); }}
        variant={isMobile ? 'fullWidth' : 'standard'}
        sx={{ borderBottom: 1, borderColor: 'grey.200', mb: 5, minHeight: 44 }}
      >
        <Tab value="active" label={`Actifs et inactifs (${counts.active})`} sx={{ px: 1, mr: isMobile ? 0 : 4 }} />
        <Tab value="archived" label={`Archivés (${counts.archived})`} sx={{ px: 1 }} />
      </Tabs>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 5, flexWrap: 'wrap' }}>
        <SearchField value={search} onChange={setSearch} placeholder="Rechercher un horaire" sx={{ width: isMobile ? '100%' : 320 }} />
        {selected.length > 0 && (
          <Typography variant="body2" color="text.secondary">{plural(selected.length, 'horaire sélectionné', 'horaires sélectionnés')}</Typography>
        )}
      </Box>

      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(s) => s.id}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        sort={sort}
        onSortChange={setSort}
        onRowClick={(s) => setDetailId(s.id)}
        activeRowId={detailId}
        actions={actions}
        rowHeight={60}
        empty={(
          <Box sx={{ py: 12, textAlign: 'center' }}>
            <Typography variant="subtitle2">{search ? 'Aucun horaire trouvé' : tab === 'archived' ? 'Aucun horaire archivé' : 'Aucun horaire'}</Typography>
            <Typography variant="body2" color="text.secondary">
              {search ? 'Essayez un autre nom ou un autre code.' : tab === 'archived' ? 'Les horaires archivés apparaîtront ici.' : 'Créez votre premier horaire.'}
            </Typography>
          </Box>
        )}
      />

      <ShiftDetailPanel
        shiftId={detailId}
        ids={rows.map((r) => r.id)}
        onNavigate={setDetailId}
        onClose={() => setDetailId(null)}
        onEdit={(s) => openEdit(s)}
      />
      <ShiftDialog key={dialog.key} open={dialog.open} shift={dialog.shift} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
      {dialogs}
    </>
  );
}
