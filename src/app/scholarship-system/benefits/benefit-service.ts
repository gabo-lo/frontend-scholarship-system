import { inject, Service, signal } from '@angular/core';
import { ApiResponse, ApiService } from '@mean/api';
import { apiRequestError, isBackendUnavailable } from '@mean/helpers';
import { catchError, delay, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TenantSvc } from '../tenants/tenant-service';
import { AssignmentSummary } from '../students/student.model';
import { StudentSvc } from '../students/student-service';
import {
  AssignmentResponse,
  BENEFIT_PERIODS_MOCK,
  BatchAssignmentResult,
  BatchWaitlistResult,
  BenefitPeriod,
  CapacityResponse,
} from './benefit.model';

@Service()
export class BenefitSvc {
  private readonly api = inject(ApiService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly studentSvc = inject(StudentSvc);
  private readonly overrides = new Map<string, number>();
  private readonly _periods = signal<BenefitPeriod[]>(
    BENEFIT_PERIODS_MOCK.map((period) => ({ ...period })),
  );
  private readonly _capacity = signal<CapacityResponse | null>(null);

  readonly periods = this._periods.asReadonly();
  readonly capacity = this._capacity.asReadonly();

  fetchPeriods(): Observable<ApiResponse<BenefitPeriod[]>> {
    if (environment.useMockData) {
      return this.fetchPeriodsMock();
    }

    return this.api.get<BenefitPeriod[]>('/benefit-periods').pipe(
      tap((response) => this._periods.set(response.data ?? [])),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.fetchPeriodsMock();
        }
        return throwError(() =>
          apiRequestError(error, 'No se pudieron cargar los periodos de beca'),
        );
      }),
    );
  }

  fetchCapacity(
    tenantId: string,
    periodId?: string | null,
  ): Observable<ApiResponse<CapacityResponse>> {
    if (environment.useMockData) {
      return this.fetchCapacityMock(tenantId, periodId);
    }

    return this.api
      .get<CapacityResponse>(`/tenants/${tenantId}/capacity`, {
        periodId: periodId ?? undefined,
      })
      .pipe(
        tap((response) => this._capacity.set(response.data)),
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return this.fetchCapacityMock(tenantId, periodId);
          }
          return throwError(() => apiRequestError(error, 'No se pudo cargar la capacidad'));
        }),
      );
  }

  setCapacity(
    tenantId: string,
    periodId: string,
    capacity: number,
  ): Observable<ApiResponse<CapacityResponse>> {
    if (environment.useMockData) {
      return this.setCapacityMock(tenantId, periodId, capacity);
    }

    return this.api
      .put<CapacityResponse>(`/tenants/${tenantId}/periods/${periodId}/capacity`, { capacity })
      .pipe(
        tap((response) => this._capacity.set(response.data)),
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return this.setCapacityMock(tenantId, periodId, capacity);
          }
          return throwError(() => apiRequestError(error, 'No se pudo guardar la capacidad'));
        }),
      );
  }

  deleteCapacity(tenantId: string, periodId: string): Observable<ApiResponse<CapacityResponse>> {
    if (environment.useMockData) {
      return this.deleteCapacityMock(tenantId, periodId);
    }

    return this.api
      .delete<CapacityResponse>(`/tenants/${tenantId}/periods/${periodId}/capacity`)
      .pipe(
        tap((response) => this._capacity.set(response.data)),
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return this.deleteCapacityMock(tenantId, periodId);
          }
          return throwError(() => apiRequestError(error, 'No se pudo eliminar la capacidad'));
        }),
      );
  }

  assignStudent(tenantId: string, studentId: string): Observable<ApiResponse<AssignmentResponse>> {
    if (environment.useMockData) {
      return of({ data: this.mockAssignment(tenantId, studentId, 'ASSIGNED') }).pipe(delay(300));
    }

    return this.api
      .post<AssignmentResponse>(`/tenants/${tenantId}/assignments`, { studentId })
      .pipe(
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return of({ data: this.mockAssignment(tenantId, studentId, 'ASSIGNED') }).pipe(
              delay(300),
            );
          }
          return throwError(() => apiRequestError(error, 'No se pudo asignar la ficha'));
        }),
      );
  }

  waitlistStudent(
    tenantId: string,
    studentId: string,
  ): Observable<ApiResponse<AssignmentResponse>> {
    if (environment.useMockData) {
      return of({ data: this.mockAssignment(tenantId, studentId, 'WAITLIST') }).pipe(delay(300));
    }

    return this.api.post<AssignmentResponse>(`/tenants/${tenantId}/waitlist`, { studentId }).pipe(
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return of({ data: this.mockAssignment(tenantId, studentId, 'WAITLIST') }).pipe(
            delay(300),
          );
        }
        return throwError(() => apiRequestError(error, 'No se pudo poner al estudiante en espera'));
      }),
    );
  }

  assignBatch(
    tenantId: string,
    studentIds: string[],
    overflowToWaitlist: boolean,
  ): Observable<ApiResponse<BatchAssignmentResult>> {
    if (environment.useMockData) {
      studentIds.forEach((studentId) => this.mockAssignment(tenantId, studentId, 'ASSIGNED'));
      return of({
        data: { assigned: studentIds.length, waitlisted: 0, conflicts: [] },
      }).pipe(delay(300));
    }

    return this.api
      .post<BatchAssignmentResult>(`/tenants/${tenantId}/assignments:batch`, {
        studentIds,
        overflowToWaitlist,
      })
      .pipe(
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudieron asignar las fichas')),
        ),
      );
  }

  waitlistBatch(
    tenantId: string,
    studentIds: string[],
  ): Observable<ApiResponse<BatchWaitlistResult>> {
    if (environment.useMockData) {
      studentIds.forEach((studentId) => this.mockAssignment(tenantId, studentId, 'WAITLIST'));
      return of({
        data: { waitlisted: studentIds.length, conflicts: [] },
      }).pipe(delay(300));
    }

    return this.api
      .post<BatchWaitlistResult>(`/tenants/${tenantId}/waitlist:batch`, { studentIds })
      .pipe(
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudo poner a los estudiantes en espera')),
        ),
      );
  }

  updatePeriodSlots(periodId: string, totalSlots: number): Observable<ApiResponse<BenefitPeriod>> {
    if (environment.useMockData) {
      const period = this._periods().find((item) => item.id === periodId);
      const updated: BenefitPeriod = {
        ...(period ??
          this.activePeriod() ?? {
            id: periodId,
            code: '',
            startDate: '',
            endDate: '',
            totalSlots,
            absenceLimit: 6,
            active: true,
            assignedCount: 0,
            availableSlots: totalSlots,
            waitlistCount: 0,
          }),
        totalSlots,
      };
      this._periods.update((periods) =>
        periods.map((item) => (item.id === periodId ? updated : item)),
      );
      return of({ data: updated }).pipe(delay(300));
    }

    return this.api.patch<BenefitPeriod>(`/benefit-periods/${periodId}/slots`, { totalSlots }).pipe(
      tap((response) =>
        this._periods.update((periods) =>
          periods.map((item) => (item.id === response.data.id ? response.data : item)),
        ),
      ),
      catchError((error: unknown) =>
        throwError(() => apiRequestError(error, 'No se pudo guardar el cupo global')),
      ),
    );
  }

  releaseAssignment(
    tenantId: string,
    studentId: string,
  ): Observable<ApiResponse<AssignmentResponse>> {
    if (environment.useMockData) {
      return of({ data: this.mockAssignment(tenantId, studentId, 'RELEASED') }).pipe(delay(300));
    }

    return this.api
      .delete<AssignmentResponse>(`/tenants/${tenantId}/assignments/${studentId}`)
      .pipe(
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return of({ data: this.mockAssignment(tenantId, studentId, 'RELEASED') }).pipe(
              delay(300),
            );
          }
          return throwError(() => apiRequestError(error, 'No se pudo liberar la ficha'));
        }),
      );
  }

  promote(
    tenantId: string,
    studentId?: string | null,
  ): Observable<ApiResponse<AssignmentResponse>> {
    if (environment.useMockData) {
      const target = studentId ?? this.firstWaitlisted(tenantId);
      return of({ data: this.mockAssignment(tenantId, target, 'ASSIGNED') }).pipe(delay(300));
    }

    return this.api
      .post<AssignmentResponse>(`/tenants/${tenantId}/waitlist/promote`, {
        studentId: studentId ?? null,
      })
      .pipe(
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            const target = studentId ?? this.firstWaitlisted(tenantId);
            return of({ data: this.mockAssignment(tenantId, target, 'ASSIGNED') }).pipe(delay(300));
          }
          return throwError(() => apiRequestError(error, 'No se pudo promover de la espera'));
        }),
      );
  }

  activePeriod(): BenefitPeriod | undefined {
    return this._periods().find((period) => period.active) ?? this._periods()[0];
  }

  private fetchPeriodsMock(): Observable<ApiResponse<BenefitPeriod[]>> {
    return of({ data: this._periods() }).pipe(delay(300));
  }

  private fetchCapacityMock(
    tenantId: string,
    periodId?: string | null,
  ): Observable<ApiResponse<CapacityResponse>> {
    const data = this.buildCapacity(tenantId, periodId);
    this._capacity.set(data);
    return of({ data }).pipe(delay(300));
  }

  private setCapacityMock(
    tenantId: string,
    periodId: string,
    capacity: number,
  ): Observable<ApiResponse<CapacityResponse>> {
    this.overrides.set(tenantId, capacity);
    const data = this.buildCapacity(tenantId, periodId);
    this._capacity.set(data);
    return of({ data }).pipe(delay(300));
  }

  private deleteCapacityMock(
    tenantId: string,
    periodId: string,
  ): Observable<ApiResponse<CapacityResponse>> {
    this.overrides.delete(tenantId);
    const data = this.buildCapacity(tenantId, periodId);
    this._capacity.set(data);
    return of({ data }).pipe(delay(300));
  }

  private buildCapacity(tenantId: string, periodId?: string | null): CapacityResponse {
    const period = periodId
      ? this._periods().find((item) => item.id === periodId)
      : this.activePeriod();
    const tenant = this.tenantSvc.findById(tenantId);
    const students = this.studentSvc.students();
    const assignedCount = students.filter(
      (student) =>
        student.assignment?.status === 'ASSIGNED' && student.assignment.tenantId === tenantId,
    ).length;
    const waitlistCount = students.filter(
      (student) =>
        student.assignment?.status === 'WAITLIST' && student.assignment.tenantId === tenantId,
    ).length;
    const capacity = this.overrides.get(tenantId) ?? tenant?.capacity ?? period?.totalSlots ?? 0;
    const globalTotalSlots = period?.totalSlots ?? 0;
    const globalAssignedCount = students.filter(
      (student) => student.assignment?.status === 'ASSIGNED',
    ).length;

    return {
      tenantId,
      periodId: period?.id ?? null,
      periodCode: period?.code ?? null,
      capacity,
      assignedCount,
      availableSlots: Math.max(capacity - assignedCount, 0),
      waitlistCount,
      isOverride: this.overrides.has(tenantId),
      globalTotalSlots,
      globalAssignedCount,
      globalAvailableSlots: Math.max(globalTotalSlots - globalAssignedCount, 0),
    };
  }

  private firstWaitlisted(tenantId: string): string {
    const student = this.studentSvc
      .students()
      .find(
        (item) => item.assignment?.status === 'WAITLIST' && item.assignment.tenantId === tenantId,
      );
    return student?.id ?? '';
  }

  private mockAssignment(
    tenantId: string,
    studentId: string,
    status: AssignmentResponse['status'],
  ): AssignmentResponse {
    const student = this.studentSvc.findById(studentId);
    const tenant = this.tenantSvc.findById(tenantId);
    const period = this.activePeriod();
    const assignment: AssignmentSummary = {
      tenantId,
      tenantName: tenant?.name ?? student?.tenantName ?? '',
      status,
      absenceCount: student?.assignment?.absenceCount ?? 0,
      absenceLimit: period?.absenceLimit ?? 6,
      revokedReason: null,
    };

    this.studentSvc.patchAssignment(studentId, assignment);

    return {
      id: `a-${studentId}`,
      studentId,
      tenantId,
      tenantName: assignment.tenantName,
      benefitPeriodId: period?.id ?? '',
      status,
      absenceCount: assignment.absenceCount,
      revokedReason: null,
    };
  }
}
