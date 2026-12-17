import { useState } from 'react';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, IconButton, Link, Switch, Typography } from '@mui/material';
import {
  AlertTriangle, ArrowNarrowRight, Award01, BookOpen01, Briefcase01, CheckCircle, Download01, Edit05, Eye, EyeOff, File04,
  Lock01, Plus, Send01, SwitchHorizontal01, TrendUp01, UploadCloud02, UserX01,
} from '@untitled-ui/icons-react';
import dayjs from 'dayjs';
import EmployeeAvatar from '../../../components/EmployeeAvatar';
import StatusBadge from '../../../components/StatusBadge';
import type { BadgeTone } from '../../../components/StatusBadge';
import { toast } from '../../../components/toast';
import { useIsMobile } from '../../../hooks/useIsMobile';
import { useAppStore } from '../../../store/useAppStore';
import type { Employee } from '../../../data/types';
import { TODAY, fmtDate } from '../../../domain/time';
import { brand, gray, shadows, status, white } from '../../../theme';
import type { DirectoryEmployee } from '../directory';
import { ROLES, fmtMoney, seniority } from './profileData';
import type { ProfileData } from './profileData';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;
export interface TabProps { person: DirectoryEmployee; planned?: Employee; data: ProfileData }

const long = (d: string) => fmtDate(d, 'D MMMM YYYY');
const notInProto = (what: string) => toast.success(what, 'Ce formulaire n’est pas inclus dans le prototype.');

// ---- Building blocks ----

function Card({ title, sub, action, children, flush }: { title: string; sub?: string; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  const isMobile = useIsMobile();
  return (
    <Box component="section" aria-label={title} sx={{ border: 1, borderColor: 'grey.200', borderRadius: '12px', bgcolor: 'background.paper', overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: sub ? 'flex-start' : 'center', gap: 3, px: isMobile ? 4 : 6, py: 5, borderBottom: 1, borderColor: 'grey.200', flexWrap: 'wrap' }}>
        <Box sx={{ flex: 1, minWidth: 180 }}>
          <Typography component="h2" sx={{ fontSize: 16, lineHeight: '24px', fontWeight: 600, color: 'grey.900' }}>{title}</Typography>
          {sub && <Typography variant="body2" color="text.secondary">{sub}</Typography>}
        </Box>
        {action}
      </Box>
      <Box sx={flush ? undefined : { px: isMobile ? 4 : 6, py: 5 }}>{children}</Box>
    </Box>
  );
}

/** Label / value pairs, two columns on wide screens. */
function Fields({ items }: { items: [string, ReactNode][] }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', columnGap: 8, rowGap: 5 }}>
      {items.map(([label, value]) => (
        <Box key={label} sx={{ minWidth: 0 }}>
          <Box component="dt" sx={{ fontSize: 14, lineHeight: '20px', color: 'grey.600', mb: 0.5 }}>{label}</Box>
          <Box component="dd" sx={{ m: 0, fontSize: 14, lineHeight: '20px', fontWeight: 500, color: 'grey.900', overflowWrap: 'anywhere' }}>{value ?? '—'}</Box>
        </Box>
      ))}
    </Box>
  );
}

const EditButton = ({ what }: { what: string }) => (
  <Button variant="outlined" startIcon={<Edit05 />} onClick={() => notInProto(`Modifier · ${what}`)}>Modifier</Button>
);

const Stack = ({ children }: { children: ReactNode }) => <Box sx={{ display: 'flex', flexDirection: 'column', gap: 6 }}>{children}</Box>;

function PersonLink({ p }: { p: DirectoryEmployee }) {
  return (
    <Link component={RouterLink} to={`/employes/${p.id}?onglet=poste`} underline="hover"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: 'grey.900', fontWeight: 500, fontSize: 14 }}>
      <EmployeeAvatar name={p.name} src={p.avatarUrl} size={24} />{p.name}
    </Link>
  );
}

// ---- Général ----

