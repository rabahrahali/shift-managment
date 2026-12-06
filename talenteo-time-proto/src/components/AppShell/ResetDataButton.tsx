import { useState } from 'react';
import { ButtonBase, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material';
import { RefreshCw01 } from '@untitled-ui/icons-react';
import { useAppStore } from '../../store/useAppStore';
import ConfirmDialog from '../ConfirmDialog';
import { toast } from '../toast';

interface Props { collapsed?: boolean; sx?: SxProps<Theme> }

/** "Réinitialiser les données": restores the seed data after confirmation. */
export default function ResetDataButton({ collapsed, sx }: Props) {
  const [open, setOpen] = useState(false);
  const reset = useAppStore((s) => s.reset);

  const button = (
    <ButtonBase sx={sx} onClick={() => setOpen(true)}>
      <RefreshCw01 />{!collapsed && 'Réinitialiser les données'}
    </ButtonBase>
  );

  return (
    <>
      {collapsed ? <Tooltip title="Réinitialiser les données" placement="right">{button}</Tooltip> : button}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        icon={<RefreshCw01 />}
        tone="warning"
        title="Réinitialiser les données ?"
        text="Toutes vos modifications du prototype seront perdues et les données de départ seront restaurées."
        confirmLabel="Réinitialiser"
        onConfirm={() => {
          reset();
          setOpen(false);
          toast.success('Données réinitialisées', 'Les données de départ ont été restaurées.');
        }}
      />
    </>
  );
}
