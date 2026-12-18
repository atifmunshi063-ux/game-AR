import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  applyDamageToHealth,
  calculateScoreAward,
  canFireWeapon,
  computeAccuracy,
  consumeAmmo,
  ENEMY_SPECS,
  EnemyArchetype,
  GameMode,
  GamePhase,
  getComboMultiplier,
  getWaveConfig,
  MODE_CONFIGS,
  pickArchetype,
  TrackingMode,
  TrackingStatus,
} from '../game/rules';
import { soundEngine } from '../audio/soundEngine';
import { triggerHaptic } from '../ar/arCapabilities';
import { LiveCameraGyroController } from '../ar/cameraController';
import {
  BlasterRig,
  createCalibrationRange,
  createEnergyBlasterGroup,
  createEnemyModel,
  DroneModelRig,
} from './proceduralModels';
import { VfxPool } from './vfxPool';

export interface FloatingDamageEvent {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit: boolean;
  isKill: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  trackingMode: TrackingMode;
  trackingStatus: TrackingStatus;
  score: number;
  bestScore: number;
  combo: number;
  multiplier: number;
  health: number;
  maxHealth: number;
  ammo: number;
  maxAmmo: number;
  unlimitedAmmo: boolean;
  isReloading: boolean;
  reloadProgress: number;
  wave: number;
  waveKills: number;
  waveTargetKills: number;
  timeRemainingSec: number | null;
  targetsRemaining: number;
  shotsFired: number;
  shotsHit: number;
  accuracy: number;
  victory: boolean;
  crosshairLocked: boolean;
  targetDistanceMeters: number | null;
  elapsedSec: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onDamagePopup: (popup: FloatingDamageEvent) => void;
  onHitMarker: (isKill: boolean) => void;
  onWarningBanner: (msg: string | null) => void;
}

interface ActiveEnemy {
  id: number;
  archetype: EnemyArchetype;
  rig: DroneModelRig;
  hp: number;
  maxHp: number;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  phaseOffset: number;
  orbitAngle: number;
  orbitRadius: number;
  speedMult: number;
  state: 'alive' | 'windup' | 'charging' | 'dying';
  stateTimer: number;
  attackCooldown: number;
  hitFlashTimer: number;
  lifetime: number;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _ndc = new THREE.Vector2(0, 0);
const _gyroQuat = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

const BEST_SCORE_STORAGE_KEY = 'reality_strike_best_scores_v1';

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function loadBestScores(): Record<GameMode, number> {
  try {
    const raw = localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    if (!raw) return { training: 0, survival: 0, time_attack: 0 };
    const parsed = JSON.parse(raw) as Partial<Record<GameMode, number>>;
    return {
      training: Number(parsed.training) || 0,
      survival: Number(parsed.survival) || 0,
      time_attack: Number(parsed.time_attack) || 0,
    };
  } catch {
    return { training: 0, survival: 0, time_attack: 0 };
  }
}

function saveBestScore(mode: GameMode, score: number): void {
  try {
    const all = loadBestScores();
    if (score > all[mode]) {
      all[mode] = score;
      localStorage.setItem(BEST_SCORE_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignore storage failures
  }
}

export class RealityStrikeEngine {
  private container: HTMLElement;
  private videoElement: HTMLVideoElement;
  private callbacks: EngineCallbacks;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private raycaster = new THREE.Raycaster();
  private blaster: BlasterRig;
  private calibrationRange: THREE.Group;
  private vfxPool: VfxPool;
  private cameraGyro = new LiveCameraGyroController();
  private xrSession: XRSession | null = null;

  private enemies: ActiveEnemy[] = [];
  private hitboxes: THREE.Mesh[] = [];
  private nextEnemyId = 1;
  private nextPopupId = 1;

  // Game State
  private phase: GamePhase = 'title';
  private mode: GameMode = 'survival';
  private trackingMode: TrackingMode = 'desktop_3d';
  private trackingStatus: TrackingStatus = 'tracking';
  private preferRealAr = true;
  private hapticsEnabled = true;
  private aimSensitivity = 1.0;

  private score = 0;
  private bestScores = loadBestScores();
  private combo = 0;
  private comboTimer = 0;
  private health = 100;
  private ammo = 12;
  private isReloading = false;
  private reloadTimer = 0;
  private fireCooldown = 0;
  private muzzleFlashTimer = 0;
  private recoilOffset = 0;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private crosshairLocked = false;
  private targetDistanceMeters: number | null = null;
  private elapsedSec = 0;

  private wave = 1;
  private waveKills = 0;
  private totalKills = 0;
  private spawnTimer = 0;
  private timeRemainingSec: number | null = null;
  private shotsFired = 0;
  private shotsHit = 0;
  private victory = false;

  // Input & camera look state
  private yaw = 0;
  private pitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private joystickX = 0;
  private joystickY = 0;
  private keysPressed = new Set<string>();
  private isPointerDown = false;
  private pointerMovedDist = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Loop & timing
  private frameId = 0;
  private lastTimeMs = 0;
  private hudEmitAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private titleTourAngle = 0;

  constructor(
    container: HTMLElement,
    videoElement: HTMLVideoElement,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.videoElement = videoElement;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.xr.enabled = true;
    this.renderer.setClearColor(0x060b14, 1);

    const width = container.clientWidth || window.innerWidth || 1280;
    const height = container.clientHeight || window.innerHeight || 720;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.dataset.testid = 'ar-game-canvas';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b14);
    this.scene.fog = new THREE.FogExp2(0x060b14, 0.024);

    // Procedural Studio Environment Map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.05, 120);
    this.camera.position.set(0, 0, 0);
    this.scene.add(this.camera);

    // 3-point warm/cool lighting rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 1.85);
    keyLight.position.set(6, 10, 7);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.9);
    rimLight.position.set(-7, 4, -8);
    this.scene.add(rimLight);

    // Range & Viewmodel & VFX
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.calibrationRange = createCalibrationRange(this.isSoftwareGl, maxAniso);
    this.scene.add(this.calibrationRange);

    this.blaster = createEnergyBlasterGroup();
    this.camera.add(this.blaster.root);
    this.blaster.root.visible = false;

    this.vfxPool = new VfxPool(this.scene);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
    this.bindEvents();

    // Populate initial showcase drones for Title Screen tour and render first frame immediately
    this.spawnTitleShowcase();
    this.updateTitleTour(0);
    this.renderer.render(this.scene, this.camera);
    this.emitHud();

    this.lastTimeMs = performance.now();
    this.scheduleNextTick();
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    if (this.renderer.xr.isPresenting) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (aspect < 0.75) {
      this.blaster.root.position.set(0.13, -0.22, -0.52);
    } else {
      this.blaster.root.position.set(0.24, -0.18, -0.46);
    }
    this.renderer.setSize(width, height);
    this.renderer.render(this.scene, this.camera);
  };

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private unbindEvents(): void {
    const canvas = this.renderer.domElement;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);

    canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }

