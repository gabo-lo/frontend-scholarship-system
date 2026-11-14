import { inject, Service, signal } from '@angular/core';
import { ApiResponse } from '@mean/api';
import { createMockId } from '@mean/helpers';
import { delay, Observable, of, throwError } from 'rxjs';
import { TenantSvc } from '../tenants/tenant-service';
import { CreateUserRequest, UpdateUserRequest, User, USERS_MOCK } from './user.model';

// Mock service: keeps the API-shaped observables so it can be swapped for the
// real backend (ApiService) without touching the components.
@Service()
export class UserSvc {
  private readonly tenantSvc = inject(TenantSvc);
  private readonly passwords = new Map<string, string>();
  private readonly _users = signal<User[]>(USERS_MOCK.map((user) => ({ ...user })));

  readonly users = this._users.asReadonly();

  fetchAll(): Observable<ApiResponse<User[]>> {
    return of({ data: this._users() }).pipe(delay(300));
  }

  fetchById(id: string): Observable<ApiResponse<User>> {
    const user = this.findById(id);
    if (!user) {
      return throwError(() => new Error('No se encontró el usuario')).pipe(delay(300));
    }
    return of({ data: user }).pipe(delay(300));
  }

  create(request: CreateUserRequest): Observable<ApiResponse<User>> {
    if (this.isDuplicate(request.username, request.email)) {
      return throwError(
        () => new Error('Ya existe un usuario con ese nombre de usuario o correo'),
      ).pipe(delay(300));
    }

    const tenant = this.tenantSvc.findById(request.tenantId);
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

  update(id: string, request: UpdateUserRequest): Observable<ApiResponse<User>> {
    const existing = this.findById(id);
    if (!existing) {
      return throwError(() => new Error('No se encontró el usuario')).pipe(delay(300));
    }
    if (this.isDuplicate(request.username, request.email, id)) {
      return throwError(
        () => new Error('Ya existe un usuario con ese nombre de usuario o correo'),
      ).pipe(delay(300));
    }

    const tenant = this.tenantSvc.findById(request.tenantId);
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

    this._users.update((users) => users.map((user) => (user.id === id ? updated : user)));
    if (request.password) {
      this.passwords.set(id, request.password);
    }
    return of({ data: updated }).pipe(delay(400));
  }

  findById(id: string | undefined): User | undefined {
    if (!id) {
      return undefined;
    }
    return this._users().find((user) => user.id === id);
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
