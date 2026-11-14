import { CreateTenantRequest, UpdateTenantRequest } from './tenant.model';

function text(value: unknown): string {
  return String(value ?? '').trim();
}

export function toCreateTenantRequest(value: Record<string, unknown>): CreateTenantRequest {
  return {
    folio: text(value['folio']).toUpperCase(),
    name: text(value['name']),
    representative: text(value['representative']),
    active: Boolean(value['active']),
  };
}

export function toUpdateTenantRequest(value: Record<string, unknown>): UpdateTenantRequest {
  return toCreateTenantRequest(value);
}
