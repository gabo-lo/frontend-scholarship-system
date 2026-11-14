export interface Tenant {
  id: string;
  folio: string;
  name: string;
  representative: string;
  active: boolean;
  createdAt: string;
}

export interface CreateTenantRequest {
  folio: string;
  name: string;
  representative: string;
  active: boolean;
}

export type UpdateTenantRequest = CreateTenantRequest;

export const TENANTS_MOCK: Tenant[] = [
  {
    id: '1',
    folio: 'CAF-001',
    name: 'Cafetería Central',
    representative: 'Laura Méndez',
    active: true,
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: '2',
    folio: 'CAF-002',
    name: 'Cafetería Norte',
    representative: 'Jorge Ramírez',
    active: true,
    createdAt: '2026-02-10T10:00:00Z',
  },
  {
    id: '3',
    folio: 'CAF-003',
    name: 'Cafetería Sur',
    representative: 'Ana Torres',
    active: false,
    createdAt: '2026-03-05T10:00:00Z',
  },
];
