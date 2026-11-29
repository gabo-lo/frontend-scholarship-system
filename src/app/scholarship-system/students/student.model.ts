import { FormFieldOption } from '@mean/shared';

export type AssignmentStatus = 'ASSIGNED' | 'WAITLIST' | 'RELEASED' | 'REVOKED';

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  ASSIGNED: 'Asignado',
  WAITLIST: 'Lista de espera',
  RELEASED: 'Liberado',
  REVOKED: 'Revocado',
};

export const ASSIGNMENT_STATUS_OPTIONS: FormFieldOption[] = (
  Object.entries(ASSIGNMENT_STATUS_LABELS) as [AssignmentStatus, string][]
).map(([value, label]) => ({ value, label }));

/** ``UNASSIGNED`` solo existe como filtro de listado, nunca como estado en BD. */
export type AssignmentFilterStatus = AssignmentStatus | 'UNASSIGNED';

export const ASSIGNMENT_FILTER_OPTIONS: FormFieldOption[] = [
  ...ASSIGNMENT_STATUS_OPTIONS,
  { value: 'UNASSIGNED', label: 'Sin ficha' },
];

export const PROGRAM_CODES = [
  'DGE11',
  'LAM01',
  'LAP05',
  'LCB16',
  'LCE04',
  'LE03',
  'LGDM17',
  'LI06',
  'LM14',
  'LN07',
  'LO13',
  'MAU15',
  'MGE10',
  'MPEM08',
  'MSP09',
  'T1',
] as const;

export const PROGRAM_CODE_OPTIONS: FormFieldOption[] = PROGRAM_CODES.map((code) => ({
  value: code,
  label: code,
}));

export interface AssignmentSummary {
  tenantId: string;
  tenantName: string;
  status: AssignmentStatus;
  absenceCount: number;
  absenceLimit: number;
  revokedReason: string | null;
}

export interface Student {
  id: string;
  studentNumber: string;
  fullName: string;
  tenantId?: string | null;
  tenantName?: string | null;
  programCode?: string | null;
  rfidMasked?: string | null;
  assignment?: AssignmentSummary | null;
  active: boolean;
  createdAt: string;
}

export interface CreateStudentRequest {
  studentNumber: string;
  fullName: string;
  tenantId?: string | null;
  programCode?: string | null;
  active: boolean;
}

export type UpdateStudentRequest = CreateStudentRequest;

export interface CredentialResponse {
  rfidMasked: string | null;
}

export const STUDENTS_MOCK: Student[] = [
  {
    id: 's1',
    studentNumber: '20240001',
    fullName: 'Ana Sofía Hernández',
    tenantId: '1',
    tenantName: 'Cafetería Central',
    programCode: 'LE03',
    rfidMasked: '**12CD',
    assignment: {
      tenantId: '1',
      tenantName: 'Cafetería Central',
      status: 'ASSIGNED',
      absenceCount: 1,
      absenceLimit: 6,
      revokedReason: null,
    },
    active: true,
    createdAt: '2026-01-20T10:00:00Z',
  },
  {
    id: 's2',
    studentNumber: '20240002',
    fullName: 'Diego Ramírez López',
    tenantId: '2',
    tenantName: 'Cafetería Norte',
    programCode: 'LAM01',
    rfidMasked: null,
    assignment: {
      tenantId: '2',
      tenantName: 'Cafetería Norte',
      status: 'WAITLIST',
      absenceCount: 0,
      absenceLimit: 6,
      revokedReason: null,
    },
    active: true,
    createdAt: '2026-02-05T10:00:00Z',
  },
  {
    id: 's3',
    studentNumber: '20240003',
    fullName: 'Mariana Torres Pérez',
    tenantId: '1',
    tenantName: 'Cafetería Central',
    programCode: 'T1',
    rfidMasked: null,
    assignment: null,
    active: true,
    createdAt: '2026-03-12T10:00:00Z',
  },
];
