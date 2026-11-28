import { inject, Service, signal } from '@angular/core';
import { ApiResponse, ApiService } from '@mean/api';
import { apiRequestError, createMockId, isBackendUnavailable } from '@mean/helpers';
import { catchError, delay, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { TenantSvc } from '../tenants/tenant-service';
import { CreateUserRequest, UpdateUserRequest, User, USERS_MOCK } from './user.model';

@Service()
export class UserSvc {
  private readonly api = inject(ApiService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly passwords = new Map<string, string>();
  private readonly _users = signal<User[]>(USERS_MOCK.map((user) => ({ ...user })));

  readonly users = this._users.asReadonly();

  fetchAll(): Observable<ApiResponse<User[]>> {
    if (environment.useMockData) {
      return this.fetchAllMock();
    }

    return this.api.get<User[]>('/users', { page: 1, pageSize: 100, sortBy: 'username:asc' }).pipe(
      tap((response) => this._users.set(response.data ?? [])),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.fetchAllMock();
        }
        return throwError(() => apiRequestError(error, 'No se pudieron cargar los usuarios'));
      }),
    );
  }

  fetchById(id: string): Observable<ApiResponse<User>> {
    if (environment.useMockData) {
      return this.fetchByIdMock(id);
    }

    return this.api.get<User>(`/users/${id}`).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.fetchByIdMock(id);
        }
        return throwError(() => apiRequestError(error, 'No se encontró el usuario'));
      }),
    );
  }

  create(request: CreateUserRequest): Observable<ApiResponse<User>> {
    if (environment.useMockData) {
      return this.createMock(request);
    }

    return this.api.post<User>('/users', request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.createMock(request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo crear el usuario'));
      }),
    );
  }

  update(id: string, request: UpdateUserRequest): Observable<ApiResponse<User>> {
    if (environment.useMockData) {
      return this.updateMock(id, request);
    }

    return this.api.put<User>(`/users/${id}`, request).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.updateMock(id, request);
        }
        return throwError(() => apiRequestError(error, 'No se pudo actualizar el usuario'));
      }),
    );
  }

  setActive(id: string, active: boolean): Observable<ApiResponse<User>> {
    if (environment.useMockData) {
      return this.setActiveMock(id, active);
    }

    return this.api.patch<User>(`/users/${id}/status`, { active }).pipe(
      tap((response) => this.upsertLocal(response.data)),
      catchError((error: unknown) => {
        if (isBackendUnavailable(error)) {
          return this.setActiveMock(id, active);
        }
        return throwError(() => apiRequestError(error, 'No se pudo cambiar el estado del usuario'));
      }),
    );
  }

  findById(id: string | undefined): User | undefined {
    if (!id) {
      return undefined;
    }
    return this._users().find((user) => user.id === id);
  }

  private upsertLocal(user: User): void {
    this._users.update((users) => {
      const exists = users.some((item) => item.id === user.id);
      return exists ? users.map((item) => (item.id === user.id ? user : item)) : [...users, user];
    });
  }

  private fetchAllMock(): Observable<ApiResponse<User[]>> {
    return of({ data: this._users() }).pipe(delay(300));
  }

  private fetchByIdMock(id: string): Observable<ApiResponse<User>> {
    const user = this.findById(id);
    if (!user) {
      return throwError(() => new Error('No se encontró el usuario')).pipe(delay(300));
    }
    return of({ data: user }).pipe(delay(300));
  }

  private createMock(request: CreateUserRequest): Observable<ApiResponse<User>> {
    if (this.isDuplicate(request.username, request.email)) {
      return throwError(
        () => new Error('Ya existe un usuario con ese nombre de usuario o correo'),
      ).pipe(delay(300));
    }

    const tenant = this.tenantSvc.findById(request.tenantId ?? undefined);
    const user: User = {
      id: createMockId(),
      username: request.username,
      fullName: request.fullName,
      role: request.role,
      tenantId: tenant?.id,
      tenantName: tenant?.name,
      phone: request.phone,
      email: request.email,
      active: request.active,
      createdAt: new Date().toISOString(),
    };

    this._users.update((users) => [...users, user]);
    this.passwords.set(user.id, request.password);
    return of({ data: user }).pipe(delay(400));
  }

  private updateMock(id: string, request: UpdateUserRequest): Observable<ApiResponse<User>> {
    const existing = this.findById(id);
    if (!existing) {
      return throwError(() => new Error('No se encontró el usuario')).pipe(delay(300));
    }
    if (this.isDuplicate(request.username, request.email, id)) {
      return throwError(
        () => new Error('Ya existe un usuario con ese nombre de usuario o correo'),
      ).pipe(delay(300));
    }

    const tenant = this.tenantSvc.findById(request.tenantId ?? undefined);
    const updated: User = {
      ...existing,
      username: request.username,
      fullName: request.fullName,
      role: request.role,
      tenantId: tenant?.id,
      tenantName: tenant?.name,
      phone: request.phone,
      email: request.email,
      active: request.active,
    };

    this.upsertLocal(updated);
    if (request.password) {
      this.passwords.set(id, request.password);
    }
    return of({ data: updated }).pipe(delay(400));
  }

  private setActiveMock(id: string, active: boolean): Observable<ApiResponse<User>> {
    const user = this.findById(id);
    if (!user) {
      return throwError(() => new Error('No se encontró el usuario')).pipe(delay(300));
    }

    const updated: User = { ...user, active };
    this.upsertLocal(updated);
    return of({ data: updated }).pipe(delay(300));
  }

  private isDuplicate(username: string, email: string, currentId?: string): boolean {
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    return this._users().some(
      (user) =>
        user.id !== currentId &&
        (user.username.toLowerCase() === normalizedUsername ||
          user.email.toLowerCase() === normalizedEmail),
    );
  }
}
