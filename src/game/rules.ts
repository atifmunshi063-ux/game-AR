export type GameMode = 'training' | 'survival' | 'time_attack';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';
export type TrackingMode = 'webxr' | 'camera_gyro' | 'desktop_3d';
export type TrackingStatus = 'initializing' | 'tracking' | 'limited' | 'unsupported';

export type EnemyArchetype =
  | 'holo_target'
  | 'scout_drone'
  | 'orbiter_drone'
  | 'heavy_charger'
  | 'bonus_core';

export interface EnemySpec {
  archetype: EnemyArchetype;
  label: string;
  maxHp: number;
  baseScore: number;
  speed: number;
  hitboxRadius: number;
  canAttack: boolean;
  attackDamage: number;
}

export const ENEMY_SPECS: Record<EnemyArchetype, EnemySpec> = {
  holo_target: {
    archetype: 'holo_target',
    label: 'Holo Target',
    maxHp: 1,
    baseScore: 100,
    speed: 0.6,
    hitboxRadius: 0.72,
    canAttack: false,
    attackDamage: 0,
  },
  scout_drone: {
    archetype: 'scout_drone',
    label: 'Scout Drone',
    maxHp: 2,
    baseScore: 150,
    speed: 2.3,
    hitboxRadius: 0.62,
    canAttack: true,
    attackDamage: 12,
  },
  orbiter_drone: {
    archetype: 'orbiter_drone',
    label: 'Striker Orbiter',
    maxHp: 3,
    baseScore: 225,
    speed: 1.85,
    hitboxRadius: 0.68,
    canAttack: true,
    attackDamage: 18,
  },
  heavy_charger: {
    archetype: 'heavy_charger',
    label: 'Vanguard Charger',
    maxHp: 5,
    baseScore: 350,
    speed: 1.45,
    hitboxRadius: 0.85,
    canAttack: true,
    attackDamage: 24,
  },
  bonus_core: {
    archetype: 'bonus_core',
    label: 'Quantum Core',
    maxHp: 1,
    baseScore: 500,
    speed: 2.6,
    hitboxRadius: 0.56,
    canAttack: false,
    attackDamage: 0,
  },
};

export interface ModeConfig {
  id: GameMode;
  name: string;
  summary: string;
  unlimitedAmmo: boolean;
  magazineSize: number;
  reloadDurationSec: number;
  initialTimeSec: number | null;
  maxHealth: number;
  maxActiveTargets: number;
}

export const MODE_CONFIGS: Record<GameMode, ModeConfig> = {
  training: {
    id: 'training',
    name: 'Training Range',
    summary: 'Calibrate AR aim on floating holo-targets with unlimited energy cells.',
    unlimitedAmmo: true,
    magazineSize: 12,
    reloadDurationSec: 0.9,
    initialTimeSec: null,
    maxHealth: 100,
    maxActiveTargets: 5,
  },
  survival: {
    id: 'survival',
    name: 'Drone Survival',
    summary: 'Fend off escalating enemy drone waves with tactical reloads.',
    unlimitedAmmo: false,
    magazineSize: 12,
    reloadDurationSec: 1.15,
    initialTimeSec: null,
    maxHealth: 100,
    maxActiveTargets: 6,
  },
  time_attack: {
    id: 'time_attack',
    name: 'Time Attack',
    summary: '60-second blitz. Chain hits to build 5x combo multipliers.',
    unlimitedAmmo: false,
    magazineSize: 16,
    reloadDurationSec: 0.85,
    initialTimeSec: 60,
    maxHealth: 100,
    maxActiveTargets: 7,
  },
};

export interface WaveConfig {
  wave: number;
  targetKills: number;
  maxConcurrent: number;
  speedMultiplier: number;
  spawnIntervalSec: number;
  archetypeWeights: Array<{ archetype: EnemyArchetype; weight: number }>;
}

