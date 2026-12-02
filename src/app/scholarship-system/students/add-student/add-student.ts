import {
  AfterViewInit,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { AuthService } from '@mean/auth';
import { apiFieldErrors } from '@mean/helpers';
import { ConfirmDialogService, FormBuilder, PageHeader, ToastService } from '@mean/shared';
import { Observable, of, switchMap } from 'rxjs';
import { TenantSvc } from '../../tenants/tenant-service';
import { buildStudentFormFields } from './add-student.model';
import { Student } from '../student.model';
import { StudentSvc } from '../student-service';
import {
  toCreateStudentRequest,
  toCredentialRequest,
  toUpdateStudentRequest,
} from '../student.mapper';

@Component({
  selector: 'app-add-student',
  imports: [PageHeader, FormBuilder, MatButtonModule, MatIconModule],
  templateUrl: './add-student.html',
  styleUrl: './add-student.scss',
})
export class AddStudent implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly studentSvc = inject(StudentSvc);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly confirmDialogService = inject(ConfirmDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string>();

  private readonly formBuilder = viewChild.required(FormBuilder);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() =>
    this.isEdit() ? 'Editar estudiante' : 'Nuevo estudiante',
  );
  protected readonly icon = computed(() => (this.isEdit() ? 'edit' : 'school'));
  protected readonly stepTitle = computed(() =>
    this.isEdit() ? 'Datos del estudiante' : 'Nuevo estudiante',
  );
  protected readonly stepDescription = computed(() =>
    this.isEdit()
      ? 'Actualiza la información del estudiante y su credencial.'
      : 'Ingresa la información requerida para dar de alta al estudiante.',
  );
  protected readonly saveLabel = computed(() =>
    this.isEdit() ? 'Guardar cambios' : 'Guardar estudiante',
  );

  protected readonly fields = computed(() => {
    const currentUser = this.authService.currentUser();
    const isSuperadmin = this.authService.hasRole('Superadmin');
    const tenantOptions = isSuperadmin
      ? this.tenantSvc.options()
      : currentUser?.tenantId
        ? [{ value: currentUser.tenantId, label: currentUser.tenantName ?? 'Mi cafetería' }]
        : [];

    return buildStudentFormFields({
      isEdit: this.isEdit(),
      tenantOptions,
      tenantValue: isSuperadmin ? undefined : (currentUser?.tenantId ?? null),
      tenantDisabled: !isSuperadmin,
    });
  });

  ngAfterViewInit(): void {
    if (this.authService.hasRole('Superadmin')) {
      this.loadTenants();
    }
    if (this.isEdit()) {
      this.loadStudent();
    }
  }

  protected submitForm(): void {
    const formBuilder = this.formBuilder();
    formBuilder.submitForm();

    if (formBuilder.formGroup.invalid) {
      this.toastService.warning('Faltan datos por capturar', 'Revisa los campos marcados en rojo');
    }
  }

  protected cancel(): void {
    if (!this.formBuilder().formGroup.dirty) {
      void this.router.navigate(['/students']);
      return;
    }

    this.confirmDialogService
      .confirm({
        title: '¿Descartar cambios?',
        message: 'Si sales ahora, los cambios no guardados se perderán.',
        confirmLabel: 'Salir',
        cancelLabel: 'Continuar editando',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (confirmed) {
          void this.router.navigate(['/students']);
        }
      });
  }

  protected saveStudent(value: unknown): void {
    this.clearApiErrors();
    const raw = value as Record<string, unknown>;
    const id = this.id();
    const operation =
      this.isEdit() && id
        ? this.studentSvc
            .update(id, toUpdateStudentRequest(raw))
            .pipe(switchMap(() => this.saveCredential(id, raw)))
        : this.studentSvc.create(toCreateStudentRequest(raw));

    operation.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toastService.success(
          this.isEdit() ? 'Estudiante actualizado' : 'Estudiante creado',
          this.isEdit()
            ? 'Los cambios se guardaron correctamente.'
            : 'Ya está disponible en el listado de estudiantes.',
        );
        void this.router.navigate(['/students']);
      },
      error: (error: unknown) => {
        this.applyFieldErrors(error);
        this.toastService.error(
          this.isEdit() ? 'No se pudo actualizar el estudiante' : 'No se pudo crear el estudiante',
          error instanceof Error ? error.message : 'Intenta de nuevo.',
        );
      },
    });
  }

  private saveCredential(id: string, raw: Record<string, unknown>): Observable<unknown> {
    if (raw['removeCredential']) {
      return this.studentSvc.deleteCredential(id);
    }

    const credential = toCredentialRequest(raw['rfid']);
    return credential ? this.studentSvc.setCredential(id, credential) : of(null);
  }

  private applyFieldErrors(error: unknown): void {
    const formGroup = this.formBuilder().formGroup;
    Object.entries(apiFieldErrors(error)).forEach(([name, message]) => {
      const control = formGroup.get(name);
      if (!control) {
        return;
      }
      control.setErrors({ ...(control.errors ?? {}), apiError: message });
      control.markAsTouched();
    });
  }

  private clearApiErrors(): void {
    const formGroup = this.formBuilder().formGroup;
    Object.values(formGroup.controls).forEach((control) => {
      if (!control.hasError('apiError')) {
        return;
      }
      const errors = { ...(control.errors ?? {}) };
      delete errors['apiError'];
      control.setErrors(Object.keys(errors).length > 0 ? errors : null);
    });
  }

  private loadTenants(): void {
    this.tenantSvc
      .fetchAll()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  private loadStudent(): void {
    const id = this.id();
    if (!id) {
      return;
    }

    this.studentSvc
      .fetchById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.patchForm(response.data),
        error: (error: unknown) => {
          this.toastService.error(
            'No se pudo cargar el estudiante',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
          void this.router.navigate(['/students']);
        },
      });
  }

  private patchForm(student: Student): void {
    this.formBuilder().formGroup.patchValue({
      studentNumber: student.studentNumber,
      fullName: student.fullName,
      tenantId: student.tenantId ?? null,
      programCode: student.programCode ?? '',
      active: student.active,
    });
  }
}
