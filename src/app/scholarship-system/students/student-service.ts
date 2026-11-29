import { computed, inject, Service, signal } from '@angular/core';
import { ApiPagination, ApiResponse, ApiService } from '@mean/api';
import { apiRequestError, createMockId, isBackendUnavailable } from '@mean/helpers';
import { FormFieldOption } from '@mean/shared';
import { catchError, delay, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TenantSvc } from '../tenants/tenant-service';
import {
  ASSIGNMENT_STATUS_LABELS,
  AssignmentFilterStatus,
  AssignmentSummary,
  CredentialResponse,
  CreateStudentRequest,
  STUDENTS_MOCK,
  Student,
  UpdateStudentRequest,
} from './student.model';

export interface StudentListParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  status?: AssignmentFilterStatus | null;
  search?: string | null;
}

@Service()
export class StudentSvc {
  private readonly api = inject(ApiService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly rfid = new Map<string, string>();
  private readonly _students = signal<Student[]>(STUDENTS_MOCK.map((student) => ({ ...student })));
  private readonly _pagination = signal<ApiPagination | null>(null);

  readonly students = this._students.asReadonly();
  readonly pagination = this._pagination.asReadonly();
  readonly options = computed<FormFieldOption[]>(() =>
    this._students().map((student) => ({
      value: student.id,
      label: `${student.studentNumber} · ${student.fullName} · ${
        student.assignment ? ASSIGNMENT_STATUS_LABELS[student.assignment.status] : 'Sin ficha'
      }`,
    })),
  );

  fetchAll(params: StudentListParams = {}): Observable<ApiResponse<Student[]>> {
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 100;
    const sortBy = params.sortBy ?? 'studentNumber:asc';
    const status = params.status ?? null;
    const search = params.search?.trim() || null;

    if (environment.useMockData) {
      return this.fetchAllMock({ page, pageSize, sortBy, status, search });
    }

    return this.api
      .get<Student[]>('/students', {
        page,
        pageSize,
        sortBy,
        assignmentStatus: status ?? undefined,
        search: search ?? undefined,
      })
      .pipe(
        tap((response) => {
          this._students.set(response.data ?? []);
          this._pagination.set(response.pagination ?? null);
        }),
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudieron cargar los estudiantes')),
        ),
      );
  }

