import { FormFieldOption } from '@mean/shared';

export type MealType = 'BREAKFAST' | 'LUNCH';
export type AttendanceStatus = 'ATTENDED' | 'ABSENT' | 'JUSTIFIED';
export type AttendanceSource = 'BIOMETRIC' | 'MANUAL' | 'SYSTEM';
export type CheckInResult = 'MATCH' | 'NO_MATCH' | 'NO_FACE' | 'LIVENESS_FAILED' | 'ERROR';

export const JUSTIFICATION_MAX_LENGTH = 255;
export const ATTENDANCE_PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  BREAKFAST: 'Desayuno',
  LUNCH: 'Comida',
};

export const MEAL_TYPE_OPTIONS: FormFieldOption[] = (
  Object.entries(MEAL_TYPE_LABELS) as [MealType, string][]
).map(([value, label]) => ({ value, label }));

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  ATTENDED: 'Asistió',
  ABSENT: 'Falta',
  JUSTIFIED: 'Justificada',
};

export const ATTENDANCE_STATUS_OPTIONS: FormFieldOption[] = (
  Object.entries(ATTENDANCE_STATUS_LABELS) as [AttendanceStatus, string][]
).map(([value, label]) => ({ value, label }));

/** Valores de `data-status` que reconoce el estilo de `app-table` para colorear el chip. */
export const ATTENDANCE_STATUS_BADGE: Record<AttendanceStatus, string> = {
  ATTENDED: 'ACTIVO',
  ABSENT: 'BLOQUEADO',
  JUSTIFIED: 'PENDIENTE',
};

export const ATTENDANCE_SOURCE_LABELS: Record<AttendanceSource, string> = {
  BIOMETRIC: 'Biometría',
  MANUAL: 'Manual',
  SYSTEM: 'Sistema',
};

export const CHECK_IN_RESULT_LABELS: Record<CheckInResult, string> = {
  MATCH: 'Asistencia registrada',
  NO_MATCH: 'El rostro no coincide con las muestras registradas',
  NO_FACE: 'No se detectó un rostro válido',
  LIVENESS_FAILED: 'No se pudo validar que sea una persona real',
  ERROR: 'El motor facial no pudo verificar la identidad',
};

export interface MealAttendance {
  id: string;
  tenantId: string;
  studentId: string;
  studentNumber: string;
  studentName: string;
  benefitPeriodId: string;
  assignmentId: string;
  mealType: MealType;
  serviceDate: string;
  status: AttendanceStatus;
  source: AttendanceSource;
  checkedInAt: string | null;
  verificationAttemptId: string | null;
  justificationNote: string | null;
  justifiedAt: string | null;
}

export interface CheckInResponse {
  attendance: MealAttendance | null;
  verificationResult: CheckInResult;
  similarity: number | null;
  livenessScore: number | null;
}

export interface RfidCandidate {
  studentId: string;
  studentNumber: string;
  fullName: string;
  rfidMasked: string | null;
}

export interface CheckInRequest {
  frames: Blob[];
  studentId?: string | null;
  rfid?: string | null;
  mealType?: MealType | null;
}

export interface AttendanceListParams {
  serviceDate?: string | null;
  mealType?: MealType | null;
  status?: AttendanceStatus | null;
  studentId?: string | null;
  page?: number;
  pageSize?: number;
}

export interface CloseWindowsRequest {
  tenantId?: string;
  serviceDate?: string;
  mealType?: MealType;
}

export interface CloseWindowsResponse {
  processedWindows: number;
  absencesCreated: number;
  revokedAssignments: number;
  promotedAssignments: number;
}

export function formatServiceDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function formatCheckedInTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false });
}
