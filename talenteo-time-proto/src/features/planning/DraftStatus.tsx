import { useState } from 'react';
import { Box, ButtonBase, IconButton, Tooltip } from '@mui/material';
import { RefreshCcw01, ReverseLeft, ReverseRight, XClose } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore, usePlanningHistory } from '../../store/useAppStore';
import { focusRing, status } from '../../theme';

const historyButton = (label: string, emptyLabel: string, enabled: boolean, onClick: () => void, icon: React.ReactNode, size = 40) => (
  <Tooltip title={enabled ? label : emptyLabel} arrow>
    {/* span: a disabled button still shows its tooltip */}
    <Box component="span" sx={{ display: 'inline-flex' }}>
      <IconButton aria-label={label} disabled={!enabled} onClick={onClick}
        sx={{ width: size, height: size, p: `${(size - 20) / 2}px`, borderRadius: '8px', color: 'grey.700', '&:hover': { bgcolor: 'grey.50' }, '&.Mui-disabled': { color: 'grey.400' }, '& svg': { width: 20, height: 20 } }}>
        {icon}
      </IconButton>
    </Box>
  </Tooltip>
);

/**
 * Draft controls (planning header): pill "n modifications non publiées" whose ✕ abandons
 * the drafts (with confirmation), then undo / redo (session history). Nothing once all is published.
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
  const label = `${drafts} modification${s} non publiée${s}`;

  const confirmDialog = (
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
  );

  // Figma "Draft controls" (10289:238176): a warning pill whose ✕ abandons the drafts (with confirmation), then undo / redo.
  // Desktop: 40 px, full label; phone or narrowed header (side panel open): 36 px on the phone, the count only.
  const size = isMobile ? 36 : 40;
  const countOnly = isMobile || short;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
      {drafts > 0 && (
        <Tooltip title="Abandonner les modifications" arrow>
          <ButtonBase role="status" aria-label={`${drafts} modification${s} non publiée${s} : abandonner les modifications`} onClick={() => setConfirm(true)}
            sx={{
              height: size, px: isMobile ? 3 : 3.5, gap: 1, minWidth: 0, flexShrink: 0, borderRadius: '8px',
              border: `1px solid ${status.warning.border}`, bgcolor: status.warning.bg, color: status.warning.text,
              fontSize: 14, lineHeight: '20px', fontWeight: 600, whiteSpace: 'nowrap',
              '&:hover': { borderColor: status.warning.solid }, '&.Mui-focusVisible': { boxShadow: focusRing }, '& svg': { width: 20, height: 20, flexShrink: 0 },
            }}>
            <Box component="span" sx={{ px: '2px' }}>{countOnly ? drafts : label}</Box>
            <XClose />
          </ButtonBase>
        </Tooltip>
      )}
      {/* Everything published: nothing is shown, unless there is history to undo / redo. */}
      {(drafts > 0 || canUndo || canRedo) && (
        <Box sx={{ display: 'flex', gap: isMobile ? 0 : '2px' }}>
          {historyButton('Annuler (Ctrl+Z)', 'Rien à annuler', canUndo, undo, <ReverseLeft />, size)}
          {historyButton('Rétablir (Ctrl+Maj+Z)', 'Rien à rétablir', canRedo, redo, <ReverseRight />, size)}
        </Box>
      )}
      {confirmDialog}
    </Box>
  );
}
