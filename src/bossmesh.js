// 3D whale boss flagship / sea fortress, shield generators, and boss attack visuals.
import * as THREE from "../vendor/three.module.min.js";

function bossHullGeometry(length, width, depth) {
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  const hw = width * 0.5;
  shape.moveTo(0, hl);
  shape.quadraticCurveTo(hw * 0.7, hl * 0.72, hw * 0.96, hl * 0.3);
  shape.lineTo(hw, -hl * 0.55);
  shape.quadraticCurveTo(hw * 0.98, -hl * 0.9, hw * 0.7, -hl);
  shape.lineTo(-hw * 0.7, -hl);
  shape.quadraticCurveTo(-hw * 0.98, -hl * 0.9, -hw, -hl * 0.55);
  shape.lineTo(-hw * 0.96, hl * 0.3);
  shape.quadraticCurveTo(-hw * 0.7, hl * 0.72, 0, hl);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.45,
    bevelSize: 0.35,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth * 0.62, 0);
  return geo;
}

// Heavy naval gun turret: armoured drum, sloped gun house, long barrels pointing +z.
function bossTurret(scale, houseColor, accent, barrels = 3) {
  const pivot = new THREE.Group();
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15 * scale, 1.35 * scale, 0.55 * scale, 14),
    new THREE.MeshStandardMaterial({ color: 0x1a1f2b, roughness: 0.45, metalness: 0.65 }),
  );
  drum.position.y = 0.27 * scale;
  pivot.add(drum);
  const house = new THREE.Mesh(
    new THREE.BoxGeometry(2.3 * scale, 1.05 * scale, 2.5 * scale),
    new THREE.MeshStandardMaterial({ color: houseColor, roughness: 0.38, metalness: 0.6 }),
  );
  house.position.set(0, 1.05 * scale, -0.15 * scale);
  pivot.add(house);
  const face = new THREE.Mesh(
    new THREE.BoxGeometry(2.32 * scale, 0.22 * scale, 0.3 * scale),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.5 }),
  );
  face.position.set(0, 1.35 * scale, 1.05 * scale);
  pivot.add(face);
  const barrelGroup = new THREE.Group();
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.28, metalness: 0.88 });
  const span = barrels === 3 ? [-0.62, 0, 0.62] : [-0.34, 0.34];
  for (const ox of span) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.17 * scale, 0.22 * scale, 4.4 * scale, 10), barrelMat);
    b.rotation.x = Math.PI / 2;
    b.position.set(ox * scale, 1.05 * scale, 3.1 * scale);
    barrelGroup.add(b);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * scale, 0.3 * scale, 0.7 * scale, 10), barrelMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(ox * scale, 1.05 * scale, 1.35 * scale);
    barrelGroup.add(sleeve);
  }
  pivot.add(barrelGroup);
  pivot.userData.barrelGroup = barrelGroup;
  return pivot;
}

