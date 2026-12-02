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
import { AuthService, Role } from '@mean/auth';
import { apiFieldErrors } from '@mean/helpers';
import { ConfirmDialogService, FormBuilder, PageHeader, ToastService } from '@mean/shared';
import { USER_ROLE_OPTIONS, User } from '../user.model';
import { UserSvc } from '../user-service';
import { toCreateUserRequest, toUpdateUserRequest } from '../user.mapper';
import { buildUserFormFields } from './add-user.model';
import { TenantSvc } from '../../tenants/tenant-service';

@Component({
  selector: 'app-add-user',
  imports: [PageHeader, FormBuilder, MatButtonModule, MatIconModule],
  templateUrl: './add-user.html',
  styleUrl: './add-user.scss',
})
export class AddUser implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly userSvc = inject(UserSvc);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly confirmDialogService = inject(ConfirmDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string>();

  private readonly formBuilder = viewChild.required(FormBuilder);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() => (this.isEdit() ? 'Editar usuario' : 'Agregar usuario'));
  protected readonly icon = computed(() => (this.isEdit() ? 'edit' : 'person_add'));
  protected readonly stepTitle = computed(() =>
    this.isEdit() ? 'Datos del usuario' : 'Nuevo usuario',
  );
  protected readonly stepDescription = computed(() =>
    this.isEdit()
      ? 'Actualiza la información del usuario. Deja la contraseña en blanco para conservarla.'
      : 'Ingresa la información requerida para dar de alta el usuario.',
  );
  protected readonly saveLabel = computed(() =>
    this.isEdit() ? 'Guardar cambios' : 'Guardar usuario',
  );

  protected readonly fields = computed(() => {
    const isSuperadmin = this.authService.hasRole('Superadmin');
    const currentUser = this.authService.currentUser();
    const roleOptions =
      isSuperadmin && this.isEdit()
        ? USER_ROLE_OPTIONS
        : USER_ROLE_OPTIONS.filter((option) => option.value !== 'Superadmin');

    return buildUserFormFields({
      isEdit: this.isEdit(),
      roleOptions,
      tenantOptions: this.tenantSvc.options(),
      tenantValue: isSuperadmin ? undefined : currentUser?.tenantId,
      tenantDisabled: !isSuperadmin || !this.isEdit(),
    });
  });

  ngAfterViewInit(): void {
    const formBuilder = this.formBuilder();
    this.attachPasswordValidation(formBuilder);
    this.attachRoleChanges(formBuilder);

    if (this.authService.hasRole('Superadmin')) {
      this.loadTenants();
    }

    if (this.isEdit()) {
      this.loadUser();
      return;
    }

    this.syncTenantControl((formBuilder.formGroup.get('role')?.value as Role | null) ?? null);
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
      void this.router.navigate(['/users']);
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
          void this.router.navigate(['/users']);
        }
      });
  }

  protected saveUser(value: unknown): void {
    this.clearApiErrors();
    const raw = value as Record<string, unknown>;
    const id = this.id();
    const operation =
      this.isEdit() && id
        ? this.userSvc.update(id, toUpdateUserRequest(raw))
        : this.userSvc.create(toCreateUserRequest(raw));

    operation.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toastService.success(
          this.isEdit() ? 'Usuario actualizado' : 'Usuario creado',
          this.isEdit()
            ? 'Los cambios se guardaron correctamente.'
            : 'Ya está disponible en el listado de usuarios.',
        );
        void this.router.navigate(['/users']);
      },
      error: (error: unknown) => {
        this.applyFieldErrors(error);
        this.toastService.error(
          this.isEdit() ? 'No se pudo actualizar el usuario' : 'No se pudo crear el usuario',
          error instanceof Error ? error.message : 'Intenta de nuevo.',
        );
      },
    });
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

  private loadUser(): void {
    const id = this.id();
    if (!id) {
      return;
    }

    this.userSvc
      .fetchById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.patchForm(response.data),
        error: (error: unknown) => {
          this.toastService.error(
            'No se pudo cargar el usuario',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
          void this.router.navigate(['/users']);
        },
      });
  }

  private patchForm(user: User): void {
    if (!this.authService.hasRole('Superadmin') && user.role === 'Superadmin') {
      this.toastService.warning(
        'Acción no permitida',
        'Solo un superadministrador puede editar a otro superadministrador',
      );
      void this.router.navigate(['/users']);
      return;
    }

    const formBuilder = this.formBuilder();
    formBuilder.formGroup.patchValue({
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      tenantId: user.tenantId ?? null,
      active: user.active,
    });
    this.syncTenantControl(user.role);
  }

  private attachPasswordValidation(formBuilder: FormBuilder): void {
    const password = formBuilder.formGroup.get('password');
    const confirmPassword = formBuilder.formGroup.get('confirmPassword');
    if (!password || !confirmPassword) {
      return;
    }

    confirmPassword.addValidators(() => {
      const passwordValue = String(password.value ?? '');
      const confirmValue = String(confirmPassword.value ?? '');

      if (!passwordValue && !confirmValue) {
        return null;
      }
      return passwordValue === confirmValue ? null : { passwordMismatch: true };
    });

    password.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => confirmPassword.updateValueAndValidity());

    confirmPassword.updateValueAndValidity();
  }

  private attachRoleChanges(formBuilder: FormBuilder): void {
    formBuilder.formGroup
      .get('role')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => this.syncTenantControl((role as Role | null) ?? null));
  }

  private syncTenantControl(role: Role | null): void {
    const control = this.formBuilder().formGroup.get('tenantId');
    if (!control) {
      return;
    }

    if (!this.authService.hasRole('Superadmin')) {
      control.disable({ emitEvent: false });
    } else if (!role) {
      control.disable({ emitEvent: false });
    } else if (role === 'Superadmin') {
      control.reset(null, { emitEvent: false });
      control.disable({ emitEvent: false });
    } else {
      control.enable({ emitEvent: false });
    }

    control.updateValueAndValidity({ emitEvent: false });
  }
}
