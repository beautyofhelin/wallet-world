// Procedural high-craft 3D meshes for warships, Solana wallet islands, sky, ocean, and combat FX.
import * as THREE from "../vendor/three.module.min.js";
import { mulberry32 } from "./core.js?v=13";

// ---------- 3D Floating Health Bar ----------
export function createWorldHpBar(width = 5.5, colorHex = 0xff4d6d) {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(width + 0.3, 0.72),
    new THREE.MeshBasicMaterial({ color: 0x07131f, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  );
  g.add(bg);

  const fillGeo = new THREE.PlaneGeometry(width, 0.44);
  fillGeo.translate(width / 2, 0, 0);
  const fill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide }),
  );
  fill.position.set(-width / 2, 0, 0.02);
  g.add(fill);

  g.userData = { fill, width };
  return g;
}

// ---------- Sculpted Tapered Hull Geometry ----------
function createHullGeometry(length, width, depth) {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  const hw = width * 0.5;
  shape.moveTo(0, hl);
  shape.quadraticCurveTo(hw * 0.95, hl * 0.45, hw, -hl * 0.2);
  shape.quadraticCurveTo(hw * 0.92, -hl * 0.85, hw * 0.58, -hl);
  shape.lineTo(-hw * 0.58, -hl);
  shape.quadraticCurveTo(-hw * 0.92, -hl * 0.85, -hw, -hl * 0.2);
  shape.quadraticCurveTo(-hw * 0.95, hl * 0.45, 0, hl);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.28,
    bevelSize: 0.22,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth * 0.62, 0);
  return geo;
}

function createTurretMesh(scale, bodyColor, accentColor, barrels = 2) {
  const pivot = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68 * scale, 0.84 * scale, 0.52 * scale, 10),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.55 }),
  );
  base.position.y = 0.28 * scale;
  pivot.add(base);

  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(0.95 * scale, 0.44 * scale, 1.05 * scale),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.6,
    }),
  );
  cap.position.set(0, 0.52 * scale, -0.05 * scale);
  pivot.add(cap);

  const barrelGroup = new THREE.Group();
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.28, metalness: 0.82 });
  const tipMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.7,
  });

  const offsets = barrels === 3 ? [-0.28, 0, 0.28] : [-0.2, 0.2];
  for (const ox of offsets) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.14 * scale, 1.85 * scale, 8), barrelMat);
    b.rotation.x = Math.PI / 2;
    b.position.set(ox * scale, 0.56 * scale, 0.98 * scale);
    barrelGroup.add(b);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 0.24 * scale, 8), tipMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.set(ox * scale, 0.56 * scale, 1.92 * scale);
    barrelGroup.add(tip);
  }
  pivot.add(barrelGroup);
  pivot.userData.barrelGroup = barrelGroup;
  return pivot;
}

