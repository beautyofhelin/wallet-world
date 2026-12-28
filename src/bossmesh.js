// 3D whale boss flagship / sea fortress, shield generators, and boss attack visuals.
import * as THREE from "../vendor/three.module.min.js";

// ---------- Lofted hull ----------
// Stations run from stern (t=0) to bow (t=1). Each station is a closed cross-section:
// deck edge -> upper side -> waterline -> bilge -> keel -> mirrored.
function stationShape(t) {
  // Half-beam profile along the length: full midships, rounded stern, fine clipper bow.
  let w;
  if (t < 0.12) w = 0.62 + 0.38 * Math.sin((t / 0.12) * Math.PI * 0.5);
  else if (t < 0.62) w = 1.0;
  else {
    const k = (t - 0.62) / 0.38;
    w = Math.pow(1 - k, 0.72) * (1 - 0.15 * k);
  }
  // Sheer: deck rises toward the bow and slightly at the stern.
  const sheer = 0.18 * Math.pow(Math.max(0, t - 0.55) / 0.45, 2) + 0.08 * Math.pow(Math.max(0, 0.2 - t) / 0.2, 2);
  // Bow keel rises (forefoot), stern keel rises a little.
  const keelRise = 0.55 * Math.pow(Math.max(0, t - 0.7) / 0.3, 1.6) + 0.25 * Math.pow(Math.max(0, 0.1 - t) / 0.1, 2);
  return { w: Math.max(0.025, w), sheer, keelRise };
}

function buildLoftedHull(L, W, draft, freeboard, matTop, matBottom, waterlineY = 0) {
  const N = 56;
  const hw = W * 0.5;
  // profile points (x fraction of half beam, y) from port deck edge down to keel and up starboard
  const prof = [
    [-1.0, "deck"],
    [-1.02, "upper"],
    [-0.98, "wl"],
    [-0.8, "bilge"],
    [-0.3, "keelSide"],
    [0.0, "keel"],
    [0.3, "keelSide"],
    [0.8, "bilge"],
    [0.98, "wl"],
    [1.02, "upper"],
    [1.0, "deck"],
  ];
  const yOf = (kind, s) => {
    switch (kind) {
      case "deck": return freeboard + s.sheer * freeboard * 2.2;
      case "upper": return freeboard * 0.55 + s.sheer * freeboard;
      case "wl": return waterlineY + 0.05;
      case "bilge": return -draft * 0.62 + s.keelRise * draft * 0.5;
      case "keelSide": return -draft * 0.93 + s.keelRise * draft * 0.8;
      default: return -draft + s.keelRise * draft;
    }
  };
  const positions = [];
  const stations = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const s = stationShape(t);
    const z = -L * 0.5 + t * L;
    const row = [];
    for (const [fx, kind] of prof) {
      row.push(positions.length / 3);
      positions.push(fx * hw * s.w, yOf(kind, s), z);
    }
    stations.push(row);
  }
  const topIdx = [];
  const botIdx = [];
  const P = prof.length;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < P - 1; j++) {
      const a = stations[i][j];
      const b = stations[i][j + 1];
      const c = stations[i + 1][j];
      const d = stations[i + 1][j + 1];
      // segments j=2..7 are below the waterline band
      const below = j >= 3 && j <= 6;
      const arr = below ? botIdx : topIdx;
      arr.push(a, c, b, b, c, d);
    }
  }
  // Deck cap and transom / bow closure
  const deckIdx = [];
  for (let i = 0; i < N; i++) {
    const a = stations[i][0];
    const b = stations[i][P - 1];
    const c = stations[i + 1][0];
    const d = stations[i + 1][P - 1];
    deckIdx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const idx = [...topIdx, ...botIdx, ...deckIdx];
  geo.setIndex(idx);
  geo.clearGroups();
  geo.addGroup(0, topIdx.length, 0);
  geo.addGroup(topIdx.length, botIdx.length, 1);
  geo.addGroup(topIdx.length + botIdx.length, deckIdx.length, 2);
  geo.computeVertexNormals();
  const deckMat = matTop.clone();
  deckMat.color = new THREE.Color(0x8a6840);
  deckMat.roughness = 0.85;
  deckMat.metalness = 0.1;
  const mesh = new THREE.Mesh(geo, [matTop, matBottom, deckMat]);
  return mesh;
}

