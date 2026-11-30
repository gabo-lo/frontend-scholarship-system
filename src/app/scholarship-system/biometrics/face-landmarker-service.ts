import { Service, signal } from '@angular/core';
import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
} from '@mediapipe/tasks-vision';

const WASM_PATH = '/biometrics/wasm';
const MODEL_PATH = '/biometrics/face_landmarker.task';

@Service()
export class FaceLandmarkerService {
  private readonly _ready = signal(false);
  private landmarker: FaceLandmarker | null = null;
  private loading: Promise<FaceLandmarker> | null = null;

  readonly ready = this._ready.asReadonly();

  async load(): Promise<FaceLandmarker> {
    if (this.landmarker) {
      return this.landmarker;
    }
    if (this.loading) {
      return this.loading;
    }

    this.loading = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 2,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
      this.landmarker = landmarker;
      this._ready.set(true);
      return landmarker;
    })();

    try {
      return await this.loading;
    } catch (error) {
      this.loading = null;
      throw error;
    }
  }

  detect(video: HTMLVideoElement, timestampMs: number): FaceLandmarkerResult | null {
    if (!this.landmarker) {
      return null;
    }
    return this.landmarker.detectForVideo(video, timestampMs);
  }

  close(): void {
    this.landmarker?.close();
    this.landmarker = null;
    this.loading = null;
    this._ready.set(false);
  }
}
