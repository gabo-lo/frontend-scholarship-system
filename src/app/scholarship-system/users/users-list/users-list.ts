import { Component, computed, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { AuthService, Role } from '@mean/auth';
import { PageHeader, Table, TableAction, TableColumn, ToastService } from '@mean/shared';
import { TenantSvc } from '../../tenants/tenant-service';
import { User } from '../user.model';
import { UserSvc } from '../user-service';
import { USER_COLUMNS } from './users-list.model';

@Component({
  selector: 'app-users-list',
  imports: [
    PageHeader,
    Table,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatSelectModule,
    FormsModule,
  ],
  templateUrl: './users-list.html',
  styleUrl: './users-list.scss',
})
export class UsersList implements OnInit {
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly userSvc = inject(UserSvc);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly users = signal<User[]>([]);
  readonly tenants = this.tenantSvc.tenants;

  readonly selectedTenant = signal<string>('all');
  readonly selectedRole = signal<string>('all');
  readonly selectedStatus = signal<string>('all');

  readonly isSuperadmin = computed(() => this.authService.hasRole('Superadmin'));

  readonly filteredUsers = computed(() => {
    let result = this.users();
    if (this.selectedTenant() !== 'all') {
      result = result.filter((user) => user.tenantId === this.selectedTenant());
    }
    if (this.selectedRole() !== 'all') {
      result = result.filter((user) => user.role === (this.selectedRole() as Role));
    }
    if (this.selectedStatus() !== 'all') {
      const active = this.selectedStatus() === 'active';
      result = result.filter((user) => user.active === active);
    }
    return result;
  });

  readonly columns: TableColumn<User>[] = USER_COLUMNS;

  readonly actions = computed<TableAction<User>[]>(() => [
    {
      icon: 'edit',
      tooltip: 'Editar',
      color: 'primary',
      action: (row) => this.editUser(row),
    },
    {
      icon: 'toggle_on',
      tooltip: 'Cambiar estado',
      color: 'accent',
      action: (row) => this.toggleStatus(row),
    },
  ]);

  ngOnInit(): void {
    this.loadUsers();
    if (this.isSuperadmin()) {
      this.loadTenants();
    }
  }

  private loadTenants(): void {
    this.tenantSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  private loadUsers(): void {
    this.loading.set(true);
    this.userSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.users.set(response.data);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.toastService.error('No se pudieron cargar los usuarios', 'Intenta de nuevo.');
        },
      });
  }

  protected newUser(): void {
    void this.router.navigate(['/users/new']);
  }

  private editUser(user: User): void {
    if (!this.isSuperadmin() && user.role === 'Superadmin') {
      this.toastService.warning(
        'Acción no permitida',
        'Solo un superadministrador puede editar a otro superadministrador',
      );
      return;
    }
    void this.router.navigate(['/users', user.id, 'edit']);
  }

  private toggleStatus(user: User): void {
    if (!this.isSuperadmin() && user.role === 'Superadmin') {
      this.toastService.warning(
        'Acción no permitida',
        'Solo un superadministrador puede cambiar el estado de otro superadministrador',
      );
      return;
    }

    const active = !user.active;
    this.userSvc
      .setActive(user.id, active)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const message = active ? 'activado' : 'desactivado';
          this.toastService.success(
            'Estado actualizado',
            `Usuario ${user.username} ${message} correctamente.`,
          );
        },
        error: (error: unknown) => {
          this.toastService.error(
            'No se pudo cambiar el estado',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
        },
      });
  }
}
