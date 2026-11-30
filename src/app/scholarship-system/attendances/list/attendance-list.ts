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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { AuthService } from '@mean/auth';
import { toLocalDateString } from '@mean/helpers';
import { FormFieldOption, Table, TableAction, TablePageEvent, ToastService } from '@mean/shared';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Student } from '../../students/student.model';
import { StudentSvc } from '../../students/student-service';
import {
  ATTENDANCE_PAGE_SIZE_OPTIONS,
  ATTENDANCE_STATUS_OPTIONS,
  AttendanceStatus,
  MEAL_TYPE_OPTIONS,
  MealAttendance,
  MealType,
} from '../attendance.model';
import { AttendanceSvc } from '../attendance-service';
import {
  AttendanceJustifyDialog,
  AttendanceJustifyDialogData,
} from '../dialogs/attendance-justify-dialog/attendance-justify-dialog';
import { ATTENDANCE_COLUMNS } from './attendance-list.model';

@Component({
  selector: 'app-attendance-list',
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, Table],
  templateUrl: './attendance-list.html',
  styleUrl: './attendance-list.scss',
})
export class AttendanceList {
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);
  private readonly authService = inject(AuthService);
  private readonly studentSvc = inject(StudentSvc);
  private readonly attendanceSvc = inject(AttendanceSvc);
  private readonly dialog = inject(MatDialog);
  private readonly searchInput$ = new Subject<string>();
  private loadedTenant = '';

  readonly tenantId = input.required<string>();
  readonly refreshKey = input(0);

  readonly columns = ATTENDANCE_COLUMNS;
  readonly mealOptions: FormFieldOption[] = [{ value: '', label: 'Todas' }, ...MEAL_TYPE_OPTIONS];
  readonly statusOptions: FormFieldOption[] = [
    { value: '', label: 'Todos' },
    ...ATTENDANCE_STATUS_OPTIONS,
  ];
  readonly pageSizeOptions = ATTENDANCE_PAGE_SIZE_OPTIONS;

  readonly serviceDate = signal(toLocalDateString(new Date()) ?? '');
  readonly mealType = signal<MealType | ''>('');
  readonly status = signal<AttendanceStatus | ''>('');
  readonly studentId = signal('');
  readonly studentSearch = signal('');
  readonly students = signal<Student[]>([]);
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly loading = signal(false);

  readonly rows = this.attendanceSvc.attendances;
  readonly totalElements = computed(() => this.attendanceSvc.pagination()?.totalElements ?? 0);
  readonly canJustify = computed(() => this.authService.hasAnyRole(['Superadmin', 'Admin']));

  readonly actions = computed<TableAction<MealAttendance>[]>(() =>
    this.canJustify()
      ? [
          {
            icon: 'edit_note',
            tooltip: 'Justificar falta',
            color: 'primary',
            visible: (row) => row.status === 'ABSENT',
            action: (row) => this.openJustify(row),
          },
        ]
      : [],
  );

  readonly studentOptions = computed<FormFieldOption[]>(() => {
    const tenantId = this.tenantId();
    return this.students()
      .filter((student) => student.assignment?.tenantId === tenantId)
      .map((student) => ({
        value: student.id,
        label: `${student.studentNumber} · ${student.fullName}`,
      }));
  });

  constructor() {
    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadStudents());

    effect(() => {
      const tenantId = this.tenantId();
      this.refreshKey();
      untracked(() => {
        if (tenantId !== this.loadedTenant) {
          this.loadedTenant = tenantId;
          this.studentId.set('');
          this.studentSearch.set('');
          this.page.set(1);
        }
        this.loadStudents();
        this.load();
      });
    });
  }

  protected onDateChange(value: string): void {
    this.serviceDate.set(value);
    this.page.set(1);
    this.load();
  }

  protected onMealChange(value: MealType | ''): void {
    this.mealType.set(value);
    this.page.set(1);
    this.load();
  }

  protected onStatusChange(value: AttendanceStatus | ''): void {
    this.status.set(value);
    this.page.set(1);
    this.load();
  }

  protected onStudentSearch(value: string): void {
    this.studentSearch.set(value);
    this.searchInput$.next(value);
  }

  protected onStudentChange(value: string): void {
    this.studentId.set(value);
    this.page.set(1);
    this.load();
  }

  protected onPageChange(event: TablePageEvent): void {
    this.page.set(event.page);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.attendanceSvc
      .fetchAll(this.tenantId(), {
        serviceDate: this.serviceDate() || null,
        mealType: this.mealType() || null,
        status: this.status() || null,
        studentId: this.studentId() || null,
        page: this.page(),
        pageSize: this.pageSize(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loading.set(false),
        error: (error: unknown) => {
          this.loading.set(false);
          this.toastService.error(
            'No se pudieron cargar las asistencias',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
        },
      });
  }

  private loadStudents(): void {
    this.studentSvc
      .fetchAll({ search: this.studentSearch().trim() || null, pageSize: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.students.set(response.data ?? []),
        error: () =>
          this.toastService.error('No se pudieron cargar los becarios', 'Intenta de nuevo.'),
      });
  }

  private openJustify(attendance: MealAttendance): void {
    const data: AttendanceJustifyDialogData = { attendance };
    this.dialog
      .open(AttendanceJustifyDialog, { data, width: '460px' })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated: MealAttendance | undefined) => {
        if (updated) {
          this.toastService.success(
            'Falta justificada',
            `Se justificó la falta de ${updated.studentName}.`,
          );
        }
      });
  }
}
