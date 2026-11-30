import { TableColumn } from '@mean/shared';
import {
  ATTENDANCE_SOURCE_LABELS,
  ATTENDANCE_STATUS_BADGE,
  ATTENDANCE_STATUS_LABELS,
  formatCheckedInTime,
  formatServiceDate,
  MEAL_TYPE_LABELS,
  MealAttendance,
} from '../attendance.model';

export const ATTENDANCE_COLUMNS: TableColumn<MealAttendance>[] = [
  {
    key: 'studentNumber',
    label: 'Matrícula',
    type: 'text',
    bold: true,
    customRender: (row) => row.studentNumber || '—',
  },
  {
    key: 'studentName',
    label: 'Nombre',
    type: 'text',
    customRender: (row) => row.studentName || '—',
  },
  {
    key: 'mealType',
    label: 'Comida',
    type: 'text',
    customRender: (row) => MEAL_TYPE_LABELS[row.mealType] ?? '—',
  },
  {
    key: 'serviceDate',
    label: 'Fecha',
    type: 'text',
    customRender: (row) => formatServiceDate(row.serviceDate),
  },
  {
    key: 'checkedInAt',
    label: 'Hora',
    type: 'text',
    customRender: (row) => formatCheckedInTime(row.checkedInAt),
  },
  {
    key: 'status',
    label: 'Estado',
    type: 'status',
    sublabelKey: 'justificationNote',
    customRender: (row) => ATTENDANCE_STATUS_LABELS[row.status] ?? '—',
    statusValue: (row) => ATTENDANCE_STATUS_BADGE[row.status] ?? '',
  },
  {
    key: 'source',
    label: 'Origen',
    type: 'text',
    customRender: (row) => ATTENDANCE_SOURCE_LABELS[row.source] ?? '—',
  },
];
