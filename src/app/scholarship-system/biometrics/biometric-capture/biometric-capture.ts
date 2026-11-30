import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { DrawingUtils, FaceLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision';
import { MAX_FRAME_BYTES, REQUIRED_FRAMES } from '../biometric.model';
import { FaceLandmarkerService } from '../face-landmarker-service';
import {
  CAPTURE_CROP_EXPANSION,
  CENTER_X_TOLERANCE,
  CENTER_Y_TOLERANCE,
  FACE_STATUS_LABELS,
  FaceStatus,
  isStatusActive,
  MAX_FACE_HEIGHT,
  MAX_FACE_WIDTH,
  MIN_FACE_HEIGHT,
  MIN_FACE_WIDTH,
} from './biometric-capture.model';

const FACE_OVAL_INDICES = [
  ...new Set(
    FaceLandmarker.FACE_LANDMARKS_FACE_OVAL.flatMap((connection) => [
      connection.start,
      connection.end,
    ]),
  ),
];

@Component({
  selector: 'app-biometric-capture',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  templateUrl: './biometric-capture.html',
  styleUrl: './biometric-capture.scss',
})
export class BiometricCapture {
  readonly requiredFrames = input(REQUIRED_FRAMES);
  readonly framesReady = output<Blob[]>();
  readonly captureError = output<string>();
  readonly captureReset = output<void>();

  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly overlayRef = viewChild<ElementRef<HTMLCanvasElement>>('overlay');
  private readonly destroyRef = inject(DestroyRef);
  private readonly landmarkerSvc = inject(FaceLandmarkerService);

  readonly statusLabels = FACE_STATUS_LABELS;
  readonly isStatusActive = isStatusActive;
  readonly frameSlots = Array.from({ length: REQUIRED_FRAMES }, (_, index) => index + 1);

  readonly starting = signal(false);
  readonly cameraActive = signal(false);
  readonly detectorReady = signal(false);
  readonly faceCentered = signal(false);
  readonly faceStatus = signal<FaceStatus>('idle');
  readonly capturedCount = signal(0);
  readonly previews = signal<string[]>([]);
  readonly ready = signal(false);

  private readonly frames: Blob[] = [];
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private frameId: number | null = null;
  private lastVideoTime = -1;
  private lastLandmarks: NormalizedLandmark[] | null = null;
  private capturing = false;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.cleanup();
      this.landmarkerSvc.close();
    });
  }

  protected async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.captureError.emit('Este navegador no permite acceder a la cámara.');
      return;
    }

    this.reset();
    this.starting.set(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      const video = this.videoRef()?.nativeElement;
      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      this.stream = stream;
      video.srcObject = stream;
      await video.play();
      this.cameraActive.set(true);
      this.faceStatus.set('loading');

      try {
        await this.landmarkerSvc.load();
        this.detectorReady.set(true);
        this.faceStatus.set('no-face');
        this.startLoop();
        this.timer = setInterval(() => void this.captureFrame(), 700);
      } catch {
        this.faceStatus.set('error');
        this.captureError.emit(
          'No se pudo cargar el detector facial. Revisa tu conexión e inténtalo de nuevo.',
        );
      }
    } catch {
      this.stopStream();
      this.cameraActive.set(false);
      this.faceStatus.set('idle');
      this.captureError.emit(
        'No se pudo activar la cámara. Revisa los permisos e inténtalo de nuevo.',
      );
    } finally {
      this.starting.set(false);
    }
  }

  protected reset(): void {
    this.cleanup();
    this.frames.length = 0;
    this.lastLandmarks = null;
    this.capturedCount.set(0);
    this.previews.set([]);
    this.ready.set(false);
    this.cameraActive.set(false);
    this.detectorReady.set(false);
    this.faceCentered.set(false);
    this.faceStatus.set('idle');
    this.captureReset.emit();
  }

  protected statusIcon(status: FaceStatus): string {
    switch (status) {
      case 'ready':
        return 'check_circle';
      case 'multiple-faces':
        return 'group';
      case 'no-face':
      case 'off-center':
        return 'center_focus_weak';
      case 'loading':
        return 'progress_activity';
      case 'error':
        return 'error_outline';
      default:
        return 'videocam_front';
    }
  }

  private async captureFrame(): Promise<void> {
    if (
      this.capturing ||
      !this.cameraActive() ||
      !this.detectorReady() ||
      !this.faceCentered() ||
      this.frames.length >= this.requiredFrames()
    ) {
      return;
    }

    const video = this.videoRef()?.nativeElement;
    const canvas = this.canvasRef()?.nativeElement;
    if (!video || !canvas || video.readyState < 2) {
      return;
    }

    this.capturing = true;
    try {
      const crop = this.faceCrop(this.lastLandmarks, video.videoWidth, video.videoHeight);
      canvas.width = crop.width;
      canvas.height = crop.height;
      const context = canvas.getContext('2d');
      if (!context) {
        this.captureError.emit('No se pudo procesar la imagen de la cámara.');
        return;
      }

      context.drawImage(
        video,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        crop.width,
        crop.height,
      );
      const frame = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9),
      );
      if (!frame) {
        this.captureError.emit('No se pudo capturar el frame.');
        return;
      }
      if (frame.size > MAX_FRAME_BYTES) {
        this.captureError.emit('La imagen capturada supera el tamaño permitido.');
        return;
      }

      this.frames.push(frame);
      this.previews.update((items) => [...items, URL.createObjectURL(frame)]);
      this.capturedCount.set(this.frames.length);

      if (this.frames.length >= this.requiredFrames()) {
        this.stopTimer();
        this.stopLoop();
        this.stopStream();
        this.cameraActive.set(false);
        this.ready.set(true);
        this.framesReady.emit([...this.frames]);
      }
    } finally {
      this.capturing = false;
    }
  }

  private startLoop(): void {
    if (this.frameId !== null) {
      return;
    }
    this.frameId = requestAnimationFrame(this.renderLoop);
  }

  private readonly renderLoop = (): void => {
    if (!this.cameraActive()) {
      return;
    }

    const video = this.videoRef()?.nativeElement;
    if (video && video.readyState >= 2 && video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = video.currentTime;
      const result = this.landmarkerSvc.detect(video, performance.now());
      const faces = result?.faceLandmarks ?? [];
      if (faces.length > 1) {
        this.lastLandmarks = null;
        this.faceCentered.set(false);
        this.faceStatus.set('multiple-faces');
        this.drawOverlay(faces[0] ?? null);
      } else {
        const landmarks = faces[0] ?? null;
        this.lastLandmarks = landmarks;
        this.updateFaceStatus(landmarks);
        this.drawOverlay(landmarks);
      }
    }

    this.frameId = requestAnimationFrame(this.renderLoop);
  };

  private updateFaceStatus(landmarks: NormalizedLandmark[] | null): void {
    if (!landmarks) {
      this.faceCentered.set(false);
      this.faceStatus.set('no-face');
      return;
    }

    const points = FACE_OVAL_INDICES.map((index) => landmarks[index]).filter(
      (point): point is NormalizedLandmark => !!point,
    );
    if (points.length === 0) {
      this.faceCentered.set(false);
      this.faceStatus.set('no-face');
      return;
    }

    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const width = maxX - minX;
    const height = maxY - minY;

    const centered =
      Math.abs(centerX - 0.5) <= CENTER_X_TOLERANCE &&
      Math.abs(centerY - 0.5) <= CENTER_Y_TOLERANCE &&
      width >= MIN_FACE_WIDTH &&
      width <= MAX_FACE_WIDTH &&
      height >= MIN_FACE_HEIGHT &&
      height <= MAX_FACE_HEIGHT;

    this.faceCentered.set(centered);
    this.faceStatus.set(centered ? 'ready' : 'off-center');
  }

  private faceCrop(
    landmarks: NormalizedLandmark[] | null,
    videoWidth: number,
    videoHeight: number,
  ): { x: number; y: number; width: number; height: number } {
    if (!landmarks) {
      return { x: 0, y: 0, width: videoWidth, height: videoHeight };
    }

    const points = FACE_OVAL_INDICES.map((index) => landmarks[index]).filter(
      (point): point is NormalizedLandmark => !!point,
    );
    if (points.length === 0) {
      return { x: 0, y: 0, width: videoWidth, height: videoHeight };
    }

    const xs = points.map((point) => point.x * videoWidth);
    const ys = points.map((point) => point.y * videoHeight);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const faceWidth = maxX - minX;
    const faceHeight = maxY - minY;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const size = Math.max(faceWidth, faceHeight) * CAPTURE_CROP_EXPANSION;

    let x = Math.round(centerX - size / 2);
    let y = Math.round(centerY - size / 2);
    let width = Math.round(size);
    let height = Math.round(size);

    x = Math.max(0, x);
    y = Math.max(0, y);
    if (x + width > videoWidth) {
      width = videoWidth - x;
    }
    if (y + height > videoHeight) {
      height = videoHeight - y;
    }
    if (width <= 0 || height <= 0) {
      return { x: 0, y: 0, width: videoWidth, height: videoHeight };
    }

    return { x, y, width, height };
  }

  private drawOverlay(landmarks: NormalizedLandmark[] | null): void {
    const canvas = this.overlayRef()?.nativeElement;
    const video = this.videoRef()?.nativeElement;
    if (!canvas || !video) {
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    context.clearRect(0, 0, canvas.width, canvas.height);
    const color = this.faceCentered() ? '#2e7d32' : '#ffb74d';
    context.save();
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.setLineDash([8, 6]);
    context.beginPath();
    context.ellipse(
      canvas.width / 2,
      canvas.height / 2,
      canvas.width * 0.21,
      canvas.height * 0.31,
      0,
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.restore();

    if (!landmarks) {
      return;
    }

    const utils = new DrawingUtils(context);
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_TESSELATION, {
      color: 'rgba(46, 125, 50, 0.28)',
      lineWidth: 1,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, {
      color,
      lineWidth: 2,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, {
      color: '#00c8a0',
      lineWidth: 1.5,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, {
      color: '#00c8a0',
      lineWidth: 1.5,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW, {
      color: '#00c8a0',
      lineWidth: 1.5,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW, {
      color: '#00c8a0',
      lineWidth: 1.5,
    });
    utils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LIPS, {
      color,
      lineWidth: 1.5,
    });
    utils.drawLandmarks(landmarks, {
      color,
      fillColor: '#ffffff',
      radius: 1.2,
      lineWidth: 1,
    });
  }

  private cleanup(): void {
    this.stopTimer();
    this.stopLoop();
    this.stopStream();
    this.previews().forEach((url) => URL.revokeObjectURL(url));
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private stopLoop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  private stopStream(): void {
    const video = this.videoRef()?.nativeElement;
    if (video) {
      video.srcObject = null;
    }
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
