import { useState } from 'react';
import { Archive, Trash01 } from '@untitled-ui/icons-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { toast } from '../../components/toast';
import { useAppStore } from '../../store/useAppStore';
import { isFailMode, NETWORK_ERROR } from '../../hooks/useFailMode';
import { modelHeadcount, plural } from '../../domain/usage';
import type { PlanningModel } from '../../data/types';

type Kind = 'archive' | 'delete' | 'blocked';

/** Archive and delete flows for planning models (blocked delete when assigned, ?fail=1 errors). */
export function useModelActions() {
  const [pending, setPending] = useState<{ kind: Kind; model: PlanningModel; count: number } | null>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const ask = (kind: Kind, model: PlanningModel, count = 0) => { setPending({ kind, model, count }); setOpen(true); };

  const archive = (m: PlanningModel) => {
    useAppStore.getState().setModelStatus(m.id, 'archived');
    close();
    toast.success('Modèle archivé', `« ${m.name} » n’est plus proposé. Le planning des employés affectés ne change pas.`);
  };

  const requestDelete = (m: PlanningModel) => {
    const count = modelHeadcount(m, useAppStore.getState().assignments);
    ask(count ? 'blocked' : 'delete', m, count);
  };

  const confirmDelete = (m: PlanningModel) => {
    close();
    if (isFailMode()) {
      toast.error('Suppression impossible', `« ${m.name} » n’a pas pu être supprimé. ${NETWORK_ERROR}`);
      return;
    }
    useAppStore.getState().deleteModel(m.id);
    toast.success('Modèle supprimé', `« ${m.name} » a été supprimé.`);
  };

  const p = pending;
  const dialogs = (
    <>
      <ConfirmDialog
        open={open && p?.kind === 'archive'} onClose={close} icon={<Archive />} tone="warning"
        title={`Archiver « ${p?.model.name} » ?`}
        text="Il ne sera plus proposé lors des affectations. Le planning des employés déjà affectés ne change pas."
        confirmLabel="Archiver" onConfirm={() => p && archive(p.model)}
      />
      <ConfirmDialog
        open={open && p?.kind === 'blocked'} onClose={close} icon={<Trash01 />}
        title={`Impossible de supprimer « ${p?.model.name} »`}
        text={`Ce modèle est affecté à ${plural(p?.count ?? 0, 'employé')}. Pour ne plus le proposer sans changer leur planning, archivez-le.`}
        confirmLabel="Archiver" onConfirm={() => p && archive(p.model)}
      />
      <ConfirmDialog
        open={open && p?.kind === 'delete'} onClose={close} icon={<Trash01 />}
        title={`Supprimer « ${p?.model.name} » ?`}
        text="Ce modèle n’est affecté à aucun employé. Sa suppression est définitive."
        confirmLabel="Supprimer" confirmTone="error" onConfirm={() => p && confirmDelete(p.model)}
      />
    </>
  );

  return { requestArchive: (m: PlanningModel) => ask('archive', m), requestDelete, dialogs };
}
