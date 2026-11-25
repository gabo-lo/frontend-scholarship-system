import { CreateTenantRequest, UpdateTenantRequest } from './tenant.model';

function text(value: unknown): string {
  return String(value ?? '').trim();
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
    active: Boolean(value['active']),
  };
}

export function toUpdateTenantRequest(value: Record<string, unknown>): UpdateTenantRequest {
  return toCreateTenantRequest(value);
}