// ---------- Detailed 3D Warship Builder ----------
export function createWarshipMesh(options = {}) {
  const {
    tier = 1,
    isEnemy = false,
    isWingman = false,
    hullColor = isEnemy ? 0x4b1d2c : 0x2a4563,
    trimColor = isEnemy ? 0xff4d6d : 0x38e8d6,
  } = options;

  const root = new THREE.Group();
  const s = isWingman ? 0.62 : isEnemy ? 0.88 : 0.94 + (tier - 1) * 0.14;
  const hullLen = (7.4 + (tier - 1) * 1.65) * s;
  const hullWid = (2.85 + (tier - 1) * 0.42) * s;
  const hullDep = (1.35 + (tier - 1) * 0.15) * s;

  const keel = new THREE.Mesh(
    createHullGeometry(hullLen * 0.95, hullWid * 0.86, hullDep * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6, metalness: 0.35 }),
  );
  keel.position.y = -0.35 * s;
  root.add(keel);

  const hull = new THREE.Mesh(
    createHullGeometry(hullLen, hullWid, hullDep),
    new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.42, metalness: 0.44 }),
  );
  root.add(hull);

  const deckColor = isEnemy ? 0x38202a : tier >= 3 ? 0x3a4a63 : 0xa67342;
  const deck = new THREE.Mesh(
    createHullGeometry(hullLen * 0.89, hullWid * 0.82, 0.22 * s),
    new THREE.MeshStandardMaterial({ color: deckColor, roughness: 0.7, metalness: 0.18 }),
  );
  deck.position.y = hullDep * 0.66;
  root.add(deck);

  const stripeMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: trimColor,
    emissiveIntensity: 0.5,
    roughness: 0.28,
    metalness: 0.65,
  });
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 0.24 * s, hullLen * 0.58), stripeMat);
    stripe.position.set(side * (hullWid * 0.49), hullDep * 0.42, -0.05 * s);
    root.add(stripe);
  }

  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(hullWid * 0.58, (1.35 + tier * 0.2) * s, hullLen * 0.25),
    new THREE.MeshStandardMaterial({
      color: isEnemy ? 0x622638 : 0xe2ecf7,
      roughness: 0.38,
      metalness: 0.32,
    }),
  );
  bridge.position.set(0, hullDep * 0.66 + (0.7 + tier * 0.1) * s, -hullLen * 0.12);
  root.add(bridge);

  const win = new THREE.Mesh(
    new THREE.BoxGeometry(hullWid * 0.62, 0.28 * s, hullLen * 0.12),
    new THREE.MeshBasicMaterial({ color: isEnemy ? 0xff758f : 0x67f8ff }),
  );
  win.position.set(0, hullDep * 0.66 + (1.08 + tier * 0.14) * s, -hullLen * 0.04);
  root.add(win);

  const funnel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * s, 0.36 * s, (1.2 + tier * 0.15) * s, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 }),
  );
  funnel.position.set(0, hullDep * 0.66 + (1.6 + tier * 0.16) * s, -hullLen * 0.18);
  root.add(funnel);

  const mastH = (2.7 + tier * 0.45) * s;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * s, 0.1 * s, mastH, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.6 }),
  );
  mast.position.set(0, hullDep * 0.66 + 1.3 * s + mastH * 0.45, -hullLen * 0.08);
  root.add(mast);

  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55 * s, 0.75 * s, 4, 1),
    new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: trimColor,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  flag.position.set(0, hullDep * 0.66 + 1.2 * s + mastH * 0.85, -hullLen * 0.08 - 0.75 * s);
  flag.rotation.y = Math.PI / 2;
  root.add(flag);

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.25 * s, 8, 8),
    new THREE.MeshBasicMaterial({ color: isEnemy ? 0xff4d6d : 0xffe082 }),
  );
  lantern.position.set(0, hullDep * 0.78 + 0.35 * s, -hullLen * 0.47);
  root.add(lantern);

  const turrets = [];
  const deckY = hullDep * 0.75;
  const turretSpecs = isWingman
    ? [{ z: hullLen * 0.22, barrels: 2, sc: 0.65 * s }]
    : isEnemy
      ? [{ z: hullLen * 0.24, barrels: 2, sc: 0.78 * s }]
      : tier === 1
        ? [{ z: hullLen * 0.22, barrels: 2, sc: 0.82 * s }]
        : tier === 2
          ? [
              { z: hullLen * 0.27, barrels: 2, sc: 0.86 * s },
              { z: -hullLen * 0.34, barrels: 2, sc: 0.78 * s },
            ]
          : tier === 3
            ? [
                { z: hullLen * 0.31, barrels: 2, sc: 0.9 * s },
                { z: hullLen * 0.12, barrels: 3, sc: 0.86 * s },
                { z: -hullLen * 0.35, barrels: 2, sc: 0.84 * s },
              ]
            : [
                { z: hullLen * 0.33, barrels: 3, sc: 0.95 * s },
                { z: hullLen * 0.14, barrels: 3, sc: 0.95 * s },
                { z: -hullLen * 0.32, barrels: 3, sc: 0.92 * s },
                { z: -hullLen * 0.42, barrels: 2, sc: 0.82 * s },
              ];

  for (const spec of turretSpecs) {
    const t = createTurretMesh(spec.sc, hullColor, trimColor, spec.barrels);
    t.position.set(0, deckY, spec.z);
    root.add(t);
    turrets.push(t);
  }

  let shieldMesh = null;
  if (!isEnemy && !isWingman) {
    const shieldGroup = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(hullLen * 0.72, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x38f8e8,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    dome.scale.set(0.85, 0.72, 1.05);
    shieldGroup.add(dome);

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(hullLen * 0.74, 1),
      new THREE.MeshBasicMaterial({
        color: 0x7ef9ff,
        wireframe: true,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    );
    wire.scale.set(0.85, 0.72, 1.05);
    shieldGroup.add(wire);

    shieldGroup.position.y = 0.8;
    shieldGroup.visible = false;
    root.add(shieldGroup);
    shieldMesh = shieldGroup;
  }

  let hpBar = null;
  if (isEnemy) {
    hpBar = createWorldHpBar(5.2, 0xff4d6d);
    hpBar.position.set(0, hullDep + 5.2, 0);
    root.add(hpBar);
  }

  root.userData = { turrets, flag, shieldMesh, hpBar, hullLen, hullWid };
  return root;
}

// ---------- Detailed 3D Solana Wallet Island ----------
export function createIslandMesh(encounter) {
  const root = new THREE.Group();
  const rng = mulberry32(encounter.seed);
  const R = encounter.islandRadius;
  const cliffH = Math.min(13.5, encounter.cliffHeight);
  const accent = encounter.accentColor;
  const isDarkBiome = encounter.weather === "abyss" || encounter.weather === "storm";

  // 1. Submerged turquoise/bioluminescent shoal ring
  const shoal = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 1.18, R * 1.4, 1.2, 36),
    new THREE.MeshStandardMaterial({
      color: isDarkBiome ? 0x2b6cb0 : 0x18b7b7,
      emissive: isDarkBiome ? 0x1e3a8a : 0x0d9488,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.48,
      roughness: 0.35,
    }),
  );
  shoal.position.y = -0.7;
  root.add(shoal);

  // 2. Sandy beach ring
  const beachGeo = new THREE.CylinderGeometry(R * 0.94, R * 1.08, 1.8, 36, 1);
  const bPos = beachGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const z = bPos.getZ(i);
    const ang = Math.atan2(z, x);
    const wobble = 1 + 0.07 * Math.sin(ang * 3 + encounter.seed) + 0.04 * Math.cos(ang * 5 - encounter.seed);
    bPos.setX(i, x * wobble);
    bPos.setZ(i, z * wobble);
  }
  beachGeo.computeVertexNormals();
  const beach = new THREE.Mesh(
    beachGeo,
    new THREE.MeshStandardMaterial({
      color: isDarkBiome ? 0x9e8c7a : 0xebd196,
      roughness: 0.88,
    }),
  );
  beach.position.y = 0.45;
  root.add(beach);

  // 3. Sculpted volcanic/rocky cliff core with subtle luminous mineral veins for dark bosses
  const cliffGeo = new THREE.CylinderGeometry(R * 0.62, R * 0.86, cliffH, 28, 4);
  const cPos = cliffGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const ang = Math.atan2(z, x);
    const n = 1 + 0.1 * Math.sin(ang * 4 + y * 0.35 + encounter.seed) + 0.05 * Math.cos(ang * 7 - y * 0.2);
    cPos.setX(i, x * n);
    cPos.setZ(i, z * n);
  }
  cliffGeo.computeVertexNormals();
  const cliff = new THREE.Mesh(
    cliffGeo,
    new THREE.MeshStandardMaterial({
      color: isDarkBiome ? 0x52527a : 0x766c61,
      emissive: isDarkBiome ? 0x1e1b4b : 0x000000,
      emissiveIntensity: isDarkBiome ? 0.35 : 0,
      roughness: 0.82,
      flatShading: true,
    }),
  );
  cliff.position.y = cliffH * 0.5 + 0.6;
  root.add(cliff);

  // 4. Lush plateau cap
  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.57, R * 0.65, 1.4, 24),
    new THREE.MeshStandardMaterial({
      color: isDarkBiome ? 0x2a6666 : 0x459e52,
      roughness: 0.84,
      flatShading: true,
    }),
  );
  grass.position.y = cliffH + 1.0;
  root.add(grass);

  // 5. Illuminated Solana Whale Palace / Vault Citadel (compact majestic height so it fits cleanly below top HUD)
  const citadelGroup = new THREE.Group();
  citadelGroup.position.set(0, cliffH + 1.5, 0);

  const tier = encounter.palaceTier;
  const vaultBaseColor = tier >= 4 ? 0x352954 : tier === 3 ? 0x33415c : 0xe0d2bf;
  const vaultTrimColor = tier >= 4 ? 0xffcf56 : accent;

  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.33, R * 0.4, 3.8, 8),
    new THREE.MeshStandardMaterial({ color: vaultBaseColor, roughness: 0.4, metalness: 0.48 }),
  );
  plinth.position.y = 1.9;
  citadelGroup.add(plinth);

  // Glowing golden/cyan architectural trim ring around plinth
  const trimRing = new THREE.Mesh(
    new THREE.TorusGeometry(R * 0.35, 0.32, 8, 24),
    new THREE.MeshStandardMaterial({
      color: vaultTrimColor,
      emissive: vaultTrimColor,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.8,
    }),
  );
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = 3.8;
  citadelGroup.add(trimRing);

  const keepH = 4.4 + tier * 1.1;
  const keep = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.21, R * 0.28, keepH, 8),
    new THREE.MeshStandardMaterial({ color: vaultBaseColor, roughness: 0.36, metalness: 0.55 }),
  );
  keep.position.y = 3.8 + keepH * 0.5;
  citadelGroup.add(keep);

  // Glowing vault windows around the keep
  const winMat = new THREE.MeshBasicMaterial({ color: vaultTrimColor });
  for (let w = 0; w < 8; w++) {
    const wa = (w / 8) * Math.PI * 2;
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.35), winMat);
    wMesh.position.set(Math.cos(wa) * (R * 0.25), 3.8 + keepH * 0.52, Math.sin(wa) * (R * 0.25));
    wMesh.rotation.y = -wa + Math.PI / 2;
    citadelGroup.add(wMesh);
  }

  // Glowing Solana Vault Spire Crystal
  const spire = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.8 + tier * 0.55, 0),
    new THREE.MeshStandardMaterial({
      color: vaultTrimColor,
      emissive: vaultTrimColor,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.4,
    }),
  );
  spire.scale.set(0.85, 1.55, 0.85);
  spire.position.y = 4.4 + keepH + 3.4;
  citadelGroup.add(spire);

  // Rotating Whale Vault Energy Ring(s)
  const rings = [];
  if (tier >= 2) {
    const ringCount = tier >= 4 ? 2 : 1;
    for (let i = 0; i < ringCount; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(5.6 + i * 2.4, 0.34, 10, 32),
        new THREE.MeshStandardMaterial({
          color: vaultTrimColor,
          emissive: vaultTrimColor,
          emissiveIntensity: 0.8,
          roughness: 0.2,
          metalness: 0.8,
        }),
      );
      ring.position.y = spire.position.y;
      ring.rotation.x = Math.PI / 2 + (i === 0 ? 0.38 : -0.45);
      citadelGroup.add(ring);
      rings.push(ring);
    }
  }
  root.add(citadelGroup);

  // 6. Rotating Lighthouse
  const lhAngle = rng() * Math.PI * 2;
  const lhDist = R * 0.5;
  const lighthouse = new THREE.Group();
  lighthouse.position.set(Math.cos(lhAngle) * lhDist, cliffH + 1.4, Math.sin(lhAngle) * lhDist);

  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.45, 7.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }),
  );
  lhTower.position.y = 3.8;
  lighthouse.add(lhTower);

  const lhStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.25, 2.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 }),
  );
  lhStripe.position.y = 4.2;
  lighthouse.add(lhStripe);

  const lhBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
  );
  lhBulb.position.y = 8.0;
  lighthouse.add(lhBulb);

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 8.0;
  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 26, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe89c,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.x = 13;
  beamPivot.add(beamCone);
  lighthouse.add(beamPivot);
  root.add(lighthouse);

  // 7. Wooden Harbor Dock
  const dockAngle = lhAngle + Math.PI * 0.65;
  const dockGroup = new THREE.Group();
  dockGroup.position.set(Math.cos(dockAngle) * (R * 1.0), 0.75, Math.sin(dockAngle) * (R * 1.0));
  dockGroup.rotation.y = -dockAngle + Math.PI / 2;
  const plank = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.35, 9.5),
    new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.85 }),
  );
  plank.position.z = 3.2;
  dockGroup.add(plank);
  root.add(dockGroup);

  // 8. Palm Trees
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.9 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: isDarkBiome ? 0x208066 : 0x2ea043,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < encounter.palmCount; i++) {
    const a = (i / encounter.palmCount) * Math.PI * 2 + rng() * 0.35;
    const onPlateau = i % 3 === 0;
    const dist = onPlateau ? R * (0.43 + rng() * 0.1) : R * (0.86 + rng() * 0.08);
    const py = onPlateau ? cliffH + 1.5 : 1.1;
    const palm = new THREE.Group();
    palm.position.set(Math.cos(a) * dist, py, Math.sin(a) * dist);
    const h = 3.4 + rng() * 2.0;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, h, 6), trunkMat);
    trunk.position.y = h * 0.5;
    trunk.rotation.z = (rng() - 0.5) * 0.25;
    palm.add(trunk);
    for (let f = 0; f < 5; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.5, 4), frondMat);
      frond.position.y = h + 0.1;
      frond.rotation.z = Math.PI * 0.42;
      frond.rotation.y = (f / 5) * Math.PI * 2;
      palm.add(frond);
    }
    root.add(palm);
  }

  // 9. Proud Coastal Defense Turrets placed cleanly OUTSIDE the cliff edge (at R * 0.99) with 3D HP bars!
  const turretMeshes = [];
  for (const t of encounter.turrets) {
    const outDist = R * 0.99;
    const tx = Math.cos(t.angle) * outDist;
    const tz = Math.sin(t.angle) * outDist;
    const tData = { ...t, x: tx, z: tz };

    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 2.3, tz);

    const bastion = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 3.3, 4.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x526075, roughness: 0.65, metalness: 0.28 }),
    );
    bastion.position.y = 0.0;
    tGroup.add(bastion);

    const head = createTurretMesh(1.52, 0x451b2b, 0xff4d6d, 2);
    head.position.y = 2.1;
    tGroup.add(head);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.85, 3.45, 20),
      new THREE.MeshBasicMaterial({ color: 0xff4d6d, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 2.16;
    tGroup.add(ring);

    const hpBar = createWorldHpBar(5.4, 0xff6b81);
    hpBar.position.set(0, 6.2, 0);
    tGroup.add(hpBar);

    root.add(tGroup);
    turretMeshes.push({ data: tData, group: tGroup, head, ring, bastion, hpBar });
  }

  root.userData = { citadelGroup, spire, rings, beamPivot, turretMeshes };
  return root;
}

