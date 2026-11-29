import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '@mean/auth';
import { Autofocus, FormFieldOption, PageHeader, ToastService } from '@mean/shared';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ASSIGNMENT_STATUS_LABELS, AssignmentFilterStatus } from '../students/student.model';
import { StudentSvc } from '../students/student-service';
import { BiometricCapture } from './biometric-capture/biometric-capture';
import {
  BIOMETRIC_RESULT_LABELS,
  BiometricResult,
  EnrollmentMode,
  REQUIRED_FRAMES,
  VerificationResponse,
} from './biometric.model';
import { BiometricSvc } from './biometric-service';

@Component({
  selector: 'app-biometrics',
  imports: [
    Autofocus,
    DecimalPipe,
    FormsModule,
    PageHeader,
    BiometricCapture,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTabsModule,
  ],
  templateUrl: './biometrics.html',
  styleUrl: './biometrics.scss',
})
export class Biometrics implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly studentSvc = inject(StudentSvc);
  private readonly biometricSvc = inject(BiometricSvc);

  readonly studentId = input<string>();
  readonly tab = input<string>();

  readonly requiredFrames = REQUIRED_FRAMES;
  readonly resultLabels = BIOMETRIC_RESULT_LABELS;
  readonly statusOptions: FormFieldOption[] = [
    { value: 'ASSIGNED', label: 'Con ficha' },
    { value: '', label: 'Todos' },
    { value: 'WAITLIST', label: 'En espera' },
    { value: 'UNASSIGNED', label: 'Sin ficha' },
  ];
  readonly enrollment = this.biometricSvc.enrollment;
  readonly verification = this.biometricSvc.verification;
  readonly biometricStatus = this.biometricSvc.status;

  readonly selectedStudent = signal('');
  readonly selectedTab = signal(0);
  readonly frames = signal<Blob[]>([]);
  readonly busy = signal(false);
  readonly studentSearch = signal('');
  readonly statusFilter = signal<AssignmentFilterStatus | ''>('ASSIGNED');
  private readonly studentSearchInput$ = new Subject<string>();

  readonly canManage = computed(() => this.authService.hasAnyRole(['Superadmin', 'Admin']));
  readonly totalStudents = computed(
    () => this.studentSvc.pagination()?.totalElements ?? this.studentSvc.students().length,
  );
  readonly maxEmbeddings = computed(() => this.biometricStatus()?.maxEmbeddings ?? 15);
  readonly canAppendSamples = computed(
    () => (this.biometricStatus()?.count ?? 0) + this.requiredFrames <= this.maxEmbeddings(),
  );

  readonly selectedStudentInfo = computed(() => this.studentSvc.findById(this.selectedStudent()));

  readonly studentOptions = computed<FormFieldOption[]>(() => {
    const user = this.authService.currentUser();
    const unrestricted = this.authService.hasRole('Superadmin') || !user?.tenantId;
    return this.studentSvc
      .students()
      .filter((student) => student.active && (unrestricted || student.tenantId === user?.tenantId))
      .map((student) => ({
        value: student.id,
        label: `${student.studentNumber} · ${student.fullName} · ${
          student.assignment ? ASSIGNMENT_STATUS_LABELS[student.assignment.status] : 'Sin ficha'
        }`,
      }));
  });

  ngOnInit(): void {
    this.studentSearchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadStudents());

    this.loadStudents(() => {
      const studentId = this.studentId();
      if (!studentId) {
        return;
      }
      this.selectedStudent.set(studentId);
      this.studentSvc
        .fetchById(studentId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          error: () =>
            this.toastService.error('No se encontró el becario', 'Selecciónalo desde la lista.'),
        });
      this.loadBiometricStatus(studentId);
    });

    if (this.tab() === 'verify' || (this.tab() === 'enroll' && !this.canManage())) {
      this.selectedTab.set(1);
    }
  }

  protected onStudentSearch(value: string): void {
    this.studentSearch.set(value);
    this.resetSelection();
    this.studentSearchInput$.next(value);
  }

  protected onStatusChange(value: AssignmentFilterStatus | ''): void {
    this.statusFilter.set(value);
    this.resetSelection();
    this.loadStudents();
  }

  protected onStudentChange(studentId: string): void {
    this.selectedStudent.set(studentId);
    this.resetSelection(false);
    if (studentId) {
      this.loadBiometricStatus(studentId);
    }
  }

  private resetSelection(clearStudent = true): void {
    if (clearStudent) {
      this.selectedStudent.set('');
    }
    this.frames.set([]);
    this.biometricSvc.clearResults();
  }

  private loadStudents(onLoaded?: () => void): void {
    this.studentSvc
      .fetchAll({
        search: this.studentSearch().trim() || null,
        status: this.statusFilter() || null,
        pageSize: 100,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => onLoaded?.(),
        error: () => {
          this.toastService.error('No se pudieron cargar los estudiantes', 'Intenta de nuevo.');
          onLoaded?.();
        },
      });
  }

  private loadBiometricStatus(studentId: string): void {
    this.biometricSvc
      .fetchStatus(studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () =>
          this.toastService.error('No se pudo consultar la biometría', 'Intenta de nuevo.'),
      });
  }

  protected onTabChange(index: number): void {
    this.selectedTab.set(index);
  }

  protected onFramesReady(frames: Blob[]): void {
    this.frames.set(frames);
    this.toastService.info('Captura lista', `Se capturaron ${frames.length} frames.`);
  }

  protected onCaptureReset(): void {
    this.frames.set([]);
    this.biometricSvc.clearResults();
  }

  protected onCaptureError(message: string): void {
    this.toastService.error('No se pudo completar la captura', message);
  }

  protected enroll(mode: EnrollmentMode = 'replace'): void {
    const studentId = this.selectedStudent();
    if (!this.canManage()) {
      this.toastService.error('Sin permisos', 'Solo administradores pueden inscribir rostros.');
      return;
    }
    if (!studentId || this.frames().length !== this.requiredFrames) {
      this.toastService.warning(
        'Datos incompletos',
        'Selecciona un estudiante y captura los frames.',
      );
      return;
    }
    if (mode === 'append' && !this.canAppendSamples()) {
      this.toastService.warning(
        'Límite alcanzado',
        `El becario ya tiene el máximo de ${this.maxEmbeddings()} muestras.`,
      );
      return;
    }

    this.busy.set(true);
    this.biometricSvc
      .enroll(studentId, this.frames(), mode)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          const appended = mode === 'append';
          this.toastService.success(
            appended ? 'Muestras agregadas' : 'Biometría registrada',
            appended
              ? `Se agregaron ${this.requiredFrames} muestras. Total: ${response.data.count}/${this.maxEmbeddings()}.`
              : `Se guardaron ${response.data.count} muestras con ${response.data.modelVersion}.`,
          );
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.toastService.error(
            'No se pudo registrar la biometría',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
        },
      });
  }

  protected verify(): void {
    const studentId = this.selectedStudent();
    if (!studentId || this.frames().length !== this.requiredFrames) {
      this.toastService.warning(
        'Datos incompletos',
        'Selecciona un estudiante y captura los frames.',
      );
      return;
    }

    this.busy.set(true);
    this.biometricSvc
      .verify(studentId, this.frames())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          const label = this.verificationLabel(response.data);
          if (response.data.result === 'MATCH') {
            this.toastService.success('Identidad verificada', label);
          } else {
            this.toastService.warning('Verificación sin coincidencia', label);
          }
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.toastService.error(
            'No se pudo verificar la identidad',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
        },
      });
  }

  protected deleteEmbeddings(): void {
    const studentId = this.selectedStudent();
    if (!this.canManage()) {
      this.toastService.error('Sin permisos', 'Solo administradores pueden eliminar registros.');
      return;
    }
    if (!studentId) {
      this.toastService.warning('Datos incompletos', 'Selecciona un estudiante.');
      return;
    }

    this.busy.set(true);
    this.biometricSvc
      .deleteEmbeddings(studentId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          this.toastService.success(
            'Registros eliminados',
            `Se eliminaron ${response.data.deletedCount} muestras biométricas.`,
          );
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.toastService.error(
            'No se pudieron eliminar los registros',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
        },
      });
  }

  protected resultLabel(result: BiometricResult): string {
    return this.resultLabels[result] ?? result;
  }

  protected verificationLabel(result: VerificationResponse): string {
    if (result.result === 'NO_MATCH' && result.similarity === null) {
      return 'Sin enrolamiento — enrolar rostro';
    }
    return this.resultLabel(result.result);
  }
}