export function GeneralTab({ person, data }: TabProps) {
  const age = dayjs(TODAY).diff(data.birthDate, 'year');
  return (
    <Stack>
      <Card title="Informations personnelles" sub="État civil tel qu’il figure sur les documents officiels." action={<EditButton what="informations personnelles" />}>
        <Fields items={[
          ['Prénom', data.firstName],
          ['Nom', data.lastName],
          ['Date de naissance', `${long(data.birthDate)} (${age} ans)`],
          ['Lieu de naissance', data.birthPlace],
          ['Nationalité', data.nationality],
          ['Situation familiale', data.family],
          ['N° d’identification nationale (NIN)', data.nin],
          ['Matricule', person.matricule],
        ]} />
      </Card>
      <Card title="Coordonnées" action={<EditButton what="coordonnées" />}>
        <Fields items={[
          ['E-mail professionnel', <Link key="v" href={`mailto:${data.email}`} underline="hover" sx={{ color: 'brand.text' }}>{data.email}</Link>],
          ['E-mail personnel', data.personalEmail],
          ['Téléphone', data.phone],
          ['Adresse', data.address],
        ]} />
      </Card>
      <Card title="Contact d’urgence" sub="Prévenu en cas d’accident ou de malaise sur le lieu de travail." action={<EditButton what="contact d’urgence" />}>
        <Fields items={[['Nom', data.emergency.name], ['Lien', data.emergency.relation], ['Téléphone', data.emergency.phone]]} />
      </Card>
    </Stack>
  );
}

// ---- Poste ----

export function PosteTab({ person, planned, data, onOpenPlanning }: TabProps & { onOpenPlanning: () => void }) {
  const { assignments, models } = useAppStore();
  const current = planned && assignments.find((a) => a.employeeId === planned.id && !a.draft && a.startDate <= TODAY && (!a.endDate || a.endDate >= TODAY));
  const model = current && models.find((m) => m.id === current.modelId);
  const c = data.contract;
  const trialDone = c.trialEnd < TODAY;
  return (
    <Stack>
      <Card title="Poste actuel" action={<EditButton what="poste" />}>
        <Fields items={[
          ['Poste', person.role],
          ['Structure', person.department],
          ['Équipe', planned?.team ?? '—'],
          ['Site', planned?.site ?? 'Siège Alger'],
          ['Responsable', data.manager ? <PersonLink p={data.manager} /> : 'Aucun (direction)'],
          ['Collaborateurs directs', data.reports.length ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ display: 'flex', '& > *:not(:first-of-type)': { ml: -1.5 } }}>
                {data.reports.slice(0, 5).map((r) => (
                  <Box key={r.id} component={RouterLink} to={`/employes/${r.id}?onglet=poste`} title={r.name} sx={{ borderRadius: 999, outline: `2px solid ${white}` }}>
                    <EmployeeAvatar name={r.name} src={r.avatarUrl} size={24} />
                  </Box>
                ))}
              </Box>
              {data.reports.length} personne{data.reports.length > 1 ? 's' : ''}
            </Box>
          ) : 'Aucun'],
          ['Date d’embauche', long(person.hireDate)],
          ['Ancienneté', seniority(person.hireDate)],
        ]} />
      </Card>
      <Card title="Contrat" action={<Button variant="outlined" startIcon={<File04 />} onClick={() => notInProto('Contrat de travail')}>Voir le contrat</Button>}>
        <Fields items={[
          ['Type de contrat', <StatusBadge key="v" tone={c.type === 'CDI' ? 'success' : 'warning'}>{c.type === 'CDI' ? 'CDI · durée indéterminée' : 'CDD · durée déterminée'}</StatusBadge>],
          ['Début', long(c.start)],
          ['Fin', c.end ? long(c.end) : 'Non prévue'],
          ['Période d’essai', trialDone ? `Terminée le ${long(c.trialEnd)}` : `Jusqu’au ${long(c.trialEnd)}`],
          ['Catégorie', c.category],
          ['Durée hebdomadaire', `${String(c.weeklyHours).replace('.', ',')} h`],
        ]} />
        {c.end && (
          <Box sx={{ mt: 5, display: 'flex', gap: 3, alignItems: 'flex-start', p: 4, borderRadius: '12px', border: `1px solid ${status.warning.border}`, bgcolor: status.warning.bg, color: status.warning.text }}>
            <AlertTriangle width={20} height={20} style={{ flexShrink: 0 }} />
            <Box sx={{ fontSize: 14, lineHeight: '20px' }}>
              <b>Le contrat se termine le {long(c.end)}.</b> Le planning est bloqué après cette date. Renouvelez-le ou préparez la fin de contrat.
            </Box>
          </Box>
        )}
      </Card>
      <Card title="Temps de travail" action={planned && <Button variant="outlined" endIcon={<ArrowNarrowRight />} onClick={onOpenPlanning}>Voir le planning</Button>}>
        <Fields items={[
          ['Modèle de planning', model ? model.name : planned ? 'Aucun (planning jour par jour)' : 'Hors module Gestion du temps'],
          ['Depuis le', current ? long(current.startDate) : '—'],
          ['Cycle', model ? `${model.cycleDays} jours` : '—'],
          ['Pointage', planned ? `Badgeuse · ${planned.site}` : 'Non concerné'],
        ]} />
      </Card>
    </Stack>
  );
}

