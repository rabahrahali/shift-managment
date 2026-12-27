import { useState } from 'react';
import { Box, ButtonBase, IconButton, Tooltip, Typography } from '@mui/material';
import { RefreshCcw01, ReverseLeft, ReverseRight, XClose } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore, usePlanningHistory } from '../../store/useAppStore';
import { focusRing, warningFg } from '../../theme';

const historyButton = (label: string, emptyLabel: string, enabled: boolean, onClick: () => void, icon: React.ReactNode) => (
  <Tooltip title={enabled ? label : emptyLabel} arrow>
    {/* span: a disabled button still shows its tooltip */}
    <Box component="span" sx={{ display: 'inline-flex' }}>
      <IconButton aria-label={label} disabled={!enabled} onClick={onClick}
        sx={{ width: 40, height: 40, p: '10px', borderRadius: '8px', color: 'grey.700', '&:hover': { bgcolor: 'grey.50' }, '&.Mui-disabled': { color: 'grey.400' }, '& svg': { width: 20, height: 20 } }}>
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

  const s = drafts > 1 ? 's' : '';
  const label = short ? `${drafts} non publiée${s}` : `${drafts} modification${s} non publiée${s}`;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0, ...(isMobile && { width: '100%' }) }}>
      {/* Link-style warning (Figma "Draft controls"): the label and its ✕ abandon the drafts, with confirmation.
          Once everything is published only the history buttons remain. */}
      {drafts > 0 ? (
        <Tooltip title="Abandonner les modifications" arrow>
          <ButtonBase role="status" aria-label={`${label} : abandonner les modifications`} onClick={() => setConfirm(true)}
            sx={{
              display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, borderRadius: '4px', color: warningFg,
              fontSize: 14, lineHeight: '20px', fontWeight: 600, '&:hover .label': { textDecorationThickness: 2 },
              '&.Mui-focusVisible': { boxShadow: focusRing }, '& svg': { width: 20, height: 20, flexShrink: 0 },
            }}>
            <Box component="span" className="label" sx={{ textDecoration: 'underline', textUnderlineOffset: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</Box>
            <XClose />
          </ButtonBase>
        </Tooltip>
      ) : (
        <Typography role="status" variant="body2" noWrap sx={{ color: 'grey.600', fontWeight: 600 }}>Tout est publié</Typography>
      )}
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
