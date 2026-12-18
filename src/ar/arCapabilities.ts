export interface DeviceCompatibilityReport {
  webXrSupported: boolean;
  cameraApiAvailable: boolean;
  motionSensorsAvailable: boolean;
  webgl2Supported: boolean;
  hapticsSupported: boolean;
  gpuRenderer: string;
  isMobileDevice: boolean;
  recommendedMode: 'webxr' | 'camera_gyro' | 'desktop_3d';
  notes: string[];
}

export async function probeDeviceCompatibility(): Promise<DeviceCompatibilityReport> {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const win = typeof window !== 'undefined' ? window : undefined;

  let webXrSupported = false;
  if (nav && 'xr' in nav && nav.xr) {
    try {
      webXrSupported = await nav.xr.isSessionSupported('immersive-ar');
    } catch {
      webXrSupported = false;
    }
  }

  const cameraApiAvailable = Boolean(nav?.mediaDevices?.getUserMedia);
  const motionSensorsAvailable = Boolean(
    win && ('DeviceOrientationEvent' in win || 'DeviceMotionEvent' in win)
  );
  const hapticsSupported = Boolean(nav && typeof nav.vibrate === 'function');

  let webgl2Supported = false;
  let gpuRenderer = 'Unavailable';
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      webgl2Supported = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      gpuRenderer = String(gl.getParameter(param) || 'WebGL2');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  const ua = nav?.userAgent ?? '';
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(ua);

  let recommendedMode: 'webxr' | 'camera_gyro' | 'desktop_3d' = 'desktop_3d';
  if (webXrSupported) {
    recommendedMode = 'webxr';
  } else if (isMobileDevice && cameraApiAvailable) {
    recommendedMode = 'camera_gyro';
  }

  const notes: string[] = [];
  if (webXrSupported) {
    notes.push('WebXR immersive-ar is supported (ARCore 6DoF & hit-testing ready).');
  } else if (isMobileDevice) {
    notes.push(
      'WebXR immersive-ar is unavailable on this browser; Live Rear Camera + Gyroscope AR fallback is supported.'
    );
  } else {
    notes.push(
      'Desktop browser detected: 3D Tactical Calibration Range is active. Open on an ARCore Android Chrome device for live WebXR passthrough, or use Unity 6 + ARCore C# source for native Android APK.'
    );
  }

  if (!cameraApiAvailable) {
    notes.push('Camera stream requires HTTPS (or localhost) and user camera permission.');
  }

  return {
    webXrSupported,
    cameraApiAvailable,
    motionSensorsAvailable,
    webgl2Supported,
    hapticsSupported,
    gpuRenderer,
    isMobileDevice,
    recommendedMode,
    notes,
  };
}

export function triggerHaptic(pattern: number | number[], enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined') return;
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore blocked vibration calls
    }
  }
}
