import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

export class HandTrackingService {
  private handLandmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement | null = null;
  private lastVideoTime = -1;
  private animationId: number | null = null;
  private onResultsCallback: (result: any) => void;

  constructor(onResults: (result: any) => void) {
    this.onResultsCallback = onResults;
  }

  async initialize() {
    try {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      
      this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 2
      });
    } catch (error) {
      console.error("Error initializing hand landmarker:", error);
    }
  }

  start(videoElement: HTMLVideoElement) {
    this.video = videoElement;
    this.detect();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.video = null;
  }

  private detect = () => {
    if (this.video && this.handLandmarker) {
      if (this.video.currentTime !== this.lastVideoTime && !this.video.paused && !this.video.ended) {
        const startTimeMs = performance.now();
        const results = this.handLandmarker.detectForVideo(this.video, startTimeMs);
        this.onResultsCallback(results);
        this.lastVideoTime = this.video.currentTime;
      }
    }
    this.animationId = requestAnimationFrame(this.detect);
  };
}