  fetchById(id: string): Observable<ApiResponse<Student>> {
    if (environment.useMockData) {
      return this.fetchByIdMock(id);
    }

    return this.api.get<Student>(`/students/${id}`).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) =>
        throwError(() => apiRequestError(error, 'No se encontró el estudiante')),
      ),
    );
  }

  create(request: CreateStudentRequest): Observable<ApiResponse<Student>> {
    if (environment.useMockData) {
      return this.createMock(request);
    }

    return this.api.post<Student>('/students', request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.createMock(request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo crear el estudiante'));
      }),
    );
  }

  update(id: string, request: UpdateStudentRequest): Observable<ApiResponse<Student>> {
    if (environment.useMockData) {
      return this.updateMock(id, request);
    }

    return this.api.put<Student>(`/students/${id}`, request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.updateMock(id, request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo actualizar el estudiante'));
      }),
    );
  }

  setActive(id: string, active: boolean): Observable<ApiResponse<Student>> {
    if (environment.useMockData) {
      return this.setActiveMock(id, active);
    }

    return this.api.patch<Student>(`/students/${id}/status`, { active }).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.setActiveMock(id, active);
        }
        return throwError(() =>
          apiRequestError(error, 'No se pudo cambiar el estado del estudiante'),
        );
      }),
    );
  }

  setCredential(id: string, credential: string): Observable<ApiResponse<CredentialResponse>> {
    if (environment.useMockData) {
      return this.setCredentialMock(id, credential);
    }

    return this.api
      .put<CredentialResponse>(`/students/${id}/credential`, { rfid: credential })
      .pipe(
        tap((response) => this.patchCredentialLocal(id, response.data.rfidMasked)),
        catchError((error: unknown) => {
          if (isBackendUnavailable(error)) {
            return this.setCredentialMock(id, credential);
          }
          return throwError(() => apiRequestError(error, 'No se pudo asignar la credencial'));
        }),
      );
  }

  deleteCredential(id: string): Observable<ApiResponse<CredentialResponse>> {
    if (environment.useMockData) {
      return this.deleteCredentialMock(id);
    }

    return this.api.delete<CredentialResponse>(`/students/${id}/credential`).pipe(
      tap((response) => this.patchCredentialLocal(id, response.data.rfidMasked)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.deleteCredentialMock(id);
        }
        return throwError(() => apiRequestError(error, 'No se pudo eliminar la credencial'));
      }),
    );
  }

  findById(id: string | undefined): Student | undefined {
    if (!id) {
      return undefined;
    }
    return this._students().find((student) => student.id === id);
  }

  patchAssignment(studentId: string, assignment: AssignmentSummary | null): void {
    this._students.update((students) =>
      students.map((student) => (student.id === studentId ? { ...student, assignment } : student)),
    );
  }

  private fetchAllMock(params: Required<StudentListParams>): Observable<ApiResponse<Student[]>> {
    const term = params.search?.toLowerCase() ?? '';
    const students = this._students().filter((student) => {
      const statusMatches =
        !params.status ||
        (params.status === 'UNASSIGNED'
          ? !student.assignment
          : student.assignment?.status === params.status);
      const searchMatches =
        !term ||
        student.studentNumber.toLowerCase().includes(term) ||
        student.fullName.toLowerCase().includes(term) ||
        (student.rfidMasked ?? '').toLowerCase().includes(term);
      return statusMatches && searchMatches;
    });
    const pagination: ApiPagination = {
      page: params.page,
      pageSize: params.pageSize,
      sortBy: params.sortBy,
      sortDirection: 'ASC',
      totalElements: students.length,
      totalPages: Math.max(1, Math.ceil(students.length / params.pageSize)),
    };
    this._pagination.set(pagination);
    return of({ data: students, pagination }).pipe(delay(300));
  }

  private fetchByIdMock(id: string): Observable<ApiResponse<Student>> {
    const student = this.findById(id);
    if (!student) {
      return throwError(() => new Error('No se encontró el estudiante')).pipe(delay(300));
    }
    return of({ data: student }).pipe(delay(300));
  }

  private createMock(request: CreateStudentRequest): Observable<ApiResponse<Student>> {
    if (this.isDuplicate(request.studentNumber)) {
      return throwError(() => new Error('Ya existe un estudiante con esa matrícula')).pipe(
        delay(300),
      );
    }

    const tenant = this.tenantSvc.findById(request.tenantId ?? undefined);
    const student: Student = {
      id: createMockId(),
      studentNumber: request.studentNumber,
      fullName: request.fullName,
      tenantId: tenant?.id ?? null,
      tenantName: tenant?.name ?? null,
      programCode: request.programCode ?? null,
      rfidMasked: null,
      assignment: null,
      active: request.active,
      createdAt: new Date().toISOString(),
    };

    this._students.update((students) => [...students, student]);
    return of({ data: student }).pipe(delay(400));
  }

  private updateMock(id: string, request: UpdateStudentRequest): Observable<ApiResponse<Student>> {
    const existing = this.findById(id);
    if (!existing) {
      return throwError(() => new Error('No se encontró el estudiante')).pipe(delay(300));
    }
    if (this.isDuplicate(request.studentNumber, id)) {
      return throwError(() => new Error('Ya existe un estudiante con esa matrícula')).pipe(
        delay(300),
      );
    }

    const tenant = this.tenantSvc.findById(request.tenantId ?? undefined);
    const updated: Student = {
      ...existing,
      studentNumber: request.studentNumber,
      fullName: request.fullName,
      tenantId: tenant?.id ?? null,
      tenantName: tenant?.name ?? null,
      programCode: request.programCode ?? null,
      active: request.active,
    };

    this.upsertLocal(updated);
    return of({ data: updated }).pipe(delay(400));
  }

  private setActiveMock(id: string, active: boolean): Observable<ApiResponse<Student>> {
    const student = this.findById(id);
    if (!student) {
      return throwError(() => new Error('No se encontró el estudiante')).pipe(delay(300));
    }

    const updated: Student = { ...student, active };
    this.upsertLocal(updated);
    return of({ data: updated }).pipe(delay(300));
  }

  private setCredentialMock(
    id: string,
    credential: string,
  ): Observable<ApiResponse<CredentialResponse>> {
    const student = this.findById(id);
    if (!student) {
      return throwError(() => new Error('No se encontró el estudiante')).pipe(delay(300));
    }

    this.rfid.set(id, credential);
    const data: CredentialResponse = { rfidMasked: maskRfid(credential) };
    this.patchCredentialLocal(id, data.rfidMasked);
    return of({ data }).pipe(delay(300));
  }

  private deleteCredentialMock(id: string): Observable<ApiResponse<CredentialResponse>> {
    const student = this.findById(id);
    if (!student) {
      return throwError(() => new Error('No se encontró el estudiante')).pipe(delay(300));
    }

    this.rfid.delete(id);
    const data: CredentialResponse = { rfidMasked: null };
    this.patchCredentialLocal(id, null);
    return of({ data }).pipe(delay(300));
  }

  private patchCredentialLocal(id: string, rfidMasked: string | null): void {
    this._students.update((students) =>
      students.map((student) => (student.id === id ? { ...student, rfidMasked } : student)),
    );
  }

  private upsertLocal(student: Student): void {
    this._students.update((students) => {
      const exists = students.some((item) => item.id === student.id);
      return exists
        ? students.map((item) => (item.id === student.id ? student : item))
        : [...students, student];
    });
  }

  private isDuplicate(studentNumber: string, currentId?: string): boolean {
    const normalized = studentNumber.trim().toLowerCase();
    return this._students().some(
      (student) => student.id !== currentId && student.studentNumber.toLowerCase() === normalized,
    );
  }
}

function maskRfid(value: string): string {
  return value.length <= 4 ? value : `**${value.slice(-4)}`;
}
