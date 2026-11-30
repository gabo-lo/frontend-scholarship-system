import { TableColumn } from '@mean/shared';
import { ASSIGNMENT_STATUS_LABELS, Student } from '../student.model';

export const STUDENT_COLUMNS: TableColumn<Student>[] = [
  { key: 'studentNumber', label: 'Matrícula', type: 'text', bold: true },
  { key: 'fullName', label: 'Nombre completo', type: 'text' },
  {
    key: 'tenantName',
    label: 'Cafetería',
    type: 'text',
    customRender: (student) =>
      student.assignment?.status === 'ASSIGNED' ? student.assignment.tenantName : '—',
  },
  {
    key: 'programCode',
    label: 'Programa',
    type: 'text',
    customRender: (student) => student.programCode || '—',
  },
  {
    key: 'assignment',
    label: 'Situación',
    type: 'status',
    customRender: (student) => {
      const assignment = student.assignment;
      if (!assignment) {
        return 'Sin ficha';
      }
      return `${ASSIGNMENT_STATUS_LABELS[assignment.status]} (${assignment.absenceCount}/${assignment.absenceLimit})`;
    },
  },
  {
    key: 'rfidMasked',
    label: 'Credencial',
    type: 'text',
    customRender: (student) => student.rfidMasked || '—',
  },
  {
    key: 'active',
    label: 'Estado',
    type: 'status',
    customRender: (student) => (student.active ? 'Activo' : 'Inactivo'),
  },
];
