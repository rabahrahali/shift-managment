import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';
import { Archive, Copy01, Edit01, Plus, RefreshCw01, Trash01 } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import DataTable from '../../components/DataTable';
import type { Column, RowAction, SortState } from '../../components/DataTable';
import SearchField from '../../components/SearchField';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { fmtClock } from '../../domain/time';
import { modelStats } from '../../domain/modelStats';
import { modelHeadcount, plural } from '../../domain/usage';
import type { PlanningModel } from '../../data/types';
import { useModelActions } from './useModelActions';

export default function ModelsPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { models, shifts, assignments } = useAppStore();
  const [tab, setTab] = useState<PlanningModel['status']>('active');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });
  const { requestArchive, requestDelete, dialogs } = useModelActions();

  const counts = { active: models.filter((m) => m.status === 'active').length, archived: models.filter((m) => m.status === 'archived').length };
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dir = sort.dir === 'asc' ? 1 : -1;
    return models
      .filter((m) => m.status === tab && (!q || m.name.toLowerCase().includes(q)))
      .sort((a, b) => dir * (sort.key === 'employees'
        ? modelHeadcount(a, assignments) - modelHeadcount(b, assignments)
        : a.name.localeCompare(b.name, 'fr')));
  }, [models, tab, search, sort, assignments]);

  const columns: Column<PlanningModel>[] = [
    { key: 'name', header: 'Nom', sortable: true, minWidth: isMobile ? 180 : 320, render: (m) => <Box component="span" title={m.name} sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: { xs: 150, sm: 'none' } }}>{m.name}</Box> },
    { key: 'cycle', header: 'Cycle', render: (m) => `${m.cycleDays} jours` },
    { key: 'hours', header: 'Heures / semaine', render: (m) => fmtClock(modelStats(m.days, shifts).weeklyMin) },
    {
      key: 'employees', header: 'Employés', sortable: true,
      render: (m) => {
        const n = modelHeadcount(m, assignments);
        return n ? <StatusBadge tone="brand">{n}</StatusBadge> : <Box component="span" sx={{ color: 'grey.400' }}>—</Box>;
      },
    },
    {
      key: 'status', header: 'Statut',
      render: (m) => (m.status === 'active' ? <StatusBadge tone="success">Actif</StatusBadge> : <StatusBadge tone="gray">Archivé</StatusBadge>),
    },
  ];

  const actions = (m: PlanningModel): RowAction<PlanningModel>[] => m.status === 'archived'
    ? [
      {
        label: 'Restaurer', icon: RefreshCw01,
        onClick: (x) => { useAppStore.getState().setModelStatus(x.id, 'active'); toast.success('Modèle restauré', `« ${x.name} » est de nouveau proposé.`); },
      },
      { label: 'Supprimer', icon: Trash01, onClick: requestDelete, danger: true, dividerBefore: true },
    ]
    : [
      { label: 'Modifier', icon: Edit01, onClick: (x) => navigate(`/modeles/${x.id}`) },
      { label: 'Dupliquer', icon: Copy01, onClick: (x) => navigate(`/modeles/nouveau?from=${x.id}`) },
      { label: 'Archiver', icon: Archive, onClick: requestArchive, dividerBefore: true },
      { label: 'Supprimer', icon: Trash01, onClick: requestDelete, danger: true, dividerBefore: true },
    ];

  return (
    <>
      <PageHeader
        title="Modèles de planning"
        actions={<Button variant="contained" startIcon={<Plus />} onClick={() => navigate('/modeles/nouveau')}>Nouveau modèle</Button>}
      />
      <Tabs
        value={tab}
        onChange={(_, v) => { setTab(v); setSelected([]); }}
        variant={isMobile ? 'fullWidth' : 'standard'}
        sx={{ borderBottom: 1, borderColor: 'grey.200', mb: 5, minHeight: 44 }}
      >
        <Tab value="active" label={`Actifs (${counts.active})`} sx={{ px: 1, mr: isMobile ? 0 : 4 }} />
        <Tab value="archived" label={`Archivés (${counts.archived})`} sx={{ px: 1 }} />
      </Tabs>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 5, flexWrap: 'wrap' }}>
        <SearchField value={search} onChange={setSearch} placeholder="Rechercher un modèle" sx={{ width: isMobile ? '100%' : 320 }} />
        {selected.length > 0 && <Typography variant="body2" color="text.secondary">{plural(selected.length, 'modèle sélectionné', 'modèles sélectionnés')}</Typography>}
      </Box>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(m) => m.id}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        sort={sort}
        onSortChange={setSort}
        onRowClick={(m) => m.status === 'active' && navigate(`/modeles/${m.id}`)}
        actions={actions}
        rowHeight={64}
        empty={(
          <Box sx={{ py: 12, textAlign: 'center' }}>
            <Typography variant="subtitle2">{search ? 'Aucun modèle trouvé' : tab === 'archived' ? 'Aucun modèle archivé' : 'Aucun modèle'}</Typography>
            <Typography variant="body2" color="text.secondary">
              {search ? 'Essayez un autre nom.' : tab === 'archived' ? 'Les modèles archivés apparaîtront ici.' : 'Créez votre premier modèle de planning.'}
            </Typography>
          </Box>
        )}
      />
      {dialogs}
    </>
  );
}
