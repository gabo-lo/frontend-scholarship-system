import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '@mean/auth';
import { KpiCard, PageHeader, ToastService } from '@mean/shared';
import { TenantSvc } from '../tenants/tenant-service';
import { UserSvc } from '../users/user-service';
import { StudentSvc } from '../students/student-service';
import { BenefitSvc } from '../benefits/benefit-service';

@Component({
  selector: 'app-dashboard',
  imports: [PageHeader, KpiCard, MatCardModule, MatIconModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly userSvc = inject(UserSvc);
  private readonly studentSvc = inject(StudentSvc);
  private readonly benefitSvc = inject(BenefitSvc);

  readonly loading = signal(true);
  readonly isSuperadmin = computed(() => this.authService.hasRole('Superadmin'));

  readonly activeTenants = computed(
    () => this.tenantSvc.tenants().filter((tenant) => tenant.active).length,
  );
  readonly totalTenants = computed(() => this.tenantSvc.tenants().length);
  readonly activeUsers = computed(() => this.userSvc.users().filter((user) => user.active).length);
  readonly checkers = computed(
    () => this.userSvc.users().filter((user) => user.active && user.role === 'Checker').length,
  );
  readonly activeStudents = computed(
    () => this.studentSvc.students().filter((student) => student.active).length,
  );
  readonly assignedStudents = computed(
    () =>
      this.studentSvc.students().filter((student) => student.assignment?.status === 'ASSIGNED')
        .length,
  );
  readonly waitlistedStudents = computed(
    () =>
      this.studentSvc.students().filter((student) => student.assignment?.status === 'WAITLIST')
        .length,
  );
  readonly activePeriod = computed(() => this.benefitSvc.activePeriod());

  readonly canLoadUsers = computed(() => this.isSuperadmin() || this.authService.hasRole('Admin'));

  ngOnInit(): void {
    if (this.canLoadUsers()) {
      this.userSvc
        .fetchAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({ error: () => this.notifyError('usuarios') });
    }
    this.studentSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => this.notifyError('estudiantes') });
    this.benefitSvc
      .fetchPeriods()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => this.notifyError('periodos de beca') });

    if (this.isSuperadmin()) {
      this.tenantSvc
        .fetchAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.loading.set(false),
          error: () => {
            this.loading.set(false);
            this.notifyError('cafeterías');
          },
        });
      return;
    }

    this.loading.set(false);
  }

  private notifyError(section: string): void {
    this.toastService.error(
      'No se pudieron cargar los datos',
      `Revisa la conexión con ${section}.`,
    );
  }
}
