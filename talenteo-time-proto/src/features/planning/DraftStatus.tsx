import { useState } from 'react';
import { Box, ButtonBase, IconButton, Tooltip } from '@mui/material';
import { RefreshCcw01, ReverseLeft, ReverseRight, XClose } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useAppStore, usePlanningHistory } from '../../store/useAppStore';
import { focusRing, status, warningFg } from '../../theme';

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
 * Draft controls (planning header): tag "n modifications non publiées" whose ✕ abandons
 * the drafts (with confirmation), divider, undo / redo (session history). Nothing once all is published.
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

  // Mobile (Figma "Draft controls" sm): a warning pill "6 ✕" that abandons the drafts, then undo / redo, no divider.
  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {drafts > 0 && (
          <ButtonBase role="status" aria-label={`${drafts} modification${s} non publiée${s} : abandonner les modifications`} onClick={() => setConfirm(true)}
            sx={{
              height: 36, px: 3, gap: 1, borderRadius: '8px', border: `1px solid ${status.warning.border}`, bgcolor: status.warning.bg, color: status.warning.text,
              fontSize: 14, lineHeight: '20px', fontWeight: 600, '&.Mui-focusVisible': { boxShadow: focusRing }, '& svg': { width: 20, height: 20 },
            }}>
            <Box component="span" sx={{ px: '2px' }}>{drafts}</Box>
            <XClose />
          </ButtonBase>
        )}
        {(drafts > 0 || canUndo || canRedo) && (
          <>
            {historyButton('Annuler (Ctrl+Z)', 'Rien à annuler', canUndo, undo, <ReverseLeft />, 36)}
            {historyButton('Rétablir (Ctrl+Maj+Z)', 'Rien à rétablir', canRedo, redo, <ReverseRight />, 36)}
          </>
        )}
        {confirmDialog}
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, minWidth: 0 }}>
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
      ) : null}
      {/* Everything published (Figma "Tout est publié"): nothing is shown, unless there is history to undo / redo. */}
      {drafts > 0 && <Box aria-hidden sx={{ width: '1px', height: 24, bgcolor: 'grey.200', flexShrink: 0 }} />}
      {(drafts > 0 || canUndo || canRedo) && (
        <Box sx={{ display: 'flex', gap: '2px' }}>
          {historyButton('Annuler (Ctrl+Z)', 'Rien à annuler', canUndo, undo, <ReverseLeft />)}
          {historyButton('Rétablir (Ctrl+Maj+Z)', 'Rien à rétablir', canRedo, redo, <ReverseRight />)}
        </Box>
      )}
      {confirmDialog}
    </Box>
  );
}