// Deck plate that follows the hull outline, sitting just above the deck.
function deckOutlineGeometry(L, W, inset, y) {
  const shape = new THREE.Shape();
  const N = 48;
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const s = stationShape(t);
    pts.push([Math.max(0.05, s.w * W * 0.5 - inset), -L * 0.5 + t * L]);
  }
  shape.moveTo(pts[0][0], pts[0][1]);
  for (const [x, z] of pts) shape.lineTo(x, z);
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(-pts[i][0], pts[i][1]);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  return geo;
}

// Armoured gun house with a sloped face, built as an extruded side profile.
function gunHouseGeometry(w, h, d) {
  const s = new THREE.Shape();
  s.moveTo(-d * 0.5, 0);
  s.lineTo(d * 0.5, 0);
  s.lineTo(d * 0.5, h * 0.45);
  s.lineTo(d * 0.28, h);
  s.lineTo(-d * 0.42, h);
  s.lineTo(-d * 0.5, h * 0.7);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: h * 0.06, bevelThickness: h * 0.06, bevelSegments: 1 });
  geo.rotateY(-Math.PI / 2);
  geo.translate(w * 0.5, 0, 0);
  return geo;
}

// Heavy naval gun turret: round barbette, sloped armoured gun house, long barrels pointing +z.
function bossTurret(scale, houseColor, accent, barrels = 3) {
  const pivot = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x2c3344, roughness: 0.36, metalness: 0.78 });
  // Matte dark armour: glossy metal washed the sunlit turret tops out to pale grey.
  const houseMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(houseColor).multiplyScalar(0.8), roughness: 0.78, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x141824, roughness: 0.55, metalness: 0.45 });

  const barb = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * scale, 1.35 * scale, 0.42 * scale, 16), steel);
  barb.position.y = 0.16 * scale;
  pivot.add(barb);

  // Low, wide armoured gun house with a sloped front plate
  const house = new THREE.Mesh(gunHouseGeometry(2.7 * scale, 0.95 * scale, 3.3 * scale), houseMat);
  house.position.y = 0.34 * scale;
  pivot.add(house);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.15 * scale, 0.08 * scale, 2.2 * scale), roofMat);
  roof.position.set(0, 1.28 * scale, -0.15 * scale);
  pivot.add(roof);

  const barrelGroup = new THREE.Group();
  const span = barrels === 3 ? [-0.55, 0, 0.55] : [-0.32, 0.32];
  for (const ox of span) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * scale, 0.18 * scale, 4.4 * scale, 10), steel);
    b.rotation.x = Math.PI / 2;
    b.position.set(ox * scale, 1.05 * scale, 3.15 * scale);
    barrelGroup.add(b);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.3 * scale, 0.9 * scale, 10), houseMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(ox * scale, 1.05 * scale, 1.55 * scale);
    barrelGroup.add(sleeve);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * scale, 0.2 * scale, 0.28 * scale, 10), roofMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(ox * scale, 1.05 * scale, 5.25 * scale);
    barrelGroup.add(muzzle);
  }
  pivot.add(barrelGroup);
  pivot.userData.barrelGroup = barrelGroup;
  return pivot;
}

