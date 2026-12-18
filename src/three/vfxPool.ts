import * as THREE from 'three';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _color = new THREE.Color();

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  colorHex: number;
}

interface BoltSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fromEnemy: boolean;
  damage: number;
}

export class VfxPool {
  private readonly maxParticles = 180;
  private readonly maxBolts = 28;
  private particleMesh: THREE.InstancedMesh;
  private boltMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private bolts: BoltSlot[] = [];
  private particleCursor = 0;
  private boltCursor = 0;

  constructor(scene: THREE.Scene) {
    const pGeo = new THREE.OctahedronGeometry(0.06, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
    });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.maxParticles);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const bGeo = new THREE.BoxGeometry(0.055, 0.055, 0.52);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.boltMesh = new THREE.InstancedMesh(bGeo, bMat, this.maxBolts);
    this.boltMesh.frustumCulled = false;
    this.boltMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        colorHex: 0x22d3ee,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0x22d3ee));
    }

    for (let i = 0; i < this.maxBolts; i++) {
      this.bolts.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        fromEnemy: false,
        damage: 0,
      });
      _mat4.makeScale(0, 0, 0);
      this.boltMesh.setMatrixAt(i, _mat4);
      this.boltMesh.setColorAt(i, _color.setHex(0x22d3ee));
    }

    scene.add(this.particleMesh, this.boltMesh);
  }

  public spawnBurst(
    origin: THREE.Vector3,
    count: number,
    colorHex: number,
    speed = 4.5,
    size = 1.0
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.maxParticles;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = speed * (0.45 + Math.random() * 0.75);

      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.25 + Math.random() * 0.35;
      slot.x = origin.x;
      slot.y = origin.y;
      slot.z = origin.z;
      slot.vx = Math.sin(phi) * Math.cos(theta) * spd;
      slot.vy = Math.cos(phi) * spd + 0.8;
      slot.vz = Math.sin(phi) * Math.sin(theta) * spd;
      slot.size = size * (0.7 + Math.random() * 0.8);
      slot.colorHex = colorHex;
    }
  }

  public spawnBolt(
    origin: THREE.Vector3,
    target: THREE.Vector3,
    speed: number,
    fromEnemy: boolean,
    damage = 12
  ): void {
    const slot = this.bolts[this.boltCursor];
    this.boltCursor = (this.boltCursor + 1) % this.maxBolts;

    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const dz = target.z - origin.z;
    const len = Math.hypot(dx, dy, dz) || 1;

    slot.active = true;
    slot.life = 0;
    slot.maxLife = fromEnemy ? 2.2 : 0.42;
    slot.x = origin.x;
    slot.y = origin.y;
    slot.z = origin.z;
    slot.vx = (dx / len) * speed;
    slot.vy = (dy / len) * speed;
    slot.vz = (dz / len) * speed;
    slot.fromEnemy = fromEnemy;
    slot.damage = damage;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    onEnemyBoltHitPlayer: (damage: number) => void
  ): void {
    let particlesDirty = false;
    for (let i = 0; i < this.maxParticles; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      particlesDirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }

      p.vy -= 5.2 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const s = p.size * (1 - p.life / p.maxLife);
      _pos.set(p.x, p.y, p.z);
      _quat.identity();
      _scale.set(s, s, s);
      _mat4.compose(_pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.colorHex));
    }
    if (particlesDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    let boltsDirty = false;
    for (let i = 0; i < this.maxBolts; i++) {
      const b = this.bolts[i];
      if (!b.active) continue;
      boltsDirty = true;
      b.life += dt;
      if (b.life >= b.maxLife) {
        b.active = false;
        _mat4.makeScale(0, 0, 0);
        this.boltMesh.setMatrixAt(i, _mat4);
        continue;
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;

      if (b.fromEnemy) {
        const distSq =
          (b.x - playerPos.x) ** 2 + (b.y - playerPos.y) ** 2 + (b.z - playerPos.z) ** 2;
        if (distSq < 0.72) {
          b.active = false;
          _mat4.makeScale(0, 0, 0);
          this.boltMesh.setMatrixAt(i, _mat4);
          onEnemyBoltHitPlayer(b.damage);
          continue;
        }
      }

      _pos.set(b.x, b.y, b.z);
      const dirX = b.vx;
      const dirY = b.vy;
      const dirZ = b.vz;
      const horiz = Math.hypot(dirX, dirZ) || 1;
      const yaw = Math.atan2(dirX, dirZ);
      const pitch = -Math.atan2(dirY, horiz);
      _quat.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
      _scale.set(b.fromEnemy ? 1.5 : 1, b.fromEnemy ? 1.5 : 1, b.fromEnemy ? 1.1 : 1.8);
      _mat4.compose(_pos, _quat, _scale);
      this.boltMesh.setMatrixAt(i, _mat4);
      this.boltMesh.setColorAt(i, _color.setHex(b.fromEnemy ? 0xff2a44 : 0x38bdf8));
    }
    if (boltsDirty) {
      this.boltMesh.instanceMatrix.needsUpdate = true;
      if (this.boltMesh.instanceColor) this.boltMesh.instanceColor.needsUpdate = true;
    }
  }

  public clearAll(): void {
    for (let i = 0; i < this.maxParticles; i++) {
      this.particles[i].active = false;
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
    }
    for (let i = 0; i < this.maxBolts; i++) {
      this.bolts[i].active = false;
      _mat4.makeScale(0, 0, 0);
      this.boltMesh.setMatrixAt(i, _mat4);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.boltMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.boltMesh.geometry.dispose();
    (this.boltMesh.material as THREE.Material).dispose();
  }
}
