import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '@mean/auth';
import { PageHeader, Table, ToastService } from '@mean/shared';
import { TenantSvc } from '../tenants/tenant-service';
import { StudentSvc } from '../students/student-service';
import { BenefitSvc } from './benefit-service';
import { BENEFIT_PERIOD_COLUMNS } from './benefit.model';

@Component({
  selector: 'app-benefits',
  imports: [
    PageHeader,
    Table,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './benefits.html',
  styleUrl: './benefits.scss',
})
export class Benefits implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly studentSvc = inject(StudentSvc);
  private readonly benefitSvc = inject(BenefitSvc);

  readonly periods = this.benefitSvc.periods;
  readonly capacity = this.benefitSvc.capacity;
  readonly students = this.studentSvc.options;
  readonly columns = BENEFIT_PERIOD_COLUMNS;
  readonly canManage = computed(() => this.authService.hasAnyRole(['Superadmin', 'Admin']));

  readonly tenants = computed(() => {
    if (this.authService.hasRole('Superadmin')) {
      return this.tenantSvc.options();
    }
    const user = this.authService.currentUser();
    return user?.tenantId
      ? [{ value: user.tenantId, label: user.tenantName ?? 'Mi cafetería' }]
      : [];
  });

  readonly selectedTenant = signal('');
  readonly selectedPeriod = signal('');
  readonly capacityValue = signal(0);
  readonly selectedStudent = signal('');

  ngOnInit(): void {
    this.loadPeriods();
    this.loadStudents();

    if (this.authService.hasRole('Superadmin')) {
      this.tenantSvc
        .fetchAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.initializeSelection(),
          error: () => this.initializeSelection(),
        });
      return;
    }

    this.initializeSelection();
  }

  protected onTenantChange(tenantId: string): void {
    this.selectedTenant.set(tenantId);
    this.loadCapacity();
  }

  protected onPeriodChange(periodId: string): void {
    this.selectedPeriod.set(periodId);
    this.loadCapacity();
  }

  protected saveCapacity(): void {
    const tenantId = this.selectedTenant();
    const periodId = this.selectedPeriod();
    if (!tenantId || !periodId) {
      this.toastService.warning('Datos incompletos', 'Selecciona una cafetería y un periodo.');
      return;
    }

    this.benefitSvc
      .setCapacity(tenantId, periodId, this.capacityValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () =>
          this.toastService.success('Capacidad guardada', 'La configuración quedó registrada.'),
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo guardar la capacidad',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected clearCapacity(): void {
    const tenantId = this.selectedTenant();
    const periodId = this.selectedPeriod();
    if (!tenantId || !periodId) {
      return;
    }

    this.benefitSvc
      .deleteCapacity(tenantId, periodId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () =>
          this.toastService.success('Configuración eliminada', 'Se usa la capacidad por defecto.'),
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo eliminar la capacidad',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected assign(): void {
    const tenantId = this.selectedTenant();
    const studentId = this.selectedStudent();
    if (!tenantId || !studentId) {
      this.toastService.warning('Datos incompletos', 'Selecciona una cafetería y un estudiante.');
      return;
    }

    this.benefitSvc
      .assignStudent(tenantId, studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onAssignmentSuccess('Ficha asignada al estudiante.'),
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo asignar la ficha',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected release(): void {
    const tenantId = this.selectedTenant();
    const studentId = this.selectedStudent();
    if (!tenantId || !studentId) {
      this.toastService.warning('Datos incompletos', 'Selecciona una cafetería y un estudiante.');
      return;
    }

    this.benefitSvc
      .releaseAssignment(tenantId, studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onAssignmentSuccess('La ficha del estudiante quedó liberada.'),
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo liberar la ficha',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected promote(): void {
    const tenantId = this.selectedTenant();
    if (!tenantId) {
      this.toastService.warning('Datos incompletos', 'Selecciona una cafetería.');
      return;
    }

    this.benefitSvc
      .promote(tenantId, this.selectedStudent() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onAssignmentSuccess('Se promovió al siguiente de la lista de espera.'),
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo promover la ficha',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  private onAssignmentSuccess(message: string): void {
    this.toastService.success('Ficha actualizada', message);
    this.studentSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
    this.loadCapacity();
  }

  private loadPeriods(): void {
    this.benefitSvc
      .fetchPeriods()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const active = this.benefitSvc.activePeriod();
          if (active) {
            this.selectedPeriod.set(active.id);
          }
          this.initializeSelection();
        },
        error: () =>
          this.toastService.error('No se pudieron cargar los periodos', 'Intenta de nuevo.'),
      });
  }

  private loadStudents(): void {
    this.studentSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  private initializeSelection(): void {
    if (!this.selectedTenant()) {
      const first = this.tenants()[0];
      if (first) {
        this.selectedTenant.set(String(first.value));
      }
    }
    this.loadCapacity();
  }

  private loadCapacity(): void {
    const tenantId = this.selectedTenant();
    if (!tenantId) {
      return;
    }

    this.benefitSvc
      .fetchCapacity(tenantId, this.selectedPeriod() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.capacityValue.set(response.data.capacity),
        error: () => undefined,
      });
  }
}
