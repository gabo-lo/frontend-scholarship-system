import { Component, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { PageHeader, Table, TableAction, TableColumn, ToastService } from '@mean/shared';
import { Tenant } from '../tenant.model';
import { TenantSvc } from '../tenant-service';
import { TENANT_COLUMNS } from './tenants-list.model';

@Component({
  selector: 'app-tenants-list',
  imports: [PageHeader, Table, MatButtonModule, MatIconModule],
  templateUrl: './tenants-list.html',
  styleUrl: './tenants-list.scss',
})
export class TenantsList implements OnInit {
  private readonly router = inject(Router);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly toastService = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly tenants = this.tenantSvc.tenants;

  readonly columns: TableColumn<Tenant>[] = TENANT_COLUMNS;

  readonly actions: TableAction<Tenant>[] = [
    {
      icon: 'edit',
      tooltip: 'Editar',
      color: 'primary',
      action: (row) => this.editTenant(row),
    },
    {
      icon: 'toggle_on',
      tooltip: 'Cambiar estado',
      color: 'accent',
      action: (row) => this.toggleStatus(row),
    },
  ];

  ngOnInit(): void {
    this.loadTenants();
  }

  private loadTenants(): void {
    this.loading.set(true);
    this.tenantSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loading.set(false),
        error: () => {
          this.loading.set(false);
          this.toastService.error('No se pudieron cargar las cafeterías', 'Intenta de nuevo.');
        },
      });
  }

  protected newTenant(): void {
    void this.router.navigate(['/tenants/new']);
  }

  private editTenant(tenant: Tenant): void {
    void this.router.navigate(['/tenants', tenant.id, 'edit']);
  }

  private toggleStatus(tenant: Tenant): void {
    const newStatus = !tenant.active;
    this.tenantSvc
      .setActive(tenant.id, newStatus)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const message = newStatus ? 'activada' : 'desactivada';
          this.toastService.success(
            'Estado actualizado',
            `Cafetería ${tenant.name} ${message} correctamente.`,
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