// Massive armoured flagship: long steel hull, superfiring main batteries fore and aft,
// broadside casemates, tiered bridge tower, funnels, and a glowing vault core.
export function createBossFlagshipMesh(profile) {
  const root = new THREE.Group();
  const s = (profile?.scale || 2.2) * 0.92;
  const tier = profile?.tier || 2;
  const isFinal = !!profile?.isFinal;
  const hullColor = isFinal ? 0x4a5060 : tier >= 4 ? 0x45425e : 0x4c4354;
  const deckColor = isFinal ? 0x6b5636 : 0x5a4a3c;
  const accent = isFinal ? 0xffc23d : tier >= 4 ? 0xb46bff : 0xff4d6d;
  const trim = isFinal ? 0xffe08a : tier >= 4 ? 0xd8b4fe : 0xff8fa3;
  const houseColor = isFinal ? 0x5a4a2c : tier >= 4 ? 0x45405f : 0x514252;

  const L = 17.5 * s;
  const W = 5.2 * s;
  const D = 2.4 * s;

  const armorMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.42, metalness: 0.62 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.55, metalness: 0.5 });
  const lowerMat = new THREE.MeshStandardMaterial({ color: 0x5a1f24, roughness: 0.6, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trim, emissive: trim, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.75 });
  const deckMat = new THREE.MeshStandardMaterial({ color: deckColor, roughness: 0.8, metalness: 0.15 });
  const houseMat = new THREE.MeshStandardMaterial({ color: houseColor, roughness: 0.4, metalness: 0.55 });

  // Lower hull (anti-fouling red) and main armoured hull
  const keel = new THREE.Mesh(bossHullGeometry(L * 0.97, W * 0.92, D * 0.55), lowerMat);
  keel.position.y = -D * 0.38;
  root.add(keel);
  const hull = new THREE.Mesh(bossHullGeometry(L, W, D), armorMat);
  root.add(hull);

  // Glowing waterline stripe and armour belt
  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18 * s, 0.26 * s, L * 0.78), accentMat);
    stripe.position.set(side * W * 0.505, D * 0.5, -L * 0.02);
    root.add(stripe);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.22 * s, D * 0.34, L * 0.62), darkMat);
    belt.position.set(side * W * 0.5, D * 0.12, -L * 0.03);
    root.add(belt);
  }

  // Bow stem highlight
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, D * 0.9, 1.2 * s), trimMat);
  stem.position.set(0, D * 0.2, L * 0.5);
  root.add(stem);

  const deck = new THREE.Mesh(bossHullGeometry(L * 0.93, W * 0.88, 0.28 * s), deckMat);
  deck.position.y = D * 0.66;
  root.add(deck);
  const deckY = D * 0.66 + 0.18 * s;

  // Deck edge railing glow
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12 * s, 0.35 * s, L * 0.8), trimMat);
    rail.position.set(side * W * 0.43, deckY + 0.2 * s, -L * 0.02);
    root.add(rail);
  }

  // Main batteries: superfiring pairs fore and aft
  const turrets = [];
  const place = (z, y, sc, faceAft) => {
    const barbette = new THREE.Mesh(new THREE.CylinderGeometry(1.45 * sc, 1.6 * sc, 0.7 * s + y, 14), armorMat);
    barbette.position.set(0, deckY + (0.7 * s + y) / 2 - 0.1 * s, z);
    root.add(barbette);
    const t = bossTurret(sc, houseColor, accent, 3);
    t.position.set(0, deckY + y, z);
    if (faceAft) t.rotation.y = Math.PI;
    root.add(t);
    turrets.push(t);
  };
  place(L * 0.35, 0, 0.95 * s, false);
  place(L * 0.235, 1.25 * s, 0.95 * s, false);
  place(-L * 0.25, 1.25 * s, 0.95 * s, true);
  place(-L * 0.365, 0, 0.95 * s, true);

  // Broadside secondary casemates
  const broadside = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const t = bossTurret(0.42 * s, houseColor, trim, 2);
      const zz = (i - 1.5) * L * 0.085;
      t.position.set(side * W * 0.34, deckY + 0.05 * s, zz);
      t.rotation.y = side * Math.PI / 2;
      root.add(t);
      broadside.push(t);
    }
  }

  // Tiered bridge tower amidships
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(W * 0.6, 1.6 * s, L * 0.2), houseMat);
  towerBase.position.set(0, deckY + 0.8 * s, L * 0.02);
  root.add(towerBase);
  const towerMid = new THREE.Mesh(new THREE.BoxGeometry(W * 0.46, 1.7 * s, L * 0.14), houseMat);
  towerMid.position.set(0, deckY + 2.45 * s, L * 0.03);
  root.add(towerMid);
  const towerTop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.36, 1.2 * s, L * 0.09), armorMat);
  towerTop.position.set(0, deckY + 3.9 * s, L * 0.035);
  root.add(towerTop);
  for (const [yy, ww, ll] of [[2.75, 0.48, 0.145], [4.1, 0.38, 0.095]]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(W * ww, 0.38 * s, L * ll), new THREE.MeshBasicMaterial({ color: accent }));
    win.position.set(0, deckY + yy * s, L * 0.03);
    root.add(win);
  }
  // Rangefinder wings
  const rf = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.35 * s, 0.8 * s), trimMat);
  rf.position.set(0, deckY + 4.55 * s, L * 0.035);
  root.add(rf);

  // Funnels behind the bridge, raked slightly aft
  for (const zz of [-L * 0.07, -L * 0.135]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.85 * s, 1.0 * s, 3.4 * s, 14), darkMat);
    f.position.set(0, deckY + 2.6 * s, zz);
    f.rotation.x = -0.1;
    root.add(f);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * s, 0.93 * s, 0.55 * s, 14), accentMat);
    band.position.set(0, deckY + 3.6 * s, zz - 0.1 * s);
    band.rotation.x = -0.1;
    root.add(band);
  }

  // Mast with signal yard and war banner
  const mastH = 6.5 * s;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.22 * s, mastH, 8), trimMat);
  mast.position.set(0, deckY + 4.5 * s + mastH * 0.5, L * 0.035);
  root.add(mast);
  const yard = new THREE.Mesh(new THREE.BoxGeometry(3.2 * s, 0.14 * s, 0.14 * s), trimMat);
  yard.position.set(0, deckY + 4.5 * s + mastH * 0.7, L * 0.035);
  root.add(yard);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4 * s, 1.8 * s, 6, 1),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
  );
  banner.position.set(1.7 * s, deckY + 4.5 * s + mastH * 0.9, L * 0.035);
  root.add(banner);

  // Glowing vault core between bridge and fore battery
  const corePivot = new THREE.Group();
  corePivot.position.set(0, deckY + 2.0 * s, L * 0.15);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.3 * s, 1.7 * s, 1.2 * s, 10), darkMat);
  pedestal.position.y = -1.4 * s;
  corePivot.add(pedestal);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35 * s, 0),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4 }),
  );
  corePivot.add(core);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(2.2 * s, 0.14 * s, 8, 32), trimMat);
  corePivot.add(coreRing);
  const coreRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.8 * s, 0.09 * s, 8, 32), accentMat);
  coreRing2.rotation.x = Math.PI / 2.4;
  corePivot.add(coreRing2);
  root.add(corePivot);

  // Fortress bastions for high tiers: square armoured casemates, not cones
  if (isFinal || tier >= 4) {
    for (const side of [-1, 1]) {
      for (const zz of [L * 0.1, -L * 0.2]) {
        const bastion = new THREE.Mesh(new THREE.BoxGeometry(1.8 * s, 2.0 * s, 3.2 * s), armorMat);
        bastion.position.set(side * W * 0.36, deckY + 1.0 * s, zz);
        root.add(bastion);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0 * s, 0.3 * s, 3.4 * s), trimMat);
        cap.position.set(side * W * 0.36, deckY + 2.15 * s, zz);
        root.add(cap);
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.3 * s, 2.2 * s), accentMat);
        slit.position.set(side * (W * 0.36 + 0.92 * s), deckY + 1.2 * s, zz);
        root.add(slit);
      }
    }
  }

  // Stern aircraft/boat crane detail
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.3 * s, 0.3 * s, 4 * s), trimMat);
  crane.position.set(0, deckY + 1.6 * s, -L * 0.45);
  crane.rotation.x = 0.35;
  root.add(crane);

  // Vault shield bubble (visible in phase 3 while generators live)
  const shield = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(L * 0.6, 28, 18),
    new THREE.MeshBasicMaterial({ color: 0x9d6bff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  );
  dome.scale.set(0.7, 0.5, 1);
  shield.add(dome);
  const hex = new THREE.Mesh(
    new THREE.IcosahedronGeometry(L * 0.61, 2),
    new THREE.MeshBasicMaterial({ color: 0xc4a1ff, wireframe: true, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  hex.scale.set(0.7, 0.5, 1);
  shield.add(hex);
  shield.position.y = 2 * s;
  shield.visible = false;
  root.add(shield);

  const glow = new THREE.PointLight(accent, 2.4, 110, 1.6);
  glow.position.set(0, deckY + 6 * s, 0);
  root.add(glow);

  root.userData = { turrets, broadside, banner, corePivot, coreRing, coreRing2, shield, accent, length: L, width: W, deckY, scale: s };
  return root;
}

// Floating shield generator pylon that powers the phase 3 vault shield.
export function createShieldGeneratorMesh(accent = 0x9d6bff) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 4.4, 1.8, 8),
    new THREE.MeshStandardMaterial({ color: 0x232838, roughness: 0.5, metalness: 0.6 }),
  );
  base.position.y = 0.5;
  g.add(base);
  const ringBase = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.25, 6, 20), new THREE.MeshBasicMaterial({ color: accent }));
  ringBase.rotation.x = Math.PI / 2;
  ringBase.position.y = 1.45;
  g.add(ringBase);
  const pylon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.6, 7.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x343a55, roughness: 0.4, metalness: 0.7 }),
  );
  pylon.position.y = 4.8;
  g.add(pylon);
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5.5, 1.6), new THREE.MeshStandardMaterial({ color: 0x232838, metalness: 0.6, roughness: 0.4 }));
    const a = (i / 3) * Math.PI * 2;
    fin.position.set(Math.cos(a) * 1.6, 4.4, Math.sin(a) * 1.6);
    fin.rotation.y = -a;
    g.add(fin);
  }
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.3, 0),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.8, roughness: 0.15, metalness: 0.3 }),
  );
  crystal.position.y = 10;
  crystal.scale.y = 1.5;
  g.add(crystal);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.24, 8, 28),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 10;
  g.add(ring);
  const ring2 = ring.clone();
  ring2.rotation.x = Math.PI / 3;
  g.add(ring2);
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.2, 46, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  column.position.y = 23;
  g.add(column);
  const light = new THREE.PointLight(accent, 3, 55, 1.8);
  light.position.y = 10;
  g.add(light);
  g.userData = { crystal, ring, ring2 };
  return g;
}

