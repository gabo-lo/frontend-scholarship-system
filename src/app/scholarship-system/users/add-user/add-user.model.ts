import { ValidatorFn, Validators } from '@angular/forms';
import { FormField, FormFieldOption } from '@mean/shared';

export const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,30}$/;
export const FULL_NAME_PATTERN = /^[\p{L}\s.'-]{3,120}$/u;
export const PHONE_PATTERN = /^[0-9+\-()\s]{10,15}$/;

const optionalPasswordLength: ValidatorFn = (control) => {
  const value = String(control.value ?? '');
  return !value || value.length >= 8 ? null : { minlength: true };
};

export interface UserFormOptions {
  isEdit: boolean;
  roleOptions: FormFieldOption[];
  tenantOptions: FormFieldOption[];
  tenantValue?: string;
  tenantDisabled?: boolean;
}

export function buildUserFormFields(options: UserFormOptions): FormField[] {
  const passwordLabel = options.isEdit ? 'Nueva contraseña (opcional)' : 'Contraseña';
  const confirmLabel = options.isEdit ? 'Confirmar nueva contraseña' : 'Confirmar contraseña';

  return [
    {
      name: 'username',
      label: 'Nombre de usuario',
      type: 'text',
      placeholder: 'Ej. jperez',
      required: true,
      readonly: options.isEdit,
      maxLength: 30,
      validators: [Validators.pattern(USERNAME_PATTERN)],
      errorMessages: {
        required: 'El nombre de usuario es obligatorio',
        pattern: 'Solo se permiten letras, números, punto, guion y guion bajo (3 a 30 caracteres)',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'fullName',
      label: 'Nombre completo',
      type: 'text',
      placeholder: 'Ej. Juan Pérez López',
      required: true,
      maxLength: 120,
      validators: [Validators.pattern(FULL_NAME_PATTERN)],
      errorMessages: {
        required: 'El nombre completo es obligatorio',
        pattern: 'El nombre solo admite letras, espacios, puntos y guiones (3 a 120 caracteres)',
      },
      grids: 'col-span-12 md:col-span-8',
    },
    {
      name: 'email',
      label: 'Correo electrónico',
      type: 'email',
      placeholder: 'Ej. juan.perez@beca.com',
      required: true,
      maxLength: 120,
      validators: [Validators.email],
      errorMessages: {
        required: 'El correo electrónico es obligatorio',
        email: 'Ingresa un correo electrónico válido',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'phone',
      label: 'Número de teléfono',
      type: 'text',
      placeholder: 'Ej. 555-123-4567',
      required: true,
      maxLength: 15,
      validators: [Validators.pattern(PHONE_PATTERN)],
      errorMessages: {
        required: 'El número de teléfono es obligatorio',
        pattern: 'Ingresa un teléfono válido de 10 a 15 dígitos',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'password',
      label: passwordLabel,
      type: 'password',
      placeholder: options.isEdit
        ? 'Dejar en blanco para conservar la actual'
        : 'Ingresa la contraseña',
      required: !options.isEdit,
      maxLength: 64,
      validators: options.isEdit ? [optionalPasswordLength] : [Validators.minLength(8)],
      errorMessages: {
        required: 'La contraseña es obligatoria',
        minlength: 'La contraseña debe tener al menos 8 caracteres',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'confirmPassword',
      label: confirmLabel,
      type: 'password',
      placeholder: options.isEdit ? 'Repite la nueva contraseña' : 'Confirma la contraseña',
      required: !options.isEdit,
      maxLength: 64,
      errorMessages: {
        required: 'Confirma la contraseña',
        passwordMismatch: 'Las contraseñas no coinciden',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'role',
      label: 'Rol',
      type: 'select',
      placeholder: 'Selecciona un rol',
      required: true,
      options: options.roleOptions,
      errorMessages: {
        required: 'El rol es obligatorio',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'tenantId',
      label: 'Cafetería',
      type: 'select',
      placeholder: 'Selecciona una cafetería',
      required: true,
      options: options.tenantOptions,
      value: options.tenantValue ?? null,
      disabled: options.tenantDisabled ?? false,
      errorMessages: {
        required: 'Selecciona la cafetería del usuario',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'active',
      label: 'Usuario activo',
      type: 'boolean',
      value: true,
      grids: 'col-span-12 md:col-span-4',
    },
  ];
}
