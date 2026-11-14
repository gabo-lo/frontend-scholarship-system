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
    ],
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
