import { computed, inject, Service, signal } from '@angular/core';
import { ApiResponse, ApiService } from '@mean/api';
import { apiRequestError, createMockId, isBackendUnavailable } from '@mean/helpers';
import { FormFieldOption } from '@mean/shared';
import { catchError, delay, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CreateTenantRequest,
  DEFAULT_TENANT_TIMEZONE,
  TENANTS_MOCK,
  Tenant,
  UpdateTenantRequest,
} from './tenant.model';

@Service()
export class TenantSvc {
  private readonly api = inject(ApiService);
  private readonly _tenants = signal<Tenant[]>(TENANTS_MOCK.map((tenant) => ({ ...tenant })));

  readonly tenants = this._tenants.asReadonly();
  readonly options = computed<FormFieldOption[]>(() =>
    this._tenants().map((tenant) => ({ value: tenant.id, label: tenant.name })),
  );

  fetchAll(): Observable<ApiResponse<Tenant[]>> {
    if (environment.useMockData) {
      return this.fetchAllMock();
    }

    return this.api.get<Tenant[]>('/tenants', { page: 1, pageSize: 100, sortBy: 'name:asc' }).pipe(
      tap((response) => this._tenants.set(response.data ?? [])),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.fetchAllMock();
        }
        return throwError(() => apiRequestError(error, 'No se pudieron cargar las cafeterías'));
      }),
    );
  }

  fetchById(id: string): Observable<ApiResponse<Tenant>> {
    if (environment.useMockData) {
      return this.fetchByIdMock(id);
    }

    return this.api.get<Tenant>(`/tenants/${id}`).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.fetchByIdMock(id);
        }
        return throwError(() => apiRequestError(error, 'No se encontró la cafetería'));
      }),
    );
  }

  create(request: CreateTenantRequest): Observable<ApiResponse<Tenant>> {
    if (environment.useMockData) {
      return this.createMock(request);
    }

    return this.api.post<Tenant>('/tenants', request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.createMock(request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo crear la cafetería'));
      }),
    );
  }

  update(id: string, request: UpdateTenantRequest): Observable<ApiResponse<Tenant>> {
    if (environment.useMockData) {
      return this.updateMock(id, request);
    }

    return this.api.put<Tenant>(`/tenants/${id}`, request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.updateMock(id, request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo actualizar la cafetería'));
      }),
    );
  }

  setActive(id: string, active: boolean): Observable<ApiResponse<Tenant>> {
    if (environment.useMockData) {
      return this.setActiveMock(id, active);
    }

    return this.api.patch<Tenant>(`/tenants/${id}/status`, { active }).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.setActiveMock(id, active);
        }
        return throwError(() =>
          apiRequestError(error, 'No se pudo cambiar el estado de la cafetería'),
        );
      }),
    );
  }

  findById(id: string | undefined): Tenant | undefined {
    if (!id) {
      return undefined;
    }
    return this._tenants().find((tenant) => tenant.id === id);
  }

  nameFor(id: string | undefined): string | undefined {
    return this.findById(id)?.name;
  }

  private fetchAllMock(): Observable<ApiResponse<Tenant[]>> {
    return of({ data: this._tenants() }).pipe(delay(300));
  }

  private fetchByIdMock(id: string): Observable<ApiResponse<Tenant>> {
    const tenant = this.findById(id);
    if (!tenant) {
      return throwError(() => new Error('No se encontró la cafetería')).pipe(delay(300));
    }
    return of({ data: tenant }).pipe(delay(300));
  }

  private createMock(request: CreateTenantRequest): Observable<ApiResponse<Tenant>> {
    if (this.isDuplicate(request.folio, request.name)) {
      return throwError(() => new Error('Ya existe una cafetería con ese folio o nombre')).pipe(
        delay(300),
      );
    }

    const tenant: Tenant = {
      ...request,
      id: createMockId(),
      capacity: request.capacity ?? 0,
      timezone: request.timezone ?? DEFAULT_TENANT_TIMEZONE,
      assignedCount: 0,
      availableSlots: request.capacity ?? 0,
      waitlistCount: 0,
      periodCode: null,
      createdAt: new Date().toISOString(),
    };

    this._tenants.update((tenants) => [...tenants, tenant]);
    return of({ data: tenant }).pipe(delay(400));
  }

  private updateMock(id: string, request: UpdateTenantRequest): Observable<ApiResponse<Tenant>> {
    const existing = this.findById(id);
    if (!existing) {
      return throwError(() => new Error('No se encontró la cafetería')).pipe(delay(300));
    }
    if (this.isDuplicate(request.folio, request.name, id)) {
      return throwError(() => new Error('Ya existe una cafetería con ese folio o nombre')).pipe(
        delay(300),
      );
    }

    const updated: Tenant = { ...existing, ...request };
    this.upsertLocal(updated);
    return of({ data: updated }).pipe(delay(400));
  }

  private setActiveMock(id: string, active: boolean): Observable<ApiResponse<Tenant>> {
    const tenant = this.findById(id);
    if (!tenant) {
      return throwError(() => new Error('No se encontró la cafetería')).pipe(delay(300));
    }

    const updated: Tenant = { ...tenant, active };
    this.upsertLocal(updated);
    return of({ data: updated }).pipe(delay(300));
  }

  private upsertLocal(tenant: Tenant): void {
    this._tenants.update((tenants) => {
      const exists = tenants.some((item) => item.id === tenant.id);
      return exists
        ? tenants.map((item) => (item.id === tenant.id ? tenant : item))
        : [...tenants, tenant];
    });
  }

  private isDuplicate(folio: string, name: string, currentId?: string): boolean {
    const normalizedFolio = folio.trim().toLowerCase();
    const normalizedName = name.trim().toLowerCase();
    return this._tenants().some(
      (tenant) =>
        tenant.id !== currentId &&
        (tenant.folio.toLowerCase() === normalizedFolio ||
          tenant.name.toLowerCase() === normalizedName),
    );
  }
}
