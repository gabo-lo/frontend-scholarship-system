import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { FormField } from '@mean/shared';
import { DEFAULT_TENANT_TIMEZONE } from '../tenant.model';

export const TENANT_FOLIO_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,19}$/i;
export const TENANT_NAME_PATTERN = /^[\p{L}\p{N}\s.'&,-]{3,120}$/u;
export const TENANT_REPRESENTATIVE_PATTERN = /^[\p{L}\s.'-]{3,120}$/u;
export const TENANT_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const TENANT_END_BEFORE_START_MESSAGE =
  'La hora de fin debe ser posterior a la hora de inicio';

export function mealEndAfterStart(startName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const start = control.parent?.get(startName)?.value;
    if (
      typeof start !== 'string' ||
      !start ||
      typeof control.value !== 'string' ||
      !control.value
    ) {
      return null;
    }
    return control.value <= start ? { mealTimeRange: TENANT_END_BEFORE_START_MESSAGE } : null;
  };
}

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
    name: 'breakfastStart',
    label: 'Inicio de desayuno',
    type: 'time',
    required: true,
    value: '07:00',
    validators: [Validators.pattern(TENANT_TIME_PATTERN)],
    errorMessages: {
      required: 'La hora de inicio de desayuno es obligatoria',
      pattern: 'Ingresa la hora en formato HH:MM',
    },
    grids: 'col-span-12 md:col-span-3',
  },
  {
    name: 'breakfastEnd',
    label: 'Fin de desayuno',
    type: 'time',
    required: true,
    value: '10:00',
    validators: [Validators.pattern(TENANT_TIME_PATTERN), mealEndAfterStart('breakfastStart')],
    errorMessages: {
      required: 'La hora de fin de desayuno es obligatoria',
      pattern: 'Ingresa la hora en formato HH:MM',
      mealTimeRange: TENANT_END_BEFORE_START_MESSAGE,
    },
    grids: 'col-span-12 md:col-span-3',
  },
  {
    name: 'lunchStart',
    label: 'Inicio de comida',
    type: 'time',
    required: true,
    value: '13:00',
    validators: [Validators.pattern(TENANT_TIME_PATTERN)],
    errorMessages: {
      required: 'La hora de inicio de comida es obligatoria',
      pattern: 'Ingresa la hora en formato HH:MM',
    },
    grids: 'col-span-12 md:col-span-3',
  },
  {
    name: 'lunchEnd',
    label: 'Fin de comida',
    type: 'time',
    required: true,
    value: '16:00',
    validators: [Validators.pattern(TENANT_TIME_PATTERN), mealEndAfterStart('lunchStart')],
    errorMessages: {
      required: 'La hora de fin de comida es obligatoria',
      pattern: 'Ingresa la hora en formato HH:MM',
      mealTimeRange: TENANT_END_BEFORE_START_MESSAGE,
    },
    grids: 'col-span-12 md:col-span-3',
  },
  {
    name: 'capacity',
    label: 'Capacidad de fichas',
    type: 'number',
    value: 0,
    min: 0,
    required: true,
    placeholder: 'Ej. 100',
    errorMessages: {
      required: 'La capacidad es obligatoria',
      min: 'La capacidad no puede ser negativa',
    },
    grids: 'col-span-12 md:col-span-4',
  },
  {
    name: 'timezone',
    label: 'Zona horaria',
    type: 'text',
    value: DEFAULT_TENANT_TIMEZONE,
    required: true,
    readonly: true,
    maxLength: 63,
    placeholder: 'Ej. America/Mexico_City',
    errorMessages: {
      required: 'La zona horaria es obligatoria',
      maxlength: 'La zona horaria es demasiado larga',
    },
    grids: 'col-span-12 md:col-span-4',
  },
  {
    name: 'active',
    label: 'Cafetería activa',
    type: 'boolean',
    value: true,
    grids: 'col-span-12 md:col-span-4',
  },
];
