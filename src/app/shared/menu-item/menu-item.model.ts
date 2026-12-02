import { Role } from '@mean/auth';

export interface MenuItem {
  title: string;
  icon: string;
  route: string;
  sections?: string[];
  permissions?: string;
  subItems?: MenuItem[];
  roles?: Role[];
}

export const MenuItems: MenuItem[] = [
  {
    title: 'Dashboard',
    icon: 'dashboard',
    route: '/dashboard',
  },
  {
    title: 'Cafeterías',
    icon: 'store',
    route: '/tenants',
    roles: ['Superadmin'],
  },
  {
    title: 'Usuarios',
    icon: 'people',
    route: '/users',
    roles: ['Superadmin', 'Admin'],
  },
  {
    title: 'Estudiantes',
    icon: 'school',
    route: '/students',
    roles: ['Superadmin', 'Admin', 'Checker'],
  },
  {
    title: 'Beca alimentaria',
    icon: 'card_membership',
    route: '/benefits',
    roles: ['Superadmin', 'Admin', 'Checker'],
  },
  {
    title: 'Biometría facial',
    icon: 'fingerprint',
    route: '/biometrics',
    roles: ['Superadmin', 'Admin', 'Checker'],
  },
  {
    title: 'Asistencias',
    icon: 'how_to_reg',
    route: '/attendances',
    roles: ['Superadmin', 'Admin', 'Checker'],
  },
  {
    title: 'Mi perfil',
    icon: 'person',
    route: '/profile',
  },
];
