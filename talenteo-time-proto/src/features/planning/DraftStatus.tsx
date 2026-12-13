import { useState } from 'react';
import { Box, ButtonBase, IconButton, Tooltip, Typography } from '@mui/material';
import { RefreshCcw01, ReverseLeft, ReverseRight, XClose } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore, usePlanningHistory } from '../../store/useAppStore';
import { focusRing, status } from '../../theme';

const historyButton = (label: string, emptyLabel: string, enabled: boolean, onClick: () => void, icon: React.ReactNode) => (
  <Tooltip title={enabled ? label : emptyLabel} arrow>
    {/* span: a disabled button still shows its tooltip */}
    <Box component="span" sx={{ display: 'inline-flex' }}>
      <IconButton aria-label={label} disabled={!enabled} onClick={onClick}
        sx={{ width: 40, height: 40, p: '10px', borderRadius: '8px', color: 'grey.700', '&:hover': { bgcolor: 'grey.50' }, '&.Mui-disabled': { color: 'grey.300' }, '& svg': { width: 20, height: 20 } }}>
        {icon}
      </IconButton>
    </Box>
  </Tooltip>
);

/**
 * Draft controls (planning header): tag "n modifications non publiées" whose ✕ abandons
 * the drafts (with confirmation), divider, undo / redo (session history).
 */
export default function DraftStatus({ short: shortProp }: { short?: boolean }) {
  const isMobile = useIsMobile();
  const short = !!shortProp && !isMobile; // short label: compact desktop or side panel open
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

  const tone = drafts ? status.warning : status.success;
  const s = drafts > 1 ? 's' : '';
  const label = !drafts
    ? 'Tout est publié'
    : short ? `${drafts} non publiée${s}` : `${drafts} modification${s} non publiée${s}`;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0, ...(isMobile && { width: '100%' }) }}>
      {/* Badge: warning while drafts exist (✕ abandons them), success once everything is published */}
      <Box role="status" sx={{
        display: 'flex', alignItems: 'center', gap: '2px', minWidth: 0,
        pl: '10px', pr: drafts ? '6px' : '10px', py: '4px',
        bgcolor: tone.bg, border: 1, borderColor: tone.border, borderRadius: '8px',
      }}>
        <Typography variant="body2" noWrap sx={{ color: tone.text, fontWeight: 500 }}>{label}</Typography>
        {drafts > 0 && (
          <Tooltip title="Abandonner les modifications" arrow>
            <ButtonBase aria-label="Abandonner les modifications" onClick={() => setConfirm(true)}
              sx={{ p: '2px', borderRadius: '3px', color: tone.text, flexShrink: 0, '&:hover': { bgcolor: tone.border }, '&.Mui-focusVisible': { boxShadow: focusRing }, '& svg': { width: 12, height: 12 } }}>
              <XClose />
            </ButtonBase>
          </Tooltip>
        )}
      </Box>
      <Box aria-hidden sx={{ width: '1px', height: 24, bgcolor: 'grey.200', flexShrink: 0 }} />
      <Box sx={{ display: 'flex', gap: '2px', ...(isMobile && { ml: 'auto', mr: '-10px' }) }}>
        {historyButton('Annuler (Ctrl+Z)', 'Rien à annuler', canUndo, undo, <ReverseLeft />)}
        {historyButton('Rétablir (Ctrl+Maj+Z)', 'Rien à rétablir', canRedo, redo, <ReverseRight />)}
      </Box>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        icon={<RefreshCcw01 />}
        tone="gray"
        layout="inline"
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
