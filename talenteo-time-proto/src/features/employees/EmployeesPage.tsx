import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import {
  Box, Button, ButtonBase, Checkbox, Divider, MenuItem, Menu, Popover, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import {
  Briefcase01, Building05, Check, ChevronDown, Dataflow04, DownloadCloud01, FilterLines, Grid01, ImageUserX, List, Plus,
  Repeat03, Send01, Trash02, UserSquare, UserUp02, Users01, Users03, XClose,
} from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ConfirmDialog from '../../components/ConfirmDialog';
import DataTable from '../../components/DataTable';
import type { Column, RowAction, SortState } from '../../components/DataTable';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import SearchField from '../../components/SearchField';
import TablePagination from '../../components/TablePagination';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { brand, focusRing, gray, shadows, shiftColors, white } from '../../theme';
import { DEPARTMENTS, departmentColor, seedDirectory } from './directory';
import type { DirectoryEmployee } from './directory';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type Status = DirectoryEmployee['status'];
type OptionalColumn = 'role' | 'department' | 'manager';
type View = 'all' | 'mine' | 'recent';

const ME = 'd4'; // Samir Kaci, the signed-in responsable (CURRENT_USER "Samir K.")
const TODAY = '2026-11-15';
const statusLabel: Record<Status, string> = { active: 'Actif', inactive: 'Inactif' };
const views: { id: View; label: string }[] = [
  { id: 'all', label: 'Tous les employés' },
  { id: 'mine', label: 'Mes collaborateurs directs' },
  { id: 'recent', label: 'Arrivées des 12 derniers mois' },
];
const optionalColumns: { id: OptionalColumn; label: string }[] = [
  { id: 'role', label: 'Poste' },
  { id: 'department', label: 'Structure' },
  { id: 'manager', label: 'Responsable' },
];

const tone = (key: string) => {
  const c = departmentColor[key] ?? 'gray';
  if (c === 'brand') return { bg: brand.bg, text: brand.text, border: brand.border };
  if (c === 'gray') return { bg: gray[50], text: gray[700], border: gray[200] };
  return shiftColors[c];
};

const pill = (t: { bg: string; text: string; border: string }) => ({
  display: 'inline-flex', alignItems: 'center', gap: 1, py: '2px', borderRadius: 999, border: `1px solid ${t.border}`,
  bgcolor: t.bg, color: t.text, fontSize: 12, lineHeight: '18px', fontWeight: 500, whiteSpace: 'nowrap',
} as const);

const headerLabel = (icon: Icon, label: string) => (
  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, '& > svg:first-of-type': { width: 16, height: 16, color: 'grey.400' } }}>
    <Box component={icon} />{label}
  </Box>
);

/** Button group segment (Vues · Colonnes · Exporter). */
const segment = {
  minHeight: 40, pl: '14px', pr: 4, gap: 2, fontSize: 14, fontWeight: 600, color: 'grey.700', bgcolor: white,
  borderRight: 1, borderColor: 'grey.300', whiteSpace: 'nowrap', '&:last-of-type': { borderRight: 0 },
  '&:hover': { bgcolor: gray[50] }, '&.Mui-focusVisible': { boxShadow: focusRing, zIndex: 1 },
  '& svg': { width: 20, height: 20, color: 'grey.500' },
} as const;