export function getWaveConfig(wave: number, mode: GameMode): WaveConfig {
  const safeWave = Math.max(1, Math.floor(wave));

  if (mode === 'training') {
    return {
      wave: 1,
      targetKills: 9999,
      maxConcurrent: 5,
      speedMultiplier: 0.6,
      spawnIntervalSec: 1.1,
      archetypeWeights: [
        { archetype: 'holo_target', weight: 80 },
        { archetype: 'bonus_core', weight: 20 },
      ],
    };
  }

  if (mode === 'time_attack') {
    return {
      wave: safeWave,
      targetKills: 9999,
      maxConcurrent: 7,
      speedMultiplier: 1.0 + Math.min(0.45, (safeWave - 1) * 0.08),
      spawnIntervalSec: 0.75,
      archetypeWeights: [
        { archetype: 'holo_target', weight: 32 },
        { archetype: 'scout_drone', weight: 36 },
        { archetype: 'orbiter_drone', weight: 18 },
        { archetype: 'bonus_core', weight: 14 },
      ],
    };
  }

  const maxConcurrent = Math.min(9, 3 + Math.floor(safeWave * 0.8));
  const speedMultiplier = 0.88 + Math.min(0.85, (safeWave - 1) * 0.11);
  const spawnIntervalSec = Math.max(0.65, 1.85 - (safeWave - 1) * 0.14);
  const targetKills = 5 + (safeWave - 1) * 3;

  const archetypeWeights: Array<{ archetype: EnemyArchetype; weight: number }> = [
    { archetype: 'scout_drone', weight: Math.max(25, 65 - safeWave * 5) },
    { archetype: 'orbiter_drone', weight: safeWave >= 2 ? 25 + Math.min(20, safeWave * 3) : 10 },
    { archetype: 'heavy_charger', weight: safeWave >= 3 ? 12 + Math.min(22, safeWave * 3) : 0 },
    { archetype: 'bonus_core', weight: 10 },
  ];

  return {
    wave: safeWave,
    targetKills,
    maxConcurrent,
    speedMultiplier,
    spawnIntervalSec,
    archetypeWeights,
  };
}

export function pickArchetype(
  weights: Array<{ archetype: EnemyArchetype; weight: number }>,
  roll01: number
): EnemyArchetype {
  const valid = weights.filter((w) => w.weight > 0);
  if (valid.length === 0) return 'scout_drone';
  const total = valid.reduce((acc, item) => acc + item.weight, 0);
  let cursor = Math.max(0, Math.min(0.999999, roll01)) * total;
  for (const item of valid) {
    cursor -= item.weight;
    if (cursor <= 0) return item.archetype;
  }
  return valid[valid.length - 1].archetype;
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount <= 1) return 1;
  if (comboCount < 4) return 1.5;
  if (comboCount < 7) return 2;
  if (comboCount < 11) return 3;
  if (comboCount < 16) return 4;
  return 5;
}

export function calculateScoreAward(
  basePoints: number,
  comboCount: number,
  isCrit: boolean
): number {
  const multiplier = getComboMultiplier(comboCount);
  const critBonus = isCrit ? 1.5 : 1;
  return Math.round(basePoints * multiplier * critBonus);
}

export function applyDamageToHealth(currentHp: number, damage: number): number {
  return Math.max(0, Math.round(currentHp - Math.max(0, damage)));
}

export function canFireWeapon(
  ammo: number,
  unlimitedAmmo: boolean,
  isReloading: boolean,
  cooldownRemaining: number
): boolean {
  if (isReloading) return false;
  if (cooldownRemaining > 0) return false;
  if (unlimitedAmmo) return true;
  return ammo > 0;
}

export function consumeAmmo(ammo: number, unlimitedAmmo: boolean): number {
  if (unlimitedAmmo) return ammo;
  return Math.max(0, ammo - 1);
}

export function computeAccuracy(shotsHit: number, shotsFired: number): number {
  if (shotsFired <= 0) return 0;
  return Math.min(100, Math.round((shotsHit / shotsFired) * 100));
}

export function getPerformanceRank(score: number, accuracy: number): 'S' | 'A' | 'B' | 'C' {
  const composite = score + accuracy * 18;
  if (composite >= 5500) return 'S';
  if (composite >= 3000) return 'A';
  if (composite >= 1400) return 'B';
  return 'C';
}

export function isLandscapeViewport(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return true;
  return width >= height;
}

export function generateRoomCode(seed = Math.random()): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  let val = Math.abs(seed);
  for (let i = 0; i < 6; i++) {
    val = (val * 9301 + 49297) % 233280;
    const idx = Math.floor((val / 233280) * chars.length) % chars.length;
    code += chars[idx];
  }
  return code;
}

export function normalizeRoomCode(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizeRoomCode(code));
}

export function getLevelProgress(totalXp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const xpPerLevel = 1000;
  const level = Math.floor(safeXp / xpPerLevel) + 1;
  const currentXp = safeXp % xpPerLevel;
  return {
    level,
    currentXp,
    nextLevelXp: xpPerLevel,
    progressPct: Math.round((currentXp / xpPerLevel) * 100),
  };
}
