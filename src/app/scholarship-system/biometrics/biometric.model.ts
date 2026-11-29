export const REQUIRED_FRAMES = 5;
export const MAX_FRAME_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_FRAME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type BiometricResult = 'MATCH' | 'NO_MATCH' | 'NO_FACE' | 'LIVENESS_FAILED';
export type EnrollmentMode = 'replace' | 'append';

export const BIOMETRIC_RESULT_LABELS: Record<BiometricResult, string> = {
  MATCH: 'Identidad coincidente',
  NO_MATCH: 'La identidad no coincide',
  NO_FACE: 'No se detectó un rostro',
  LIVENESS_FAILED: 'No se detectó un rostro real',
};

export interface EnrollmentResponse {
  studentId: string;
  count: number;
  modelVersion: string;
}

export interface BiometricStatusResponse {
  studentId: string;
  enrolled: boolean;
  count: number;
  maxEmbeddings: number;
  modelVersion: string | null;
}

export interface VerificationResponse {
  result: BiometricResult;
  similarity: number | null;
  livenessScore: number | null;
  modelVersion: string | null;
  attemptId?: string | null;
}

export interface EmbeddingDeleteResponse {
  deletedCount: number;
}
