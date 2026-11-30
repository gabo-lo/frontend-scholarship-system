import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { AttendanceSvc } from '../../attendance-service';
import { CloseWindowsResponse } from '../../attendance.model';

@Component({
  selector: 'app-attendance-close-windows-dialog',
  imports: [MatButtonModule, MatDialogModule],
  templateUrl: './attendance-close-windows-dialog.html',
  styleUrl: './attendance-close-windows-dialog.scss',
})
export class AttendanceCloseWindowsDialog {
  private readonly dialogRef =
    inject<MatDialogRef<AttendanceCloseWindowsDialog, CloseWindowsResponse>>(MatDialogRef);
  private readonly attendanceSvc = inject(AttendanceSvc);

  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly result = signal<CloseWindowsResponse | null>(null);

  protected run(): void {
    this.busy.set(true);
    this.errorMessage.set('');
    this.attendanceSvc.closeWindows().subscribe({
      next: (response) => {
        this.busy.set(false);
        this.result.set(response.data);
      },
      error: (error: unknown) => {
        this.busy.set(false);
        this.errorMessage.set(error instanceof Error ? error.message : 'Intenta de nuevo.');
      },
    });
  }
}
