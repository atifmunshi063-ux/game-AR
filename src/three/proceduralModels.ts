import * as THREE from 'three';
import type { EnemyArchetype } from '../game/rules';

export interface DroneModelRig {
  group: THREE.Group;
  hitbox: THREE.Mesh;
  rotors: THREE.Object3D[];
  bodyMaterials: THREE.MeshStandardMaterial[];
  emissiveMat: THREE.MeshStandardMaterial;
  telegraphMesh: THREE.Mesh;
  spinTarget: THREE.Object3D | null;
}

export interface BlasterRig {
  root: THREE.Group;
  slideGroup: THREE.Group;
  muzzleTip: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  conduitMat: THREE.MeshStandardMaterial;
}

function createExtrudedHull(points: Array<[number, number]>, depth: number, bevel = 0.04): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createEnemyModel(archetype: EnemyArchetype, enemyId: number): DroneModelRig {
  const group = new THREE.Group();
  const rotors: THREE.Object3D[] = [];
  const bodyMaterials: THREE.MeshStandardMaterial[] = [];

  // Shared telegraph warning halo (hidden until enemy winds up an attack)
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff2a44,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphMesh = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 24), telegraphMat);
  telegraphMesh.position.z = 0.36;
  group.add(telegraphMesh);

  let emissiveMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.0,
    roughness: 0.2,
    metalness: 0.1,
  });

  let spinTarget: THREE.Object3D | null = null;
  let hitboxRadius = 0.65;

  if (archetype === 'holo_target') {
    hitboxRadius = 0.72;
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.68,
      metalness: 0.45,
    });
    const cyanRingMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.3,
    });
    emissiveMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.1,
    });
    bodyMaterials.push(frameMat, cyanRingMat);

    // Primary silhouette: outer segmented torus ring
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.048, 12, 32), frameMat);
    group.add(outerRing);

    // Secondary glowing holo ring
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 10, 28), cyanRingMat);
    group.add(innerRing);

    // Four cardinal bracket fins
    const finGeo = new THREE.BoxGeometry(0.08, 0.16, 0.08);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeo, frameMat);
      const ang = (i * Math.PI) / 2;
      fin.position.set(Math.cos(ang) * 0.54, Math.sin(ang) * 0.54, 0);
      fin.rotation.z = ang;
      group.add(fin);
    }

    // Center bullseye core
    const bullseye = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emissiveMat);
    group.add(bullseye);
    spinTarget = bullseye;
  } else if (archetype === 'scout_drone') {
    hitboxRadius = 0.62;
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x1b2333,
      roughness: 0.72,
      metalness: 0.35,
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.3,
      metalness: 0.85,
    });
    emissiveMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.1,
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.5,
      transparent: true,
      opacity: 0.85,
    });
    bodyMaterials.push(armorMat, titaniumMat);

    // 1. Central beveled chassis
    const hullGeo = createExtrudedHull(
      [
        [-0.24, -0.1],
        [0.24, -0.1],
        [0.3, 0.08],
        [0.14, 0.18],
        [-0.14, 0.18],
        [-0.3, 0.08],
      ],
      0.34,
      0.03
    );
    const hull = new THREE.Mesh(hullGeo, armorMat);
    group.add(hull);

    // 2. Optical scanner visor
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16), emissiveMat);
    visor.rotation.x = Math.PI / 2;
    visor.position.set(0, 0.03, 0.21);
    group.add(visor);

    // 3. Lower sensor pod
    const pod = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 8), titaniumMat);
    pod.rotation.x = Math.PI;
    pod.position.set(0, -0.18, 0.02);
    group.add(pod);

    // 4. Four angled rotor arms + spinning blades
    const armGeo = new THREE.BoxGeometry(0.38, 0.04, 0.05);
    const hubGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10);
    const bladeGeo = new THREE.BoxGeometry(0.34, 0.012, 0.045);
    const guardGeo = new THREE.TorusGeometry(0.18, 0.014, 6, 18);

    const offsets: Array<[number, number, number]> = [
      [-0.36, 0.14, -0.26],
      [0.36, 0.14, -0.26],
      [-0.36, 0.14, 0.26],
      [0.36, 0.14, 0.26],
    ];
    offsets.forEach(([x, y, z]) => {
      const arm = new THREE.Mesh(armGeo, titaniumMat);
      arm.position.set(x * 0.55, y * 0.65, z * 0.55);
      arm.lookAt(x, y, z);
      group.add(arm);

      const hub = new THREE.Mesh(hubGeo, armorMat);
      hub.position.set(x, y, z);
      group.add(hub);

      const guard = new THREE.Mesh(guardGeo, titaniumMat);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(x, y + 0.02, z);
      group.add(guard);

      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(x, y + 0.04, z);
      const blade1 = new THREE.Mesh(bladeGeo, rotorMat);
      const blade2 = new THREE.Mesh(bladeGeo, rotorMat);
      blade2.rotation.y = Math.PI / 2;
      rotorGroup.add(blade1, blade2);
      group.add(rotorGroup);
      rotors.push(rotorGroup);
    });
  } else if (archetype === 'orbiter_drone') {
    hitboxRadius = 0.68;
    const darkArmor = new THREE.MeshStandardMaterial({
      color: 0x161822,
      roughness: 0.74,
      metalness: 0.3,
    });
    const chromeAccent = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.24,
      metalness: 0.9,
    });
    emissiveMat = new THREE.MeshStandardMaterial({
      color: 0xff3355,
      emissive: 0xff2244,
      emissiveIntensity: 2.3,
      roughness: 0.16,
      metalness: 0.15,
    });
    bodyMaterials.push(darkArmor, chromeAccent);

    // 1. Sleek curved central sphere-hull
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), darkArmor);
    group.add(core);

    // 2. Rotating gyro shield ring
    const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.032, 10, 28), chromeAccent);
    group.add(gyroRing);
    spinTarget = gyroRing;

    // 3. Twin swept attack wings
    const wingGeo = createExtrudedHull(
      [
        [0, 0.14],
        [0.48, 0.28],
        [0.54, -0.06],
        [0.12, -0.22],
      ],
      0.05,
      0.015
    );
    const leftWing = new THREE.Mesh(wingGeo, darkArmor);
    leftWing.position.set(-0.34, 0, -0.04);
    leftWing.rotation.y = 0.25;
    leftWing.scale.x = -1;
    group.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, darkArmor);
    rightWing.position.set(0.34, 0, -0.04);
    rightWing.rotation.y = -0.25;
    group.add(rightWing);

    // 4. Twin red plasma emitter barrels + central eye
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), emissiveMat);
    eye.position.set(0, 0, 0.23);
    group.add(eye);

    const barrelGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.26, 10);
    [-0.36, 0.36].forEach((x) => {
      const barrel = new THREE.Mesh(barrelGeo, chromeAccent);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(x, -0.08, 0.14);
      group.add(barrel);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), emissiveMat);
      tip.position.set(x, -0.08, 0.28);
      group.add(tip);
    });
  } else if (archetype === 'heavy_charger') {
    hitboxRadius = 0.85;
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0x261d26,
      roughness: 0.78,
      metalness: 0.4,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0x71717a,
      roughness: 0.28,
      metalness: 0.88,
    });
    emissiveMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 2.5,
      roughness: 0.15,
      metalness: 0.2,
    });
    bodyMaterials.push(plateMat, alloyMat);

    // 1. Armored prow fuselage
    const prowGeo = createExtrudedHull(
      [
        [-0.42, -0.18],
        [0.42, -0.18],
        [0.52, 0.12],
        [0.2, 0.32],
        [-0.2, 0.32],
        [-0.52, 0.12],
      ],
      0.56,
      0.04
    );
    const prow = new THREE.Mesh(prowGeo, plateMat);
    group.add(prow);

    // 2. Three dorsal armor fins
    const finGeo = new THREE.BoxGeometry(0.07, 0.28, 0.38);
    [-0.24, 0, 0.24].forEach((x, idx) => {
      const fin = new THREE.Mesh(finGeo, alloyMat);
      fin.position.set(x, idx === 1 ? 0.36 : 0.28, -0.04);
      fin.rotation.z = -x * 0.6;
      group.add(fin);
    });

    // 3. Twin heavy thruster pods
    const podGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.44, 12);
    [-0.54, 0.54].forEach((x) => {
      const pod = new THREE.Mesh(podGeo, alloyMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(x, -0.02, -0.04);
      group.add(pod);

      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), emissiveMat);
      glow.position.set(x, -0.02, 0.2);
      group.add(glow);
    });

    // 4. Glowing central furnace core
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 1), emissiveMat);
    core.position.set(0, 0.02, 0.3);
    group.add(core);
    spinTarget = core;
  } else {
    // bonus_core
    hitboxRadius = 0.58;
    const goldAlloy = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.22,
      metalness: 0.92,
    });
    emissiveMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      metalness: 0.15,
    });
    bodyMaterials.push(goldAlloy);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), emissiveMat);
    group.add(crystal);
    spinTarget = crystal;

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.026, 10, 28), goldAlloy);
    ring1.rotation.x = Math.PI / 3;
    group.add(ring1);
    rotors.push(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.02, 10, 28), goldAlloy);
    ring2.rotation.y = Math.PI / 3;
    group.add(ring2);
    rotors.push(ring2);
  }

  // Invisible simplified proxy hitbox for blazing fast raycasting
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(hitboxRadius, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitbox.userData.enemyId = enemyId;
  group.add(hitbox);

  return {
    group,
    hitbox,
    rotors,
    bodyMaterials,
    emissiveMat,
    telegraphMesh,
    spinTarget,
  };
}