function taperedBlock(wBottom, wTop, h, dBottom, dTop, mat) {
  const geo = new THREE.CylinderGeometry(1, 1, h, 10, 1);
  
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const top = y > 0;
    pos.setX(i, pos.getX(i) * (top ? wTop : wBottom) * Math.SQRT2 * 0.5 * 2 / Math.SQRT2 / 1);
    pos.setZ(i, pos.getZ(i) * (top ? dTop : dBottom));
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

// Foam collar that hugs the waterline of the hull.
function foamRingGeometry(L, W, grow) {
  const N = 64;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const s = stationShape(t);
    const z = -L * 0.5 + t * L;
    const inner = s.w * W * 0.5 * 0.98;
    const outer = inner + grow * (0.6 + 0.4 * s.w);
    pos.push(-inner, 0, z, -outer, 0, z, inner, 0, z, outer, 0, z);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 4;
    const b = (i + 1) * 4;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
    idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);
  }
  // stern cap and bow cap
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// Massive armoured flagship: lofted steel hull with red underwater body, armoured belt,
// wooden deck, superfiring main batteries fore and aft, secondary casemates, sloped
// pagoda-style bridge, twin raked funnels, tripod mast and a glowing vault core.
export function createBossFlagshipMesh(profile) {
  const root = new THREE.Group();
  const s = (profile?.scale || 2.2) * 1.72;
  const tier = profile?.tier || 2;
  const isFinal = !!profile?.isFinal;
  // Dark obsidian naval steel with gold trim, matching the Golden Dreadnought and the vault islands.
  const hullColor = isFinal ? 0x343b50 : tier >= 4 ? 0x36344c : 0x363b50;
  const accent = isFinal ? 0xffc23d : tier >= 4 ? 0xb46bff : 0xff4d6d;
  const trim = isFinal ? 0xffe08a : tier >= 4 ? 0xd8b4fe : 0xff8fa3;
  const houseColor = isFinal ? 0x272c3d : tier >= 4 ? 0x2a283c : 0x292e3e;

  const L = 17.5 * s;
  const W = 5.4 * s;
  const draft = 1.35 * s;
  const freeboard = 1.25 * s;

  const armorMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.42, metalness: 0.7, flatShading: false });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1b2030, roughness: 0.5, metalness: 0.6, flatShading: false });
  const lowerMat = new THREE.MeshStandardMaterial({ color: 0x6e2426, roughness: 0.65, metalness: 0.3, flatShading: false });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trim, emissive: trim, emissiveIntensity: 0.22, roughness: 0.35, metalness: 0.7 });
  const houseMat = new THREE.MeshStandardMaterial({ color: houseColor, roughness: 0.4, metalness: 0.65, flatShading: false });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.35, metalness: 0.8 });
  const deckMat = new THREE.MeshStandardMaterial({ color: isFinal ? 0x7a5e38 : 0x66503a, roughness: 0.88, metalness: 0.05 });

  const hull = buildLoftedHull(L, W, draft, freeboard, armorMat, lowerMat);
  root.add(hull);

  // Armour belt strake and glowing waterline stripe along both sides
  const sideStrip = (y, hgt, out, mat, t0, t1) => {
    for (const side of [-1, 1]) {
      const pts = [];
      const N = 30;
      for (let i = 0; i <= N; i++) {
        const t = t0 + (t1 - t0) * (i / N);
        const st = stationShape(t);
        pts.push(new THREE.Vector3(side * (st.w * W * 0.5 + out), y, -L * 0.5 + t * L));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, hgt * 0.5, 6, false), mat);
      
      root.add(tube);
    }
  };
  // waterline stripe removed: the tube read as a loose rail floating beside the hull
  // Gold trim stays on the superstructure only; hull-side tubes read as loose rails beside the hull.
  // Gold lip along the top edge of each bridge tier
  const tierLip = (wb, db, y, zz) => {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(wb * 1.04, 0.07 * s, db * 1.04), trimMat);
    lip.position.set(0, y, zz);
    root.add(lip);
  };

  // Wooden deck and deck edge
  const deckY = freeboard + 0.04 * s;
  const deck = new THREE.Mesh(deckOutlineGeometry(L, W, 0.12 * s, deckY), deckMat);
  root.add(deck);

  // Foam collar at the waterline
  const foam = new THREE.Mesh(
    foamRingGeometry(L, W, 0.26 * s),
    new THREE.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }),
  );
  foam.position.y = 0.12;
  // Kept in the scene graph (callers reference it) but hidden: from a side angle the flat
  // collar projected as a pale streak lying beside the hull.
  foam.visible = false;
  root.add(foam);
  const foam2 = new THREE.Mesh(
    foamRingGeometry(L * 1.01, W, 0.5 * s),
    new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }),
  );
  foam2.position.y = 0.08;
  foam2.visible = false;
  root.add(foam2);

  // Anchor hawse and bow stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.3 * s, freeboard * 1.6, 6), trimMat);
  stem.position.set(0, freeboard * 0.55, L * 0.495);
  stem.rotation.x = -0.25;
  root.add(stem);

  // Main batteries: superfiring pairs fore and aft
  const turrets = [];
  const place = (z, y, sc, faceAft) => {
    const barbette = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * sc, 1.35 * sc, 0.55 * s + y, 20), armorMat);
    barbette.position.set(0, deckY + (0.9 * s + y) / 2 - 0.1 * s, z);
    root.add(barbette);
    const t = bossTurret(sc, houseColor, accent, 3);
    t.position.set(0, deckY + y, z);
    if (faceAft) t.rotation.y = Math.PI;
    root.add(t);
    turrets.push(t);
  };
  place(L * 0.34, 0, 0.92 * s, false);
  place(L * 0.225, 1.35 * s, 0.92 * s, false);
  place(-L * 0.24, 1.35 * s, 0.92 * s, true);
  place(-L * 0.345, 0, 0.92 * s, true);

  // Secondary battery in armoured casemates along the deck edge
  const broadside = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const zz = (i - 1.5) * L * 0.075;
      const t = bossTurret(0.4 * s, houseColor, trim, 2);
      t.position.set(side * W * 0.33, deckY + 0.05 * s, zz);
      t.rotation.y = (side * Math.PI) / 2;
      root.add(t);
      broadside.push(t);
    }
  }

  // Armoured citadel deckhouse amidships with sloped sides
  const citadel = taperedBlock(W * 0.62, W * 0.54, 1.3 * s, L * 0.3, L * 0.27, armorMat);
  citadel.position.set(0, deckY + 0.65 * s, -L * 0.01);
  root.add(citadel);

  // Bridge tower: stacked, tapering tiers with bridge wings and glowing windows
  const tiers = [
    [W * 0.52, 0.85 * s, L * 0.18, L * 0.02],
    [W * 0.40, 0.72 * s, L * 0.13, L * 0.035],
    [W * 0.28, 0.62 * s, L * 0.09, L * 0.05],
  ];
  let ty = deckY + 1.3 * s;
  for (const [wb, h, db, zz] of tiers) {
    const blk = new THREE.Mesh(new THREE.BoxGeometry(wb, h, db), houseMat);
    blk.position.set(0, ty + h / 2, zz);
    root.add(blk);
    const win = new THREE.Mesh(new THREE.BoxGeometry(wb * 0.82, 0.22 * s, db * 1.04), new THREE.MeshBasicMaterial({ color: isFinal ? 0xffc861 : 0x7fe9ff }));
    win.position.set(0, ty + h * 0.62, zz);
    root.add(win);
    tierLip(wb, db, ty + h - 0.03 * s, zz);
    ty += h;
  }
  // Bridge wings
  const wings = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.22 * s, L * 0.035), houseMat);
  wings.position.set(0, deckY + 3.0 * s, L * 0.04);
  root.add(wings);
  for (const sx of [-1, 1]) {
    const wingEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * s, 0.45 * s, 0.5 * s, 10), steelMat);
    wingEnd.position.set(sx * W * 0.39, deckY + 3.2 * s, L * 0.04);
    root.add(wingEnd);
  }
  // Armoured conning tower on top with rangefinder
  const conn = new THREE.Mesh(new THREE.BoxGeometry(1.7 * s, 0.7 * s, 1.5 * s), armorMat);
  conn.position.set(0, ty + 0.45 * s, L * 0.045);
  root.add(conn);
  const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.28 * s, W * 0.42, 10), trimMat);
  rf.rotation.z = Math.PI / 2;
  rf.position.set(0, ty + 1.05 * s, L * 0.045);
  root.add(rf);

  // Twin raked funnels behind the bridge with caps and accent bands
  for (const zz of [-L * 0.075, -L * 0.14]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.8 * s, 1.05 * s, 3.6 * s, 18), darkMat);
    f.scale.z = 1.35;
    f.position.set(0, deckY + 2.9 * s, zz);
    f.rotation.x = -0.14;
    root.add(f);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.86 * s, 0.82 * s, 0.45 * s, 18), steelMat);
    cap.scale.z = 1.35;
    cap.position.set(0, deckY + 4.65 * s, zz - 0.26 * s);
    cap.rotation.x = -0.14;
    root.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95 * s, 0.98 * s, 0.18 * s, 18), trimMat);
    band.scale.z = 1.35;
    band.position.set(0, deckY + 3.9 * s, zz - 0.15 * s);
    band.rotation.x = -0.14;
    root.add(band);
    // steam pipes
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 3.2 * s, 6), steelMat);
    pipe.position.set(0.95 * s, deckY + 2.8 * s, zz + 0.6 * s);
    pipe.rotation.x = -0.14;
    root.add(pipe);
  }

  // Tripod mast: three legs meeting at a spotting top, with yard and war banner
  const mastBaseY = ty + 0.9 * s;
  const mastH = 1.5 * s;
  const apex = new THREE.Vector3(0, mastBaseY + mastH, L * 0.045);
  const legs = [
    [0, mastBaseY - 0.6 * s, L * 0.045 + 1.3 * s],
    [-1.3 * s, deckY + 1.3 * s, L * 0.045 - 1.2 * s],
    [1.3 * s, deckY + 1.3 * s, L * 0.045 - 1.2 * s],
  ];
  for (const [lx, ly, lz] of legs) {
    const from = new THREE.Vector3(lx, ly, lz);
    const dir = apex.clone().sub(from);
    const len = dir.length();
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * s, 0.16 * s, len, 8), steelMat);
    leg.position.copy(from).add(apex).multiplyScalar(0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    leg.visible = false; root.add(leg);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.75 * s, 0.9 * s, 0.7 * s, 12), houseMat);
  top.position.copy(apex);
  top.visible = false; root.add(top);
  const topRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95 * s, 0.5 * s, 12), darkMat);
  topRoof.position.copy(apex).add(new THREE.Vector3(0, 0.6 * s, 0));
  topRoof.visible = false; root.add(topRoof);
  const poleH = 1.4 * s;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.1 * s, poleH, 6), trimMat);
  pole.position.copy(apex).add(new THREE.Vector3(0, poleH * 0.5 + 0.6 * s, 0));
  root.add(pole);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 3.6 * s, 6), trimMat);
  yard.rotation.z = Math.PI / 2;
  yard.position.copy(apex).add(new THREE.Vector3(0, poleH * 0.55, 0));
  root.add(yard);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2 * s, 1.2 * s, 8, 1),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.5, side: THREE.DoubleSide }),
  );
  banner.position.copy(apex).add(new THREE.Vector3(1.65 * s, poleH * 0.95, 0));
  banner.visible = false;
  pole.visible = false;
  yard.visible = false;
  root.add(banner);
  // Radar / director array on the foremast top
  const radar = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 0.7 * s, 0.12 * s), steelMat);
  radar.position.copy(apex).add(new THREE.Vector3(0, 0.2 * s, 0.8 * s));
  radar.visible = false; root.add(radar);

  // Glowing vault core on the forecastle between bridge and fore battery
  const corePivot = new THREE.Group();
  corePivot.position.set(0, deckY + 2.3 * s, L * 0.145);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.2 * s, 1.8 * s, 1.4 * s, 12), darkMat);
  pedestal.position.y = -1.6 * s;
  corePivot.add(pedestal);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.3 * s, 0),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, roughness: 0.15, metalness: 0.4 }),
  );
  corePivot.add(core);
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(2.1 * s, 0.13 * s, 8, 36), trimMat);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = -0.9 * s;
  coreRing.visible = false;
  corePivot.add(coreRing);
  const coreRing2 = new THREE.Mesh(new THREE.TorusGeometry(2.7 * s, 0.08 * s, 8, 36), accentMat);
  coreRing2.rotation.x = Math.PI / 2;
  coreRing2.position.y = -0.55 * s;
  coreRing2.visible = false;
  corePivot.add(coreRing2);
  corePivot.visible = false;
  root.add(corePivot);

  // Fortress bastions for high tiers: rounded armoured casemates with gun slits
  if (isFinal || tier >= 4) {
    for (const side of [-1, 1]) {
      for (const zz of [L * 0.1, -L * 0.2]) {
        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(1.25 * s, 1.5 * s, 1.9 * s, 8), armorMat);
        bastion.visible = false;
        bastion.position.set(side * W * 0.34, deckY + 0.95 * s, zz);
        root.add(bastion);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.45 * s, 1.35 * s, 0.3 * s, 8), steelMat);
        cap.visible = false;
        cap.position.set(side * W * 0.34, deckY + 2.05 * s, zz);
        root.add(cap);
        const gun = bossTurret(0.32 * s, houseColor, accent, 2);
        gun.position.set(side * W * 0.34, deckY + 0.15 * s, zz);
        gun.rotation.y = (side * Math.PI) / 2;
        root.add(gun);
      }
    }
  }

  // Deck fittings: boats on davits, vents, stern crane
  for (const side of [-1, 1]) {
    for (const zz of [-L * 0.1, -L * 0.16]) {
      const boat = new THREE.Mesh(new THREE.CapsuleGeometry(0.32 * s, 1.6 * s, 3, 8), new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.7 }));
      boat.rotation.x = Math.PI / 2;
      boat.position.set(side * W * 0.3, deckY + 1.9 * s, zz);
      root.add(boat);
    }
  }
  for (let i = 0; i < 6; i++) {
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.28 * s, 0.7 * s, 8), steelMat);
    vent.position.set(((i % 2) * 2 - 1) * W * 0.18, deckY + 0.35 * s, -L * 0.4 + (i % 3) * L * 0.02);
    root.add(vent);
  }
  const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.26 * s, 2.2 * s, 8), steelMat);
  cranePost.position.set(0, deckY + 1.1 * s, -L * 0.43);
  cranePost.visible = false; root.add(cranePost);
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.26 * s, 4.2 * s), trimMat);
  crane.position.set(0, deckY + 2.6 * s, -L * 0.455);
  crane.rotation.x = 0.35;
  crane.visible = false; root.add(crane);

  // Stern wake trail on the water
  const wake = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 0.9, L * 0.7),
    new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.06, -L * 0.82);
  wake.visible = false;
  root.add(wake);

  // Vault shield bubble (visible in phase 3 while generators live)
  const shield = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(L * 0.58, 32, 20),
    new THREE.MeshBasicMaterial({ color: 0x9d6bff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }),
  );
  dome.scale.set(0.62, 0.42, 1);
  shield.add(dome);
  const hex = new THREE.Mesh(
    new THREE.IcosahedronGeometry(L * 0.585, 2),
    new THREE.MeshBasicMaterial({ color: 0xc4a1ff, wireframe: true, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  hex.scale.set(0.62, 0.42, 1);
  shield.add(hex);
  shield.position.y = 1.2 * s;
  shield.visible = false;
  root.add(shield);

  const glow = new THREE.PointLight(accent, 2.4, 130, 1.6);
  glow.position.set(0, deckY + 6 * s, 0);
  root.add(glow);

  root.userData = { turrets, broadside, banner, corePivot, coreRing, coreRing2, shield, accent, length: L, width: W, deckY, scale: s, foam };
  return root;
}

// Shield generator: armoured floating buoy platform anchored in the water, with a short
// armoured housing, a glowing crystal and horizontal focusing rings. Nothing rises into the sky.
export function createShieldGeneratorMesh(accent = 0x9d6bff) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x2c3346, roughness: 0.42, metalness: 0.7, flatShading: false });
  const armor = new THREE.MeshStandardMaterial({ color: 0x454c63, roughness: 0.45, metalness: 0.6, flatShading: false });
  const glowMat = new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.6, roughness: 0.2, metalness: 0.3 });

  // Wide flotation collar half in the water
  const collar = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.9, 10, 28), new THREE.MeshStandardMaterial({ color: 0x6e2426, roughness: 0.6, metalness: 0.3 }));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.25;
  g.add(collar);
  const foam = new THREE.Mesh(
    new THREE.RingGeometry(5.2, 7.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.y = 0.1;
  g.add(foam);
  // Octagonal armoured platform
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, 1.6, 8), armor);
  base.position.y = 0.8;
  g.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.18, 6, 8), glowMat);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI / 8;
  rim.position.y = 1.62;
  g.add(rim);
  // Buttresses
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.2, 1.8), steel);
    fin.position.set(Math.cos(a) * 2.2, 3.0, Math.sin(a) * 2.2);
    fin.rotation.y = -a;
    fin.rotation.z = Math.cos(a) * 0.0;
    g.add(fin);
  }
  // Short housing
  const pylon = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.3, 3.6, 8), steel);
  pylon.position.y = 3.4;
  g.add(pylon);
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.6, 0.8, 8), armor);
  housing.position.y = 5.5;
  g.add(housing);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), glowMat);
  crystal.position.y = 7.4;
  crystal.scale.y = 1.35;
  g.add(crystal);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.2, 8, 32), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.9 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 7.4;
  g.add(ring);
  const ring2 = ring.clone();
  ring2.scale.setScalar(0.8);
  ring2.rotation.x = Math.PI / 3;
  g.add(ring2);
  // Small upward glow just above the crystal, fading quickly (kept low)
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 1.3, 4.5, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  column.position.y = 10.2;
  g.add(column);
  const light = new THREE.PointLight(accent, 3, 45, 1.8);
  light.position.y = 7.4;
  g.add(light);
  g.userData = { crystal, ring, ring2 };
  return g;
}

