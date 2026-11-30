import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Autofocus, FormFieldOption, ToastService } from '@mean/shared';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BiometricCapture } from '../../biometrics/biometric-capture/biometric-capture';
import { REQUIRED_FRAMES } from '../../biometrics/biometric.model';
import { Student } from '../../students/student.model';
import { StudentSvc } from '../../students/student-service';
import {
  CHECK_IN_RESULT_LABELS,
  CheckInResponse,
  formatCheckedInTime,
  MEAL_TYPE_LABELS,
  MEAL_TYPE_OPTIONS,
  MealType,
  RfidCandidate,
} from '../attendance.model';
import { AmbiguousCredentialError, AttendanceSvc } from '../attendance-service';

interface CheckInTarget {
  studentId: string | null;
  rfid: string | null;
}

@Component({
  selector: 'app-attendance-check-in',
  imports: [
    Autofocus,
    BiometricCapture,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './attendance-check-in.html',
  styleUrl: './attendance-check-in.scss',
})
export class AttendanceCheckIn {
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly studentSvc = inject(StudentSvc);
  private readonly attendanceSvc = inject(AttendanceSvc);
  private readonly studentSearchInput$ = new Subject<string>();

  readonly tenantId = input.required<string>();

  readonly requiredFrames = REQUIRED_FRAMES;
  readonly mealOptions: FormFieldOption[] = [
    { value: '', label: 'Automática (según la hora)' },
    ...MEAL_TYPE_OPTIONS,
  ];
  readonly mealLabels = MEAL_TYPE_LABELS;
  readonly resultLabels = CHECK_IN_RESULT_LABELS;
  readonly formatTime = formatCheckedInTime;

  readonly students = signal<Student[]>([]);
  readonly studentSearch = signal('');
  readonly selectedStudent = signal('');
  readonly rfid = signal('');
  readonly mealType = signal<MealType | ''>('');
  readonly frames = signal<Blob[]>([]);
  readonly candidates = signal<RfidCandidate[]>([]);
  readonly lastResult = signal<CheckInResponse | null>(null);
  readonly busy = signal(false);
  readonly captureSession = signal(0);
  readonly captureSessions = computed(() => [this.captureSession()]);

  readonly studentOptions = computed<FormFieldOption[]>(() => {
    const tenantId = this.tenantId();
    return this.students()
      .filter(
        (student) =>
          student.active &&
          student.assignment?.status === 'ASSIGNED' &&
          student.assignment.tenantId === tenantId,
      )
      .map((student) => ({
        value: student.id,
        label: `${student.studentNumber} · ${student.fullName}`,
      }));
  });

  constructor() {
    this.studentSearchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadStudents());

    effect(() => {
      this.tenantId();
      untracked(() => {
        this.selectedStudent.set('');
        this.rfid.set('');
        this.candidates.set([]);
        this.lastResult.set(null);
        this.loadStudents();
      });
    });
  }

  protected onStudentSearch(value: string): void {
    this.studentSearch.set(value);
    this.studentSearchInput$.next(value);
  }

  protected onFramesReady(frames: Blob[]): void {
    this.frames.set(frames);
    this.toastService.info('Captura lista', `Se capturaron ${frames.length} frames.`);
  }

  protected onCaptureReset(): void {
    this.frames.set([]);
  }

  protected onCaptureError(message: string): void {
    this.toastService.error('No se pudo completar la captura', message);
  }

  protected submit(): void {
    const studentId = this.selectedStudent() || null;
    const rfid = this.rfid().trim() || null;

    if (!studentId && !rfid) {
      this.toastService.warning(
        'Datos incompletos',
        'Selecciona un becario o lee su credencial RFID.',
      );
      return;
    }
    if (this.frames().length !== this.requiredFrames) {
      this.toastService.warning(
        'Datos incompletos',
        `Captura los ${this.requiredFrames} frames del rostro.`,
      );
      return;
    }

    this.send({ studentId, rfid: studentId ? null : rfid });
  }

  protected chooseCandidate(candidate: RfidCandidate): void {
    this.selectedStudent.set(candidate.studentId);
    this.send({ studentId: candidate.studentId, rfid: null });
  }

  private send(target: CheckInTarget): void {
    this.busy.set(true);
    this.candidates.set([]);
    this.attendanceSvc
      .checkIn(this.tenantId(), {
        frames: this.frames(),
        studentId: target.studentId,
        rfid: target.rfid,
        mealType: this.mealType() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          this.handleResult(response.data);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.handleError(error);
        },
      });
  }

  private handleResult(result: CheckInResponse): void {
    this.lastResult.set(result);

    const attendance = result.attendance;
    if (result.verificationResult === 'MATCH' && attendance) {
      this.toastService.success(
        'Asistencia registrada',
        `${attendance.studentName} · ${MEAL_TYPE_LABELS[attendance.mealType]} · ${formatCheckedInTime(attendance.checkedInAt)}`,
      );
      this.selectedStudent.set('');
      this.rfid.set('');
      this.frames.set([]);
      this.captureSession.update((session) => session + 1);
      return;
    }

    this.toastService.warning(
      'Asistencia no registrada',
      this.resultLabels[result.verificationResult],
    );
  }

  private handleError(error: unknown): void {
    if (error instanceof AmbiguousCredentialError) {
      this.candidates.set(error.candidates);
      this.toastService.warning(
        'Credencial compartida',
        'Varios becarios usan esta credencial. Elige al correcto.',
      );
      return;
    }

    this.toastService.error(
      'No se pudo registrar la asistencia',
      error instanceof Error ? error.message : 'Intenta de nuevo.',
    );
  }

  private loadStudents(): void {
    this.studentSvc
      .fetchAll({
        search: this.studentSearch().trim() || null,
        status: 'ASSIGNED',
        pageSize: 100,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.students.set(response.data ?? []),
        error: () =>
          this.toastService.error('No se pudieron cargar los becarios', 'Intenta de nuevo.'),
      });
  }
}
