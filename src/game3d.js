// Real-time 3D Open-Ocean Naval Battle Engine (Three.js WebGL).
import * as THREE from "../vendor/three.module.min.js";
import {
  calculateBallisticArc,
  checkCircleHit,
  computeStarRating,
} from "./core.js?v=13";
import {
  applyWeatherPalette,
  createAbyssalHazardMesh,
  createGoldCrateMesh,
  createIslandMesh,
  createOceanMesh,
  createSkySystem,
  createWarshipMesh,
  updateOceanWaves,
} from "./meshes.js?v=13";
import { installBossFight } from "./bossfight.js?v=13";
import { computeBossStarRating } from "./boss.js?v=13";

const WORLD_BOUND = 230;
const WATER_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class NavalGame3D {
  constructor(canvas, radarCanvas, sound, callbacks) {
    this.canvas = canvas;
    this.radarCanvas = radarCanvas;
    this.radarCtx = radarCanvas ? radarCanvas.getContext("2d") : null;
    this.sound = sound;
    this.cb = callbacks || {};

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 950);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight(0xaee6ff, 0x16425b, 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5d6, 2.35);
    this.sunLight.position.set(140, 165, -160);
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x38e8d6, 0.55);
    this.rimLight.position.set(-120, 60, 140);
    this.scene.add(this.rimLight);

    this.lightningLight = new THREE.DirectionalLight(0xdbeafe, 0);
    this.lightningLight.position.set(0, 220, 0);
    this.scene.add(this.lightningLight);

    // Sky & Ocean
    this.sky = createSkySystem();
    this.scene.add(this.sky);

    this.ocean = createOceanMesh(920, 76);
    this.scene.add(this.ocean);

    // 3D Aim Reticle on water
    this.reticle = this._createReticle();
    this.scene.add(this.reticle);

    // Dynamic world groups
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    // Input state
    this.keys = new Set();
    this.mouseDown = false;
    this.mouseNdc = new THREE.Vector2(0, 0);
    this.hasMouseAim = false;
    this.raycaster = new THREE.Raycaster();
    this.aimPoint = new THREE.Vector3(0, 0, 0);
    this.virtualStick = { x: 0, y: 0 };

    // Runtime state
    this.mode = "attract"; // "attract" | "playing" | "paused" | "victory" | "defeat"
    this.time = 0;
    this.elapsedBattle = 0;
    this.cameraShake = 0;
    this.lightningTimer = 0;
    this.stormIntensity = 0;
    this.targetStorm = 0;

    this.encounter = null;
    this.playerStats = null;
    this.player = null;
    this.island = null;
    this.citadelHp = 0;
    this.citadelMaxHp = 1;
    this.phase2Triggered = false;

    this.turrets = [];
    this.patrols = [];
    this.wingmen = [];
    this.projectiles = [];
    this.torpedoes = [];
    this.telegraphs = [];
    this.crates = [];
    this.hazards = [];
    this.particles = [];
    this.wakes = [];

    this.barrageTimer = 5.0;
    this.hudSyncTimer = 0;
    this.battleGoldEarned = 0;
    this.battleShipsSunk = 0;
    this.battleTurretsDestroyed = 0;

    // Reusable geometries/materials for particles & projectiles
    this._ballGeo = new THREE.SphereGeometry(0.62, 8, 8);
    this._torpGeo = new THREE.CylinderGeometry(0.28, 0.35, 3.2, 8);
    this._torpGeo.rotateX(Math.PI / 2);
    this._partGeo = new THREE.SphereGeometry(0.65, 6, 6);
    // Sleek tapered V-chevron wake geometry
    const wShape = new THREE.Shape();
    wShape.moveTo(0, 1.6);
    wShape.lineTo(1.75, -1.4);
    wShape.lineTo(1.05, -1.55);
    wShape.lineTo(0, 0.45);
    wShape.lineTo(-1.05, -1.55);
    wShape.lineTo(-1.75, -1.4);
    wShape.closePath();
    this._wakeGeo = new THREE.ShapeGeometry(wShape);
    this._wakeGeo.rotateX(-Math.PI / 2);

    this._initBossState();
    this._bindEvents();
    this._lastFrame = performance.now();
    this._raf = requestAnimationFrame((now) => this._loop(now));
  }

  _createReticle() {
    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.25, 28),
      new THREE.MeshBasicMaterial({ color: 0x38f8e8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    outer.rotation.x = -Math.PI / 2;
    g.add(outer);

    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.95, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    inner.rotation.x = -Math.PI / 2;
    g.add(inner);

    g.position.y = 0.55;
    g.userData = { outer, inner };
    return g;
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    window.addEventListener("keydown", (e) => {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const code = e.code;
      this.keys.add(code);
      if (this.mode !== "playing") return;
      if (code === "Space") {
        e.preventDefault();
        this.fireCannons();
      } else if (code === "KeyQ") {
        this.fireTorpedoes();
      } else if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyE") {
        this.triggerBoost();
      } else if (code === "KeyF") {
        this.triggerShield();
      } else if (code === "KeyR") {
        this.triggerRepair();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      this.mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.hasMouseAim = true;
    });

    this.canvas.addEventListener("pointerdown", (e) => {
      this.sound.unlock();
      if (this.mode !== "playing") return;
      this.mouseNdc.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.hasMouseAim = true;
      if (e.button === 2) {
        this.fireTorpedoes();
      } else if (e.button === 0) {
        this.mouseDown = true;
        this.fireCannons();
      }
    });

    window.addEventListener("pointerup", () => {
      this.mouseDown = false;
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  setVirtualStick(x, y) {
    this.virtualStick.x = Math.max(-1, Math.min(1, x));
    this.virtualStick.y = Math.max(-1, Math.min(1, y));
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== "playing") this.mouseDown = false;
  }

  _clearWorld() {
    while (this.worldGroup.children.length) this.worldGroup.remove(this.worldGroup.children[0]);
    while (this.fxGroup.children.length) this.fxGroup.remove(this.fxGroup.children[0]);
    this.turrets = [];
    this.patrols = [];
    this.wingmen = [];
    this.projectiles = [];
    this.torpedoes = [];
    this.telegraphs = [];
    this.crates = [];
    this.hazards = [];
    this.particles = [];
    this.wakes = [];
    this.boss = null;
    this.generators = [];
    this.lanes = [];
    this.enemyTorps = [];
  }

  loadEncounter(encounter, playerStats, startMode = "playing") {
    this._clearWorld();
    this.encounter = encounter;
    this.playerStats = playerStats;
    this.mode = startMode;
    this.elapsedBattle = 0;
    this.battleGoldEarned = 0;
    this.battleShipsSunk = 0;
    this.battleTurretsDestroyed = 0;
    this.phase2Triggered = false;
    this.targetStorm = encounter.weather === "storm" || encounter.weather === "abyss" ? 0.55 : 0;
    this.stormIntensity = this.targetStorm;
    this.barrageTimer = 4.2;
    this._resetBossForEncounter();

    applyWeatherPalette(this.sky, this.scene, this.sunLight, this.hemiLight, encounter.weather, false);

    // 1. Build 3D Solana Wallet Island at (0, 0, 0)
    this.island = createIslandMesh(encounter);
    this.worldGroup.add(this.island);
    this.citadelMaxHp = encounter.citadelHp;
    this.citadelHp = encounter.citadelHp;

    this.turrets = this.island.userData.turretMeshes.map((tm) => ({
      ...tm,
      hp: tm.data.maxHp,
      maxHp: tm.data.maxHp,
      alive: true,
      cd: 1.5 + Math.random() * 2.0,
    }));

    // 2. Build 3D Player Warship positioned south of the island facing it
    const spawnDist = encounter.islandRadius + 52;
    const shipMesh = createWarshipMesh({
      tier: playerStats.shipClass.tier,
      hullColor: playerStats.shipClass.hullColor,
      trimColor: playerStats.shipClass.trimColor,
    });
    shipMesh.position.set(0, 0.35, spawnDist);
    shipMesh.rotation.y = Math.PI; // face north toward island (0,0,0)
    this.worldGroup.add(shipMesh);

    this.player = {
      mesh: shipMesh,
      x: 0,
      z: spawnDist,
      heading: Math.PI,
      speed: 0,
      hp: playerStats.maxHp,
      maxHp: playerStats.maxHp,
      cannonCd: 0,
      torpedoCd: 0,
      boostCd: 0,
      boostLeft: 0,
      shieldCd: 0,
      shieldLeft: 0,
      wakeTimer: 0,
      hitFlash: 0,
    };

    // 3. Build Friendly AI Wingman Gunboats (from Shipyard Escort Armada)
    this._spawnWingmen(playerStats.wingmanCount);

    // 4. Spawn 3D AI Enemy Patrol Warships orbiting the island
    this._spawnPatrolWave(encounter.patrolCount, encounter.islandRadius + 24);

    // 5. Place 3 welcoming floating gold crates nearby
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * 0.35 + i * 0.45;
      const d = encounter.islandRadius + 30 + (i % 2) * 14;
      this._spawnCrate(Math.cos(a) * d, Math.sin(a) * d, 25 + encounter.stage.stage * 10);
    }

    // Snap camera immediately behind player
    this.camera.position.set(0, 26, spawnDist + 38);
    this.camera.lookAt(0, 4, 0);
    this._syncHud(true);
  }

  refreshPlayerShip(playerStats) {
    this.playerStats = playerStats;
    if (!this.player) return;
    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
    this.worldGroup.remove(this.player.mesh);

    const shipMesh = createWarshipMesh({
      tier: playerStats.shipClass.tier,
      hullColor: playerStats.shipClass.hullColor,
      trimColor: playerStats.shipClass.trimColor,
    });
    shipMesh.position.set(this.player.x, 0.35, this.player.z);
    shipMesh.rotation.y = this.player.heading;
    this.worldGroup.add(shipMesh);

    this.player.mesh = shipMesh;
    this.player.maxHp = playerStats.maxHp;
    this.player.hp = Math.min(playerStats.maxHp, Math.max(1, Math.round(playerStats.maxHp * hpRatio)));

    // Refresh wingmen count
    for (const w of this.wingmen) this.worldGroup.remove(w.mesh);
    this.wingmen = [];
    this._spawnWingmen(playerStats.wingmanCount);
    this._syncHud(true);
  }

  _spawnWingmen(count) {
    for (let i = 0; i < count; i++) {
      const mesh = createWarshipMesh({
        tier: 1,
        isWingman: true,
        hullColor: 0x164e63,
        trimColor: 0x38f8e8,
      });
      const side = i === 0 ? -1 : i === 1 ? 1 : 0;
      const offsetX = side * 14;
      const offsetZ = i === 2 ? -16 : -9;
      const wx = this.player.x + offsetX;
      const wz = this.player.z + 12;
      mesh.position.set(wx, 0.25, wz);
      this.worldGroup.add(mesh);
      this.wingmen.push({
        mesh,
        x: wx,
        z: wz,
        heading: this.player.heading,
        offsetX,
        offsetZ,
        cd: 1.0 + i * 0.4,
        wakeTimer: 0,
      });
    }
  }

  _spawnPatrolWave(count, orbitDist) {
    for (let i = 0; i < count; i++) {
      const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const mesh = createWarshipMesh({
        tier: this.encounter.stage.stage >= 7 ? 2 : 1,
        isEnemy: true,
        hullColor: 0x3b1824,
        trimColor: 0xff4d6d,
      });
      const x = Math.cos(angle) * orbitDist;
      const z = Math.sin(angle) * orbitDist;
      mesh.position.set(x, 0.3, z);
      this.worldGroup.add(mesh);
      this.patrols.push({
        mesh,
        x,
        z,
        heading: angle + Math.PI / 2,
        orbitAngle: angle,
        orbitDir: i % 2 === 0 ? 1 : -1,
        orbitRadius: orbitDist + (i % 3) * 8,
        hp: this.encounter.patrolHp,
        maxHp: this.encounter.patrolHp,
        alive: true,
        sinking: 0,
        cd: 1.6 + Math.random() * 2.0,
        wakeTimer: 0,
      });
    }
  }

  _spawnCrate(x, z, goldValue) {
    const mesh = createGoldCrateMesh();
    mesh.position.set(x, 0.6, z);
    this.fxGroup.add(mesh);
    this.crates.push({ mesh, x, z, gold: goldValue, life: 45, bobPhase: Math.random() * Math.PI * 2 });
  }

  // ---------- Player Combat Actions ----------
  fireCannons() {
    if (this.mode !== "playing" || !this.player || this.player.cannonCd > 0) return;
    const stats = this.playerStats;
    this.player.cannonCd = stats.cannonCooldown;
    this.sound.cannon(0.22, 0.95 + Math.random() * 0.14);
    this.cameraShake = Math.min(1.1, this.cameraShake + 0.22);

    const target = this._getEffectiveAimPoint();
    const turrets = this.player.mesh.userData.turrets || [];
    const volley = stats.volleyCount;

    for (let i = 0; i < volley; i++) {
      const tMesh = turrets[i % Math.max(1, turrets.length)];
      const start = new THREE.Vector3(this.player.x, 2.4, this.player.z);
      if (tMesh) {
        tMesh.getWorldPosition(start);
        start.y += 0.7;
        // Recoil kick
        if (tMesh.userData.barrelGroup) tMesh.userData.barrelGroup.position.z = -0.32;
      }
      const spread = (i - (volley - 1) / 2) * 2.1;
      const aimX = target.x + spread + (Math.random() - 0.5) * 1.4;
      const aimZ = target.z + (Math.random() - 0.5) * 1.4;

      this._spawnProjectile({
        fromPlayer: true,
        start: { x: start.x, y: start.y, z: start.z },
        target: { x: aimX, y: 0.4, z: aimZ },
        damage: stats.cannonDamage,
        color: 0xffe066,
        duration: Math.max(0.32, Math.min(0.95, Math.hypot(aimX - start.x, aimZ - start.z) / 115)),
        arcHeight: 5.5 + Math.min(9, Math.hypot(aimX - start.x, aimZ - start.z) * 0.08),
        radius: 3.4,
      });
      this._spawnBurst(start.x, start.y, start.z, 0xffd166, 4, 4.5);
    }
  }

  fireTorpedoes() {
    if (this.mode !== "playing" || !this.player || this.player.torpedoCd > 0) return;
    const stats = this.playerStats;
    this.player.torpedoCd = stats.torpedoCooldown;
    this.sound.torpedo();
    this.cameraShake = Math.min(1.1, this.cameraShake + 0.18);

    const target = this._getEffectiveAimPoint();
    const baseAngle = Math.atan2(target.x - this.player.x, target.z - this.player.z);

    for (const offset of [-0.15, 0, 0.15]) {
      const ang = baseAngle + offset;
      const mat = new THREE.MeshBasicMaterial({ color: 0x38f8e8 });
      const mesh = new THREE.Mesh(this._torpGeo, mat);
      const sx = this.player.x + Math.sin(ang) * 4.5;
      const sz = this.player.z + Math.cos(ang) * 4.5;
      mesh.position.set(sx, 0.35, sz);
      mesh.rotation.y = ang;
      this.fxGroup.add(mesh);
      this.torpedoes.push({
        mesh,
        x: sx,
        z: sz,
        vx: Math.sin(ang) * 68,
        vz: Math.cos(ang) * 68,
        damage: stats.torpedoDamage,
        life: 2.8,
        wakeTimer: 0,
      });
    }
    this._syncHud(true);
  }

  triggerBoost() {
    if (this.mode !== "playing" || !this.player || this.player.boostCd > 0) return;
    const stats = this.playerStats;
    this.player.boostLeft = stats.boostDuration;
    this.player.boostCd = stats.boostCooldown;
    this.sound.torpedo();
    this._spawnBurst(this.player.x, 1.0, this.player.z, 0x38f8e8, 10, 8);
    this._syncHud(true);
  }

  triggerShield() {
    if (this.mode !== "playing" || !this.player || this.player.shieldCd > 0) return;
    const stats = this.playerStats;
    this.player.shieldLeft = stats.shieldDuration;
    this.player.shieldCd = stats.shieldCooldown;
    this.sound.shield();
    this._syncHud(true);
  }

  triggerRepair() {
    if (this.mode !== "playing" || !this.player) return;
    if (this.player.hp >= this.player.maxHp) return;
    const cost = this.playerStats.repairCost;
    if (this.cb.spendGold && this.cb.spendGold(cost)) {
      const heal = Math.round(this.player.maxHp * 0.45);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
      this.sound.loot();
      this._spawnBurst(this.player.x, 2.2, this.player.z, 0x34d399, 14, 9);
      this._emitToast("Hull Repaired +" + heal + " HP", "good");
      this._syncHud(true);
    } else {
      this._emitToast("Need " + cost + " Gold for Field Repair", "warn");
    }
  }

  _getEffectiveAimPoint() {
    if (this.hasMouseAim) {
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(WATER_PLANE, hit)) {
        // Clamp aim range to 140 units from player
        const dx = hit.x - this.player.x;
        const dz = hit.z - this.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 140) {
          hit.x = this.player.x + (dx / dist) * 140;
          hit.z = this.player.z + (dz / dist) * 140;
        }
        this.aimPoint.copy(hit);
        return this.aimPoint;
      }
    }
    // Auto-aim fallback for touch/keyboard-only play: nearest patrol ship -> nearest turret -> citadel
    let best = { x: 0, z: 0, d: Infinity };
    if (this.bossActive && this.boss && this.boss.alive) {
      if (this.boss.shielded) {
        for (const g of this.generators) {
          if (!g.alive) continue;
          const d = Math.hypot(g.x - this.player.x, g.z - this.player.z);
          if (d < best.d) best = { x: g.x, z: g.z, d };
        }
      }
      if (best.d === Infinity) {
        for (const e of this.patrols) {
          if (!e.alive || !e.escort) continue;
          const d = Math.hypot(e.x - this.player.x, e.z - this.player.z);
          if (d < best.d && d < 70) best = { x: e.x, z: e.z, d };
        }
      }
      if (best.d === Infinity) best = { x: this.boss.x, z: this.boss.z, d: 0 };
      this.aimPoint.set(best.x, 0, best.z);
      return this.aimPoint;
    }
    for (const p of this.patrols) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - this.player.x, p.z - this.player.z);
      if (d < best.d && d < 120) best = { x: p.x, z: p.z, d };
    }
    if (best.d === Infinity) {
      for (const t of this.turrets) {
        if (!t.alive) continue;
        const d = Math.hypot(t.data.x - this.player.x, t.data.z - this.player.z);
        if (d < best.d) best = { x: t.data.x, z: t.data.z, d };
      }
    }
    this.aimPoint.set(best.x, 0, best.z);
    return this.aimPoint;
  }

  _spawnProjectile(cfg) {
    const mat = new THREE.MeshBasicMaterial({ color: cfg.color });
    const mesh = new THREE.Mesh(this._ballGeo, mat);
    mesh.position.set(cfg.start.x, cfg.start.y, cfg.start.z);
    this.fxGroup.add(mesh);
    this.projectiles.push({ ...cfg, mesh, elapsed: 0 });
  }

  _spawnTelegraph(x, z, radius, delay, damage) {
    const g = new THREE.Group();
    g.position.set(x, 0.55, z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.88, radius, 28),
      new THREE.MeshBasicMaterial({ color: 0xff2e54, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
    );
    outer.rotation.x = -Math.PI / 2;
    g.add(outer);

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 24),
      new THREE.MeshBasicMaterial({ color: 0xff2e54, side: THREE.DoubleSide, transparent: true, opacity: 0.25 }),
    );
    fill.rotation.x = -Math.PI / 2;
    fill.scale.set(0.05, 0.05, 1);
    g.add(fill);

    this.fxGroup.add(g);
    this.telegraphs.push({ mesh: g, fill, x, z, radius, delay, elapsed: 0, damage });
  }

  _spawnBurst(x, y, z, colorHex, count = 10, speed = 10) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this._partGeo, mat);
      m.position.set(x, y, z);
      const s = 0.4 + Math.random() * 0.9;
      m.scale.setScalar(s);
      this.fxGroup.add(m);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.8) * speed;
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 3 + Math.random() * speed * 0.9,
        vz: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
      });
    }
  }

  _spawnWake(x, z, scale = 1.0, colorHex = 0xe0f7ff, heading = 0) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this._wakeGeo, mat);
    m.position.set(x, 0.34, z);
    m.rotation.y = heading;
    m.scale.set(scale, 1, scale);
    this.fxGroup.add(m);
    this.wakes.push({ mesh: m, life: 0.9, maxLife: 0.9, scale });
  }

  _emitToast(text, kind = "info") {
    if (this.cb.onToast) this.cb.onToast(text, kind);
  }

  _emitFloatText(x, y, z, text, kind = "dmg") {
    if (!this.cb.onFloatText) return;
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return;
    const sx = (v.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
    this.cb.onFloatText(sx, sy, text, kind);
  }

  // ---------- Main Frame Loop ----------
  _loop(now) {
    this._raf = requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(0.05, Math.max(0.001, (now - this._lastFrame) / 1000));
    this._lastFrame = now;
    this.time += dt;

    // Smooth storm transition & lightning
    this.stormIntensity += (this.targetStorm - this.stormIntensity) * dt * 1.2;
    updateOceanWaves(this.ocean, this.time, this.stormIntensity);
    this._animateEnvironment(dt);

    if (this.pendingEnd) {
      this.endDelay -= dt;
      if (this.endDelay <= 0) {
        const end = this.pendingEnd;
        this.pendingEnd = null;
        if (this.cb.onBattleEnd) this.cb.onBattleEnd(end);
      }
    }

    if (this.mode === "playing" && this.cine) {
      this._updateCinematic(dt);
    } else if (this.mode === "victory" && this.cine) {
      this._updateCinematic(dt);
    } else if (this.mode === "playing") {
      this.elapsedBattle += dt;
      this._updatePlayer(dt);
      this._updateWingmen(dt);
      this._updateTurrets(dt);
      this._updatePatrols(dt);
      if (!this.bossActive) this._updateBossBarrages(dt);
      this._updateProjectiles(dt);
      this._updateTorpedoes(dt);
      this._updateTelegraphs(dt);
      this._updateCrates(dt);
      this._updateHazards(dt);
      this._updateBossFight(dt);
      if (this.mouseDown) this.fireCannons();
    } else if (this.mode === "attract" && this.player) {
      // Gentle living idle bobbing in attract screen
      this.player.mesh.position.y = 0.35 + Math.sin(this.time * 2.1) * 0.32;
      this.player.mesh.rotation.z = Math.sin(this.time * 1.6) * 0.04;
    }

    this._updateParticlesAndWakes(dt);
    this._updateCamera(dt);
    this._drawRadar();

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this._syncHud(false);
    }

    this.renderer.render(this.scene, this.camera);
  }

  _animateEnvironment(dt) {
    // Drifting clouds
    for (const c of this.sky.userData.clouds) {
      c.angle += c.speed * dt;
      c.mesh.position.x = Math.cos(c.angle) * c.dist;
      c.mesh.position.z = Math.sin(c.angle) * c.dist;
    }

    // Island animations: lighthouse beam, whale vault spire & orbital rings
    if (this.island) {
      const ud = this.island.userData;
      if (ud.beamPivot) ud.beamPivot.rotation.y += dt * 0.85;
      if (ud.spire) {
        ud.spire.rotation.y += dt * 0.7;
        ud.spire.position.y += Math.sin(this.time * 2.2) * dt * 0.35;
      }
      if (ud.rings) {
        ud.rings.forEach((r, idx) => {
          r.rotation.z += dt * (idx === 0 ? 0.65 : -0.5);
        });
      }
    }

    // Reticle pulse
    if (this.reticle) {
      this.reticle.visible = this.mode === "playing";
      if (this.mode === "playing") {
        const aim = this._getEffectiveAimPoint();
        this.reticle.position.x = aim.x;
        this.reticle.position.z = aim.z;
        const s = 1 + Math.sin(this.time * 6) * 0.08;
        this.reticle.scale.set(s, 1, s);
      }
    }

    // Storm lightning flash during Phase 2 Overdrive
    if (this.phase2Triggered) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 3.2 + Math.random() * 4.5;
        this.lightningLight.intensity = 4.5;
      } else {
        this.lightningLight.intensity = Math.max(0, this.lightningLight.intensity - dt * 14);
      }
    } else {
      this.lightningLight.intensity = 0;
    }
  }

  _updatePlayer(dt) {
    const p = this.player;
    const stats = this.playerStats;
    if (!p || !stats) return;

    p.cannonCd = Math.max(0, p.cannonCd - dt);
    p.torpedoCd = Math.max(0, p.torpedoCd - dt);
    p.boostCd = Math.max(0, p.boostCd - dt);
    p.boostLeft = Math.max(0, p.boostLeft - dt);
    p.shieldCd = Math.max(0, p.shieldCd - dt);
    p.shieldLeft = Math.max(0, p.shieldLeft - dt);

    // Controls: WASD / Arrows + Virtual Joystick
    let throttle = 0;
    let steer = 0;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) throttle += 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) throttle -= 0.7;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer += 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer -= 1;

    if (Math.abs(this.virtualStick.y) > 0.08 || Math.abs(this.virtualStick.x) > 0.08) {
      throttle = -this.virtualStick.y;
      steer = -this.virtualStick.x;
    }

    const isBoosting = p.boostLeft > 0;
    const topSpeed = isBoosting ? stats.boostSpeed : stats.maxSpeed;
    const targetSpeed = isBoosting ? topSpeed : throttle * topSpeed;
    const accel = isBoosting ? 5.5 : 3.2;
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * accel);

    // Responsive rudder turning
    const turnFactor = 0.65 + 0.35 * Math.min(1, Math.abs(p.speed) / Math.max(1, stats.maxSpeed));
    p.heading += steer * stats.turnSpeed * turnFactor * dt;

    p.x += Math.sin(p.heading) * p.speed * dt;
    p.z += Math.cos(p.heading) * p.speed * dt;

    // Prevent sailing inside the island cliffs
    const minDist = this.encounter.islandRadius + 9.5;
    const distFromCenter = Math.hypot(p.x, p.z);
    if (distFromCenter < minDist && distFromCenter > 0.001) {
      p.x = (p.x / distFromCenter) * minDist;
      p.z = (p.z / distFromCenter) * minDist;
      p.speed *= 0.6;
    }

    // Soft world boundary
    if (distFromCenter > WORLD_BOUND) {
      p.x = (p.x / distFromCenter) * WORLD_BOUND;
      p.z = (p.z / distFromCenter) * WORLD_BOUND;
    }

    // Buoyant pitch, roll, and visual mesh transform
    const waveY = Math.sin(p.x * 0.045 + this.time * 1.55) * 0.32 + Math.cos(p.z * 0.038 - this.time * 1.25) * 0.25;
    p.mesh.position.set(p.x, 0.38 + waveY, p.z);
    p.mesh.rotation.y = p.heading;
    p.mesh.rotation.z = -steer * 0.14 + Math.sin(this.time * 2.2) * 0.03;
    p.mesh.rotation.x = -(p.speed / Math.max(1, topSpeed)) * 0.06 + Math.cos(this.time * 1.9) * 0.025;

    // Flag flutter
    if (p.mesh.userData.flag) {
      p.mesh.userData.flag.rotation.y = Math.PI / 2 + Math.sin(this.time * 9) * 0.18;
    }

    // Turrets smoothly track the 3D water aim point
    const aim = this._getEffectiveAimPoint();
    const worldAimAngle = Math.atan2(aim.x - p.x, aim.z - p.z);
    const localTargetAngle = worldAimAngle - p.heading;
    for (const t of p.mesh.userData.turrets || []) {
      t.rotation.y = lerpAngle(t.rotation.y, localTargetAngle, Math.min(1, dt * 11));
      if (t.userData.barrelGroup) {
        t.userData.barrelGroup.position.z *= Math.max(0, 1 - dt * 10);
      }
    }

    // Aegis Shield Dome visual
    if (p.mesh.userData.shieldMesh) {
      const sh = p.mesh.userData.shieldMesh;
      sh.visible = p.shieldLeft > 0;
      if (sh.visible) sh.rotation.y += dt * 1.5;
    }

    // Ship foam wake
    p.wakeTimer += dt * (Math.abs(p.speed) / 14 + (isBoosting ? 1.8 : 0));
    if (p.wakeTimer >= 0.14 && Math.abs(p.speed) > 2.5) {
      p.wakeTimer = 0;
      const sx = p.x - Math.sin(p.heading) * (p.mesh.userData.hullLen * 0.45);
      const sz = p.z - Math.cos(p.heading) * (p.mesh.userData.hullLen * 0.45);
      this._spawnWake(sx, sz, isBoosting ? 1.45 : 1.05, isBoosting ? 0x5efce8 : 0xe6f9ff, p.heading);
    }
  }

  _updateWingmen(dt) {
    const p = this.player;
    if (!p || !this.wingmen.length) return;

    for (const w of this.wingmen) {
      const cos = Math.cos(p.heading);
      const sin = Math.sin(p.heading);
      const tx = p.x + w.offsetX * cos + w.offsetZ * sin;
      const tz = p.z - w.offsetX * sin + w.offsetZ * cos;

      const dx = tx - w.x;
      const dz = tz - w.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.2) {
        const desiredHeading = Math.atan2(dx, dz);
        w.heading = lerpAngle(w.heading, desiredHeading, Math.min(1, dt * 4.5));
        const spd = Math.min(this.playerStats.maxSpeed * 1.15, dist * 2.2);
        w.x += Math.sin(w.heading) * spd * dt;
        w.z += Math.cos(w.heading) * spd * dt;
      } else {
        w.heading = lerpAngle(w.heading, p.heading, Math.min(1, dt * 3));
      }

      w.mesh.position.set(w.x, 0.25 + Math.sin(this.time * 2.6 + w.offsetX) * 0.22, w.z);
      w.mesh.rotation.y = w.heading;

      w.wakeTimer += dt;
      if (w.wakeTimer >= 0.22) {
        w.wakeTimer = 0;
        this._spawnWake(w.x - Math.sin(w.heading) * 2.6, w.z - Math.cos(w.heading) * 2.6, 0.65, 0x80f9ff, w.heading);
      }

      // Wingman auto-fires at nearest patrol or turret
      w.cd -= dt;
      if (w.cd <= 0) {
        let target = null;
        let bestD = 95;
        for (const e of this.patrols) {
          if (!e.alive) continue;
          const d = Math.hypot(e.x - w.x, e.z - w.z);
          if (d < bestD) { bestD = d; target = { x: e.x, z: e.z }; }
        }
        if (!target) {
          for (const t of this.turrets) {
            if (!t.alive) continue;
            const d = Math.hypot(t.data.x - w.x, t.data.z - w.z);
            if (d < bestD) { bestD = d; target = { x: t.data.x, z: t.data.z }; }
          }
        }
        if (!target && this.bossActive && this.boss && this.boss.alive) {
          if (this.boss.shielded) {
            for (const g of this.generators) {
              if (!g.alive) continue;
              const d = Math.hypot(g.x - w.x, g.z - w.z);
              if (d < bestD + 30) { bestD = d; target = { x: g.x, z: g.z }; }
            }
          }
          if (!target && Math.hypot(this.boss.x - w.x, this.boss.z - w.z) < 125) target = { x: this.boss.x, z: this.boss.z };
        }
        if (!target && Math.hypot(w.x, w.z) < 95) target = { x: 0, z: 0 };
        if (target) {
          w.cd = 1.45;
          this._spawnProjectile({
            fromPlayer: true,
            start: { x: w.x, y: 1.8, z: w.z },
            target: { x: target.x, y: 0.6, z: target.z },
            damage: this.playerStats.wingmanDamage,
            color: 0x38f8e8,
            duration: 0.55,
            arcHeight: 4.5,
            radius: 2.8,
          });
        }
      }
    }
  }

  _updateTurrets(dt) {
    const p = this.player;
    if (!p) return;

    for (const t of this.turrets) {
      if (!t.alive) continue;
      const dx = p.x - t.data.x;
      const dz = p.z - t.data.z;
      const dist = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      t.head.rotation.y = lerpAngle(t.head.rotation.y, ang, Math.min(1, dt * 4));
      t.ring.rotation.z += dt * 1.4;
      if (t.hpBar) {
        t.hpBar.lookAt(this.camera.position);
        t.hpBar.userData.fill.scale.x = Math.max(0.001, t.hp / Math.max(1, t.maxHp));
      }

      t.cd -= dt;
      if (t.cd <= 0 && dist < 135) {
        t.cd = t.data.cooldown * (this.phase2Triggered ? 0.78 : 1.0);
        // Lead player slightly
        const lead = 0.45;
        const tx = p.x + Math.sin(p.heading) * p.speed * lead + (Math.random() - 0.5) * 5;
        const tz = p.z + Math.cos(p.heading) * p.speed * lead + (Math.random() - 0.5) * 5;
        this._spawnProjectile({
          fromPlayer: false,
          start: { x: t.data.x, y: 4.5, z: t.data.z },
          target: { x: tx, y: 0.5, z: tz },
          damage: t.data.damage,
          color: 0xff4d6d,
          duration: Math.max(0.65, Math.min(1.25, dist / 75)),
          arcHeight: 11,
          radius: 4.0,
        });
        this._spawnBurst(t.data.x, 4.5, t.data.z, 0xff6b81, 3, 4);
      }
    }
  }

  _updatePatrols(dt) {
    const p = this.player;
    if (!p) return;

    for (let i = this.patrols.length - 1; i >= 0; i--) {
      const e = this.patrols[i];
      if (!e.alive) {
        e.sinking += dt;
        e.mesh.position.y -= dt * 2.4;
        e.mesh.rotation.z += dt * 0.8;
        if (e.sinking > 1.8) {
          this.worldGroup.remove(e.mesh);
          this.patrols.splice(i, 1);
        }
        continue;
      }

      const distToPlayer = Math.hypot(p.x - e.x, p.z - e.z);
      let desiredX, desiredZ;
      if (distToPlayer < 85 && distToPlayer > 28) {
        // Flank toward player at a broadside angle
        const angToPlayer = Math.atan2(p.x - e.x, p.z - e.z) + e.orbitDir * 0.65;
        desiredX = e.x + Math.sin(angToPlayer) * 20;
        desiredZ = e.z + Math.cos(angToPlayer) * 20;
      } else {
        // Orbit around the island
        e.orbitAngle += e.orbitDir * (this.encounter.patrolSpeed / e.orbitRadius) * dt;
        desiredX = Math.cos(e.orbitAngle) * e.orbitRadius;
        desiredZ = Math.sin(e.orbitAngle) * e.orbitRadius;
      }

      const desiredHeading = Math.atan2(desiredX - e.x, desiredZ - e.z);
      e.heading = lerpAngle(e.heading, desiredHeading, Math.min(1, dt * 2.6));
      const spd = this.encounter.patrolSpeed * (this.phase2Triggered ? 1.15 : 1);
      e.x += Math.sin(e.heading) * spd * dt;
      e.z += Math.cos(e.heading) * spd * dt;

      // Keep clear of island
      const minD = this.encounter.islandRadius + 10;
      const dc = Math.hypot(e.x, e.z);
      if (dc < minD && dc > 0.001) {
        e.x = (e.x / dc) * minD;
        e.z = (e.z / dc) * minD;
      }

      e.mesh.position.set(e.x, 0.3 + Math.sin(this.time * 2.4 + i) * 0.25, e.z);
      e.mesh.rotation.y = e.heading;

      if (e.mesh.userData.hpBar) {
        e.mesh.userData.hpBar.lookAt(this.camera.position);
        e.mesh.userData.hpBar.userData.fill.scale.x = Math.max(0.001, e.hp / Math.max(1, e.maxHp));
      }
      // Aim enemy turret toward player
      const angP = Math.atan2(p.x - e.x, p.z - e.z) - e.heading;
      for (const t of e.mesh.userData.turrets || []) {
        t.rotation.y = lerpAngle(t.rotation.y, angP, Math.min(1, dt * 5));
      }

      e.wakeTimer += dt;
      if (e.wakeTimer >= 0.24) {
        e.wakeTimer = 0;
        this._spawnWake(e.x - Math.sin(e.heading) * 3.5, e.z - Math.cos(e.heading) * 3.5, 0.85, 0xffd6de, e.heading);
      }

      // Enemy ship shoots
      e.cd -= dt;
      if (e.cd <= 0 && distToPlayer < 95) {
        e.cd = 2.4 + Math.random() * 1.4;
        const tx = p.x + Math.sin(p.heading) * p.speed * 0.35 + (Math.random() - 0.5) * 6;
        const tz = p.z + Math.cos(p.heading) * p.speed * 0.35 + (Math.random() - 0.5) * 6;
        this._spawnProjectile({
          fromPlayer: false,
          start: { x: e.x, y: 2.0, z: e.z },
          target: { x: tx, y: 0.4, z: tz },
          damage: this.encounter.patrolDamage,
          color: 0xff708d,
          duration: 0.78,
          arcHeight: 7,
          radius: 3.4,
        });
      }
    }
  }

  _updateBossBarrages(dt) {
    const p = this.player;
    if (!p || !this.encounter) return;

    this.barrageTimer -= dt;
    if (this.barrageTimer <= 0) {
      const mult = this.phase2Triggered ? 0.68 : 1.0;
      this.barrageTimer = this.encounter.barrageInterval * mult;
      const count = this.encounter.barrageCount + (this.phase2Triggered ? 2 : 0);

      for (let i = 0; i < count; i++) {
        const spread = i === 0 ? 0 : 12 + Math.random() * 18;
        const ang = Math.random() * Math.PI * 2;
        const lead = i === 0 ? 0.85 : 0.45;
        const tx = p.x + Math.sin(p.heading) * p.speed * lead + Math.cos(ang) * spread;
        const tz = p.z + Math.cos(p.heading) * p.speed * lead + Math.sin(ang) * spread;
        this._spawnTelegraph(tx, tz, this.encounter.barrageRadius, this.encounter.barrageDelay, this.encounter.barrageDamage);
      }
      this._emitToast("⚠ " + this.encounter.stage.telegraphName + " — DODGE RED RINGS!", "danger");
    }
  }

  _updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.elapsed += dt;
      const t = pr.elapsed / pr.duration;
      const pos = calculateBallisticArc(pr.start, pr.target, pr.arcHeight, t);
      pr.mesh.position.set(pos.x, pos.y, pos.z);
      if (Math.random() < 0.35) this._spawnBurst(pos.x, pos.y, pos.z, pr.fromPlayer ? 0xffe899 : 0xff758f, 1, 1.5);

      if (t >= 1) {
        this.fxGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        this._resolveImpact(pr.target.x, pr.target.z, pr.radius, pr.damage, pr.fromPlayer);
      }
    }
  }

  _updateTorpedoes(dt) {
    for (let i = this.torpedoes.length - 1; i >= 0; i--) {
      const tp = this.torpedoes[i];
      tp.life -= dt;
      tp.x += tp.vx * dt;
      tp.z += tp.vz * dt;
      tp.mesh.position.set(tp.x, 0.35, tp.z);

      tp.wakeTimer += dt;
      if (tp.wakeTimer >= 0.06) {
        tp.wakeTimer = 0;
        this._spawnWake(tp.x, tp.z, 0.55, 0x67f8ff, Math.atan2(tp.vx, tp.vz));
      }

      let hit = false;
      // Check patrol ships
      for (const e of this.patrols) {
        if (e.alive && checkCircleHit(tp.x, tp.z, 2.2, e.x, e.z, 4.2)) {
          this._damagePatrol(e, tp.damage);
          hit = true;
          break;
        }
      }
      // Check turrets
      if (!hit) {
        for (const t of this.turrets) {
          if (t.alive && checkCircleHit(tp.x, tp.z, 2.4, t.data.x, t.data.z, 4.8)) {
            this._damageTurret(t, tp.damage);
            hit = true;
            break;
          }
        }
      }
      if (!hit && this._bossTryHit(tp.x, tp.z, 3.0, tp.damage)) hit = true;
      // Check island citadel coast impact
      if (!hit && Math.hypot(tp.x, tp.z) <= this.encounter.islandRadius + 1.5) {
        this._damageCitadel(tp.damage);
        hit = true;
      }

      if (hit || tp.life <= 0) {
        if (hit) {
          this.sound.explosion(false);
          this._spawnBurst(tp.x, 1.5, tp.z, 0x38f8e8, 12, 11);
          this.cameraShake = Math.min(1.1, this.cameraShake + 0.25);
        }
        this.fxGroup.remove(tp.mesh);
        this.torpedoes.splice(i, 1);
      }
    }
  }

  _updateTelegraphs(dt) {
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      const ratio = Math.min(1, tg.elapsed / tg.delay);
      tg.fill.scale.set(ratio, ratio, 1);

      if (tg.elapsed >= tg.delay) {
        this.fxGroup.remove(tg.mesh);
        this.telegraphs.splice(i, 1);
        this.sound.explosion(true);
        this._spawnBurst(tg.x, 1.6, tg.z, 0xff4d6d, 16, 14);
        this._spawnBurst(tg.x, 1.0, tg.z, 0xe0f7ff, 10, 10);
        this.cameraShake = Math.min(1.2, this.cameraShake + 0.35);

        if (this.player && checkCircleHit(tg.x, tg.z, tg.radius, this.player.x, this.player.z, 3.8)) {
          this._damagePlayer(tg.damage);
        }
      }
    }
  }

  _updateCrates(dt) {
    const p = this.player;
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i];
      c.life -= dt;
      c.mesh.rotation.y += dt * 1.4;
      c.mesh.position.y = 0.65 + Math.sin(this.time * 3 + c.bobPhase) * 0.3;

      if (p && checkCircleHit(p.x, p.z, 6.2, c.x, c.z, 2.5)) {
        const bonusGold = Math.round(c.gold * (1 + (this.playerStats?.goldBonus || 0)));
        this.battleGoldEarned += bonusGold;
        if (this.cb.addGold) this.cb.addGold(bonusGold);
        this.sound.loot();
        this._spawnBurst(c.x, 1.6, c.z, 0xffcf40, 10, 8);
        this._emitFloatText(c.x, 3.0, c.z, "+" + bonusGold + "g", "gold");
        this._emitToast("+" + bonusGold + " Gold Crate!", "gold");
        this.fxGroup.remove(c.mesh);
        this.crates.splice(i, 1);
        continue;
      }

      if (c.life <= 0) {
        this.fxGroup.remove(c.mesh);
        this.crates.splice(i, 1);
      }
    }
  }

  _updateHazards(dt) {
    const p = this.player;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.mesh.rotation.y += dt * 1.6;
      h.mesh.position.y = 0.6 + Math.sin(this.time * 3.5 + i) * 0.45;
      if (p && checkCircleHit(p.x, p.z, 4.2, h.x, h.z, 3.2)) {
        this._damagePlayer(this.encounter.barrageDamage * 0.75);
        this.sound.explosion(true);
        this._spawnBurst(h.x, 1.5, h.z, 0xd946ef, 14, 12);
        this.fxGroup.remove(h.mesh);
        this.hazards.splice(i, 1);
      }
    }
  }

  _resolveImpact(x, z, radius, damage, fromPlayer) {
    if (fromPlayer) {
      let hitSomething = false;
      for (const e of this.patrols) {
        if (e.alive && checkCircleHit(x, z, radius, e.x, e.z, 4.5)) {
          this._damagePatrol(e, damage);
          hitSomething = true;
        }
      }
      for (const t of this.turrets) {
        if (t.alive && checkCircleHit(x, z, radius, t.data.x, t.data.z, 5.2)) {
          this._damageTurret(t, damage);
          hitSomething = true;
        }
      }
      if (this._bossTryHit(x, z, radius, damage)) hitSomething = true;
      if (!hitSomething && Math.hypot(x, z) <= this.encounter.islandRadius * 0.92) {
        this._damageCitadel(damage);
        hitSomething = true;
      }

      if (hitSomething) {
        this.sound.explosion(false);
        this._spawnBurst(x, 2.2, z, 0xff9f43, 8, 9);
      } else {
        this.sound.splash();
        this._spawnBurst(x, 0.7, z, 0xe0f7ff, 7, 7);
      }
    } else {
      if (this.player && checkCircleHit(x, z, radius, this.player.x, this.player.z, 4.0)) {
        this._damagePlayer(damage);
      } else {
        this.sound.splash();
        this._spawnBurst(x, 0.6, z, 0xe0f7ff, 5, 6);
      }
    }
  }

  _damagePatrol(e, dmg) {
    e.hp -= dmg;
    this._emitFloatText(e.x, 4.5, e.z, "-" + Math.round(dmg), "dmg");
    if (e.hp <= 0 && e.alive) {
      e.alive = false;
      this.battleShipsSunk++;
      this.sound.explosion(true);
      this.cameraShake = Math.min(1.1, this.cameraShake + 0.3);
      this._spawnBurst(e.x, 2.0, e.z, 0xff6b35, 18, 13);
      const crateGold = 35 + this.encounter.stage.stage * 20;
      this._spawnCrate(e.x, e.z, crateGold);
      if (this.cb.onShipSunk) this.cb.onShipSunk();
    }
  }

  _damageTurret(t, dmg) {
    t.hp -= dmg;
    this._emitFloatText(t.data.x, 7.5, t.data.z, "-" + Math.round(dmg), "dmg");
    if (t.hp <= 0 && t.alive) {
      t.alive = false;
      this.battleTurretsDestroyed++;
      t.head.visible = false;
      t.ring.visible = false;
      if (t.hpBar) t.hpBar.visible = false;
      t.bastion.material.color.setHex(0x1f2937);
      this.sound.explosion(true);
      this.cameraShake = Math.min(1.2, this.cameraShake + 0.42);
      this._spawnBurst(t.data.x, 3.8, t.data.z, 0xff7b00, 20, 14);
      const reward = 45 + this.encounter.stage.stage * 25;
      this.battleGoldEarned += reward;
      if (this.cb.addGold) this.cb.addGold(reward);
      this._emitToast("Defense Turret Destroyed! +" + reward + " Gold", "good");
    }
  }

  _damageCitadel(rawDmg) {
    const aliveTurrets = this.turrets.filter((t) => t.alive).length;
    // Citadel takes full damage once turrets fall, or 60% damage while turrets are active
    const mult = aliveTurrets > 0 ? 0.6 : 1.15;
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    this.citadelHp = Math.max(0, this.citadelHp - dmg);
    this._emitFloatText(0, this.encounter.cliffHeight + 10, 0, "-" + dmg, "crit");
    this._spawnBurst(0, this.encounter.cliffHeight + 5, 0, 0xffe066, 6, 8);

    // Trigger Boss Phase 2 Overdrive!
    if (
      !this.phase2Triggered &&
      this.encounter.phase2At > 0 &&
      this.citadelHp > 0 &&
      this.citadelHp / this.citadelMaxHp <= this.encounter.phase2At
    ) {
      this._triggerPhase2();
    }

    if (this.citadelHp <= 0 && this.mode === "playing") {
      if (this.bossProfile && !this.boss) {
        this._beginBossEncounter();
      } else if (!this.bossActive) {
        this._handleVictory();
      }
    }
  }

  _triggerPhase2() {
    this.phase2Triggered = true;
    this.targetStorm = 1.0;
    applyWeatherPalette(this.sky, this.scene, this.sunLight, this.hemiLight, this.encounter.weather, true);
    this.sound.bossHorn();
    this.cameraShake = 1.0;
    this._emitToast("⚡ PHASE 2: " + this.encounter.phase2Name, "boss");

    // Spawn reinforcement patrol ships & abyssal sea mines
    this._spawnPatrolWave(2, this.encounter.islandRadius + 28);
    const mines = this.encounter.phase2Tentacles || 4;
    for (let i = 0; i < mines; i++) {
      const a = (i / mines) * Math.PI * 2 + 0.3;
      const d = this.encounter.islandRadius + 26 + (i % 2) * 18;
      const hx = Math.cos(a) * d;
      const hz = Math.sin(a) * d;
      const mesh = createAbyssalHazardMesh();
      mesh.position.set(hx, 0.5, hz);
      this.fxGroup.add(mesh);
      this.hazards.push({ mesh, x: hx, z: hz });
    }
  }

  _damagePlayer(rawDmg) {
    if (!this.player || this.mode !== "playing") return;
    const shieldMult = this.player.shieldLeft > 0 ? 0.15 : 1.0;
    const armorMult = 1 - (this.playerStats?.armor || 0);
    const dmg = Math.max(1, Math.round(rawDmg * shieldMult * armorMult));
    const hpBefore = this.player.hp;
    this.player.hp = Math.max(0, this.player.hp - dmg);
    if (this.bossStats) this.bossStats.damageTaken += Math.min(dmg, Math.max(0, hpBefore));
    this.cameraShake = Math.min(1.2, this.cameraShake + (this.player.shieldLeft > 0 ? 0.15 : 0.45));

    if (this.player.shieldLeft > 0) {
      this._spawnBurst(this.player.x, 2.5, this.player.z, 0x38f8e8, 8, 8);
    } else {
      this._spawnBurst(this.player.x, 2.0, this.player.z, 0xff4d6d, 9, 9);
    }

    if (this.player.hp <= 0) {
      this.mode = "defeat";
      this.sound.explosion(true);
      this._spawnBurst(this.player.x, 2.2, this.player.z, 0xff5e5b, 26, 16);
      const defeatResult = {
          victory: false,
          stars: 0,
          goldEarned: this.battleGoldEarned,
          xpEarned: Math.round(this.encounter.stage.rewardXp * 0.25),
          shipsSunk: this.battleShipsSunk,
          turretsDestroyed: this.battleTurretsDestroyed,
          elapsedSec: Math.round(this.elapsedBattle),
          boss: this._bossResultInfo(),
          hullRatio: 0,
          damageTaken: this.bossStats.damageTaken,
      };
      this.pendingEnd = defeatResult;
      this.endDelay = 1.5;
    }
  }

  _handleVictory() {
    this.mode = "victory";
    this.sound.victory();
    this.cameraShake = 1.2;
    this._spawnBurst(0, this.encounter.cliffHeight + 10, 0, 0xffcf56, 32, 18);
    this._spawnBurst(0, this.encounter.cliffHeight + 6, 0, 0x14f195, 22, 14);

    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 0.5;
    const stars = this.bossProfile ? computeBossStarRating(hpRatio, this.elapsedBattle, false) : computeStarRating(hpRatio, this.elapsedBattle);
    if (this.cb.onBattleEnd) {
      this.cb.onBattleEnd({
        victory: true,
        stars,
        goldEarned: this.battleGoldEarned,
        xpEarned: this.encounter.stage.rewardXp,
        shipsSunk: this.battleShipsSunk,
        turretsDestroyed: this.battleTurretsDestroyed,
        elapsedSec: Math.round(this.elapsedBattle),
        hullRatio: hpRatio,
        damageTaken: this.bossStats.damageTaken,
        boss: this._bossResultInfo(),
      });
    }
  }

  _updateParticlesAndWakes(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 22 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.2, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      const s = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.wakes.length - 1; i >= 0; i--) {
      const wk = this.wakes[i];
      wk.life -= dt;
      const ratio = wk.life / wk.maxLife;
      wk.mesh.scale.set(wk.scale * (1 + (1 - ratio) * 1.45), 1, wk.scale * (1 + (1 - ratio) * 0.9));
      wk.mesh.material.opacity = ratio * 0.45;
      if (wk.life <= 0) {
        this.fxGroup.remove(wk.mesh);
        wk.mesh.material.dispose();
        this.wakes.splice(i, 1);
      }
    }
  }

  _updateCamera(dt) {
    if (!this.player) return;

    if (this._updateBossCamera(dt)) return;

    if (this.mode === "attract") {
      // Dramatic cinematic orbit showing BOTH your warship and the Solana island fortress!
      const ang = this.time * 0.2 + 0.55;
      const camX = this.player.x * 0.35 + Math.sin(ang) * 76;
      const camZ = this.player.z * 0.55 + Math.cos(ang) * 76;
      this.camera.position.lerp(new THREE.Vector3(camX, 34, camZ), Math.min(1, dt * 2.2));
      this.camera.lookAt(0, 6, this.player.z * 0.32);
      return;
    }

    // Dynamic third-person chase camera behind player ship, biased slightly toward the island
    const p = this.player;
    const backX = p.x - Math.sin(p.heading) * 34;
    const backZ = p.z - Math.cos(p.heading) * 34;
    // Blend 35% toward outward radial vector from island so island stays framed in view
    const outLen = Math.max(1, Math.hypot(p.x, p.z));
    const radX = p.x + (p.x / outLen) * 36;
    const radZ = p.z + (p.z / outLen) * 36;

    const isPortrait = window.innerHeight > window.innerWidth;
    const camPull = isPortrait ? 1.35 : 1.15;
    const targetCamX = (backX * 0.62 + radX * 0.38) + (p.x / outLen) * (camPull - 1) * 38;
    const targetCamZ = (backZ * 0.62 + radZ * 0.38) + (p.z / outLen) * (camPull - 1) * 38;
    const desiredPos = new THREE.Vector3(targetCamX, isPortrait ? 34 : 30, targetCamZ);

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 3.8));

    // Apply punchy camera shake
    this.cameraShake = Math.max(0, this.cameraShake - dt * 2.8);
    const sx = (Math.random() - 0.5) * this.cameraShake * 2.4;
    const sy = (Math.random() - 0.5) * this.cameraShake * 1.6;
    this.camera.position.x += sx;
    this.camera.position.y += sy;

    // Look slightly ahead of ship toward island/battle
    let lookX = p.x * 0.58 + Math.sin(p.heading) * 14;
    let lookZ = p.z * 0.58 + Math.cos(p.heading) * 14;

    // Boss fight: frame both the player and the flagship so the boss never leaves the screen
    if (this.bossActive && this.boss && (this.boss.alive || this.bossDefeated)) {
      const b = this.boss;
      const dx = b.x - p.x;
      const dz = b.z - p.z;
      const sep = Math.hypot(dx, dz);
      const pull = Math.min(isPortrait ? 0.62 : 0.3, sep / (isPortrait ? 220 : 420));
      const ox = p.x / outLen;
      const oz = p.z / outLen;
      this.camera.position.x += ox * pull * 34;
      this.camera.position.z += oz * pull * 34;
      this.camera.position.y += pull * (isPortrait ? 22 : 14);
      lookX = p.x * 0.5 + b.x * 0.5;
      lookZ = p.z * 0.5 + b.z * 0.5;
    }
    this.camera.lookAt(lookX, 3.2, lookZ);
  }

  _drawRadar() {
    const ctx = this.radarCtx;
    if (!ctx || !this.player || !this.encounter) return;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = w / 2 - 4;
    const scale = r / 170;

    ctx.clearRect(0, 0, w, h);

    // Radar ocean background
    ctx.fillStyle = "rgba(7, 24, 38, 0.85)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Range rings
    ctx.strokeStyle = "rgba(56, 248, 232, 0.16)";
    ctx.lineWidth = 1;
    for (const frac of [0.35, 0.7, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Island silhouette at center
    ctx.fillStyle = "rgba(230, 203, 142, 0.35)";
    ctx.beginPath();
    ctx.arc(cx, cy, this.encounter.islandRadius * scale, 0, Math.PI * 2);
    ctx.fill();

    // Telegraphed red danger zones
    for (const tg of this.telegraphs) {
      ctx.fillStyle = "rgba(255, 46, 84, 0.45)";
      ctx.beginPath();
      ctx.arc(cx + tg.x * scale, cy + tg.z * scale, Math.max(3, tg.radius * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // Active Turrets
    ctx.fillStyle = "#ff4d6d";
    for (const t of this.turrets) {
      if (!t.alive) continue;
      ctx.fillRect(cx + t.data.x * scale - 2.5, cy + t.data.z * scale - 2.5, 5, 5);
    }

    // Enemy Patrols
    ctx.fillStyle = "#ff8fa3";
    for (const e of this.patrols) {
      if (!e.alive) continue;
      ctx.beginPath();
      ctx.arc(cx + e.x * scale, cy + e.z * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating Gold Crates
    ctx.fillStyle = "#ffcf40";
    for (const c of this.crates) {
      ctx.beginPath();
      ctx.arc(cx + c.x * scale, cy + c.z * scale, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Friendly Wingmen
    ctx.fillStyle = "#38f8e8";
    for (const wm of this.wingmen) {
      ctx.beginPath();
      ctx.arc(cx + wm.x * scale, cy + wm.z * scale, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Broadside warning lanes
    for (const L of this.lanes) {
      ctx.save();
      ctx.translate(cx + L.lane.cx * scale, cy + L.lane.cz * scale);
      ctx.rotate(-L.lane.angle);
      ctx.fillStyle = L.wave ? "rgba(255, 122, 26, 0.5)" : "rgba(255, 46, 84, 0.5)";
      ctx.fillRect(-L.lane.halfWidth * scale, -L.lane.halfLength * scale, L.lane.halfWidth * 2 * scale, L.lane.halfLength * 2 * scale);
      ctx.restore();
    }
    // Boss flagship & generators
    if (this.boss && this.boss.alive) {
      ctx.fillStyle = this.boss.shielded ? "#c4a1ff" : "#ff2e54";
      ctx.beginPath();
      ctx.arc(cx + this.boss.x * scale, cy + this.boss.z * scale, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffd1dc";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const g of this.generators) {
      if (!g.alive) continue;
      ctx.fillStyle = "#c4a1ff";
      ctx.fillRect(cx + g.x * scale - 3, cy + g.z * scale - 3, 6, 6);
    }
    ctx.fillStyle = "#ff7a59";
    for (const t of this.enemyTorps) {
      ctx.beginPath();
      ctx.arc(cx + t.x * scale, cy + t.z * scale, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player Ship Arrow
    const px = cx + this.player.x * scale;
    const pz = cy + this.player.z * scale;
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-this.player.heading + Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.2, 5);
    ctx.lineTo(-4.2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _syncHud(force) {
    if (!this.cb.onHudUpdate || !this.player || !this.encounter) return;
    const stats = this.playerStats;
    this.cb.onHudUpdate({
      force,
      mode: this.mode,
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      citadelHp: Math.round(this.citadelHp),
      citadelMaxHp: Math.round(this.citadelMaxHp),
      turretsAlive: this.turrets.filter((t) => t.alive).length,
      turretsTotal: this.turrets.length,
      patrolsAlive: this.patrols.filter((e) => e.alive).length,
      phase2: this.phase2Triggered,
      cannonReady: this.player.cannonCd <= 0 ? 1 : 1 - this.player.cannonCd / stats.cannonCooldown,
      torpedoReady: this.player.torpedoCd <= 0 ? 1 : 1 - this.player.torpedoCd / stats.torpedoCooldown,
      boostReady: this.player.boostCd <= 0 ? 1 : 1 - this.player.boostCd / stats.boostCooldown,
      shieldReady: this.player.shieldCd <= 0 ? 1 : 1 - this.player.shieldCd / stats.shieldCooldown,
      shieldActive: this.player.shieldLeft > 0,
      boostActive: this.player.boostLeft > 0,
      repairCost: stats.repairCost,
      ...this._bossHudInfo(),
    });
  }
}

installBossFight(NavalGame3D);
