import { CreateStudentRequest, PROGRAM_CODES, UpdateStudentRequest } from './student.model';

function text(value: unknown): string {
  return String(value ?? '').trim();
}

function optionalText(value: unknown): string | null {
  const result = text(value).toUpperCase();
  return result ? result : null;
}

export function toCreateStudentRequest(value: Record<string, unknown>): CreateStudentRequest {
  const programCode = optionalText(value['programCode']);
  const tenantId = text(value['tenantId']);

  return {
    studentNumber: text(value['studentNumber']),
    fullName: text(value['fullName']),
    tenantId: tenantId || null,
    programCode:
      programCode && PROGRAM_CODES.includes(programCode as (typeof PROGRAM_CODES)[number])
        ? programCode
        : null,
    active: Boolean(value['active']),
  };
}

export function toUpdateStudentRequest(value: Record<string, unknown>): UpdateStudentRequest {
  return toCreateStudentRequest(value);
}

export function toCredentialRequest(value: unknown): string {
  return String(value ?? '')
    .replace(/\s/g, '')
    .toUpperCase();
}
