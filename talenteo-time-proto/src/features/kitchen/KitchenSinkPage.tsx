import { useState } from 'react';
import type { ReactNode } from 'react';
import { Box, Button, Typography } from '@mui/material';
import { Send01, Trash01 } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftChip from '../../components/ShiftChip';
import DayStatusChip from '../../components/DayStatusChip';
import StatusBadge from '../../components/StatusBadge';
import HeadcountTile from '../../components/HeadcountTile';
import ResponsiveDialog from '../../components/ResponsiveDialog';
import SidePanel from '../../components/SidePanel';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmployeeAvatar from '../../components/EmployeeAvatar';
import { toast } from '../../components/toast';
import { shiftColors } from '../../theme';
import type { ShiftColor } from '../../data/types';
import TableDemo from './TableDemo';

const colors = Object.keys(shiftColors) as ShiftColor[];

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Box component="section" sx={{ mb: 10 }}>
    <Typography variant="h2" sx={{ mb: 4 }}>{title}</Typography>
    {children}
  </Box>
);
const Row = ({ children }: { children: ReactNode }) => (
  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'center', mb: 4 }}>{children}</Box>
);
const Cell = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box sx={{ width: 120 }}>
    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>{label}</Typography>
    {children}
  </Box>
);

/** Hidden page: every variant of the shared components. */
export default function KitchenSinkPage() {
  const [dialog, setDialog] = useState(false);
  const [panel, setPanel] = useState<false | 'docked' | 'modal'>(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <PageHeader title="Kitchen sink" crumbs={[{ label: 'Prototype' }, { label: 'Kitchen sink' }]} />

      <Section title="ShiftChip · compact">
        <Row>{colors.map((c, i) => <ShiftChip key={c} size="compact" color={c} code={['JS', 'J12', 'AM', 'M', 'R', 'N', 'CMS', 'S'][i]} />)}</Row>
        <Row>
          <ShiftChip size="compact" color="blueLight" code="M" draft />
          <ShiftChip size="compact" color="blueLight" code="M" selected />
          <ShiftChip size="compact" color="indigo" code="N" nextDay />
        </Row>
      </Section>

      <Section title="ShiftChip · default (cellule)">
        <Row>
          {colors.map((c) => <Cell key={c} label={c}><ShiftChip color={c} code="AM" hours="14:00–22:00" /></Cell>)}
        </Row>
        <Row>
          <Cell label="Brouillon"><ShiftChip color="blueLight" code="M" hours="06:00–14:00" draft /></Cell>
          <Cell label="Sélectionné"><ShiftChip color="blueLight" code="M" hours="06:00–14:00" selected /></Cell>
          <Cell label="+1 (nuit)"><ShiftChip color="indigo" code="N" hours="22:00–06:00" nextDay /></Cell>
          <Cell label="Conflit"><ShiftChip color="blueLight" code="M" hours="06:00–14:00" draft conflict selected /></Cell>
          <Cell label="2 horaires">
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <ShiftChip color="blueLight" code="M" hours="06:00–14:00" />
              <ShiftChip color="pink" code="S" hours="18:00–22:00" draft />
            </Box>
          </Cell>
        </Row>
      </Section>

      <Section title="DayStatusChip">
        <Row>
          <Cell label="Repos"><DayStatusChip status="rest" /></Cell>
          <Cell label="Congé"><DayStatusChip status="leave" sub="16 → 17 nov." /></Cell>
          <Cell label="Hors contrat"><DayStatusChip status="outOfContract" /></Cell>
          <Cell label="Non planifié"><DayStatusChip status="unplanned" onClick={() => undefined} /></Cell>
          <Cell label="Repos brouillon"><DayStatusChip status="rest" draft selected /></Cell>
        </Row>
      </Section>

      <Section title="StatusBadge">
        <Row>
          <StatusBadge tone="success">Actif</StatusBadge>
          <StatusBadge tone="gray">Inactif</StatusBadge>
          <StatusBadge tone="gray">Archivé</StatusBadge>
          <StatusBadge tone="gray">Brouillon</StatusBadge>
          <StatusBadge tone="blueLight">Modification</StatusBadge>
          <StatusBadge tone="success">Ajout</StatusBadge>
          <StatusBadge tone="error">Suppression</StatusBadge>
          <StatusBadge tone="warning">Repos insuffisant</StatusBadge>
          <StatusBadge tone="brand">24</StatusBadge>
        </Row>
      </Section>

      <Section title="HeadcountTile · EmployeeAvatar">
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 2, maxWidth: 720, mb: 4 }}>
          <HeadcountTile label="Matin (M)" value={1} />
          <HeadcountTile label="Journée std (JS)" value={2} sub="dont 1 brouillon" />
          <HeadcountTile label="Absents" value={1} variant="success" />
          <HeadcountTile label="Non planifiés" value={1} variant="warning" />
        </Box>
        <Row>{['Karim Benali', 'Sofiane Haddad', 'Amina Bouzid', 'Nadia Cherif'].map((n) => <EmployeeAvatar key={n} name={n} />)}</Row>
      </Section>

      <Section title="DataTable">
        <TableDemo />
      </Section>

      <Section title="Dialogues, panneaux, toasts">
        <Row>
          <Button variant="outlined" onClick={() => setDialog(true)}>ResponsiveDialog</Button>
          <Button variant="outlined" onClick={() => setPanel('docked')}>SidePanel (ancré)</Button>
          <Button variant="outlined" onClick={() => setPanel('modal')}>SidePanel (modal)</Button>
          <Button variant="outlined" onClick={() => setConfirm(true)}>ConfirmDialog</Button>
          <Button variant="outlined" onClick={() => toast.success('Horaire supprimé', '« Soirée » a été supprimé.')}>Toast succès</Button>
          <Button variant="outlined" onClick={() => toast.error('Suppression impossible', 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.')}>Toast erreur</Button>
        </Row>
      </Section>

      <ResponsiveDialog
        open={dialog}
        onClose={() => setDialog(false)}
        icon={<Send01 />}
        title="Publier les modifications"
        description="Vérifiez ce qui va changer. Seuls les éléments cochés seront publiés."
        width={800}
        footer={<><Button variant="outlined" onClick={() => setDialog(false)}>Fermer</Button><Button variant="contained">Publier</Button></>}
      >
        {Array.from({ length: 30 }, (_, i) => <Typography key={i} variant="body2" sx={{ py: 2 }}>Ligne de contenu {i + 1}</Typography>)}
      </ResponsiveDialog>

      <SidePanel
        open={!!panel}
        modal={panel === 'modal'}
        onClose={() => setPanel(false)}
        header={<Typography variant="h2">Mardi 17 novembre 2026</Typography>}
        footer={<Button variant="outlined" onClick={() => setPanel(false)}>Fermer</Button>}
      >
        {Array.from({ length: 30 }, (_, i) => <Typography key={i} variant="body2" sx={{ py: 2 }}>Contenu du panneau {i + 1}</Typography>)}
      </SidePanel>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        icon={<Trash01 />}
        title="Impossible de supprimer « Matin »"
        text="Cet horaire est utilisé dans 1 modèle. Pour ne plus le proposer sans changer les plannings, archivez-le."
        confirmLabel="Archiver"
        onConfirm={() => setConfirm(false)}
      />
    </>
  );
}
