import { Fragment, useState } from 'react';
import type { ComponentType, SVGProps } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Box, Divider, IconButton, Menu, MenuItem, Tab, Tabs, TextField, Typography } from '@mui/material';
import {
  Award01, Briefcase01, Building07, ChevronDown, ChevronUp, CoinsStacked01, DotsVertical, File06, FileCheck02, Key01,
  MarkerPin06, MessageAlertSquare, Send01, User01, Users01,
} from '@untitled-ui/icons-react';
import PageHeader from '../../../components/AppShell/PageHeader';
import EmployeeAvatar from '../../../components/EmployeeAvatar';
import StatusBadge from '../../../components/StatusBadge';
import { toast } from '../../../components/toast';
import { useIsMobile } from '../../../hooks/useIsMobile';
import { useAppStore } from '../../../store/useAppStore';
import { seedDirectory } from '../directory';
import ProfilePlanning from './ProfilePlanning';
import { AccessTab, CareerTab, DisciplineTab, DocumentsTab, GeneralTab, PosteTab, SalaryTab } from './ProfileTabs';
import type { TabProps } from './ProfileTabs';
import { profileData } from './profileData';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
type TabId = 'general' | 'poste' | 'salaire' | 'documents' | 'carriere' | 'disciplinaire' | 'roles' | 'planning';

const TABS: { id: TabId; label: string; icon: Icon }[] = [
  { id: 'general', label: 'Général', icon: User01 },
  { id: 'poste', label: 'Poste', icon: Building07 },
  { id: 'planning', label: 'Planning', icon: FileCheck02 },
  { id: 'salaire', label: 'Salaire et avantages', icon: CoinsStacked01 },
  { id: 'documents', label: 'Documents', icon: File06 },
  { id: 'carriere', label: 'Carrière', icon: Award01 },
  { id: 'disciplinaire', label: 'Dossier disciplinaire', icon: MessageAlertSquare },
  { id: 'roles', label: 'Rôles et accès', icon: Key01 },
];

/** Same order as the list's default sort (name), for the ↑ ↓ buttons. */
const ORDER = [...seedDirectory].sort((a, b) => a.name.localeCompare(b.name, 'fr'));

/**
 * Employee profile ("Employés › <nom>"). Only the Planning tab is built in the prototype;
 * it opens by default (Figma Core 2.0 · Fiche employé · Planning · Version simplifiée).
 */