// ---------- Animated 3D Ocean Plane ----------
export function createOceanMesh(size = 920, segments = 76) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.18,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.basePositions = new Float32Array(geo.attributes.position.array);
  return mesh;
}

export function updateOceanWaves(oceanMesh, time, stormIntensity = 0) {
  const geo = oceanMesh.geometry;
  const pos = geo.attributes.position;
  const col = geo.attributes.color;
  const base = oceanMesh.userData.basePositions;
  const amp = 0.65 + stormIntensity * 1.0;

  const deepR = 0.03 - stormIntensity * 0.012;
  const deepG = 0.25 - stormIntensity * 0.09;
  const deepB = 0.46 - stormIntensity * 0.12;

  const crestR = 0.13 - stormIntensity * 0.03;
  const crestG = 0.68 - stormIntensity * 0.2;
  const crestB = 0.8 - stormIntensity * 0.15;

  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const bz = base[i * 3 + 2];

    const w1 = Math.sin(bx * 0.045 + time * 1.55) * 0.52;
    const w2 = Math.cos(bz * 0.038 - time * 1.25) * 0.42;
    const w3 = Math.sin((bx + bz) * 0.025 + time * 2.1) * 0.28;
    const h = (w1 + w2 + w3) * amp;
    pos.setY(i, h);

    const t = Math.max(0, Math.min(1, h / (amp * 1.2) + 0.55));
    const foam = t > 0.88 ? (t - 0.88) * 3.2 : 0;
    col.setXYZ(
      i,
      Math.min(1, deepR + (crestR - deepR) * t + foam * 0.45),
      Math.min(1, deepG + (crestG - deepG) * t + foam * 0.45),
      Math.min(1, deepB + (crestB - deepB) * t + foam * 0.45),
    );
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geo.computeVertexNormals();
}

