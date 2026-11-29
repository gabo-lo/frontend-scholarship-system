import { TableColumn } from '@mean/shared';
import { AssignmentStatus } from '../students/student.model';

export type { AssignmentStatus };

export interface BenefitPeriod {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  totalSlots: number;
  absenceLimit: number;
  active: boolean;
  assignedCount: number;
  availableSlots: number;
  waitlistCount: number;
}

export interface CapacityResponse {
  tenantId: string;
  periodId: string | null;
  periodCode: string | null;
  capacity: number;
  assignedCount: number;
  availableSlots: number;
  waitlistCount: number;
  isOverride: boolean;
  globalTotalSlots: number;
  globalAssignedCount: number;
  globalAvailableSlots: number;
}

export interface AssignmentResponse {
  id: string;
  studentId: string;
  tenantId: string;
  tenantName: string;
  benefitPeriodId: string;
  status: AssignmentStatus;
  absenceCount: number;
  revokedReason: string | null;
}

export interface SetCapacityRequest {
  capacity: number;
}

export interface AssignStudentRequest {
  studentId: string;
}

export interface PromoteRequest {
  studentId?: string | null;
}

export interface UpdatePeriodSlotsRequest {
  totalSlots: number;
}

export interface BatchStudentsRequest {
  studentIds: string[];
}

export interface BatchAssignRequest extends BatchStudentsRequest {
  overflowToWaitlist: boolean;
}

export interface BatchConflict {
  studentId: string;
  reason: string;
}

export interface BatchAssignmentResult {
  assigned: number;
  waitlisted: number;
  conflicts: BatchConflict[];
}

export interface BatchWaitlistResult {
  waitlisted: number;
  conflicts: BatchConflict[];
}

export const BENEFIT_PERIOD_COLUMNS: TableColumn<BenefitPeriod>[] = [
  { key: 'code', label: 'Periodo', type: 'text', bold: true },
  { key: 'startDate', label: 'Inicio', type: 'date' },
  { key: 'endDate', label: 'Fin', type: 'date' },
  { key: 'totalSlots', label: 'Fichas totales', type: 'number' },
  { key: 'assignedCount', label: 'Asignadas', type: 'number' },
  { key: 'availableSlots', label: 'Disponibles', type: 'number' },
  { key: 'waitlistCount', label: 'En espera', type: 'number' },
  {
    key: 'active',
    label: 'Estado',
    type: 'status',
    customRender: (period) => (period.active ? 'Activo' : 'Inactivo'),
  },
];

export const BENEFIT_PERIODS_MOCK: BenefitPeriod[] = [
  {
    id: 'p1',
    code: '2026-2027A',
    startDate: '2026-01-15',
    endDate: '2027-01-14',
    totalSlots: 240,
    absenceLimit: 6,
    active: true,
    assignedCount: 1,
    availableSlots: 239,
    waitlistCount: 1,
  },
];