// Warning lane on the water: glowing water tint with scrolling hazard chevrons,
// pulsing edge rails with thickness, and a fill that advances as the salvo charges.
const laneVert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const laneFrag = `
uniform vec3 uColor;
uniform float uTime;
uniform float uCharge;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 uv = vUv;
  float ex = min(uv.x, 1.0 - uv.x);
  float ey = min(uv.y, 1.0 - uv.y) * uAspect;
  float edge = 1.0 - smoothstep(0.0, 0.06, min(ex, ey));
  // scrolling chevrons pointing along the lane
  float cx = abs(uv.x - 0.5) * 2.0;
  float v = fract(uv.y * uAspect * 0.55 - uTime * 0.9 + cx * 0.35);
  float chev = smoothstep(0.0, 0.05, v) * (1.0 - smoothstep(0.22, 0.34, v));
  chev *= smoothstep(1.0, 0.75, cx);
  float charged = smoothstep(uv.y, uv.y - 0.08, 1.0 - uCharge) ;
  float body = 0.03 + 0.08 * uCharge;
  float a = body + chev * (0.35 + 0.2 * uCharge) + edge * 0.85;
  a *= mix(0.55, 1.0, charged);
  vec3 col = mix(uColor, vec3(1.0, 0.55, 0.45), chev * 0.45 + edge * 0.25);
  gl_FragColor = vec4(col, clamp(a, 0.0, 0.92));
}`;

