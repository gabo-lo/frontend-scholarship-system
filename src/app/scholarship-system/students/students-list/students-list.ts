import { Component, computed, DestroyRef, inject, signal, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { AuthService } from '@mean/auth';
import { PageHeader, Table, TableAction, TableColumn, ToastService } from '@mean/shared';
import { AssignmentStatus, ASSIGNMENT_STATUS_OPTIONS, Student } from '../student.model';
import { StudentSvc } from '../student-service';
import { STUDENT_COLUMNS } from './students-list.model';

@Component({
  selector: 'app-students-list',
  imports: [
    PageHeader,
    Table,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
  ],
  templateUrl: './students-list.html',
  styleUrl: './students-list.scss',
})
export class StudentsList implements OnInit {
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly studentSvc = inject(StudentSvc);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(false);
  readonly students = this.studentSvc.students;
  readonly statusOptions = ASSIGNMENT_STATUS_OPTIONS;
  readonly selectedStatus = signal<AssignmentStatus | 'all'>('all');

  readonly canManage = computed(() => this.authService.hasAnyRole(['Superadmin', 'Admin']));

  readonly columns: TableColumn<Student>[] = STUDENT_COLUMNS;

  readonly actions = computed<TableAction<Student>[]>(() => {
    const verify: TableAction<Student> = {
      icon: 'face',
      tooltip: 'Verificar rostro',
      color: 'accent',
      action: (row) => this.openBiometrics(row, 'verify'),
    };

    if (!this.canManage()) {
      return [verify];
    }

    return [
      {
        icon: 'fingerprint',
        tooltip: 'Inscribir rostro',
        color: 'primary',
        action: (row) => this.openBiometrics(row, 'enroll'),
      },
      verify,
      {
        icon: 'edit',
        tooltip: 'Editar',
        color: 'primary',
        action: (row) => this.editStudent(row),
      },
      {
        icon: 'toggle_on',
        tooltip: 'Cambiar estado',
        color: 'accent',
        action: (row) => this.toggleStatus(row),
      },
    ];
  });

  ngOnInit(): void {
    this.loadStudents();
  }

  protected onStatusChange(status: AssignmentStatus | 'all'): void {
    this.selectedStatus.set(status);
    this.loadStudents();
  }

  protected loadStudents(): void {
    const status = this.selectedStatus();
    this.loading.set(true);
    this.studentSvc
      .fetchAll(status === 'all' ? null : status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loading.set(false),
        error: () => {
          this.loading.set(false);
          this.toastService.error('No se pudieron cargar los estudiantes', 'Intenta de nuevo.');
        },
      });
  }

  protected newStudent(): void {
    void this.router.navigate(['/students/new']);
  }

  private editStudent(student: Student): void {
    void this.router.navigate(['/students', student.id, 'edit']);
  }

  private openBiometrics(student: Student, tab: 'enroll' | 'verify'): void {
    void this.router.navigate(['/biometrics'], {
      queryParams: { studentId: student.id, tab },
    });
  }

  private toggleStatus(student: Student): void {
    const active = !student.active;
    this.studentSvc
      .setActive(student.id, active)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          const message = active ? 'activado' : 'desactivado';
          this.toastService.success(
            'Estado actualizado',
            `Estudiante ${student.studentNumber} ${message} correctamente.`,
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
