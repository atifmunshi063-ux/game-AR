import * as THREE from 'three';

const _zee = new THREE.Vector3(0, 0, 1);
const _euler = new THREE.Euler();
const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 around X

export class LiveCameraGyroController {
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private hasGyroData = false;
  private alpha = 0;
  private beta = Math.PI / 2;
  private gamma = 0;
  private screenOrientation = 0;
  private boundOrientationHandler: ((e: DeviceOrientationEvent) => void) | null = null;
  private boundScreenOrientationHandler: (() => void) | null = null;

  public async startCamera(videoElement: HTMLVideoElement): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      this.stream = stream;
      this.videoEl = videoElement;
      videoElement.srcObject = stream;
      await videoElement.play();
      return true;
    } catch {
      this.stopCamera();
      return false;
    }
  }

  public stopCamera(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
      this.videoEl = null;
    }
  }

  public async startGyro(): Promise<boolean> {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return false;
    }

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res !== 'granted') return false;
      } catch {
        return false;
      }
    }

    this.boundOrientationHandler = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || event.gamma === null) return;
      this.hasGyroData = true;
      this.alpha = THREE.MathUtils.degToRad(event.alpha);
      this.beta = THREE.MathUtils.degToRad(event.beta);
      this.gamma = THREE.MathUtils.degToRad(event.gamma);
    };

    this.boundScreenOrientationHandler = () => {
      const angle = window.screen?.orientation?.angle ?? 0;
      this.screenOrientation = THREE.MathUtils.degToRad(angle);
    };

    this.boundScreenOrientationHandler();
    window.addEventListener('deviceorientation', this.boundOrientationHandler, true);
    window.addEventListener('orientationchange', this.boundScreenOrientationHandler);
    return true;
  }

  public stopGyro(): void {
    if (this.boundOrientationHandler) {
      window.removeEventListener('deviceorientation', this.boundOrientationHandler, true);
      this.boundOrientationHandler = null;
    }
    if (this.boundScreenOrientationHandler) {
      window.removeEventListener('orientationchange', this.boundScreenOrientationHandler);
      this.boundScreenOrientationHandler = null;
    }
    this.hasGyroData = false;
  }

  public isGyroActive(): boolean {
    return this.hasGyroData;
  }

  public applyOrientationToQuaternion(target: THREE.Quaternion): void {
    if (!this.hasGyroData) return;
    _euler.set(this.beta, this.alpha, -this.gamma, 'YXZ');
    target.setFromEuler(_euler);
    target.multiply(_q1);
    target.multiply(_q0.setFromAxisAngle(_zee, -this.screenOrientation));
  }

  public dispose(): void {
    this.stopCamera();
    this.stopGyro();
  }
}
