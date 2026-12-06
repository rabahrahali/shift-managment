import { useState } from 'react';
import { Archive, Trash01 } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useAppStore } from '../../store/useAppStore';
import { isFailMode, NETWORK_ERROR } from '../../hooks/useFailMode';
import { shiftDeleteBlocker } from '../../domain/usage';
import type { Shift } from '../../data/types';

type Pending = { kind: 'archive' | 'delete'; shift: Shift } | { kind: 'blocked'; shift: Shift; reason: string } | null;

/** Archive and delete flows for shifts (confirmation, blocked delete, ?fail=1 errors). */
export function useShiftActions(onDeleted?: (id: string) => void) {
  // `pending` is kept while the dialog animates out, so its text does not flash.
  const [pending, setPendingState] = useState<Pending>(null);
  const [open, setOpen] = useState(false);
  const setPending = (p: Pending) => { setPendingState(p); setOpen(true); };
  const { archiveShift, deleteShift } = useAppStore.getState();
  const close = () => setOpen(false);

  const archive = (shift: Shift) => {
    archiveShift(shift.id);
    close();
    toast.success('Horaire archivé', `« ${shift.name} » n’est plus proposé. Les plannings existants ne changent pas.`);
  };

  const requestArchive = (shift: Shift) => setPending({ kind: 'archive', shift });
  const requestDelete = (shift: Shift) => {
    const { models, schedule } = useAppStore.getState();
    const reason = shiftDeleteBlocker(shift.id, models, schedule);
    setPending(reason ? { kind: 'blocked', shift, reason } : { kind: 'delete', shift });
  };

  const confirmDelete = (shift: Shift) => {
    close();
    if (isFailMode()) {
      toast.error('Suppression impossible', `« ${shift.name} » n’a pas pu être supprimé. ${NETWORK_ERROR}`);
      return;
    }
    deleteShift(shift.id);
    onDeleted?.(shift.id);
    toast.success('Horaire supprimé', `« ${shift.name} » a été supprimé.`);
  };

  const dialogs = (
    <>
      <ConfirmDialog
        open={open && pending?.kind === 'archive'}
        onClose={close}
        icon={<Archive />}
        tone="warning"
        title={`Archiver « ${pending?.shift.name} » ?`}
        text="Il ne sera plus proposé dans les modèles ni dans le planning. Les plannings existants ne changent pas. Vous pourrez le restaurer depuis l’onglet Archivés."
        confirmLabel="Archiver"
        onConfirm={() => pending && archive(pending.shift)}
      />
      <ConfirmDialog
        open={open && pending?.kind === 'blocked'}
        onClose={close}
        icon={<Trash01 />}
        title={`Impossible de supprimer « ${pending?.shift.name} »`}
        text={pending?.kind === 'blocked' ? pending.reason : ''}
        confirmLabel="Archiver"
        onConfirm={() => pending && archive(pending.shift)}
      />
      <ConfirmDialog
        open={open && pending?.kind === 'delete'}
        onClose={close}
        icon={<Trash01 />}
        title={`Supprimer « ${pending?.shift.name} » ?`}
        text="Cet horaire n’est utilisé nulle part. Sa suppression est définitive."
        confirmLabel="Supprimer"
        confirmTone="error"
        onConfirm={() => pending && confirmDelete(pending.shift)}
      />
    </>
  );

  return { requestArchive, requestDelete, dialogs };
}