// ---- Salaire et avantages ----

export function SalaryTab({ data }: TabProps) {
  const isMobile = useIsMobile();
  const [shown, setShown] = useState(false);
  const money = (n: number) => (shown ? fmtMoney(n) : '•••••• DA');
  const fixed = data.allowances.filter((a) => a.kind === 'Fixe').reduce((s, a) => s + a.amount, 0);
  const toggle = (
    <Button variant="outlined" startIcon={shown ? <EyeOff /> : <Eye />} onClick={() => setShown((v) => !v)} aria-pressed={shown}>
      {shown ? 'Masquer les montants' : 'Afficher les montants'}
    </Button>
  );
  return (
    <Stack>
      <Card title="Rémunération" sub="Montants mensuels bruts. Ils sont masqués par défaut." action={toggle}>
        <Fields items={[
          ['Salaire de base', money(data.salary.base)],
          ['Brut mensuel fixe (base + primes fixes)', money(data.salary.base + fixed)],
          ['Mode de paiement', data.salary.payMode],
          ['Banque', data.salary.bank],
          ['RIB', shown ? data.salary.rib : `•••• •••• ${data.salary.rib.slice(-4)}`],
          ['Dernière révision', '1 janvier 2026 · +4 %'],
        ]} />
      </Card>
      <Card title="Primes et indemnités" sub="Versées chaque mois avec le salaire." flush action={<Button variant="outlined" startIcon={<Plus />} onClick={() => notInProto('Ajouter une prime')}>Ajouter</Button>}>
        {data.allowances.map((a) => (
          <Box key={a.label} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: isMobile ? 4 : 6, py: 4, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
            <Typography variant="body2" sx={{ flex: 1, fontWeight: 500, color: 'grey.900' }}>{a.label}</Typography>
            <StatusBadge tone={a.kind === 'Fixe' ? 'gray' : 'blueLight'}>{a.kind}</StatusBadge>
            <Typography variant="body2" sx={{ width: isMobile ? 96 : 140, textAlign: 'right', fontWeight: 600, color: 'grey.900', fontVariantNumeric: 'tabular-nums' }}>
              {a.kind === 'Variable' ? `jusqu’à ${money(a.amount)}` : money(a.amount)}
            </Typography>
          </Box>
        ))}
      </Card>
      <Card title="Avantages">
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          {data.benefits.map((b) => <StatusBadge key={b} tone="brand" size="md" icon={<CheckCircle />}>{b}</StatusBadge>)}
        </Box>
      </Card>
    </Stack>
  );
}

// ---- Documents ----

const DOC_TONE: Record<string, BadgeTone> = { Contrat: 'brand', Identité: 'gray', Poste: 'blueLight', Formation: 'success', Paie: 'gray', Disciplinaire: 'warning' };

export function DocumentsTab({ data }: TabProps) {
  const isMobile = useIsMobile();
  const docs = [...data.documents].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Card title={`Documents (${docs.length})`} sub="Les documents marqués d’un cadenas ne sont visibles que par les RH et l’employé." flush
      action={<Button variant="contained" startIcon={<UploadCloud02 />} onClick={() => notInProto('Ajouter un document')}>Ajouter un document</Button>}>
      {docs.map((d) => (
        <Box key={d.id} sx={{ display: 'flex', alignItems: 'center', gap: 3, px: isMobile ? 4 : 6, py: 4, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
          <Box sx={{ width: 40, height: 40, borderRadius: '8px', display: 'grid', placeItems: 'center', bgcolor: brand.bg, color: brand.text, flexShrink: 0 }}>
            <File04 width={20} height={20} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 500, color: 'grey.900' }}>{d.name}</Typography>
              {d.private && <Box component={Lock01} aria-label="Confidentiel" sx={{ width: 14, height: 14, color: 'grey.500', flexShrink: 0 }} />}
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5, flexWrap: 'wrap' }}>
              <StatusBadge tone={DOC_TONE[d.category] ?? 'gray'}>{d.category}</StatusBadge>
              <Typography variant="caption" color="text.secondary">{fmtDate(d.date, 'DD/MM/YYYY')} · {d.size}</Typography>
            </Box>
          </Box>
          <IconButton aria-label={`Télécharger ${d.name}`} onClick={() => toast.success('Téléchargement', `${d.name} (fichier fictif dans le prototype).`)}>
            <Download01 />
          </IconButton>
        </Box>
      ))}
    </Card>
  );
}

