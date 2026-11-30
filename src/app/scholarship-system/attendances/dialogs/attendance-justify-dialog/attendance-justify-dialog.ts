import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Autofocus } from '@mean/shared';
import {
  formatServiceDate,
  JUSTIFICATION_MAX_LENGTH,
  MEAL_TYPE_LABELS,
  MealAttendance,
} from '../../attendance.model';
import { AttendanceSvc } from '../../attendance-service';

export interface AttendanceJustifyDialogData {
  attendance: MealAttendance;
}

@Component({
  selector: 'app-attendance-justify-dialog',
  imports: [
    Autofocus,
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './attendance-justify-dialog.html',
  styleUrl: './attendance-justify-dialog.scss',
})
export class AttendanceJustifyDialog {
  private readonly dialogRef =
    inject<MatDialogRef<AttendanceJustifyDialog, MealAttendance>>(MatDialogRef);
  private readonly data = inject<AttendanceJustifyDialogData>(MAT_DIALOG_DATA);
  private readonly attendanceSvc = inject(AttendanceSvc);

  readonly attendance = this.data.attendance;
  readonly mealLabels = MEAL_TYPE_LABELS;
  readonly formatServiceDate = formatServiceDate;
  readonly maxLength = JUSTIFICATION_MAX_LENGTH;

  readonly note = signal('');
  readonly busy = signal(false);
  readonly errorMessage = signal('');
  readonly canSubmit = computed(
    () =>
      !this.busy() && this.note().trim().length > 0 && this.note().trim().length <= this.maxLength,
  );

  protected submit(): void {
    if (!this.canSubmit()) {
      return;
    }

    this.busy.set(true);
    this.errorMessage.set('');
    this.attendanceSvc.justify(this.attendance.id, this.note().trim()).subscribe({
      next: (response) => this.dialogRef.close(response.data),
      error: (error: unknown) => {
        this.busy.set(false);
        this.errorMessage.set(error instanceof Error ? error.message : 'Intenta de nuevo.');
      },
    });
  }
}
