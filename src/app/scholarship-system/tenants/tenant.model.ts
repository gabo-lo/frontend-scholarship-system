export interface Tenant {
  id: string;
  folio: string;
  name: string;
  representative: string;
  breakfastStart: string;
  breakfastEnd: string;
  lunchStart: string;
  lunchEnd: string;
  capacity: number;
  timezone: string;
  assignedCount?: number;
  availableSlots?: number;
  waitlistCount?: number;
  periodCode?: string | null;
  active: boolean;
  createdAt: string;
}

export interface CreateTenantRequest {
  folio: string;
  name: string;
  representative: string;
  breakfastStart: string;
  breakfastEnd: string;
  lunchStart: string;
  lunchEnd: string;
  capacity?: number;
  timezone?: string;
  active: boolean;
}

export type UpdateTenantRequest = CreateTenantRequest;

export const DEFAULT_TENANT_TIMEZONE = 'America/Mexico_City';

export const TENANTS_MOCK: Tenant[] = [
  {
    id: '1',
    folio: 'CAF-001',
    name: 'Cafetería Central',
    representative: 'Laura Méndez',
    breakfastStart: '07:00',
    breakfastEnd: '10:00',
    lunchStart: '13:00',
    lunchEnd: '16:00',
    capacity: 100,
    timezone: DEFAULT_TENANT_TIMEZONE,
    assignedCount: 0,
    availableSlots: 100,
    waitlistCount: 0,
    periodCode: '2026-2027A',
    active: true,
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: '2',
    folio: 'CAF-002',
    name: 'Cafetería Norte',
    representative: 'Jorge Ramírez',
    breakfastStart: '07:30',
    breakfastEnd: '10:30',
    lunchStart: '12:30',
    lunchEnd: '15:30',
    capacity: 80,
    timezone: DEFAULT_TENANT_TIMEZONE,
    assignedCount: 0,
    availableSlots: 80,
    waitlistCount: 0,
    periodCode: '2026-2027A',
    active: true,
    createdAt: '2026-02-10T10:00:00Z',
  },
  {
    id: '3',
    folio: 'CAF-003',
    name: 'Cafetería Sur',
    representative: 'Ana Torres',
    breakfastStart: '08:00',
    breakfastEnd: '11:00',
    lunchStart: '13:00',
    lunchEnd: '16:00',
    capacity: 60,
    timezone: DEFAULT_TENANT_TIMEZONE,
    assignedCount: 0,
    availableSlots: 60,
    waitlistCount: 0,
    periodCode: '2026-2027A',
    active: false,
    createdAt: '2026-03-05T10:00:00Z',
  },
];
