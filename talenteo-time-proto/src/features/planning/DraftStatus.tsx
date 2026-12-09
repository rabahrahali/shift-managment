import { useState } from 'react';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { RefreshCcw01, ReverseLeft, ReverseRight, Trash01 } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore, usePlanningHistory } from '../../store/useAppStore';
import { status } from '../../theme';

const historyButton = (label: string, emptyLabel: string, enabled: boolean, onClick: () => void, icon: React.ReactNode) => (
  <Tooltip title={enabled ? label : emptyLabel} arrow>
    {/* span: a disabled button still shows its tooltip */}
    <Box component="span" sx={{ display: 'inline-flex' }}>
      <IconButton aria-label={label} disabled={!enabled} onClick={onClick}
        sx={{ width: 40, height: 40, p: '10px', color: 'grey.700', '&:hover': { bgcolor: 'grey.50' }, '&.Mui-disabled': { color: 'grey.300' }, '& svg': { width: 20, height: 20 } }}>
        {icon}
      </IconButton>
    </Box>
  </Tooltip>
);

/** Undo / redo, unpublished-changes status and "Abandonner les modifications" (planning header). */
export default function DraftStatus({ short: shortProp }: { short?: boolean }) {
  const isMobile = useIsMobile();
  const short = isMobile || !!shortProp; // short labels: phone, compact desktop, side panel open
  const drafts = useAppStore((s) => s.schedule.filter((e) => e.status === 'draft').length);
  const canUndo = usePlanningHistory((h) => h.past.length > 0);
  const canRedo = usePlanningHistory((h) => h.future.length > 0);
  const [confirm, setConfirm] = useState(false);
  const { undo, redo, discardDrafts } = useAppStore.getState();

  const discard = () => {
    discardDrafts();
    setConfirm(false);
    toast.success('Modifications abandonnées', 'Le planning est revenu à la dernière version publiée.');
  };

  const label = !drafts
    ? 'Tout est publié'
    : short ? `${drafts} non publiée${drafts > 1 ? 's' : ''}` : `${drafts} modification${drafts > 1 ? 's' : ''} non publiée${drafts > 1 ? 's' : ''}`;

  return (
    // Figma order: status · Abandonner · divider · undo/redo. On mobile undo/redo go to the right edge, no divider.
    <Box sx={{ display: 'flex', alignItems: 'center', gap: isMobile ? 2 : 3, ...(isMobile && { width: '100%' }) }}>
      <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: 999, flexShrink: 0, bgcolor: drafts ? status.warning.solid : status.success.solid }} />
        <Typography variant="body2" noWrap sx={{ color: 'grey.700' }}>{label}</Typography>
      </Box>
      {drafts > 0 && (
        <Button variant="text" startIcon={<RefreshCcw01 />} onClick={() => setConfirm(true)}
          sx={{ color: 'grey.700', whiteSpace: 'nowrap', ...(isMobile && { px: 2, ml: 2 }) }}>
          {short ? 'Abandonner' : 'Abandonner les modifications'}
        </Button>
      )}
      {!isMobile && <Box aria-hidden sx={{ width: '1px', height: 24, bgcolor: 'grey.200', flexShrink: 0 }} />}
      <Box sx={{ display: 'flex', gap: '2px', ...(isMobile && { ml: 'auto', mr: '-10px' }) }}>
        {historyButton('Annuler (Ctrl+Z)', 'Rien à annuler', canUndo, undo, <ReverseLeft />)}
        {historyButton('Rétablir (Ctrl+Maj+Z)', 'Rien à rétablir', canRedo, redo, <ReverseRight />)}
      </Box>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        icon={<Trash01 />}
        tone="warning"
        title={drafts > 1 ? `Abandonner les ${drafts} modifications ?` : 'Abandonner la modification ?'}
        text="Le planning reviendra à la dernière version publiée. Cette action est irréversible."
        cancelLabel="Continuer les modifications"
        confirmLabel="Abandonner"
        width={480}
        onConfirm={discard}
      />
    </Box>
  );
}