export function createEnergyBlasterGroup(): BlasterRig {
  const root = new THREE.Group();
  const slideGroup = new THREE.Group();
  root.add(slideGroup);

  const matteBody = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.35,
  });
  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.26,
    metalness: 0.88,
  });
  const conduitMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.4,
    roughness: 0.14,
    metalness: 0.1,
  });

  // Main contoured lower chassis
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.062, 0.28), matteBody);
  receiver.position.set(0, 0.01, 0);
  slideGroup.add(receiver);

  // Upper vented barrel shroud
  const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.24), brushedMetal);
  shroud.position.set(0, 0.052, -0.02);
  slideGroup.add(shroud);

  // Glowing plasma core chamber visible along top/sides
  const plasmaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 12), conduitMat);
  plasmaCore.rotation.x = Math.PI / 2;
  plasmaCore.position.set(0, 0.038, -0.03);
  slideGroup.add(plasmaCore);

  // Twin side energy rails
  const railGeo = new THREE.BoxGeometry(0.01, 0.014, 0.2);
  [-0.038, 0.038].forEach((x) => {
    const strip = new THREE.Mesh(railGeo, conduitMat);
    strip.position.set(x, 0.026, -0.02);
    slideGroup.add(strip);
  });

  // Compact holo-sight bridge on top
  const sightFrame = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 16), brushedMetal);
  sightFrame.position.set(0, 0.088, 0.04);
  slideGroup.add(sightFrame);

  // Barrel muzzle ring
  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 18), brushedMetal);
  muzzleRing.position.set(0, 0.034, -0.145);
  slideGroup.add(muzzleRing);

  // Angled ergonomic grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.11, 0.058), matteBody);
  grip.position.set(0, -0.065, 0.085);
  grip.rotation.x = 0.28;
  root.add(grip);

  const muzzleTip = new THREE.Object3D();
  muzzleTip.position.set(0, 0.034, -0.175);
  slideGroup.add(muzzleTip);

  // Muzzle flash star (hidden unless just fired)
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), flashMat);
  muzzleFlash.position.copy(muzzleTip.position);
  muzzleFlash.scale.set(1, 1, 2.0);
  slideGroup.add(muzzleFlash);

  // Compact lower-right FPS stance aimed inward toward crosshair
  root.position.set(0.24, -0.18, -0.46);
  root.rotation.set(0.04, 0.16, 0);

  return {
    root,
    slideGroup,
    muzzleTip,
    muzzleFlash,
    conduitMat,
  };
}

