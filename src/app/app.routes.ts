import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./scholarship-system/dashboard/dashboard').then((m) => m.Dashboard),
        data: {
          breadcrumb: 'Dashboard',
        },
      },
      {
        path: 'tenants',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./scholarship-system/tenants/tenants-list/tenants-list').then(
                (m) => m.TenantsList,
              ),
            data: {
              breadcrumb: 'Cafeterías',
            },
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./scholarship-system/tenants/add-tenant/add-tenant').then((m) => m.AddTenant),
            data: {
              breadcrumb: 'Nueva cafetería',
              breadcrumbParent: 'Cafeterías',
              breadcrumbParentUrl: '/tenants',
            },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('./scholarship-system/tenants/add-tenant/add-tenant').then((m) => m.AddTenant),
            data: {
              breadcrumb: 'Editar cafetería',
              breadcrumbParent: 'Cafeterías',
              breadcrumbParentUrl: '/tenants',
            },
          },
        ],
      },
      {
        path: 'users',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin', 'Admin'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./scholarship-system/users/users-list/users-list').then((m) => m.UsersList),
            data: {
              breadcrumb: 'Usuarios',
            },
          },
          {
            path: 'new',
            loadComponent: () =>
              import('./scholarship-system/users/add-user/add-user').then((m) => m.AddUser),
            data: {
              breadcrumb: 'Nuevo usuario',
              breadcrumbParent: 'Usuarios',
              breadcrumbParentUrl: '/users',
            },
          },
          {
            path: ':id/edit',
            loadComponent: () =>
              import('./scholarship-system/users/add-user/add-user').then((m) => m.AddUser),
            data: {
              breadcrumb: 'Editar usuario',
              breadcrumbParent: 'Usuarios',
              breadcrumbParentUrl: '/users',
            },
          },
        ],
      },
      {
        path: 'students',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin', 'Admin', 'Checker'],
        },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./scholarship-system/students/students-list/students-list').then(
                (m) => m.StudentsList,
              ),
            data: {
              breadcrumb: 'Estudiantes',
            },
          },
          {
            path: 'new',
            canActivate: [authGuard],
            data: {
              roles: ['Superadmin', 'Admin'],
              breadcrumb: 'Nuevo estudiante',
              breadcrumbParent: 'Estudiantes',
              breadcrumbParentUrl: '/students',
            },
            loadComponent: () =>
              import('./scholarship-system/students/add-student/add-student').then(
                (m) => m.AddStudent,
              ),
          },
          {
            path: ':id/edit',
            canActivate: [authGuard],
            data: {
              roles: ['Superadmin', 'Admin'],
              breadcrumb: 'Editar estudiante',
              breadcrumbParent: 'Estudiantes',
              breadcrumbParentUrl: '/students',
            },
            loadComponent: () =>
              import('./scholarship-system/students/add-student/add-student').then(
                (m) => m.AddStudent,
              ),
          },
        ],
      },
      {
        path: 'benefits',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin', 'Admin', 'Checker'],
          breadcrumb: 'Beca alimentaria',
        },
        loadComponent: () =>
          import('./scholarship-system/benefits/benefits').then((m) => m.Benefits),
      },
      {
        path: 'biometrics',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin', 'Admin', 'Checker'],
          breadcrumb: 'Biometría facial',
        },
        loadComponent: () =>
          import('./scholarship-system/biometrics/biometrics').then((m) => m.Biometrics),
      },
      {
        path: 'attendances',
        canActivate: [authGuard],
        data: {
          roles: ['Superadmin', 'Admin', 'Checker'],
          breadcrumb: 'Asistencias',
        },
        loadComponent: () =>
          import('./scholarship-system/attendances/attendances').then((m) => m.Attendances),
      },
      {
        path: 'profile',
        data: {
          breadcrumb: 'Mi perfil',
        },
        loadComponent: () =>
          import('./scholarship-system/profile/profile').then((m) => m.Profile),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
