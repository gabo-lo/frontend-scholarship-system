import { inject, Service, signal } from '@angular/core';
import { ApiResponse, ApiService } from '@mean/api';
import { apiRequestError } from '@mean/helpers';
import { catchError, defer, Observable, tap, throwError } from 'rxjs';
import {
  BiometricStatusResponse,
  EmbeddingDeleteResponse,
  EnrollmentMode,
  EnrollmentResponse,
  REQUIRED_FRAMES,
  VerificationResponse,
} from './biometric.model';

@Service()
export class BiometricSvc {
  private readonly api = inject(ApiService);
  private readonly _enrollment = signal<EnrollmentResponse | null>(null);
  private readonly _verification = signal<VerificationResponse | null>(null);
  private readonly _status = signal<BiometricStatusResponse | null>(null);

  readonly enrollment = this._enrollment.asReadonly();
  readonly verification = this._verification.asReadonly();
  readonly status = this._status.asReadonly();

  enroll(
    studentId: string,
    frames: Blob[],
    mode: EnrollmentMode = 'replace',
  ): Observable<ApiResponse<EnrollmentResponse>> {
    return defer(() =>
      this.api.postFormData<EnrollmentResponse>(
        `/biometrics/students/${studentId}/enrollments`,
        this.toFormData(frames, mode),
      ),
    ).pipe(
      tap((response) => {
        this._enrollment.set(response.data);
        const current = this._status();
        this._status.set({
          studentId: response.data.studentId,
          enrolled: true,
          count: response.data.count,
          maxEmbeddings: current?.maxEmbeddings ?? 15,
          modelVersion: response.data.modelVersion,
        });
      }),
      catchError((error: unknown) =>
        throwError(() => apiRequestError(error, 'No se pudo registrar la biometría facial')),
      ),
    );
  }

  verify(studentId: string, frames: Blob[]): Observable<ApiResponse<VerificationResponse>> {
    return defer(() =>
      this.api.postFormData<VerificationResponse>(
        `/biometrics/students/${studentId}/verifications`,
        this.toFormData(frames),
      ),
    ).pipe(
      tap((response) => this._verification.set(response.data)),
      catchError((error: unknown) =>
        throwError(() => apiRequestError(error, 'No se pudo verificar la identidad')),
      ),
    );
  }

  fetchStatus(studentId: string): Observable<ApiResponse<BiometricStatusResponse>> {
    return this.api.get<BiometricStatusResponse>(`/biometrics/students/${studentId}/status`).pipe(
      tap((response) => this._status.set(response.data)),
      catchError((error: unknown) =>
        throwError(() => apiRequestError(error, 'No se pudo consultar la biometría facial')),
      ),
    );
  }

  deleteEmbeddings(studentId: string): Observable<ApiResponse<EmbeddingDeleteResponse>> {
    return this.api
      .delete<EmbeddingDeleteResponse>(`/biometrics/students/${studentId}/embeddings`)
      .pipe(
        tap(() => {
          this._enrollment.set(null);
          this._verification.set(null);
          this._status.set(null);
        }),
        catchError((error: unknown) =>
          throwError(() => apiRequestError(error, 'No se pudieron eliminar los registros')),
        ),
      );
  }

  clearResults(): void {
    this._enrollment.set(null);
    this._verification.set(null);
    this._status.set(null);
  }

  private toFormData(frames: Blob[], mode: EnrollmentMode = 'replace'): FormData {
    if (frames.length !== REQUIRED_FRAMES) {
      throw new Error(`Se requieren exactamente ${REQUIRED_FRAMES} frames`);
    }

    const formData = new FormData();
    frames.forEach((frame, index) => {
      formData.append('frames', frame, `frame${index}.jpg`);
    });
    formData.append('mode', mode);
    return formData;
  }
}