// ---- Carrière ----

const CAREER_ICON: Record<ProfileData['career'][number]['kind'], [Icon, string, string]> = {
  hire: [Briefcase01, brand.bg, brand.text],
  promotion: [Award01, status.success.bg, status.success.text],
  raise: [TrendUp01, status.success.bg, status.success.text],
  training: [BookOpen01, status.blueLight.bg, status.blueLight.text],
  move: [SwitchHorizontal01, gray[100], gray[700]],
};

export function CareerTab({ data }: TabProps) {
  return (
    <Card title="Parcours dans l’entreprise" sub={`${data.career.length} événements, du plus récent au plus ancien.`} action={<Button variant="outlined" startIcon={<Plus />} onClick={() => notInProto('Ajouter un événement')}>Ajouter un événement</Button>}>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
        {data.career.map((e, i) => {
          const [Ico, bg, fg] = CAREER_ICON[e.kind];
          const last = i === data.career.length - 1;
          return (
            <Box component="li" key={`${e.date}-${e.title}`} sx={{ display: 'flex', gap: 4, position: 'relative', pb: last ? 0 : 6 }}>
              {!last && <Box aria-hidden sx={{ position: 'absolute', left: 17, top: 40, bottom: 4, width: 2, borderRadius: 1, bgcolor: 'grey.200' }} />}
              <Box sx={{ width: 36, height: 36, borderRadius: 999, display: 'grid', placeItems: 'center', bgcolor: bg, color: fg, flexShrink: 0 }}>
                <Ico width={18} height={18} />
              </Box>
              <Box sx={{ minWidth: 0, pt: 0.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 2, flexWrap: 'wrap' }}>
                  <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{e.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{long(e.date)}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">{e.detail}</Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Card>
  );
}

// ---- Dossier disciplinaire ----

export function DisciplineTab({ person, data }: TabProps) {
  const isMobile = useIsMobile();
  const add = <Button variant="outlined" startIcon={<Plus />} onClick={() => notInProto('Ajouter une sanction')}>Ajouter une sanction</Button>;
  if (!data.discipline.length) {
    return (
      <Card title="Dossier disciplinaire" action={add}>
        <Box sx={{ py: 8, textAlign: 'center' }}>
          <Box sx={{ width: 48, height: 48, mx: 'auto', mb: 4, borderRadius: 999, display: 'grid', placeItems: 'center', bgcolor: status.success.bg, color: status.success.text }}>
            <CheckCircle width={24} height={24} />
          </Box>
          <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>Aucune sanction</Typography>
          <Typography variant="body2" color="text.secondary">Le dossier de {person.name.split(' ')[0]} ne contient aucun avertissement ni sanction.</Typography>
        </Box>
      </Card>
    );
  }
  return (
    <Card title="Dossier disciplinaire" sub="Confidentiel : visible par les RH et le responsable direct." flush action={add}>
      {data.discipline.map((d) => (
        <Box key={d.id} sx={{ display: 'flex', gap: 4, px: isMobile ? 4 : 6, py: 5, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 } }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 999, display: 'grid', placeItems: 'center', bgcolor: status.warning.bg, color: status.warning.text, flexShrink: 0 }}>
            <AlertTriangle width={20} height={20} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{d.type}</Typography>
              <StatusBadge tone={d.status === 'open' ? 'warning' : 'gray'}>{d.status === 'open' ? 'En cours' : 'Clôturé'}</StatusBadge>
            </Box>
            <Typography variant="body2" sx={{ color: 'grey.700', mt: 1 }}>{d.reason}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>Le {long(d.date)} · par {d.by}</Typography>
          </Box>
          {!isMobile && <Button variant="text" onClick={() => notInProto(d.type)} sx={{ alignSelf: 'center' }}>Voir</Button>}
        </Box>
      ))}
    </Card>
  );
}

// ---- Rôles et accès ----

/** Untitled UI toggle (36 × 20). */
const toggleSx = {
  width: 36, height: 20, p: 0, flexShrink: 0,
  '& .MuiSwitch-switchBase': {
    p: '2px', color: white,
    '&.Mui-checked': { transform: 'translateX(16px)', color: white, '& + .MuiSwitch-track': { bgcolor: brand.main, opacity: 1 } },
    '&.Mui-disabled': { color: white, '& + .MuiSwitch-track': { opacity: 0.45 } },
    '&.Mui-focusVisible .MuiSwitch-thumb': { outline: `2px solid ${brand.focus}`, outlineOffset: 2 },
  },
  '& .MuiSwitch-thumb': { width: 16, height: 16, boxShadow: shadows.sm },
  '& .MuiSwitch-track': { borderRadius: 999, bgcolor: gray[200], opacity: 1 },
} as const;

const ACCOUNT: Record<ProfileData['account']['status'], [BadgeTone, string]> = {
  active: ['success', 'Actif'],
  invited: ['warning', 'Invitation envoyée'],
  none: ['gray', 'Pas de compte'],
  disabled: ['gray', 'Désactivé'],
};

export function AccessTab({ person, data }: TabProps) {
  const isMobile = useIsMobile();
  const [account, setAccount] = useState(data.account);
  const [roles, setRoles] = useState(data.roles);
  const [tone, label] = ACCOUNT[account.status];
  const first = person.name.split(' ')[0];

  const toggleRole = (id: string, on: boolean) => {
    setRoles((r) => (on ? [...r, id] : r.filter((x) => x !== id)));
    toast.success(on ? 'Rôle ajouté' : 'Rôle retiré', `${person.name} · ${id}`);
  };
  const action = account.status === 'active'
    ? <Button variant="outlined" color="error" startIcon={<UserX01 />} onClick={() => { setAccount({ status: 'disabled' }); toast.success('Compte désactivé', `${first} ne peut plus se connecter.`); }}>Désactiver le compte</Button>
    : account.status === 'invited'
      ? <Button variant="outlined" startIcon={<Send01 />} onClick={() => toast.success('Invitation renvoyée', `Un nouvel e-mail a été envoyé à ${data.email}.`)}>Renvoyer l’invitation</Button>
      : <Button variant="contained" startIcon={<Send01 />} onClick={() => { setAccount({ status: 'invited' }); toast.success('Invitation envoyée', `${first} va recevoir un e-mail pour activer son compte.`); }}>
        {account.status === 'disabled' ? 'Réactiver par invitation' : 'Inviter'}
      </Button>;

  return (
    <Stack>
      <Card title="Compte utilisateur" action={action}>
        <Fields items={[
          ['Statut', <StatusBadge key="v" tone={tone}>{label}</StatusBadge>],
          ['Identifiant de connexion', data.email],
          ['Dernière connexion', account.lastLogin ? (account.lastLogin === TODAY ? 'Aujourd’hui' : long(account.lastLogin)) : '—'],
          ['Langue de l’interface', 'Français'],
        ]} />
      </Card>
      <Card title="Rôles" sub="Les droits s’additionnent. Le rôle Employé est attribué à tous." flush>
        {ROLES.map((r) => {
          const on = roles.includes(r.id);
          const locked = r.id === 'Employé';
          return (
            <Box key={r.id} component="label" sx={{ display: 'flex', alignItems: 'center', gap: 4, px: isMobile ? 4 : 6, py: 4, borderBottom: 1, borderColor: 'grey.200', '&:last-of-type': { borderBottom: 0 }, cursor: locked ? 'default' : 'pointer' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ color: 'grey.900' }}>{r.id}</Typography>
                <Typography variant="body2" color="text.secondary">{r.text}</Typography>
              </Box>
              <Switch checked={on} disabled={locked || account.status === 'disabled'} onChange={(e) => toggleRole(r.id, e.target.checked)}
                inputProps={{ 'aria-label': r.id }} sx={toggleSx} />
            </Box>
          );
        })}
      </Card>
      {roles.includes('Responsable') && (
        <Card title="Périmètre de responsable" sub="Employés dont il ou elle valide les demandes et gère le planning.">
          {data.reports.length ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {data.reports.map((r) => <PersonLink key={r.id} p={r} />)}
            </Box>
          ) : <Typography variant="body2" color="text.secondary">Aucun collaborateur direct pour l’instant.</Typography>}
        </Card>
      )}
    </Stack>
  );
}
