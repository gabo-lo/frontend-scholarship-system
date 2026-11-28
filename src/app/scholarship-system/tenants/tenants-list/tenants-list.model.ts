import { TableColumn } from '@mean/shared';
import { Tenant } from '../tenant.model';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleDateString('es-MX', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export const TENANT_COLUMNS: TableColumn<Tenant>[] = [
  { key: 'folio', label: 'Folio', type: 'text', bold: true },
  { key: 'name', label: 'Nombre de la cafetería', type: 'text' },
  { key: 'representative', label: 'Representante o jefe', type: 'text' },
  {
    key: 'capacity',
    label: 'Cupos disponibles',
    type: 'text',
    customRender: (tenant) => `${tenant.availableSlots ?? tenant.capacity} / ${tenant.capacity}`,
  },
  {
    key: 'active',
    label: 'Estado',
    type: 'status',
    customRender: (tenant) => (tenant.active ? 'Activa' : 'Inactiva'),
  },
  {
    key: 'createdAt',
    label: 'Fecha de creación',
    type: 'text',
    customRender: (tenant) => formatDate(tenant.createdAt),
  },
];
