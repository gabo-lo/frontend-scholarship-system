import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '@mean/auth';
import { Autofocus, PageHeader, Table, ToastService } from '@mean/shared';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { TenantSvc } from '../tenants/tenant-service';
import { StudentSvc } from '../students/student-service';
import { BenefitSvc } from './benefit-service';
import { BatchConflict, BENEFIT_PERIOD_COLUMNS } from './benefit.model';

@Component({
  selector: 'app-benefits',
  imports: [
    Autofocus,
    PageHeader,
    Table,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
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
  readonly canManageGlobalSlots = computed(() => this.authService.hasRole('Superadmin'));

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
  readonly globalSlotsValue = signal(0);
  readonly selectedStudent = signal('');
  readonly selectedStudentIds = signal<string[]>([]);
  readonly overflowToWaitlist = signal(false);
  readonly studentSearch = signal('');
  private readonly studentSearchInput$ = new Subject<string>();

  ngOnInit(): void {
    this.studentSearchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.loadStudents(value));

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
        next: () => {
          this.toastService.success('Capacidad guardada', 'La configuración quedó registrada.');
          this.loadCapacity();
        },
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
        next: () => {
          this.toastService.success('Configuración eliminada', 'Se usa la capacidad por defecto.');
          this.loadCapacity();
        },
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo eliminar la capacidad',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected onStudentSearch(value: string): void {
    this.studentSearch.set(value);
    this.selectedStudent.set('');
    this.selectedStudentIds.set([]);
    this.studentSearchInput$.next(value);
  }

  protected assignSelected(): void {
    const tenantId = this.selectedTenant();
    const studentIds = this.selectedStudentIds();
    if (!tenantId || studentIds.length === 0) {
      this.toastService.warning(
        'Datos incompletos',
        'Selecciona una cafetería y al menos un estudiante.',
      );
      return;
    }

    this.benefitSvc
      .assignBatch(tenantId, studentIds, this.overflowToWaitlist())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const result = response.data;
          this.toastService.success(
            'Fichas actualizadas',
            `Asignadas: ${result.assigned} · En espera: ${result.waitlisted}${this.conflictMessage(result.conflicts)}`,
          );
          this.selectedStudentIds.set([]);
          this.refreshAfterChange();
        },
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudieron asignar las fichas',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected waitlistSelected(): void {
    const tenantId = this.selectedTenant();
    const studentIds = this.selectedStudentIds();
    if (!tenantId || studentIds.length === 0) {
      this.toastService.warning(
        'Datos incompletos',
        'Selecciona una cafetería y al menos un estudiante.',
      );
      return;
    }

    this.benefitSvc
      .waitlistBatch(tenantId, studentIds)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const result = response.data;
          this.toastService.success(
            'Lista de espera actualizada',
            `En espera: ${result.waitlisted}${this.conflictMessage(result.conflicts)}`,
          );
          this.selectedStudentIds.set([]);
          this.refreshAfterChange();
        },
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo actualizar la lista de espera',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          ),
      });
  }

  protected saveGlobalSlots(): void {
    const periodId = this.selectedPeriod();
    if (!periodId) {
      this.toastService.warning('Datos incompletos', 'Selecciona un periodo.');
      return;
    }

    this.benefitSvc
      .updatePeriodSlots(periodId, this.globalSlotsValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastService.success(
            'Cupo global guardado',
            'El total de fichas quedó actualizado.',
          );
          this.loadPeriods();
          this.loadCapacity();
        },
        error: (error: unknown) =>
          this.toastService.error(
            'No se pudo guardar el cupo global',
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
    this.refreshAfterChange();
  }

  private refreshAfterChange(): void {
    this.loadStudents(this.studentSearch());
    this.loadCapacity();
  }

  private conflictMessage(conflicts: BatchConflict[]): string {
    if (conflicts.length === 0) {
      return '';
    }
    const labels: Record<string, string> = {
      NOT_FOUND: 'No encontrado',
      INACTIVE: 'Inactivo',
      ALREADY_ASSIGNED: 'Ya tiene ficha',
      NO_CAPACITY: 'Sin cupo',
      DUPLICATE_NUMBER: 'Matrícula duplicada en la cafetería',
    };
    const reasons = [...new Set(conflicts.map((item) => labels[item.reason] ?? item.reason))];
    return ` · ${conflicts.length} sin cambio (${reasons.join(', ')})`;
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

  private loadStudents(search = ''): void {
    this.studentSvc
      .fetchAll({ search: search.trim() || null, pageSize: 100 })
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
        next: (response) => {
          this.capacityValue.set(response.data.capacity);
          this.globalSlotsValue.set(response.data.globalTotalSlots);
        },
        error: () => undefined,
      });
  }
}