// ---------- 3D Sky Dome + Sun + Drifting 3D Clouds ----------
export function createSkySystem() {
  const group = new THREE.Group();
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(520, 28, 18),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }),
  );
  group.add(dome);

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(22, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false }),
  );
  sun.position.set(220, 145, -280);
  group.add(sun);

  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.86,
  });
  for (let i = 0; i < 18; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(8 + (p % 2) * 4, 10, 8), cloudMat);
      puff.position.set((p - 1) * 9, (p % 2) * 2.5, (p % 3) * 3);
      puff.scale.set(1.4, 0.58, 1.0);
      cg.add(puff);
    }
    const ang = (i / 18) * Math.PI * 2;
    const dist = 140 + (i % 4) * 55;
    cg.position.set(Math.cos(ang) * dist, 75 + (i % 3) * 16, Math.sin(ang) * dist);
    group.add(cg);
    clouds.push({ mesh: cg, angle: ang, dist, speed: 0.008 + (i % 4) * 0.003 });
  }

  group.userData = { canvas, tex, sun, clouds, cloudMat };
  return group;
}

export function applyWeatherPalette(skyGroup, scene, sunLight, hemiLight, weather = "tropical", stormPhase = false) {
  const palettes = {
    tropical: { top: "#0c4a8a", mid: "#38a3d8", hor: "#a8e6f5", fog: 0x7bd3ea, sun: 0xfff5d6, amb: 0xaee6ff, sunInt: 2.35 },
    sunset: { top: "#242454", mid: "#b0526a", hor: "#f7b279", fog: 0xe39c76, sun: 0xffcfa3, amb: 0xffbf99, sunInt: 2.25 },
    emerald: { top: "#08293b", mid: "#156d73", hor: "#6fd6c4", fog: 0x4db5ab, sun: 0xd8fff2, amb: 0x8be8dc, sunInt: 2.1 },
    storm: { top: "#0f1b33", mid: "#284060", hor: "#587696", fog: 0x445f7c, sun: 0xcbe0f8, amb: 0x83a4c7, sunInt: 1.85 },
    abyss: { top: "#120c2b", mid: "#332059", hor: "#6d458f", fog: 0x4a3069, sun: 0xffe4b5, amb: 0xb08ee0, sunInt: 2.05 },
  };
  const p = stormPhase ? palettes.storm : palettes[weather] || palettes.tropical;
  const ctx = skyGroup.userData.canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, p.top);
  grad.addColorStop(0.45, p.mid);
  grad.addColorStop(0.75, p.hor);
  grad.addColorStop(1.0, p.hor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  skyGroup.userData.tex.needsUpdate = true;

  scene.fog = new THREE.FogExp2(p.fog, stormPhase ? 0.004 : 0.0026);
  sunLight.color.setHex(p.sun);
  sunLight.intensity = p.sunInt;
  hemiLight.color.setHex(p.amb);
  skyGroup.userData.cloudMat.color.setHex(stormPhase ? 0x64748b : weather === "sunset" ? 0xffdfc8 : 0xffffff);
  skyGroup.userData.sun.material.color.setHex(p.sun);
}

// ---------- Detailed Floating 3D Gold Treasure Chest ----------
export function createGoldCrateMesh() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8c5321, roughness: 0.65, metalness: 0.15 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcf40,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.85,
  });

  // Chest body
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1.8), woodMat);
  base.position.y = 0.7;
  g.add(base);

  // Curved lid
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 10, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 1.4;
  g.add(lid);

  // Golden trim bands & lock
  for (const bx of [-0.75, 0, 0.75]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 1.92), goldMat);
    band.position.set(bx, 0.82, 0);
    g.add(band);
  }

  // Pulsing golden water halo (clean, nautical, no stiff cone!)
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.9, 2.55, 22),
    new THREE.MeshBasicMaterial({ color: 0xffdf6b, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.22;
  g.add(halo);

  return g;
}

// ---------- Phase 2 Abyssal Sea Mine ----------
export function createAbyssalHazardMesh() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.2, 0),
    new THREE.MeshStandardMaterial({
      color: 0x2a144a,
      emissive: 0xd946ef,
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.65,
    }),
  );
  g.add(core);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.9, 3.6, 18),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.25;
  g.add(ring);
  return g;
}