export default function EmployeeProfilePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [params, setParams] = useSearchParams();
  const employees = useAppStore((s) => s.employees);
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  const person = seedDirectory.find((e) => e.id === id);
  if (!person) return <Navigate to="/employes" replace />;
  const planned = employees.find((e) => e.id === id); // in the Gestion du temps scope
  const tab = (TABS.some((t) => t.id === params.get('onglet')) ? params.get('onglet') : 'planning') as TabId;
  const setTab = (t: TabId) => setParams(t === 'planning' ? {} : { onglet: t }, { replace: true });

  const tabProps: TabProps = { person, planned, data: profileData(person, planned) };

  const at = ORDER.findIndex((e) => e.id === id);
  const go = (step: number) => {
    const next = ORDER[at + step];
    if (next) navigate(`/employes/${next.id}${tab === 'planning' ? '' : `?onglet=${tab}`}`);
  };

  const factList: [Icon, string][] = [
    [Briefcase01, person.role],
    [Users01, planned ? `${person.department} · ${planned.team}` : person.department],
    ...(planned ? [[MarkerPin06, planned.site] as [Icon, string]] : []),
  ];
  const statusBadge = <StatusBadge tone={person.status === 'active' ? 'success' : 'gray'} sx={{ alignSelf: 'flex-start' }}>{person.status === 'active' ? 'Actif' : 'Inactif'}</StatusBadge>;
  const facts = (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: isMobile ? 4 : 2, rowGap: 2 }}>
      {!isMobile && statusBadge}
      {factList.map(([Icon, label], i) => (
        <Fragment key={label}>
          {!isMobile && i > 0 && <Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />}
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5, fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'grey.600' }}>
            <Icon width={20} height={20} style={{ color: 'var(--tal-gray-400)', flexShrink: 0 }} />{label}
          </Box>
        </Fragment>
      ))}
    </Box>
  );

  return (
    <Box>
      <PageHeader
        hideTitle
        title={person.name}
        crumbs={[{ label: 'Accueil' }, { label: 'Employés', to: '/employes' }, { label: person.name }]}
        actions={(
          <>
            <IconButton aria-label="Employé précédent" disabled={at <= 0} onClick={() => go(-1)} sx={squareButton}><ChevronUp /></IconButton>
            <IconButton aria-label="Employé suivant" disabled={at >= ORDER.length - 1} onClick={() => go(1)} sx={squareButton}><ChevronDown /></IconButton>
          </>
        )}
      />

      <Box component="header" sx={{
        position: 'relative', display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? 4 : 6, p: isMobile ? 4 : 6,
        border: 1, borderColor: 'grey.200', borderRadius: '16px', bgcolor: 'background.paper', boxShadow: '0px 5px 15px rgba(81, 0, 209, 0.03)',
        flexWrap: isMobile ? 'wrap' : 'nowrap',
      }}>
        <EmployeeAvatar name={person.name} src={person.avatarUrl} size={isMobile ? 64 : 96} />
        <Box sx={{ flex: 1, minWidth: 0, pr: 6, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Typography component="h1" sx={{ fontSize: isMobile ? 20 : 30, lineHeight: isMobile ? '30px' : '38px', fontWeight: 600, color: 'grey.900' }}>
            {person.name}
          </Typography>
          {isMobile ? statusBadge : facts}
        </Box>
        {isMobile && <Box sx={{ width: '100%' }}>{facts}</Box>}
        <IconButton aria-label="Plus d’actions" aria-haspopup="menu" onClick={(e) => setMenu(e.currentTarget)}
          sx={{ position: 'absolute', top: isMobile ? 12 : 20, right: isMobile ? 8 : 20, color: 'grey.400' }}>
          <DotsVertical />
        </IconButton>
        <Menu open={!!menu} anchorEl={menu} onClose={() => setMenu(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
          <MenuItem onClick={() => { setMenu(null); toast.success('Invitation envoyée', `${person.name} va recevoir un e-mail pour activer son compte.`); }}>
            <Send01 width={16} height={16} style={{ marginRight: 8 }} />Inviter
          </MenuItem>
        </Menu>
      </Box>

      {isMobile ? (
        <TextField select fullWidth value={tab} onChange={(e) => setTab(e.target.value as TabId)} sx={{ mt: 4, mb: 6 }} slotProps={{ htmlInput: { 'aria-label': 'Section du profil' } }}>
          {TABS.map((t) => <MenuItem key={t.id} value={t.id}>{t.label}</MenuItem>)}
        </TextField>
      ) : (
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons={false}
          sx={{ borderBottom: 1, borderColor: 'grey.200', mt: 6, mb: 8, minHeight: 32 }}>
          {TABS.map((t) => (
            <Tab key={t.id} value={t.id} label={t.label} icon={<t.icon />} iconPosition="start"
              sx={{ minHeight: 32, px: 1, pt: 0, pb: 3, mr: 3, gap: 2, '& svg': { width: 16, height: 16, m: '0 !important' } }} />
          ))}
        </Tabs>
      )}

      {tab === 'planning' ? (
        planned ? <ProfilePlanning key={planned.id} employee={planned} /> : (
          <Box sx={{ py: 16, px: 4, textAlign: 'center', border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper' }}>
            <Typography variant="subtitle2">{person.status === 'active' ? 'Pas de planning' : 'Inactif : pas de planning en cours'}</Typography>
            <Typography variant="body2" color="text.secondary">
              {person.status === 'active'
                ? `${person.name} ne fait pas partie des équipes planifiées.`
                : `${person.name} a quitté l’entreprise : son planning et ses pointages ne sont plus suivis.`}
            </Typography>
          </Box>
        )
      ) : <OtherTab tab={tab} {...tabProps} onOpenPlanning={() => setTab('planning')} />}
    </Box>
  );
}

const squareButton = {
  width: 40, height: 40, border: 1, borderColor: 'grey.300', borderRadius: '8px', color: 'grey.700', bgcolor: 'background.paper',
  boxShadow: '0px 1px 2px rgba(10, 13, 18, 0.05)', '&.Mui-disabled': { color: 'grey.300' },
} as const;

function OtherTab({ tab, onOpenPlanning, ...props }: TabProps & { tab: Exclude<TabId, 'planning'>; onOpenPlanning: () => void }) {
  switch (tab) {
    case 'general': return <GeneralTab {...props} />;
    case 'poste': return <PosteTab {...props} onOpenPlanning={onOpenPlanning} />;
    case 'salaire': return <SalaryTab {...props} />;
    case 'documents': return <DocumentsTab {...props} />;
    case 'carriere': return <CareerTab {...props} />;
    case 'disciplinaire': return <DisciplineTab {...props} />;
    case 'roles': return <AccessTab key={props.person.id} {...props} />;
  }
}
