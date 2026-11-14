import { TableColumn } from '@mean/shared';
import { User } from '../user.model';

export const USER_COLUMNS: TableColumn<User>[] = [
  { key: 'username', label: 'Usuario', type: 'text', bold: true },
  { key: 'fullName', label: 'Nombre completo', type: 'text' },
  { key: 'role', label: 'Rol', type: 'status' },
  { key: 'tenantName', label: 'Cafetería', type: 'text' },
  { key: 'phone', label: 'Teléfono', type: 'text' },
  {
    key: 'active',
    label: 'Estado',
    type: 'status',
    customRender: (user) => (user.active ? 'Activo' : 'Inactivo'),
  },
];
