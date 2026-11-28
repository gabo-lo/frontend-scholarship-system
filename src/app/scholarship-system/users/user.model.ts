import { Role } from '@mean/auth';
import { FormFieldOption } from '@mean/shared';

export const USER_ROLE_LABELS: Record<Role, string> = {
  Superadmin: 'Superadministrador',
  Admin: 'Administrador',
  Checker: 'Revisor',
};

export const USER_ROLE_OPTIONS: FormFieldOption[] = (
  Object.entries(USER_ROLE_LABELS) as [Role, string][]
).map(([value, label]) => ({ value, label }));

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  tenantId?: string | null;
  tenantName?: string | null;
  phone: string;
  email: string;
  active: boolean;
  createdAt: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  role: Role;
  fullName: string;
  tenantId?: string | null;
  phone: string;
  email: string;
  active: boolean;
}

export type UpdateUserRequest = Omit<CreateUserRequest, 'password'> & {
  password?: string | null;
};

export const USERS_MOCK: User[] = [
  {
    id: '1',
    username: 'superadmin',
    fullName: 'Super Administrador',
    role: 'Superadmin',
    phone: '555-100-0001',
    email: 'superadmin@beca.com',
    active: true,
    createdAt: '2026-01-01T10:00:00Z',
  },
  {
    id: '2',
    username: 'admin_caf1',
    fullName: 'Admin Cafetería Central',
    role: 'Admin',
    tenantId: '1',
    tenantName: 'Cafetería Central',
    phone: '555-100-0002',
    email: 'admin.caf1@beca.com',
    active: true,
    createdAt: '2026-01-20T10:00:00Z',
  },
  {
    id: '3',
    username: 'checker_caf1',
    fullName: 'Revisor Cafetería Central',
    role: 'Checker',
    tenantId: '1',
    tenantName: 'Cafetería Central',
    phone: '555-100-0003',
    email: 'checker.caf1@beca.com',
    active: true,
    createdAt: '2026-02-01T10:00:00Z',
  },
];
