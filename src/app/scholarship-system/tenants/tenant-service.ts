import { computed, Service, signal } from '@angular/core';
import { ApiResponse } from '@mean/api';
import { createMockId } from '@mean/helpers';
import { FormFieldOption } from '@mean/shared';
import { delay, Observable, of, throwError } from 'rxjs';
import { CreateTenantRequest, TENANTS_MOCK, Tenant, UpdateTenantRequest } from './tenant.model';

// Mock service: keeps the API-shaped observables so it can be swapped for the
// real backend (ApiService) without touching the components.
@Service()
export class TenantSvc {
  private readonly _tenants = signal<Tenant[]>(TENANTS_MOCK.map((tenant) => ({ ...tenant })));

  readonly tenants = this._tenants.asReadonly();
  readonly options = computed<FormFieldOption[]>(() =>
    this._tenants().map((tenant) => ({ value: tenant.id, label: tenant.name })),
  );

  fetchAll(): Observable<ApiResponse<Tenant[]>> {
    return of({ data: this._tenants() }).pipe(delay(300));
  }

  fetchById(id: string): Observable<ApiResponse<Tenant>> {
    const tenant = this.findById(id);
    if (!tenant) {
      return throwError(() => new Error('No se encontró la cafetería')).pipe(delay(300));
    }
    return of({ data: tenant }).pipe(delay(300));
  }

  create(request: CreateTenantRequest): Observable<ApiResponse<Tenant>> {
    if (this.isDuplicateFolio(request.folio)) {
      return throwError(() => new Error('Ya existe una cafetería con ese folio')).pipe(delay(300));
    }

    const tenant: Tenant = {
      ...request,
      id: createMockId(),
      createdAt: new Date().toISOString(),
    };

    this._tenants.update((tenants) => [...tenants, tenant]);
    return of({ data: tenant }).pipe(delay(400));
  }

  update(id: string, request: UpdateTenantRequest): Observable<ApiResponse<Tenant>> {
    const existing = this.findById(id);
    if (!existing) {
      return throwError(() => new Error('No se encontró la cafetería')).pipe(delay(300));
    }
    if (this.isDuplicateFolio(request.folio, id)) {
      return throwError(() => new Error('Ya existe una cafetería con ese folio')).pipe(delay(300));
    }

    const updated: Tenant = { ...existing, ...request };
    this._tenants.update((tenants) =>
      tenants.map((tenant) => (tenant.id === id ? updated : tenant)),
    );
    return of({ data: updated }).pipe(delay(400));
  }

  setActive(id: string, active: boolean): void {
    this._tenants.update((tenants) =>
      tenants.map((tenant) => (tenant.id === id ? { ...tenant, active } : tenant)),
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

  private isDuplicateFolio(folio: string, currentId?: string): boolean {
    const normalized = folio.trim().toLowerCase();
    return this._tenants().some(
      (tenant) => tenant.id !== currentId && tenant.folio.toLowerCase() === normalized,
    );
  }
}
