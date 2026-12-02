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
import { debounceTime } from 'rxjs/operators';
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
} from '../attendance.model';
import { AttendanceSvc } from '../attendance-service';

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
  private searchRequestId = 0;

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
  readonly selectedStudent = signal<Student | null>(null);
  readonly mealType = signal<MealType | ''>('');
  readonly frames = signal<Blob[]>([]);
  readonly lastResult = signal<CheckInResponse | null>(null);
  readonly busy = signal(false);
  readonly searching = signal(false);
  readonly captureSession = signal(0);
  readonly captureSessions = computed(() => [this.captureSession()]);

  readonly searchResults = computed<Student[]>(() => {
    const tenantId = this.tenantId();
    return this.students().filter(
      (student) =>
        student.active &&
        student.assignment?.status === 'ASSIGNED' &&
        student.assignment.tenantId === tenantId,
    );
  });

  readonly searchHint = computed(() => {
    if (this.searching()) {
      return 'Buscando…';
    }
    if (!this.studentSearch().trim()) {
      return 'Escribe matrícula, nombre o credencial para buscar';
    }
    if (this.searchResults().length === 0) {
      return 'Sin coincidencias con ficha asignada en esta cafetería';
    }
    return '';
  });

  constructor() {
    this.studentSearchInput$
      .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => this.loadStudents(term));

    effect(() => {
      this.tenantId();
      untracked(() => {
        this.searchRequestId++;
        this.selectedStudent.set(null);
        this.studentSearch.set('');
        this.students.set([]);
        this.searching.set(false);
        this.lastResult.set(null);
      });
    });
  }

  protected onStudentSearch(value: string): void {
    this.studentSearch.set(value);
    this.selectedStudent.set(null);

    if (!value.trim()) {
      this.searchRequestId++;
      this.students.set([]);
      this.searching.set(false);
      return;
    }

    this.studentSearchInput$.next(value);
  }

  protected onSelectedStudentChange(studentId: string): void {
    if (!studentId) {
      this.selectedStudent.set(null);
      return;
    }
    this.selectedStudent.set(this.students().find((student) => student.id === studentId) ?? null);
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
    const student = this.selectedStudent();
    if (!student) {
      this.toastService.warning('Datos incompletos', 'Busca y selecciona un becario.');
      return;
    }
    if (this.frames().length !== this.requiredFrames) {
      this.toastService.warning(
        'Datos incompletos',
        `Captura los ${this.requiredFrames} frames del rostro.`,
      );
      return;
    }

    this.send(student.id);
  }

  private send(studentId: string): void {
    this.busy.set(true);
    this.attendanceSvc
      .checkIn(this.tenantId(), {
        frames: this.frames(),
        studentId,
        rfid: null,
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
      this.selectedStudent.set(null);
      this.studentSearch.set('');
      this.students.set([]);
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
    this.toastService.error(
      'No se pudo registrar la asistencia',
      error instanceof Error ? error.message : 'Intenta de nuevo.',
    );
  }

  private loadStudents(term: string): void {
    const search = term.trim();
    if (!search) {
      return;
    }

    const requestId = ++this.searchRequestId;
    this.searching.set(true);

    this.studentSvc
      .fetchAll({
        search,
        status: 'ASSIGNED',
        pageSize: 100,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestId !== this.searchRequestId) {
            return;
          }
          this.searching.set(false);
          const results = response.data ?? [];
          this.students.set(results);
          this.autoSelectExactMatch(search, results);
        },
        error: () => {
          if (requestId !== this.searchRequestId) {
            return;
          }
          this.searching.set(false);
          this.toastService.error('No se pudieron cargar los becarios', 'Intenta de nuevo.');
        },
      });
  }

  /** Autoselecciona cuando la búsqueda coincide exactamente con matrícula, credencial o nombre. */
  private autoSelectExactMatch(term: string, results: Student[]): void {
    if (!term) {
      return;
    }
    const tenantId = this.tenantId();
    const matches = results.filter(
      (student) =>
        student.active &&
        student.assignment?.status === 'ASSIGNED' &&
        student.assignment.tenantId === tenantId,
    );
    if (matches.length === 1 && this.isExactMatch(term, matches[0])) {
      this.selectedStudent.set(matches[0]);
    }
  }

  private isExactMatch(term: string, student: Student): boolean {
    const query = term.trim().toLowerCase();
    if (!query) {
      return false;
    }
    if (student.studentNumber.toLowerCase() === query) {
      return true;
    }
    if (student.fullName.toLowerCase() === query) {
      return true;
    }
    if (/^\d+$/.test(query) && /^\d+$/.test(student.studentNumber)) {
      return query.replace(/^0+/, '') === student.studentNumber.replace(/^0+/, '');
    }
    return false;
  }
}