// Rectangular warning lane on the water for broadside bullet-hell patterns.
export function createLaneTelegraph(lane, color = 0xff2e54) {
  const g = new THREE.Group();
  const w = lane.halfWidth * 2;
  const l = lane.halfLength * 2;
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.2, depthWrite: false }),
  );
  fill.rotation.x = -Math.PI / 2;
  g.add(fill);
  const edgeMat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.9, l), edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.x = side * (lane.halfWidth - 0.45);
    edge.position.y = 0.02;
    g.add(edge);
  }
  for (const end of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), edgeMat);
    cap.rotation.x = -Math.PI / 2;
    cap.position.z = end * (lane.halfLength - 0.45);
    cap.position.y = 0.02;
    g.add(cap);
  }
  const sweep = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({ color: 0xffd1dc, side: THREE.DoubleSide, transparent: true, opacity: 0.36, depthWrite: false }),
  );
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = 0.03;
  sweep.scale.y = 0.02;
  g.add(sweep);
  g.position.set(lane.cx, 0.5, lane.cz);
  g.rotation.y = lane.angle;
  g.userData = { fill, sweep };
  return g;
}

// Energy beam linking a shield generator to the boss shield.
export function createShieldBeam(color = 0xb388ff) {
  const geo = new THREE.CylinderGeometry(0.45, 0.45, 1, 8, 1, true);
  geo.translate(0, 0.5, 0);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  return mesh;
}