export function createCalibrationRange(isSoftwareGl: boolean, maxAnisotropy = 1): THREE.Group {
  const env = new THREE.Group();

  // Crisp procedural calibration tile texture
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#080e1a';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.26)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.09)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }

  const gridTex = new THREE.CanvasTexture(canvas);
  gridTex.colorSpace = THREE.SRGBColorSpace;
  gridTex.wrapS = THREE.RepeatWrapping;
  gridTex.wrapT = THREE.RepeatWrapping;
  gridTex.repeat.set(30, 30);
  gridTex.anisotropy = maxAnisotropy;

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: gridTex,
    roughness: 0.85,
    metalness: 0.15,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 1, 1), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.6;
  floor.receiveShadow = !isSoftwareGl;
  env.add(floor);

  // Concentric range rings offset cleanly above floor
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [5.5, 10.5, 16].forEach((radius) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.04, radius + 0.04, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.57;
    env.add(ring);
  });

  // Perimeter tactical beacon pylons (instanced)
  const pylonCount = 12;
  const pylonGeo = new THREE.BoxGeometry(0.45, 3.6, 0.45);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x162032,
    roughness: 0.65,
    metalness: 0.5,
  });
  const pylons = new THREE.InstancedMesh(pylonGeo, pylonMat, pylonCount);
  const capGeo = new THREE.BoxGeometry(0.5, 0.14, 0.5);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const caps = new THREE.InstancedMesh(capGeo, capMat, pylonCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < pylonCount; i++) {
    const angle = (i / pylonCount) * Math.PI * 2;
    const dist = 16.5;
    dummy.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
    dummy.rotation.set(0, -angle, 0);
    dummy.scale.set(1, 0.8 + (i % 3) * 0.22, 1);
    dummy.updateMatrix();
    pylons.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 0.2 + 1.8 * dummy.scale.y;
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    caps.setMatrixAt(i, dummy.matrix);
  }
  pylons.computeBoundingSphere();
  caps.computeBoundingSphere();
  env.add(pylons, caps);

  return env;
}
