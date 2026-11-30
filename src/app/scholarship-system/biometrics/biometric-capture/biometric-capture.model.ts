export type FaceStatus =
  'idle' | 'loading' | 'no-face' | 'multiple-faces' | 'off-center' | 'ready' | 'error';

export const FACE_STATUS_LABELS: Record<FaceStatus, string> = {
  idle: 'Cámara detenida',
  loading: 'Cargando detector facial…',
  'no-face': 'Coloca tu rostro frente a la cámara',
  'multiple-faces': 'Solo debe haber una persona en cámara',
  'off-center': 'Centra tu rostro en la guía',
  ready: 'Rostro centrado, capturando…',
  error: 'Detector no disponible',
};

export const CENTER_X_TOLERANCE = 0.12;
export const CENTER_Y_TOLERANCE = 0.14;
export const MIN_FACE_WIDTH = 0.2;
export const MAX_FACE_WIDTH = 0.65;
export const MIN_FACE_HEIGHT = 0.26;
export const MAX_FACE_HEIGHT = 0.78;
export const CAPTURE_CROP_EXPANSION = 1.8;

export function isStatusActive(status: FaceStatus): boolean {
  return status === 'ready' || status === 'off-center';
}
