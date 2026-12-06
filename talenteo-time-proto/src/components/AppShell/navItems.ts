import type { ComponentType, SVGProps } from 'react';
import {
  Announcement02, Award03, BarChart10, Clock, CurrencyDollarCircle, GraduationHat02, HomeLine,
  Passport, Umbrella03, Users01,
} from '@untitled-ui/icons-react';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

export interface NavItem {
  label: string;
  icon: Icon | 'ai';
  hasChildren?: boolean; // shows a chevron (sections outside the prototype)
  children?: { label: string; to: string }[];
}

/** Only "Gestion du Temps" is functional in the prototype. */
export const navItems: NavItem[] = [
  { label: 'Accueil', icon: HomeLine },
  { label: 'Talenteo AI', icon: 'ai' },
  { label: 'Employés', icon: Users01, hasChildren: true },
  {
    label: 'Gestion du Temps',
    icon: Clock,
    children: [
      { label: 'Planning', to: '/planning' },
      { label: 'Modèles de planning', to: '/modeles' },
      { label: 'Horaires de travail', to: '/horaires' },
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
  navItems[3].children!.find((c) => pathname.startsWith(c.to))?.label ?? '';
