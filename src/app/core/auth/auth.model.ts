export type Role = 'Superadmin' | 'Admin' | 'Checker';

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  email?: string;
  roles: Role[];
  tenantId?: string;
  tenantName?: string;
}

export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  user: AuthUser;
}

export interface JwtPayload {
  sub?: string;
  username?: string;
  roles?: Role[] | string[];
  tenantId?: string;
  tenantName?: string;
  exp?: number;
  [key: string]: unknown;
}

export interface MockAuthUser {
  id: string;
  username: string;
  email: string;
  password: string;
  fullName: string;
  roles: Role[];
  tenantId?: string;
  tenantName?: string;
}

export const AUTH_MOCK_USERS: MockAuthUser[] = [
  {
    id: '1',
    username: 'superadmin',
    email: 'superadmin@beca.com',
    password: 'admin123',
    fullName: 'Super Administrador',
    roles: ['Superadmin'],
  },
  {
    id: '2',
    username: 'admin_caf1',
    email: 'admin.caf1@beca.com',
    password: 'admin123',
    fullName: 'Admin Cafetería Central',
    roles: ['Admin'],
    tenantId: '1',
    tenantName: 'Cafetería Central',
  },
  {
    id: '3',
    username: 'checker_caf1',
    email: 'checker.caf1@beca.com',
    password: 'checker123',
    fullName: 'Revisor Cafetería Central',
    roles: ['Checker'],
    tenantId: '1',
    tenantName: 'Cafetería Central',
  },
];
