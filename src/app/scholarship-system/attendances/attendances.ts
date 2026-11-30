import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '@mean/auth';
import { PageHeader } from '@mean/shared';
import { TenantSvc } from '../tenants/tenant-service';
import { AttendanceCheckIn } from './check-in/attendance-check-in';
import { CloseWindowsResponse } from './attendance.model';
import { AttendanceCloseWindowsDialog } from './dialogs/attendance-close-windows-dialog/attendance-close-windows-dialog';
import { AttendanceList } from './list/attendance-list';

@Component({
  selector: 'app-attendances',
  imports: [
    AttendanceCheckIn,
    AttendanceList,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatTabsModule,
    PageHeader,
  ],
  templateUrl: './attendances.html',
  styleUrl: './attendances.scss',
})
export class Attendances implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly dialog = inject(MatDialog);

  readonly isSuperadmin = computed(() => this.authService.hasRole('Superadmin'));
  readonly userTenantName = computed(() => this.authService.currentUser()?.tenantName ?? '');
  readonly tenantOptions = this.tenantSvc.options;
  readonly selectedTenant = signal('');
  readonly refreshKey = signal(0);

  ngOnInit(): void {
    if (this.isSuperadmin()) {
      this.tenantSvc
        .fetchAll()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.initializeTenant(),
          error: () => this.initializeTenant(),
        });
      return;
    }

    this.initializeTenant();
  }

  protected onTenantChange(tenantId: string): void {
    this.selectedTenant.set(tenantId);
  }

  protected openCloseWindows(): void {
    this.dialog
      .open(AttendanceCloseWindowsDialog, { width: '480px' })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result: CloseWindowsResponse | undefined) => {
        if (result) {
          this.refreshKey.update((value) => value + 1);
        }
      });
  }

  private initializeTenant(): void {
    if (this.selectedTenant()) {
      return;
    }

    const tenantId = this.isSuperadmin()
      ? this.tenantSvc.tenants()[0]?.id
      : this.authService.currentUser()?.tenantId;
    this.selectedTenant.set(tenantId ?? '');
  }
}
