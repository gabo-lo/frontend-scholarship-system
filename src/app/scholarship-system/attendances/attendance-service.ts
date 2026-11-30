import { inject, Service, signal } from '@angular/core';
import { ApiPagination, ApiResponse, ApiService } from '@mean/api';
import { apiRequestError, isHttpError } from '@mean/helpers';
import { catchError, defer, Observable, tap, throwError } from 'rxjs';
import { REQUIRED_FRAMES } from '../biometrics/biometric.model';
import {
  AttendanceListParams,
  CheckInRequest,
  CheckInResponse,
  CloseWindowsRequest,
  CloseWindowsResponse,
  MealAttendance,
  RfidCandidate,
} from './attendance.model';

interface AmbiguousCredentialBody {
  message?: string;
  candidates?: RfidCandidate[];
}

export class AmbiguousCredentialError extends Error {
  readonly candidates: RfidCandidate[];

  constructor(candidates: RfidCandidate[]) {
    super('La credencial corresponde a varios becarios.');
    this.name = 'AmbiguousCredentialError';
    this.candidates = candidates;
  }
}

@Service()
export class AttendanceSvc {
  private readonly api = inject(ApiService);
  private readonly _attendances = signal<MealAttendance[]>([]);
  private readonly _pagination = signal<ApiPagination | null>(null);

  readonly attendances = this._attendances.asReadonly();
  readonly pagination = this._pagination.asReadonly();

  checkIn(tenantId: string, request: CheckInRequest): Observable<ApiResponse<CheckInResponse>> {
    return defer(() =>
      this.api.postFormData<CheckInResponse>(
        `/tenants/${tenantId}/meal-attendances/check-in`,
        this.toCheckInFormData(request),
      ),
    ).pipe(catchError((error: unknown) => throwError(() => this.checkInError(error))));
  }

  fetchAll(
    tenantId: string,
    params: AttendanceListParams = {},
  ): Observable<ApiResponse<MealAttendance[]>> {
    return this.api
      .get<MealAttendance[]>(`/tenants/${tenantId}/meal-attendances`, {
        serviceDate: params.serviceDate,
        mealType: params.mealType,
        status: params.status,
        studentId: params.studentId,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 50,
      })
      .pipe(
        tap((response) => {
          this._attendances.set(response.data ?? []);
          this._pagination.set(response.pagination ?? null);
        }),
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudo cargar el listado de asistencias')),
        ),
      );
  }

  justify(
    attendanceId: string,
    justificationNote: string,
  ): Observable<ApiResponse<MealAttendance>> {
    return this.api
      .patch<MealAttendance>(`/meal-attendances/${attendanceId}/justify`, { justificationNote })
      .pipe(
        tap((response) => this.upsertLocal(response.data)),
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudo justificar la falta')),
        ),
      );
  }

  closeWindows(request: CloseWindowsRequest = {}): Observable<ApiResponse<CloseWindowsResponse>> {
    return this.api
      .post<CloseWindowsResponse>('/internal/attendance/windows/close', request)
      .pipe(
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudieron cerrar las ventanas')),
        ),
      );
  }

  private upsertLocal(attendance: MealAttendance): void {
    this._attendances.update((items) =>
      items.map((item) => (item.id === attendance.id ? attendance : item)),
    );
  }

  private checkInError(error: unknown): Error {
    if (isHttpError(error) && error.status === 409) {
      const body = error.error as AmbiguousCredentialBody | null;
      if (body?.message === 'AMBIGUOUS_CREDENTIAL') {
        return new AmbiguousCredentialError(body.candidates ?? []);
      }
    }
    return apiRequestError(error, 'No se pudo registrar la asistencia');
  }

  private toCheckInFormData(request: CheckInRequest): FormData {
    if (request.frames.length !== REQUIRED_FRAMES) {
      throw new Error(`Se requieren exactamente ${REQUIRED_FRAMES} frames`);
    }

    const formData = new FormData();
    request.frames.forEach((frame, index) => {
      formData.append('frames', frame, `frame-${index}.jpg`);
    });
    if (request.studentId) {
      formData.append('studentId', request.studentId);
    }
    if (request.rfid) {
      formData.append('rfid', request.rfid);
    }
    if (request.mealType) {
      formData.append('mealType', request.mealType);
    }
    return formData;
  }
}
