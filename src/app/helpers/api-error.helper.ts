import { HttpErrorResponse } from '@angular/common/http';

export interface ApiError {
  process?: string;
  message?: string;
  errors?: string[];
}

export class ApiFieldError extends Error {
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string>) {
    super(message);
    this.name = 'ApiFieldError';
    this.fieldErrors = fieldErrors;
  }
}

export function isHttpError(error: unknown): error is HttpErrorResponse {
  return error instanceof HttpErrorResponse;
}

export function isBackendUnavailable(error: unknown): boolean {
  return isHttpError(error) && error.status === 0;
}

export function extractApiError(error: unknown): ApiError | null {
  if (!isHttpError(error)) {
    return null;
  }
  return (error.error as ApiError) ?? null;
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const apiError = extractApiError(error);
  const detail = apiError?.errors?.length ? apiError.errors.join(' ') : '';
  const message = apiError?.message ?? '';

  return [message, detail].filter(Boolean).join(' ') || fallback;
}

export function parseApiFieldErrors(errors: string[] | undefined): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  (errors ?? []).forEach((error) => {
    const separator = error.indexOf(':');
    if (separator < 1) {
      return;
    }
    const field = error.slice(0, separator).trim();
    const message = error.slice(separator + 1).trim();
    if (field && message) {
      fieldErrors[field] = message;
    }
  });
  return fieldErrors;
}

export function apiFieldErrors(error: unknown): Record<string, string> {
  return error instanceof ApiFieldError ? error.fieldErrors : {};
}

export function apiRequestError(error: unknown, fallback: string): Error {
  const apiError = extractApiError(error);
  const fieldErrors = parseApiFieldErrors(apiError?.errors);
  if (Object.keys(fieldErrors).length === 0) {
    return new Error(apiErrorMessage(error, fallback));
  }

  const generalErrors = (apiError?.errors ?? []).filter((item) => item.indexOf(':') <= 0);
  const message = [apiError?.message || fallback, generalErrors.join(' ')]
    .filter(Boolean)
    .join(' ');
  return new ApiFieldError(message, fieldErrors);
}
