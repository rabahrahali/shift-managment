import { useState } from 'react';
import { Box } from '@mui/material';
import { Archive, Copy01, Edit01, Trash01 } from '@untitled-ui/icons-react';
import DataTable from '../../components/DataTable';
import type { Column, SortState } from '../../components/DataTable';
import ShiftChip from '../../components/ShiftChip';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/toast';
import { useAppStore } from '../../store/useAppStore';
import { fmtRange } from '../../domain/time';
import type { Shift } from '../../data/types';

/** DataTable demo on the seed shifts (kitchen sink). */
export default function TableDemo() {
  const allShifts = useAppStore((s) => s.shifts);
  const shifts = allShifts.filter((x) => !x.system);
  const [selected, setSelected] = useState<string[]>(['m']);
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });
  const rows = [...shifts].sort((a, b) => a.name.localeCompare(b.name) * (sort.dir === 'asc' ? 1 : -1));

  const columns: Column<Shift>[] = [
    {
      key: 'name', header: 'Horaire', sortable: true, minWidth: 220,
      render: (s) => <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>{s.name}<ShiftChip size="compact" code={s.code} color={s.color} /></Box>,
    },
    { key: 'range', header: 'Plage horaire', minWidth: 180, render: (s) => fmtRange(s) },
    { key: 'status', header: 'Statut', render: (s) => <StatusBadge tone={s.active ? 'success' : 'gray'}>{s.active ? 'Actif' : 'Inactif'}</StatusBadge> },
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowId={(s) => s.id}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
      sort={sort}
      onSortChange={setSort}
      rowHeight={56}
      actions={() => [
        { label: 'Modifier', icon: Edit01, onClick: (s) => toast.success('Modifier', s.name) },
        { label: 'Dupliquer', icon: Copy01, onClick: (s) => toast.success('Dupliquer', s.name) },
        { label: 'Archiver', icon: Archive, onClick: (s) => toast.success('Archiver', s.name), dividerBefore: true },
        { label: 'Supprimer', icon: Trash01, onClick: (s) => toast.error('Supprimer', s.name), danger: true, dividerBefore: true },
      ]}
    />
  );
}
