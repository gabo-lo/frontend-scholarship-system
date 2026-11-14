import { Validators } from '@angular/forms';
import { FormField } from '@mean/shared';

export const TENANT_FOLIO_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,19}$/i;
export const TENANT_NAME_PATTERN = /^[\p{L}\p{N}\s.'&,-]{3,120}$/u;
export const TENANT_REPRESENTATIVE_PATTERN = /^[\p{L}\s.'-]{3,120}$/u;

export const TENANT_FORM_FIELDS: FormField[] = [
  {
    name: 'folio',
    label: 'Folio',
    type: 'text',
    placeholder: 'Ej. CAF-001',
    required: true,
    maxLength: 20,
    validators: [Validators.pattern(TENANT_FOLIO_PATTERN)],
    errorMessages: {
      required: 'El folio es obligatorio',
      pattern: 'El folio debe iniciar con letra o número y solo admite letras, números y guiones',
    },
    grids: 'col-span-12 md:col-span-4',
  },
  {
    name: 'name',
    label: 'Nombre de la cafetería',
    type: 'text',
    placeholder: 'Ej. Cafetería Central',
    required: true,
    maxLength: 120,
    validators: [Validators.pattern(TENANT_NAME_PATTERN)],
    errorMessages: {
      required: 'El nombre de la cafetería es obligatorio',
      pattern: 'El nombre solo admite letras, números, espacios y los signos . , & -',
    },
    grids: 'col-span-12 md:col-span-8',
  },
  {
    name: 'representative',
    label: 'Representante o jefe',
    type: 'text',
    placeholder: 'Ej. Laura Méndez',
    required: true,
    maxLength: 120,
    validators: [Validators.pattern(TENANT_REPRESENTATIVE_PATTERN)],
    errorMessages: {
      required: 'El representante o jefe es obligatorio',
      pattern: 'El nombre solo admite letras, espacios, puntos y guiones',
    },
    grids: 'col-span-12 md:col-span-8',
  },
  {
    name: 'active',
    label: 'Cafetería activa',
    type: 'boolean',
    value: true,
    grids: 'col-span-12 md:col-span-4',
  },
];