  private onWindowBlur = (): void => {
    this.keysPressed.clear();
    this.isPointerDown = false;
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysPressed.clear();
      this.isPointerDown = false;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keysPressed.add(e.code);

    if (this.phase === 'playing') {
      if (e.code === 'Space' || e.code === 'KeyF') {
        e.preventDefault();
        this.fireAtCenter();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        this.triggerReload();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.pauseGame();
      }
    } else if (this.phase === 'paused') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.resumeGame();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    soundEngine.unlock();
    this.isPointerDown = true;
    this.pointerMovedDist = 0;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || !this.isPointerDown) return;
    if (this.trackingMode === 'camera_gyro' && this.cameraGyro.isGyroActive()) return;

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist += Math.hypot(dx, dy);

    const sens = 0.0034 * this.aimSensitivity;
    this.targetYaw -= dx * sens;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - dy * sens,
      -Math.PI * 0.42,
      Math.PI * 0.42
    );
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    if (this.phase !== 'playing') return;

    // A quick tap/click (< 10px drag) fires!
    if (this.pointerMovedDist < 10) {
      if (this.trackingMode === 'desktop_3d') {
        const rect = this.renderer.domElement.getBoundingClientRect();
        const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.fireAtNdc(ndcX, ndcY);
      } else {
        this.fireAtCenter();
      }
    }
  };

  public setSettings(opts: {
    preferRealAr?: boolean;
    hapticsEnabled?: boolean;
    aimSensitivity?: number;
  }): void {
    if (opts.preferRealAr !== undefined) this.preferRealAr = opts.preferRealAr;
    if (opts.hapticsEnabled !== undefined) this.hapticsEnabled = opts.hapticsEnabled;
    if (opts.aimSensitivity !== undefined) this.aimSensitivity = opts.aimSensitivity;
  }

  public async startGame(mode: GameMode): Promise<void> {
    this.mode = mode;
    const cfg = MODE_CONFIGS[mode];

    this.clearEnemies();
    this.vfxPool.clearAll();

    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.health = cfg.maxHealth;
    this.ammo = cfg.magazineSize;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.wave = 1;
    this.waveKills = 0;
    this.totalKills = 0;
    this.spawnTimer = 0.2;
    this.timeRemainingSec = cfg.initialTimeSec;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.victory = false;
    this.elapsedSec = 0;
    this.targetDistanceMeters = null;
    this.joystickX = 0;
    this.joystickY = 0;

    this.yaw = 0;
    this.pitch = 0;
    this.targetYaw = 0;
    this.targetPitch = 0;
    this.keysPressed.clear();
    this.camera.position.set(0, 0, 0);
    this.camera.rotation.set(0, 0, 0);

    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.blaster.root.visible = true;

    // Attempt Real AR activation if preferred and on AR-capable device
    await this.configureTrackingMode();

    // Immediately spawn initial wave targets right in front of the player
    this.spawnInitialTargetsForMode();
    this.emitHud();
  }

  private async configureTrackingMode(): Promise<void> {
    this.callbacks.onWarningBanner(null);
    if (!this.preferRealAr) {
      this.activateDesktop3DRange();
      return;
    }

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    // 1. Try WebXR immersive-ar on ARCore devices
    if (isMobile && 'xr' in navigator && navigator.xr) {
      try {
        const supported = await navigator.xr.isSessionSupported('immersive-ar');
        if (supported) {
          const session = await navigator.xr.requestSession('immersive-ar', {
            requiredFeatures: ['local-floor'],
            optionalFeatures: ['hit-test', 'dom-overlay'],
            domOverlay: { root: document.body },
          } as XRSessionInit);
          this.xrSession = session;
          session.addEventListener('end', () => {
            this.xrSession = null;
            if (this.phase === 'playing') {
              this.activateDesktop3DRange();
            }
          });
          this.renderer.xr.setReferenceSpaceType('local-floor');
          await this.renderer.xr.setSession(session);
          this.setPassthroughVisuals(true);
          this.trackingMode = 'webxr';
          this.trackingStatus = 'tracking';
          this.emitHud();
          return;
        }
      } catch {
        // Fall through to Live Camera + Gyro
      }
    }

    // 2. Try Live Rear Camera + Gyroscope on mobile devices
    if (isMobile && typeof navigator.mediaDevices?.getUserMedia === 'function') {
      const camOk = await this.cameraGyro.startCamera(this.videoElement);
      if (camOk) {
        await this.cameraGyro.startGyro();
        this.setPassthroughVisuals(true);
        this.trackingMode = 'camera_gyro';
        this.trackingStatus = 'tracking';
        this.emitHud();
        return;
      }
    }

    // 3. Clean 3D Tactical Calibration Range (desktop / no camera)
    this.activateDesktop3DRange();
  }

  private setPassthroughVisuals(enabled: boolean): void {
    if (enabled) {
      this.scene.background = null;
      this.scene.fog = null;
      this.calibrationRange.visible = false;
      this.renderer.setClearColor(0x000000, 0);
    } else {
      this.scene.background = new THREE.Color(0x060b14);
      this.scene.fog = new THREE.FogExp2(0x060b14, 0.024);
      this.calibrationRange.visible = true;
      this.renderer.setClearColor(0x060b14, 1);
    }
  }

  private activateDesktop3DRange(): void {
    this.cameraGyro.dispose();
    this.setPassthroughVisuals(false);
    this.trackingMode = 'desktop_3d';
    this.trackingStatus = 'tracking';
  }

  public async enableLiveCameraManually(): Promise<boolean> {
    const camOk = await this.cameraGyro.startCamera(this.videoElement);
    if (!camOk) {
      this.callbacks.onWarningBanner('Camera permission denied or no camera available.');
      return false;
    }
    await this.cameraGyro.startGyro();
    this.setPassthroughVisuals(true);
    this.trackingMode = 'camera_gyro';
    this.trackingStatus = 'tracking';
    this.callbacks.onWarningBanner(null);
    this.emitHud();
    return true;
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    document.body.dataset.state = 'paused';
    this.keysPressed.clear();
    this.isPointerDown = false;
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.lastTimeMs = performance.now();
    this.emitHud();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    document.body.dataset.state = 'title';
    this.keysPressed.clear();
    this.isPointerDown = false;
    this.blaster.root.visible = false;
    this.callbacks.onWarningBanner(null);

    if (this.xrSession) {
      this.xrSession.end().catch(() => {});
      this.xrSession = null;
    }
    this.activateDesktop3DRange();
    this.clearEnemies();
    this.vfxPool.clearAll();
    this.spawnTitleShowcase();
    this.emitHud();
  }

  public triggerReload(): void {
    if (this.phase !== 'playing') return;
    const cfg = MODE_CONFIGS[this.mode];
    if (cfg.unlimitedAmmo || this.isReloading || this.ammo >= cfg.magazineSize) return;
    this.isReloading = true;
    this.reloadTimer = cfg.reloadDurationSec;
    soundEngine.playReload();
    triggerHaptic([20, 40, 20], this.hapticsEnabled);
    this.emitHud();
  }

  public fireAtCenter(): void {
    this.fireAtNdc(0, 0);
  }

  private fireAtNdc(ndcX: number, ndcY: number): void {
    if (this.phase !== 'playing') return;
    const cfg = MODE_CONFIGS[this.mode];

    if (!canFireWeapon(this.ammo, cfg.unlimitedAmmo, this.isReloading, this.fireCooldown)) {
      if (!this.isReloading && !cfg.unlimitedAmmo && this.ammo <= 0) {
        soundEngine.playEmptyClick();
        this.triggerReload();
      }
      return;
    }

    this.ammo = consumeAmmo(this.ammo, cfg.unlimitedAmmo);
    this.fireCooldown = 0.16;
    this.muzzleFlashTimer = 0.065;
    this.recoilOffset = 0.065;
    this.shotsFired += 1;
    soundEngine.playBlasterShot();
    triggerHaptic(18, this.hapticsEnabled);

    // Raycast from camera through aim coordinate
    _ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(_ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxes, false);

    // Spawn energy bolt visual from blaster muzzle tip
    this.blaster.muzzleTip.getWorldPosition(_vec3A);
    if (hits.length > 0) {
      _vec3B.copy(hits[0].point);
    } else {
      _vec3B.copy(this.raycaster.ray.origin).addScaledVector(this.raycaster.ray.direction, 26);
    }
    this.vfxPool.spawnBolt(_vec3A, _vec3B, 58, false, 0);

    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      const enemyId = Number(hitMesh.userData.enemyId);
      const enemy = this.enemies.find((e) => e.id === enemyId && e.state !== 'dying');
      if (enemy) {
        const distToCenter = hits[0].point.distanceTo(enemy.pos);
        const isCrit = distToCenter < ENEMY_SPECS[enemy.archetype].hitboxRadius * 0.42;
        this.applyHitToEnemy(enemy, isCrit ? 2 : 1, isCrit, hits[0].point);
      }
    } else {
      // Missed shot breaks combo slightly? Keep combo forgiving unless timer expires
    }

    if (!cfg.unlimitedAmmo && this.ammo === 0 && !this.isReloading) {
      this.triggerReload();
    }

    this.emitHud();
  }

  private applyHitToEnemy(
    enemy: ActiveEnemy,
    damage: number,
    isCrit: boolean,
    hitPoint: THREE.Vector3
  ): void {
    this.shotsHit += 1;
    enemy.hp -= damage;
    enemy.hitFlashTimer = 0.075;

    const isKill = enemy.hp <= 0;
    this.combo += 1;
    this.comboTimer = 4.2;

    const spec = ENEMY_SPECS[enemy.archetype];
    const points = isKill
      ? calculateScoreAward(spec.baseScore, this.combo, isCrit)
      : calculateScoreAward(Math.round(spec.baseScore * 0.25), this.combo, isCrit);
    this.score += points;

    if (this.score > this.bestScores[this.mode]) {
      this.bestScores[this.mode] = this.score;
      saveBestScore(this.mode, this.score);
    }

    soundEngine.playHitConfirm(isKill, isCrit);
    this.callbacks.onHitMarker(isKill);

    // Project 3D hit point to screen coordinates for floating damage text
    _vec3C.copy(hitPoint).project(this.camera);
    if (_vec3C.z >= -1 && _vec3C.z <= 1) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      const sx = ((_vec3C.x + 1) / 2) * width;
      const sy = ((-_vec3C.y + 1) / 2) * height;
      this.callbacks.onDamagePopup({
        id: this.nextPopupId++,
        x: sx,
        y: sy,
        text: isCrit ? `CRIT +${points}` : `+${points}`,
        isCrit,
        isKill,
      });
    }

    if (isKill) {
      enemy.state = 'dying';
      enemy.stateTimer = 0.32;
      enemy.rig.telegraphMesh.visible = false;
      this.hitstopTimer = 0.042;
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.32);

      // Bonus Quantum Core refills +3 energy ammo
      if (enemy.archetype === 'bonus_core') {
        const cfg = MODE_CONFIGS[this.mode];
        if (!cfg.unlimitedAmmo) {
          this.ammo = Math.min(cfg.magazineSize, this.ammo + 3);
        }
      }

      soundEngine.playExplosion();
      triggerHaptic([30, 20, 45], this.hapticsEnabled);
      this.vfxPool.spawnBurst(
        enemy.pos,
        22,
        enemy.archetype === 'bonus_core' ? 0xfacc15 : 0x22d3ee,
        5.8,
        1.25
      );

      this.waveKills += 1;
      this.totalKills += 1;

      if (this.mode === 'survival') {
        const waveCfg = getWaveConfig(this.wave, this.mode);
        if (this.waveKills >= waveCfg.targetKills) {
          this.wave += 1;
          this.waveKills = 0;
          soundEngine.playWaveClear();
        }
      }
    } else {
      this.vfxPool.spawnBurst(hitPoint, 7, 0x67e8f9, 3.6, 0.8);
    }
  }

  private spawnTitleShowcase(): void {
    const showcase: Array<{ type: EnemyArchetype; x: number; y: number; z: number }> = [
      { type: 'scout_drone', x: 2.1, y: 0.45, z: -4.1 },
      { type: 'orbiter_drone', x: 3.3, y: 0.95, z: -5.3 },
      { type: 'heavy_charger', x: 1.5, y: -0.35, z: -5.6 },
    ];
    showcase.forEach((item) => {
      this.spawnEnemyAt(item.type, new THREE.Vector3(item.x, item.y, item.z), 0.7);
    });
  }

  private spawnInitialTargetsForMode(): void {
    // Always frame an immediate front target so first seconds feel responsive & clear
    if (this.mode === 'training') {
      this.spawnEnemyAt('holo_target', new THREE.Vector3(0, 0.15, -5.8), 0.6);
      this.spawnEnemyAt('holo_target', new THREE.Vector3(-2.6, 0.6, -6.5), 0.6);
      this.spawnEnemyAt('holo_target', new THREE.Vector3(2.6, 0.4, -6.5), 0.6);
      this.spawnEnemyAt('bonus_core', new THREE.Vector3(0, 1.4, -7.2), 0.7);
    } else {
      this.spawnEnemyAt('scout_drone', new THREE.Vector3(0, 0.3, -6.2), 0.9);
      this.spawnEnemyAt('scout_drone', new THREE.Vector3(-2.5, 0.8, -7.5), 0.9);
      this.spawnEnemyAt('holo_target', new THREE.Vector3(2.4, 0.2, -6.8), 0.9);
    }
  }

  private spawnWaveEnemy(): void {
    const waveCfg = getWaveConfig(this.wave, this.mode);
    const activeCount = this.enemies.filter((e) => e.state !== 'dying').length;
    if (activeCount >= waveCfg.maxConcurrent) return;

    const archetype = pickArchetype(waveCfg.archetypeWeights, Math.random());

    // Spawn within a comfortable front-to-mid arc (-95° to +95° relative to player yaw)
    const spread = this.mode === 'training' ? Math.PI * 0.48 : Math.PI * 0.78;
    const angle = this.yaw + (Math.random() - 0.5) * spread * 2;
    const dist = 5.5 + Math.random() * 4.5;
    const height = -0.35 + Math.random() * 2.1;

    const spawnPos = new THREE.Vector3(
      -Math.sin(angle) * dist,
      height,
      -Math.cos(angle) * dist
    );
    this.spawnEnemyAt(archetype, spawnPos, waveCfg.speedMultiplier);
  }

  private spawnEnemyAt(
    archetype: EnemyArchetype,
    pos: THREE.Vector3,
    speedMult: number
  ): void {
    const id = this.nextEnemyId++;
    const spec = ENEMY_SPECS[archetype];
    const rig = createEnemyModel(archetype, id);
    rig.group.position.copy(pos);
    this.scene.add(rig.group);
    this.hitboxes.push(rig.hitbox);

    const orbitAngle = Math.atan2(pos.x, pos.z);
    const orbitRadius = Math.hypot(pos.x, pos.z);

    this.enemies.push({
      id,
      archetype,
      rig,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      basePos: pos.clone(),
      pos: pos.clone(),
      vel: new THREE.Vector3(),
      phaseOffset: Math.random() * Math.PI * 2,
      orbitAngle,
      orbitRadius,
      speedMult,
      state: 'alive',
      stateTimer: 0,
      attackCooldown: 2.2 + Math.random() * 2.2,
      hitFlashTimer: 0,
      lifetime: 0,
    });
  }

  private clearEnemies(): void {
    for (const enemy of this.enemies) {
      this.scene.remove(enemy.rig.group);
      enemy.rig.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
    this.enemies = [];
    this.hitboxes = [];
  }

  private removeEnemy(enemy: ActiveEnemy): void {
    this.scene.remove(enemy.rig.group);
    const hbIdx = this.hitboxes.indexOf(enemy.rig.hitbox);
    if (hbIdx !== -1) this.hitboxes.splice(hbIdx, 1);

    enemy.rig.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });

    const idx = this.enemies.indexOf(enemy);
    if (idx !== -1) this.enemies.splice(idx, 1);
  }

  private finishGame(victory: boolean): void {
    this.phase = 'gameover';
    this.victory = victory;
    document.body.dataset.state = 'gameover';
    this.keysPressed.clear();
    this.isPointerDown = false;
    saveBestScore(this.mode, this.score);
    soundEngine.playGameOver(victory);
    this.emitHud();
  }

  public setJoystickInput(nx: number, ny: number): void {
    this.joystickX = THREE.MathUtils.clamp(nx, -1, 1);
    this.joystickY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  private updateCrosshairLock(): void {
    if (this.phase !== 'playing' || this.hitboxes.length === 0) {
      this.crosshairLocked = false;
      this.targetDistanceMeters = null;
      return;
    }
    _ndc.set(0, 0);
    this.raycaster.setFromCamera(_ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.hitboxes, false);
    this.crosshairLocked = hits.length > 0;
    this.targetDistanceMeters =
      hits.length > 0 ? Math.round(hits[0].distance * 10) / 10 : null;
  }

  private tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.phase === 'title') {
      this.updateTitleTour(dt);
    } else if (this.phase === 'playing') {
      this.updateGameplay(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleTour(dt: number): void {
    this.titleTourAngle += dt * 0.22;
    this.camera.position.set(
      Math.sin(this.titleTourAngle) * 0.55,
      0.28 + Math.sin(this.titleTourAngle * 1.4) * 0.1,
      Math.cos(this.titleTourAngle) * 0.25
    );
    this.camera.lookAt(0.45, 0.22, -5.0);

    for (const enemy of this.enemies) {
      enemy.lifetime += dt;
      enemy.rig.group.position.y =
        enemy.basePos.y + Math.sin(enemy.lifetime * 2.1 + enemy.phaseOffset) * 0.18;
      enemy.rig.group.lookAt(this.camera.position);
      enemy.rig.rotors.forEach((r) => {
        r.rotation.y += dt * 22;
      });
      if (enemy.rig.spinTarget) {
        enemy.rig.spinTarget.rotation.y += dt * 1.5;
        enemy.rig.spinTarget.rotation.z += dt * 1.0;
      }
    }
  }

  private updateGameplay(dt: number): void {
    this.elapsedSec += dt;

    // Keyboard & virtual thumbstick aiming support
    const keyTurnSpeed = 1.9 * this.aimSensitivity;
    if (this.keysPressed.has('ArrowLeft') || this.keysPressed.has('KeyA')) {
      this.targetYaw += keyTurnSpeed * dt;
    }
    if (this.keysPressed.has('ArrowRight') || this.keysPressed.has('KeyD')) {
      this.targetYaw -= keyTurnSpeed * dt;
    }
    if (this.keysPressed.has('ArrowUp') || this.keysPressed.has('KeyW')) {
      this.targetPitch = Math.min(Math.PI * 0.42, this.targetPitch + keyTurnSpeed * 0.75 * dt);
    }
    if (this.keysPressed.has('ArrowDown') || this.keysPressed.has('KeyS')) {
      this.targetPitch = Math.max(-Math.PI * 0.42, this.targetPitch - keyTurnSpeed * 0.75 * dt);
    }
    if (Math.abs(this.joystickX) > 0.05 || Math.abs(this.joystickY) > 0.05) {
      this.targetYaw -= this.joystickX * keyTurnSpeed * dt;
      this.targetPitch = THREE.MathUtils.clamp(
        this.targetPitch - this.joystickY * keyTurnSpeed * 0.75 * dt,
        -Math.PI * 0.42,
        Math.PI * 0.42
      );
    }

    // Apply camera orientation (Gyro on mobile AR, damped yaw/pitch on desktop)
    if (this.trackingMode === 'camera_gyro' && this.cameraGyro.isGyroActive()) {
      this.cameraGyro.applyOrientationToQuaternion(_gyroQuat);
      this.camera.quaternion.slerp(_gyroQuat, 1 - Math.exp(-18 * dt));
    } else if (this.trackingMode !== 'webxr') {
      this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 16, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 16, dt);
      _euler.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(_euler);
    }

    // Trauma-squared camera shake
    if (this.cameraTrauma > 0) {
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.9);
      const shake = this.cameraTrauma * this.cameraTrauma * 0.045;
      this.camera.rotation.z += (Math.random() - 0.5) * shake * 2;
      this.camera.rotation.x += (Math.random() - 0.5) * shake;
    }

    // Blaster recoil & reload animation
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.recoilOffset = THREE.MathUtils.damp(this.recoilOffset, 0, 18, dt);
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
      (this.blaster.muzzleFlash.material as THREE.MeshBasicMaterial).opacity =
        this.muzzleFlashTimer > 0 ? 0.92 : 0;
      this.blaster.muzzleFlash.rotation.z += dt * 40;
    } else {
      (this.blaster.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    const cfg = MODE_CONFIGS[this.mode];
    if (this.isReloading) {
      this.reloadTimer -= dt;
      const prog = 1 - Math.max(0, this.reloadTimer / cfg.reloadDurationSec);
      this.blaster.slideGroup.rotation.x = Math.sin(prog * Math.PI) * -0.58;
      this.blaster.slideGroup.position.y = Math.sin(prog * Math.PI) * -0.05;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        this.ammo = cfg.magazineSize;
        this.blaster.slideGroup.rotation.x = 0;
        this.blaster.slideGroup.position.y = 0;
      }
    } else {
      this.blaster.slideGroup.position.z = this.recoilOffset;
      this.blaster.slideGroup.rotation.x = this.recoilOffset * 1.2;
    }

    // Combo decay
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Time Attack countdown
    if (this.timeRemainingSec !== null) {
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);
      if (this.timeRemainingSec <= 0) {
        this.finishGame(true);
        return;
      }
    }

    // Hitstop pauses gameplay sim briefly on heavy kills while keeping VFX alive
    const simDt = this.hitstopTimer > 0 ? 0 : dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    }

    // Spawner
    if (simDt > 0) {
      this.spawnTimer -= simDt;
      if (this.spawnTimer <= 0) {
        this.spawnWaveEnemy();
        this.spawnTimer = getWaveConfig(this.wave, this.mode).spawnIntervalSec;
      }
      this.updateEnemies(simDt);
    }

    // Pooled bolts & sparks
    this.vfxPool.update(dt, this.camera.position, (damage) => {
      if (this.mode === 'training') return;
      this.health = applyDamageToHealth(this.health, damage);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.48);
      soundEngine.playPlayerHit();
      triggerHaptic([60, 30, 60], this.hapticsEnabled);
      if (this.health <= 0) {
        this.finishGame(false);
      }
    });

    this.updateCrosshairLock();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateEnemies(dt: number): void {
    // Count current telegraphed attackers (crowd token pool: max 2 concurrent)
    let activeAttackers = this.enemies.filter(
      (e) => e.state === 'windup' || e.state === 'charging'
    ).length;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.lifetime += dt;

      // Hit white-flash recovery
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
        const flash = enemy.hitFlashTimer > 0 ? 1 : 0;
        enemy.rig.bodyMaterials.forEach((m) => m.emissive.setHex(flash ? 0xffffff : 0x000000));
      }

      // KO dissolve & tumble
      if (enemy.state === 'dying') {
        enemy.stateTimer -= dt;
        const s = Math.max(0.01, enemy.stateTimer / 0.32);
        enemy.rig.group.scale.setScalar(s);
        enemy.rig.group.rotation.z += dt * 12;
        enemy.rig.group.position.y -= dt * 2.2;
        if (enemy.stateTimer <= 0) {
          this.removeEnemy(enemy);
        }
        continue;
      }

      // Bonus core expires after 8.5s
      if (enemy.archetype === 'bonus_core' && enemy.lifetime > 8.5) {
        this.vfxPool.spawnBurst(enemy.pos, 8, 0xfacc15, 2.5, 0.7);
        this.removeEnemy(enemy);
        continue;
      }

      const spec = ENEMY_SPECS[enemy.archetype];
      const spd = spec.speed * enemy.speedMult;

      // Distinct movement policy per archetype
      if (enemy.archetype === 'holo_target') {
        enemy.pos.x = enemy.basePos.x + Math.sin(enemy.lifetime * 0.9 + enemy.phaseOffset) * 0.45;
        enemy.pos.y = enemy.basePos.y + Math.sin(enemy.lifetime * 1.7 + enemy.phaseOffset) * 0.2;
      } else if (enemy.archetype === 'scout_drone') {
        // Lateral figure-8 weave
        enemy.pos.x =
          enemy.basePos.x + Math.sin(enemy.lifetime * spd * 0.8 + enemy.phaseOffset) * 2.1;
        enemy.pos.y =
          enemy.basePos.y + Math.sin(enemy.lifetime * spd * 1.5 + enemy.phaseOffset) * 0.65;
        enemy.pos.z =
          enemy.basePos.z + Math.cos(enemy.lifetime * spd * 0.5 + enemy.phaseOffset) * 0.9;
      } else if (enemy.archetype === 'orbiter_drone') {
        // Smooth orbital flanker around player
        enemy.orbitAngle += dt * spd * 0.32 * (enemy.phaseOffset > Math.PI ? 1 : -1);
        enemy.pos.x = Math.sin(enemy.orbitAngle) * enemy.orbitRadius;
        enemy.pos.z = -Math.cos(enemy.orbitAngle) * enemy.orbitRadius;
        enemy.pos.y =
          enemy.basePos.y + Math.sin(enemy.lifetime * 1.8 + enemy.phaseOffset) * 0.55;
      } else if (enemy.archetype === 'heavy_charger') {
        if (enemy.state === 'charging') {
          _vec3A.copy(this.camera.position).sub(enemy.pos).normalize();
          enemy.pos.addScaledVector(_vec3A, spd * 3.1 * dt);
          enemy.stateTimer -= dt;
          if (enemy.pos.distanceTo(this.camera.position) < 1.3) {
            this.health = applyDamageToHealth(this.health, spec.attackDamage);
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
            soundEngine.playPlayerHit();
            enemy.state = 'dying';
            enemy.stateTimer = 0.25;
            if (this.health <= 0 && this.mode !== 'training') {
              this.finishGame(false);
            }
            continue;
          }
          if (enemy.stateTimer <= 0) {
            enemy.state = 'alive';
            enemy.attackCooldown = 3.2;
          }
        } else {
          enemy.pos.x =
            enemy.basePos.x + Math.sin(enemy.lifetime * 0.7 + enemy.phaseOffset) * 1.2;
          enemy.pos.y =
            enemy.basePos.y + Math.cos(enemy.lifetime * 1.2 + enemy.phaseOffset) * 0.35;
        }
      } else {
        // bonus_core sweeping strafe
        enemy.pos.x =
          enemy.basePos.x + Math.sin(enemy.lifetime * spd * 0.7 + enemy.phaseOffset) * 3.4;
        enemy.pos.y =
          enemy.basePos.y + Math.sin(enemy.lifetime * 2.4 + enemy.phaseOffset) * 0.5;
      }

      // Enemy Attack Windup Telegraph & Execution (Survival / Time Attack)
      if (spec.canAttack && this.mode === 'survival') {
        if (enemy.state === 'alive') {
          enemy.attackCooldown -= dt;
          if (enemy.attackCooldown <= 0 && activeAttackers < 2) {
            enemy.state = 'windup';
            enemy.stateTimer = 0.65;
            activeAttackers += 1;
            soundEngine.playEnemyTelegraph();
          }
        } else if (enemy.state === 'windup') {
          enemy.stateTimer -= dt;
          const tMat = enemy.rig.telegraphMesh.material as THREE.MeshBasicMaterial;
          tMat.opacity = 0.45 + 0.5 * Math.sin(enemy.lifetime * 26);
          enemy.rig.telegraphMesh.scale.setScalar(0.85 + enemy.stateTimer * 0.65);

          if (enemy.stateTimer <= 0) {
            tMat.opacity = 0;
            if (enemy.archetype === 'heavy_charger') {
              enemy.state = 'charging';
              enemy.stateTimer = 1.4;
            } else {
              enemy.state = 'alive';
              enemy.attackCooldown = 2.8 + Math.random() * 2.2;
              this.vfxPool.spawnBolt(
                enemy.pos,
                this.camera.position,
                11.5,
                true,
                spec.attackDamage
              );
            }
          }
        }
      }

      enemy.rig.group.position.copy(enemy.pos);
      enemy.rig.group.lookAt(this.camera.position);
      enemy.rig.rotors.forEach((r) => {
        r.rotation.y += dt * 24;
        r.rotation.z += dt * 3;
      });
      if (enemy.rig.spinTarget) {
        enemy.rig.spinTarget.rotation.y += dt * 1.8;
        enemy.rig.spinTarget.rotation.z += dt * 1.1;
      }
    }
  }

  public getSnapshot(): HudSnapshot {
    const cfg = MODE_CONFIGS[this.mode];
    const waveCfg = getWaveConfig(this.wave, this.mode);
    return {
      phase: this.phase,
      mode: this.mode,
      trackingMode: this.trackingMode,
      trackingStatus: this.trackingStatus,
      score: this.score,
      bestScore: this.bestScores[this.mode],
      combo: this.combo,
      multiplier: getComboMultiplier(this.combo),
      health: this.health,
      maxHealth: cfg.maxHealth,
      ammo: this.ammo,
      maxAmmo: cfg.magazineSize,
      unlimitedAmmo: cfg.unlimitedAmmo,
      isReloading: this.isReloading,
      reloadProgress: this.isReloading
        ? 1 - Math.max(0, this.reloadTimer / cfg.reloadDurationSec)
        : 1,
      wave: this.wave,
      waveKills: this.waveKills,
      waveTargetKills: waveCfg.targetKills,
      timeRemainingSec: this.timeRemainingSec,
      targetsRemaining: this.enemies.filter((e) => e.state !== 'dying').length,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      accuracy: computeAccuracy(this.shotsHit, this.shotsFired),
      victory: this.victory,
      crosshairLocked: this.crosshairLocked,
      targetDistanceMeters: this.targetDistanceMeters,
      elapsedSec: this.elapsedSec,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();
    this.cameraGyro.dispose();
    if (this.xrSession) {
      this.xrSession.end().catch(() => {});
    }
    this.clearEnemies();
    this.vfxPool.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
