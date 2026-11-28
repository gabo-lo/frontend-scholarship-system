import { Validators } from '@angular/forms';
import { FormField, FormFieldOption } from '@mean/shared';
import { PROGRAM_CODE_OPTIONS } from '../student.model';

export const STUDENT_NUMBER_PATTERN = /^[a-zA-Z0-9-]{3,30}$/;
export const STUDENT_FULL_NAME_PATTERN = /^[\p{L}\s.'-]{3,120}$/u;
export const RFID_PATTERN = /^[a-zA-Z0-9]{1,64}$/;

export interface StudentFormOptions {
  isEdit: boolean;
  tenantOptions: FormFieldOption[];
  tenantValue?: string | null;
  tenantDisabled?: boolean;
}

export function buildStudentFormFields(options: StudentFormOptions): FormField[] {
  const fields: FormField[] = [
    {
      name: 'studentNumber',
      label: 'Matrícula',
      type: 'text',
      placeholder: 'Ej. 20240001',
      required: true,
      maxLength: 30,
      validators: [Validators.pattern(STUDENT_NUMBER_PATTERN)],
      errorMessages: {
        required: 'La matrícula es obligatoria',
        pattern: 'La matrícula solo admite letras, números y guiones (3 a 30 caracteres)',
      },
      grids: 'col-span-12 md:col-span-4',
    },
    {
      name: 'fullName',
      label: 'Nombre completo',
      type: 'text',
      placeholder: 'Ej. Ana Sofía Hernández',
      required: true,
      maxLength: 120,
      validators: [Validators.pattern(STUDENT_FULL_NAME_PATTERN)],
      errorMessages: {
        required: 'El nombre completo es obligatorio',
        pattern: 'El nombre solo admite letras, espacios, puntos y guiones (3 a 120 caracteres)',
      },
      grids: 'col-span-12 md:col-span-8',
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
        required: 'Selecciona la cafetería del estudiante',
      },
      grids: 'col-span-12 md:col-span-6',
    },
    {
      name: 'programCode',
      label: 'Programa académico',
      type: 'select',
      placeholder: 'Sin programa',
      options: [{ value: '', label: 'Sin programa' }, ...PROGRAM_CODE_OPTIONS],
      value: '',
      grids: 'col-span-12 md:col-span-6',
    },
    {
      name: 'active',
      label: 'Estudiante activo',
      type: 'boolean',
      value: true,
      grids: 'col-span-12 md:col-span-6',
    },
  ];

  if (options.isEdit) {
    fields.push(
      {
        name: 'rfid',
        label: 'Credencial RFID',
        type: 'text',
        placeholder: 'Dejar en blanco para conservar la actual',
        maxLength: 64,
        validators: [Validators.pattern(RFID_PATTERN)],
        errorMessages: {
          pattern: 'La credencial solo admite letras y números (hasta 64 caracteres)',
        },
        grids: 'col-span-12 md:col-span-6',
      },
      {
        name: 'removeCredential',
        label: 'Quitar credencial actual',
        type: 'boolean',
        value: false,
        grids: 'col-span-12 md:col-span-6',
      },
    );
  }

  return fields;
}
