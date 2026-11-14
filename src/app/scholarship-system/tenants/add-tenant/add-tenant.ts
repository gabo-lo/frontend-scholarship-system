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
import { FormBuilder, PageHeader, ToastService } from '@mean/shared';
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
    if (this.isEdit()) {
      this.loadTenant();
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
    void this.router.navigate(['/tenants']);
  }

  protected saveTenant(value: unknown): void {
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
        this.toastService.error(
          this.isEdit() ? 'No se pudo actualizar la cafetería' : 'No se pudo crear la cafetería',
          error instanceof Error ? error.message : 'Intenta de nuevo.',
        );
      },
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
      active: tenant.active,
    });
  }
}