const csvCell = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export default function EmployeesPage() {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const [list, setList] = useState<DirectoryEmployee[]>(seedDirectory);
  const [tab, setTab] = useState<'list' | 'directory' | 'org'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status | null>('active');
  const [deptFilter, setDeptFilter] = useState<string | null>(null);
  const [view, setView] = useState<View>('all');
  const [hidden, setHidden] = useState<OptionalColumn[]>([]);
  const [sort, setSort] = useState<SortState>({ key: 'name', dir: 'asc' });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [menu, setMenu] = useState<{ kind: 'filters' | 'views' | 'columns'; el: HTMLElement } | null>(null);
  const [confirm, setConfirm] = useState<{ kind: 'end' | 'delete'; emp: DirectoryEmployee } | null>(null);

  const byId = useMemo(() => new Map(list.map((e) => [e.id, e])), [list]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dir = sort.dir === 'asc' ? 1 : -1;
    const key = (e: DirectoryEmployee) => (sort.key === 'role' ? e.role : sort.key === 'department' ? e.department
      : sort.key === 'manager' ? (e.managerId ? byId.get(e.managerId)?.name ?? '' : '') : e.name);
    return list
      .filter((e) => (!statusFilter || e.status === statusFilter) && (!deptFilter || e.department === deptFilter))
      .filter((e) => view === 'all' || (view === 'mine' ? e.managerId === ME : e.hireDate > '2025-11-15'))
      .filter((e) => !q || e.name.toLowerCase().includes(q) || e.matricule.toLowerCase().includes(q))
      .sort((a, b) => dir * key(a).localeCompare(key(b), 'fr'));
  }, [list, search, statusFilter, deptFilter, view, sort, byId]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const pageRows = rows.slice(current * pageSize, (current + 1) * pageSize);
  const resetPage = <A,>(fn: (a: A) => void) => (a: A) => { fn(a); setPage(0); };
  const hasFilters = !!statusFilter || !!deptFilter;

  const allColumns: Column<DirectoryEmployee>[] = [
    {
      key: 'name', header: headerLabel(Users01, 'Employé'), sortable: true, minWidth: isMobile ? 200 : 255,
      render: (e) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <EmployeeAvatar name={e.name} src={e.avatarUrl} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500, color: 'grey.900' }}>{e.name}</Typography>
            <Typography variant="body2" sx={{ color: 'grey.600' }}>{e.matricule}</Typography>
          </Box>
        </Box>
      ),
    },
    { key: 'role', header: headerLabel(Briefcase01, 'Poste'), sortable: true, minWidth: 200, render: (e) => e.role },
    {
      key: 'department', header: headerLabel(Building05, 'Structure'), sortable: true, minWidth: 200,
      render: (e) => <Box component="span" sx={{ ...pill(tone(e.department)), px: 2 }}>{e.department}</Box>,
    },
    {
      key: 'manager', header: headerLabel(UserUp02, 'Responsable'), sortable: true, minWidth: 200,
      render: (e) => {
        const m = e.managerId ? byId.get(e.managerId) : undefined;
        if (!m) return <Box component="span" sx={{ color: 'grey.400' }}>—</Box>;
        return (
          <Box component="span" sx={{ ...pill({ bg: brand.bg, text: brand.text, border: brand.border }), pl: '3px', pr: 2 }}>
            <EmployeeAvatar name={m.name} src={m.avatarUrl} size={16} />{m.name}
          </Box>
        );
      },
    },
  ];
  const columns = allColumns.filter((c) => !hidden.includes(c.key as OptionalColumn));

  const actions = (e: DirectoryEmployee): RowAction<DirectoryEmployee>[] => [
    { label: 'Voir le profil', icon: UserSquare, onClick: (x) => navigate(`/employes/${x.id}`) },
    { label: 'Inviter', icon: Send01, onClick: (x) => toast.success('Invitation envoyée', `${x.name} va recevoir un e-mail pour activer son compte.`) },
    ...(e.status === 'active' ? [{ label: 'Fin d’embauche', icon: ImageUserX, onClick: (x: DirectoryEmployee) => setConfirm({ kind: 'end', emp: x }) }] : []),
    { label: 'Supprimer', icon: Trash02, onClick: (x) => setConfirm({ kind: 'delete', emp: x }) },
  ];

  const exportCsv = () => {
    const head = ['Matricule', 'Nom', 'Poste', 'Structure', 'Responsable', 'Statut'];
    const lines = rows.map((e) => [e.matricule, e.name, e.role, e.department, e.managerId ? byId.get(e.managerId)?.name ?? '' : '', statusLabel[e.status]]);
    const csv = '﻿' + [head, ...lines].map((l) => l.map(csvCell).join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'employes.csv' });
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Export terminé', `${rows.length} employé${rows.length > 1 ? 's' : ''} exporté${rows.length > 1 ? 's' : ''} (employes.csv).`);
  };

  const onConfirm = () => {
    if (!confirm) return;
    const { kind, emp } = confirm;
    if (kind === 'end') {
      setList((l) => l.map((e) => (e.id === emp.id ? { ...e, status: 'inactive' } : e)));
      toast.success('Fin d’embauche enregistrée', `${emp.name} est maintenant inactif.`);
    } else {
      setList((l) => l.filter((e) => e.id !== emp.id).map((e) => (e.managerId === emp.id ? { ...e, managerId: undefined } : e)));
      setSelected((s) => s.filter((id) => id !== emp.id));
      toast.success('Employé supprimé', `${emp.name} a été supprimé.`);
    }
    setConfirm(null);
  };

  const chip = (icon: Icon, field: string, value: string, onClear: () => void) => (
    <Box key={field} sx={{ ...pill({ bg: brand.bg, text: brand.text, border: brand.border }), gap: 1.5, pl: 1.5, pr: 1, '& > svg': { width: 12, height: 12 } }}>
      <Box component={icon} />
      <span>{field} <b style={{ fontWeight: 700 }}>contient</b> {value}</span>
      <ButtonBase aria-label={`Retirer le filtre ${field}`} onClick={onClear}
        sx={{ p: '2px', borderRadius: 999, color: brand.text, '&:hover': { bgcolor: brand.border }, '&.Mui-focusVisible': { boxShadow: focusRing }, '& svg': { width: 12, height: 12 } }}>
        <XClose />
      </ButtonBase>
    </Box>
  );

  const tabs: { id: typeof tab; label: string; icon: Icon }[] = [
    { id: 'list', label: 'Liste des employés', icon: Users03 },
    { id: 'directory', label: 'Annuaire', icon: Grid01 },
    { id: 'org', label: 'Organigramme', icon: Dataflow04 },
  ];

  const toolbar = (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: isMobile ? 'wrap' : 'nowrap', mb: 6 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 3 : 4, flex: 1, minWidth: 0, ...(isMobile && { width: '100%' }) }}>
        <SearchField value={search} onChange={resetPage(setSearch)} placeholder="Nom, prénom ou matricule" sx={{ width: isMobile ? 'auto' : 320, flex: isMobile ? 1 : 'none', flexShrink: 0 }} />
        <Button variant="outlined" startIcon={<FilterLines />} onClick={(e) => setMenu({ kind: 'filters', el: e.currentTarget })}
          aria-haspopup="dialog" sx={{ flexShrink: 0 }}>
          Filtres
        </Button>
      </Box>
      <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', overflow: 'hidden', boxShadow: shadows.xs, flexShrink: 0, ...(isMobile && { width: '100%', '& > *': { flex: 1, justifyContent: 'center', px: 2 } }) }}>
        <ButtonBase sx={segment} aria-haspopup="menu" onClick={(e) => setMenu({ kind: 'views', el: e.currentTarget })}>
          Vues<ChevronDown />
        </ButtonBase>
        <ButtonBase sx={segment} aria-haspopup="menu" onClick={(e) => setMenu({ kind: 'columns', el: e.currentTarget })}>
          <List />Colonnes
        </ButtonBase>
        <ButtonBase sx={segment} onClick={exportCsv}>
          <DownloadCloud01 />Exporter
        </ButtonBase>
      </Box>
    </Box>
  );

  const placeholder = (title: string): ReactNode => (
    <Box sx={{ py: 16, textAlign: 'center', border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: white }}>
      <Typography variant="subtitle2">{title}</Typography>
      <Typography variant="body2" color="text.secondary">Cette vue n’est pas incluse dans le prototype.</Typography>
    </Box>
  );

  return (
    <>
      <PageHeader
        title="Employés"
        crumbs={[{ label: 'Accueil' }, { label: 'Employés' }]}
        actions={(
          <Button variant="contained" startIcon={<Plus />} sx={{ ...(isMobile && { flex: 1 }) }}
            onClick={() => toast.success('Ajouter un employé', 'Le formulaire de création n’est pas inclus dans le prototype.')}>
            Ajouter un employé
          </Button>
        )}
      />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant={isMobile ? 'scrollable' : 'standard'}
        sx={{ borderBottom: 1, borderColor: 'grey.200', mt: isMobile ? 0 : -3, mb: 8, minHeight: 32 }}>
        {tabs.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} icon={<t.icon />} iconPosition="start"
            sx={{ minHeight: 32, px: 1, pt: 0, pb: 3, mr: 3, gap: 2, '& svg': { width: 16, height: 16, m: '0 !important' } }} />
        ))}
      </Tabs>

      {tab === 'directory' && placeholder('Annuaire')}
      {tab === 'org' && placeholder('Organigramme')}
      {tab === 'list' && (
        <>
          {toolbar}
          {(hasFilters || view !== 'all') && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', mt: -2, mb: 6 }}>
              {statusFilter && chip(Building05, 'Statut', statusLabel[statusFilter], () => { setStatusFilter(null); setPage(0); })}
              {deptFilter && chip(Building05, 'Structure', deptFilter, () => { setDeptFilter(null); setPage(0); })}
              {view !== 'all' && chip(Users01, 'Vue', views.find((v) => v.id === view)!.label, () => { setView('all'); setPage(0); })}
              <Button variant="text" startIcon={<Repeat03 />} onClick={() => { setStatusFilter(null); setDeptFilter(null); setView('all'); setPage(0); }}
                sx={{ color: 'grey.600', p: 0, minHeight: 20, '&:hover': { bgcolor: 'transparent', color: 'grey.700' } }}>
                Réinitialiser
              </Button>
            </Box>
          )}
          <DataTable
            rows={pageRows}
            columns={columns}
            getRowId={(e) => e.id}
            onRowClick={(e) => navigate(`/employes/${e.id}`)}
            selectable
            selected={selected}
            onSelectedChange={setSelected}
            sort={sort}
            onSortChange={resetPage(setSort)}
            sortIcon="selector"
            cellPx={isMobile ? 16 : 24}
            rowHeight={72}
            actions={actions}
            header={(
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: isMobile ? 4 : 6, pt: 5, pb: 5, borderBottom: 1, borderColor: 'grey.200', color: 'grey.600', fontSize: 14, fontWeight: 600, '& svg': { width: 20, height: 20 } }}>
                <Users03 />
                {selected.length ? `${selected.length} sélectionné${selected.length > 1 ? 's' : ''} · ` : ''}
                {rows.length} employé{rows.length > 1 ? 's' : ''}
              </Box>
            )}
            footer={rows.length > 0 && (
              <TablePagination page={current} pageSize={pageSize} total={rows.length} onPageChange={setPage}
                onPageSizeChange={(s) => { setPageSize(s); setPage(0); }} />
            )}
            empty={(
              <Box sx={{ py: 12, textAlign: 'center' }}>
                <Typography variant="subtitle2">Aucun employé trouvé</Typography>
                <Typography variant="body2" color="text.secondary">Essayez un autre nom ou retirez des filtres.</Typography>
              </Box>
            )}
          />
        </>
      )}

      <Popover
        open={menu?.kind === 'filters'}
        anchorEl={menu?.el}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { mt: 1, p: 4, width: 300, display: 'flex', flexDirection: 'column', gap: 4, borderRadius: '8px', border: 1, borderColor: 'grey.200', boxShadow: shadows.lg } } }}
      >
        <Typography variant="subtitle2">Filtres</Typography>
        <TextField select size="small" label="Statut" slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }} value={statusFilter ?? ''} onChange={(e) => { setStatusFilter((e.target.value || null) as Status | null); setPage(0); }}>
          <MenuItem value="">Tous</MenuItem>
          <MenuItem value="active">Actif</MenuItem>
          <MenuItem value="inactive">Inactif</MenuItem>
        </TextField>
        <TextField select size="small" label="Structure" slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }} value={deptFilter ?? ''} onChange={(e) => { setDeptFilter(e.target.value || null); setPage(0); }}>
          <MenuItem value="">Toutes</MenuItem>
          {DEPARTMENTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
        </TextField>
        <Divider />
        <Button variant="text" disabled={!hasFilters} onClick={() => { setStatusFilter(null); setDeptFilter(null); setPage(0); }} sx={{ alignSelf: 'flex-start' }}>
          Réinitialiser
        </Button>
      </Popover>

      <Menu open={menu?.kind === 'views'} anchorEl={menu?.el} onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { mt: 1, minWidth: 260 } } }}>
        {views.map((v) => (
          <MenuItem key={v.id} selected={v.id === view} onClick={() => { setView(v.id); setPage(0); setMenu(null); }}>
            <Box sx={{ flex: 1 }}>{v.label}</Box>{v.id === view && <Box component={Check} sx={{ color: 'brand.text' }} />}
          </MenuItem>
        ))}
      </Menu>

      <Menu open={menu?.kind === 'columns'} anchorEl={menu?.el} onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }} slotProps={{ paper: { sx: { mt: 1, minWidth: 200 } } }}>
        <MenuItem disabled sx={{ opacity: '1 !important' }}><Checkbox checked disabled sx={{ p: 0 }} />Employé</MenuItem>
        {optionalColumns.map((c) => {
          const on = !hidden.includes(c.id);
          return (
            <MenuItem key={c.id} onClick={() => setHidden((h) => (on ? [...h, c.id] : h.filter((x) => x !== c.id)))} role="menuitemcheckbox" aria-checked={on}>
              <Checkbox checked={on} tabIndex={-1} sx={{ p: 0 }} />{c.label}
            </MenuItem>
          );
        })}
      </Menu>

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        icon={confirm?.kind === 'end' ? <ImageUserX /> : <Trash02 />}
        tone={confirm?.kind === 'end' ? 'warning' : 'error'}
        title={confirm?.kind === 'end' ? `Mettre fin à l’embauche de ${confirm.emp.name} ?` : `Supprimer ${confirm?.emp.name ?? ''} ?`}
        text={confirm?.kind === 'end'
          ? `L’employé passera au statut Inactif à partir du ${TODAY.split('-').reverse().join('/')}. Son historique est conservé.`
          : 'Le dossier de l’employé sera définitivement supprimé. Cette action est irréversible.'}
        confirmLabel={confirm?.kind === 'end' ? 'Confirmer' : 'Supprimer'}
        confirmTone={confirm?.kind === 'delete' ? 'error' : 'primary'}
        onConfirm={onConfirm}
        width={480}
      />
    </>
  );
}
