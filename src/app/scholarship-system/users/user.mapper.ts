import { Role } from '@mean/auth';
import { CreateUserRequest, UpdateUserRequest } from './user.model';

function text(value: unknown): string {
  return String(value ?? '').trim();
}

export function toCreateUserRequest(value: Record<string, unknown>): CreateUserRequest {
  const role = text(value['role']) as Role;
  const tenantId = text(value['tenantId']);

  return {
    username: text(value['username']),
    password: String(value['password'] ?? ''),
    role,
    fullName: text(value['fullName']),
    tenantId: role === 'Superadmin' || !tenantId ? undefined : tenantId,
    phone: text(value['phone']),
    email: text(value['email']),
    active: Boolean(value['active']),
  };
}

export function toUpdateUserRequest(value: Record<string, unknown>): UpdateUserRequest {
  const { password, ...rest } = toCreateUserRequest(value);
  return password ? { ...rest, password } : rest;
}