export function createLaneTelegraph(lane, color = 0xff2e54) {
  const g = new THREE.Group();
  const w = lane.halfWidth * 2;
  const l = lane.halfLength * 2;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uCharge: { value: 0 },
      uAspect: { value: l / w },
    },
    vertexShader: laneVert,
    fragmentShader: laneFrag,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
  fill.rotation.x = -Math.PI / 2;
  g.add(fill);

  // Raised glowing rails along both edges give the lane real thickness on the water
  const railMat = new THREE.MeshBasicMaterial({ color: 0xff2448, transparent: true, opacity: 0.95, depthWrite: false });
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, l, 6), railMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(side * lane.halfWidth, 0.25, 0);
    g.add(rail);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, l),
      new THREE.MeshBasicMaterial({ color: 0xff2448, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(side * lane.halfWidth, 0.03, 0);
    g.add(glow);
  }
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf4fdff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const foamEdge = new THREE.Mesh(new THREE.PlaneGeometry(1.15, l), foamMat);
    foamEdge.rotation.x = -Math.PI / 2;
    foamEdge.position.set(side * (lane.halfWidth - 0.15), 0.08, 0);
    g.add(foamEdge);
  }
  // Low marker buoys spaced along the lane so the warning sits in the water instead of lying on it as a flat sticker
  const buoyMat = new THREE.MeshStandardMaterial({ color: 0xff3355, emissive: 0xaa1130, emissiveIntensity: 0.8, roughness: 0.4 });
  const buoyCount = Math.max(3, Math.round(l / 18));
  for (let i = 0; i < buoyCount; i++) {
    const zz = -l * 0.42 + (i / Math.max(1, buoyCount - 1)) * l * 0.84;
    for (const side of [-1, 1]) {
      const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 1.3, 8), buoyMat);
      buoy.position.set(side * lane.halfWidth, 0.55, zz);
      g.add(buoy);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd0d6 }));
      cap.position.set(side * lane.halfWidth, 1.3, zz);
      g.add(cap);
    }
  }

  // Low translucent curtains along the lane edges: the warning reads as a volume of water, not a flat sticker.
  const curtainMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xff3b58) }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec2 vUv;
      void main(){
        float fade = pow(1.0 - vUv.y, 1.6);
        float scan = 0.65 + 0.35 * sin(vUv.x * 40.0 - uTime * 6.0);
        float a = fade * 0.55 * scan;
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const side of [-1, 1]) {
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(l, 2.4), curtainMat);
    curtain.rotation.y = Math.PI / 2;
    curtain.position.set(side * lane.halfWidth, 1.2, 0);
    g.add(curtain);
  }
  
  // Low foam crests crossing the lane, sitting in the water so the warning has depth
  const crestMat = new THREE.MeshBasicMaterial({ color: 0xffe6ea, transparent: true, opacity: 0.42, depthWrite: false });
  const crests = Math.max(4, Math.round(l / 14));
  for (let i = 0; i < crests; i++) {
    const zz = -l * 0.46 + (i / Math.max(1, crests - 1)) * l * 0.92;
    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, w * 0.82, 6), crestMat);
    crest.rotation.z = Math.PI / 2;
    crest.position.set(0, 0.22, zz);
    g.add(crest);
  }

  // Charge sweep kept for gameplay timing feedback: a bright band travelling down the lane
  const sweep = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.92, l),
    new THREE.MeshBasicMaterial({ color: 0xff6a78, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  sweep.rotation.x = -Math.PI / 2;
  sweep.position.y = 0.04;
  sweep.scale.y = 0.02;
  g.add(sweep);
  g.position.set(lane.cx, 0.5, lane.cz);
  g.rotation.y = lane.angle;
  // fill.opacity is written by gameplay code; proxy it onto the shader charge instead
  const fillProxy = { set opacity(v) { mat.uniforms.uCharge.value = Math.max(0, Math.min(1, (v - 0.16) / 0.4)); }, get opacity() { return mat.uniforms.uCharge.value; } };
  g.userData = { fill: fillProxy, sweep, mat, curtainMat };
  return g;
}

// Energy beam linking a shield generator to the boss shield.
export function createShieldBeam(color = 0xb388ff) {
  const geo = new THREE.CylinderGeometry(0.32, 0.32, 1, 8, 1, true);
  geo.translate(0, 0.5, 0);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  return mesh;
}
