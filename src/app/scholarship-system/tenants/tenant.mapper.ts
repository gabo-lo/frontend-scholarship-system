import { CreateTenantRequest, DEFAULT_TENANT_TIMEZONE, UpdateTenantRequest } from './tenant.model';

function text(value: unknown): string {
  return String(value ?? '').trim();
}

function capacity(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : 0;
}

export function toCreateTenantRequest(value: Record<string, unknown>): CreateTenantRequest {
  return {
    folio: text(value['folio']).toUpperCase(),
    name: text(value['name']),
    representative: text(value['representative']),
    breakfastStart: text(value['breakfastStart']),
    breakfastEnd: text(value['breakfastEnd']),
    lunchStart: text(value['lunchStart']),
    lunchEnd: text(value['lunchEnd']),
    capacity: capacity(value['capacity']),
    timezone: text(value['timezone']) || DEFAULT_TENANT_TIMEZONE,
    active: Boolean(value['active']),
  };
}

export function toUpdateTenantRequest(value: Record<string, unknown>): UpdateTenantRequest {
  return toCreateTenantRequest(value);
}
