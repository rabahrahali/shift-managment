import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, IconButton, TextField, Typography } from '@mui/material';
import { Minus, Plus } from '@untitled-ui/icons-react';
import PageHeader from '../../components/AppShell/PageHeader';
import ShiftPalette from '../../components/ShiftPalette';
import { toast } from '../../components/toast';
import { useIsCompactDesktop, useIsMobile, useIsPhone } from '../../hooks/useIsMobile';
import { useAppStore } from '../../store/useAppStore';
import { emptyDaysMessage, modelStats } from '../../domain/modelStats';
import { modelHeadcount, plural } from '../../domain/usage';
import type { CycleDay } from '../../data/types';
import CycleBuilder from './CycleBuilder';
import ModelSummary from './ModelSummary';

const resize = (days: CycleDay[], n: number): CycleDay[] => Array.from({ length: n }, (_, i) => days[i] ?? null);

// The cycle grows a week at a time, up to 100 days (the last week then has 2 days).
const MIN_DAYS = 7;
const MAX_DAYS = 100;
const nextWeek = (n: number) => Math.min(MAX_DAYS, Math.floor(n / 7) * 7 + 7);
const prevWeek = (n: number) => Math.max(MIN_DAYS, Math.ceil(n / 7) * 7 - 7);

/** Nouveau modèle / Modifier: name, cycle length, palette, cycle builder, summary. */
export default function ModelEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isPhone = useIsPhone();
  const compact = useIsCompactDesktop();
  const stacked = isMobile || compact; // summary under the cycle
  const { shifts, models, assignments } = useAppStore();
  const existing = models.find((m) => m.id === id);
  const source = models.find((m) => m.id === params.get('from')); // "Dupliquer"

  const [name, setName] = useState(existing?.name ?? (source ? `${source.name} (copie)` : ''));
  const [days, setDays] = useState<CycleDay[]>(existing?.days ?? source?.days ?? resize([], 7));
  const [paint, setPaint] = useState<string | null>(null);
  const [nameError, setNameError] = useState('');
  const [invalid, setInvalid] = useState<number[]>([]);
  const palette = shifts.filter((s) => s.active && !s.archived);

  if (id && !existing) {
    return <Alert severity="warning">Ce modèle n’existe plus. <Button onClick={() => navigate('/modeles')}>Retour aux modèles</Button></Alert>;
  }

  const setCycle = (n: number) => setDays((d) => resize(d, n));
  const clickDay = (i: number) => {
    if (!paint) { toast.error('Choisissez d’abord un horaire', 'Sélectionnez un horaire dans « Horaires actifs », puis cliquez sur les jours.'); return; }
    setDays((d) => d.map((v, j) => (j === i ? (v === paint ? null : paint) : v)));
    setInvalid((x) => x.filter((n) => n !== i + 1));
  };
  const copyWeek1 = (w: number) => setDays((d) => d.map((v, j) => (j >= w * 7 && j < w * 7 + 7 ? d[j - w * 7] : v)));

  const save = () => {
    const trimmed = name.trim();
    const dup = models.some((m) => m.id !== existing?.id && m.name.trim().toLowerCase() === trimmed.toLowerCase());
    setNameError(!trimmed ? 'Le nom du modèle est obligatoire.' : dup ? 'Un modèle porte déjà ce nom.' : '');
    const empty = modelStats(days, shifts).emptyDays;
    setInvalid(empty);
    if (empty.length) {
      toast.error('Enregistrement impossible', `${emptyDaysMessage(empty)} Choisissez un horaire pour chaque jour du cycle, puis enregistrez.`);
      return;
    }
    if (!trimmed || dup) return;
    const saved = useAppStore.getState().saveModel({ id: existing?.id, name: trimmed, cycleDays: days.length, days });
    if (existing) {
      const n = modelHeadcount(existing, assignments);
      toast.success('Modèle modifié', n
        ? `Les plannings des ${plural(n, 'employé')} affectés ne changent pas. Réaffectez le modèle pour appliquer les changements.`
        : `« ${saved.name} » est enregistré.`);
    } else if (source && modelHeadcount(source, assignments)) {
      toast.success('Nouveau modèle créé', `« ${source.name} » reste utilisé par ${plural(modelHeadcount(source, assignments), 'employé')}. Pour les passer sur le nouveau modèle, faites une affectation en masse.`);
    } else {
      toast.success('Nouveau modèle créé', `« ${saved.name} » est prêt. Affectez-le depuis le planning.`);
    }
    navigate('/modeles');
  };

  const title = existing ? 'Modifier le modèle' : 'Nouveau modèle';
  return (
    <>
      <PageHeader
        title={title}
        crumbs={[{ label: 'Accueil' }, { label: 'Modèles de planning', to: '/modeles' }, { label: title }]}
        actions={<><Button variant="outlined" onClick={() => navigate('/modeles')}>Annuler</Button><Button variant="contained" onClick={save}>Enregistrer</Button></>}
      />
      <Box sx={{ display: 'grid', gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 340px', gap: 6, alignItems: 'start' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          <Box sx={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 4 }}>
            <TextField label="Nom du modèle" required value={name} onChange={(e) => { setName(e.target.value); setNameError(''); }} error={!!nameError} helperText={nameError} placeholder="Ex. Rotation 2 équipes" sx={{ flex: 1 }} />
            <Box>
              <Typography component="label" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: 500, color: 'grey.700', display: 'block', mb: 1.5 }}>Durée du cycle (jours) *</Typography>
              <Box sx={{ display: 'flex', border: 1, borderColor: 'grey.300', borderRadius: '8px', overflow: 'hidden', height: 44, width: isMobile ? '100%' : 'auto' }}>
                <IconButton aria-label="Retirer une semaine" disabled={days.length <= MIN_DAYS} onClick={() => setCycle(prevWeek(days.length))} sx={{ borderRadius: 0, width: 44, color: 'grey.700' }}><Minus /></IconButton>
                <Box sx={{ flex: 1, minWidth: 56, display: 'grid', placeItems: 'center', borderLeft: 1, borderRight: 1, borderColor: 'grey.300', fontSize: 16 }} aria-live="polite">{days.length}</Box>
                <IconButton aria-label="Ajouter une semaine" disabled={days.length >= MAX_DAYS} onClick={() => setCycle(nextWeek(days.length))} sx={{ borderRadius: 0, width: 44, color: 'grey.700' }}><Plus /></IconButton>
              </Box>
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Horaires actifs</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Choisissez un horaire, puis cliquez sur les jours pour les remplir. Cliquez à nouveau sur un jour pour le vider.</Typography>
            <ShiftPalette shifts={palette} value={paint} onChange={setPaint} visible={isMobile ? 2 : 4} compact={isMobile} />
          </Box>

          <Box>
            {!isPhone && <Typography variant="h3" sx={{ mb: 3 }}>Cycle de {days.length} jours</Typography>}
            <CycleBuilder days={days} shifts={shifts} invalid={invalid} painting={!!paint} onDayClick={clickDay} onCopyWeek1={copyWeek1} />
          </Box>
        </Box>
        <ModelSummary days={days} shifts={shifts} />
      </Box>
    </>
  );
}
