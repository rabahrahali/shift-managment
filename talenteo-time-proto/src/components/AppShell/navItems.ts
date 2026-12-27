import type { ComponentType, SVGProps } from 'react';
import {
  Announcement01, Announcement02, Award03, BarChart10, Building07, Calendar, Clock, CurrencyDollarCircle,
  GraduationHat01, GraduationHat02, HomeLine, Passport, Ticket02, Umbrella03, User02, Users01,
} from '@untitled-ui/icons-react';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavItem {
  label: string;
  icon: Icon | 'ai';
  hasChildren?: boolean; // shows a chevron (sections outside the prototype)
  /** Sub-pages; an entry without `to` is outside the prototype (shown, not clickable). */
  children?: { label: string; to?: string }[];
  /** Direct link (employee space). */
  to?: string;
}

/** Only "Gestion du Temps" is functional in the prototype. */
export const navItems: NavItem[] = [
  { label: 'Accueil', icon: HomeLine },
  { label: 'Talenteo AI', icon: 'ai' },
  { label: 'Employés', icon: Users01, to: '/employes', hasChildren: true },
  {
    label: 'Gestion du Temps',
    icon: Clock,
    children: [
      { label: 'Présence' },
      { label: 'Planning', to: '/planning' },
      { label: 'Modèles de planning', to: '/modeles' },
    ],
  },
  { label: 'Congé et Absence', icon: Umbrella03, hasChildren: true },
  { label: 'Demandes', icon: Passport, hasChildren: true },
  { label: 'Paie', icon: CurrencyDollarCircle, hasChildren: true },
  { label: 'Évaluation', icon: Award03, hasChildren: true },
  { label: 'Formation', icon: GraduationHat02, hasChildren: true },
  { label: 'Annonces', icon: Announcement02, hasChildren: true },
  { label: 'Tableau de bord RH', icon: BarChart10 },
];

/** Page title for the breadcrumb, from the current path. */
export const pageLabel = (pathname: string) =>
  [...navItems[3].children!, { label: 'Horaires de travail', to: '/horaires' }].find((c) => c.to && pathname.startsWith(c.to))?.label ?? '';

/** "Mon espace": the employee's own menu. Only "Mon planning" is functional. */
export const employeeNavItems: NavItem[] = [
  { label: 'Accueil', icon: HomeLine },
  { label: 'Talenteo AI', icon: 'ai' },
  { label: 'Mon profil', icon: User02 },
  { label: 'Mes pointages', icon: Clock },
  { label: 'Mon planning', icon: Calendar, to: '/mon-planning' },
  { label: 'Mes absences', icon: Umbrella03 },
  { label: 'Mes bulletins', icon: CurrencyDollarCircle },
  { label: 'Mes demandes', icon: Ticket02 },
  { label: 'Mes évaluations', icon: Award03 },
  { label: 'Mes formations', icon: GraduationHat01 },
  { label: 'Mes annonces', icon: Announcement01 },
  { label: 'Mon entreprise', icon: Building07 },
];

/** Routes of the employee space ("Mon espace"); everything else is the manager space. */
export const isEmployeePath = (pathname: string) => pathname.startsWith('/mon-');
