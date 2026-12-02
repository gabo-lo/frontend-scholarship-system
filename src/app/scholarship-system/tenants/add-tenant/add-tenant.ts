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
import { apiFieldErrors } from '@mean/helpers';
import { ConfirmDialogService, FormBuilder, PageHeader, ToastService } from '@mean/shared';
import { TENANT_FORM_FIELDS } from './add-tenant.model';
import { TenantSvc } from '../tenant-service';
import { Tenant } from '../tenant.model';
import { toCreateTenantRequest, toUpdateTenantRequest } from '../tenant.mapper';

@Component({
  selector: 'app-add-tenant',
  imports: [PageHeader, FormBuilder, MatButtonModule, MatIconModule],
  templateUrl: './add-tenant.html',
  styleUrl: './add-tenant.scss',
})
export class AddTenant implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly tenantSvc = inject(TenantSvc);
  private readonly toastService = inject(ToastService);
  private readonly confirmDialogService = inject(ConfirmDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input<string>();

  private readonly formBuilder = viewChild.required(FormBuilder);

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly title = computed(() =>
    this.isEdit() ? 'Editar cafetería' : 'Nueva cafetería',
  );
  protected readonly icon = computed(() => (this.isEdit() ? 'edit' : 'store'));
  protected readonly stepTitle = computed(() =>
    this.isEdit() ? 'Datos de la cafetería' : 'Nueva cafetería',
  );
  protected readonly stepDescription = computed(() =>
    this.isEdit()
      ? 'Actualiza la información de la cafetería seleccionada.'
      : 'Ingresa la información requerida para dar de alta la cafetería.',
  );
  protected readonly saveLabel = computed(() =>
    this.isEdit() ? 'Guardar cambios' : 'Guardar cafetería',
  );

  protected readonly fields = TENANT_FORM_FIELDS;

  ngAfterViewInit(): void {
    this.watchMealStartChanges();
    if (this.isEdit()) {
      this.loadTenant();
    }
  }

  private watchMealStartChanges(): void {
    const formGroup = this.formBuilder().formGroup;
    const mealWindows = [
      { start: 'breakfastStart', end: 'breakfastEnd' },
      { start: 'lunchStart', end: 'lunchEnd' },
    ];

    mealWindows.forEach(({ start, end }) => {
      formGroup
        .get(start)
        ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => formGroup.get(end)?.updateValueAndValidity());
    });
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
      void this.router.navigate(['/tenants']);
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
          void this.router.navigate(['/tenants']);
        }
      });
  }

  protected saveTenant(value: unknown): void {
    this.clearApiErrors();
    const raw = value as Record<string, unknown>;
    const id = this.id();
    const operation =
      this.isEdit() && id
        ? this.tenantSvc.update(id, toUpdateTenantRequest(raw))
        : this.tenantSvc.create(toCreateTenantRequest(raw));

    operation.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toastService.success(
          this.isEdit() ? 'Cafetería actualizada' : 'Cafetería creada',
          this.isEdit()
            ? 'Los cambios se guardaron correctamente.'
            : 'Ya está disponible en el listado de cafeterías.',
        );
        void this.router.navigate(['/tenants']);
      },
      error: (error: unknown) => {
        this.applyFieldErrors(error);
        this.toastService.error(
          this.isEdit() ? 'No se pudo actualizar la cafetería' : 'No se pudo crear la cafetería',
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

  private loadTenant(): void {
    const id = this.id();
    if (!id) {
      return;
    }

    this.tenantSvc
      .fetchById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.patchForm(response.data),
        error: (error: unknown) => {
          this.toastService.error(
            'No se pudo cargar la cafetería',
            error instanceof Error ? error.message : 'Intenta de nuevo.',
          );
          void this.router.navigate(['/tenants']);
        },
      });
  }

  private patchForm(tenant: Tenant): void {
    this.formBuilder().formGroup.patchValue({
      folio: tenant.folio,
      name: tenant.name,
      representative: tenant.representative,
      breakfastStart: tenant.breakfastStart,
      breakfastEnd: tenant.breakfastEnd,
      lunchStart: tenant.lunchStart,
      lunchEnd: tenant.lunchEnd,
      capacity: tenant.capacity,
      timezone: tenant.timezone,
      active: tenant.active,
    });
  }
}
