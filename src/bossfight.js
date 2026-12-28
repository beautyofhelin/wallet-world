// Multi-phase whale boss fight: flagship arrival, 3 escalating phases, telegraphed attacks, cinematics.
import * as THREE from "../vendor/three.module.min.js";
import { checkCircleHit, mulberry32 } from "./core.js?v=14";
import {
  BOSS_PHASES,
  buildBossProfile,
  broadsideLanes,
  computeBossStarRating,
  createBossStats,
  nextBossPhase,
  pointInLane,
  spiralSalvo,
  steerHoming,
} from "./boss.js?v=14";
import {
  createBossFlagshipMesh,
  createLaneTelegraph,
  createShieldBeam,
  createShieldGeneratorMesh,
} from "./bossmesh.js?v=14";
import { createWorldHpBar } from "./meshes.js?v=14";

const UP = new THREE.Vector3(0, 1, 0);

export function installBossFight(NavalGame3D) {
  const P = NavalGame3D.prototype;

  P._initBossState = function () {
    this.bossProfile = null;
    this.boss = null;
    this.bossActive = false;
    this.bossDefeated = false;
    this.generators = [];
    this.lanes = [];
    this.enemyTorps = [];
    this.cine = null;
    this.bossStats = createBossStats();
    this.pendingEnd = null;
    this.endDelay = 0;
    this.bossRng = mulberry32(1);
    this._torpGeoBoss = new THREE.CylinderGeometry(0.75, 0.95, 7.2, 8);
    this._torpGeoBoss.rotateX(Math.PI / 2);
  };

  P._resetBossForEncounter = function () {
    this.bossProfile = buildBossProfile(this.encounter.stage, this.encounter);
    this.boss = null;
    this.bossActive = false;
    this.bossDefeated = false;
    this.generators = [];
    this.lanes = [];
    this.enemyTorps = [];
    this.cine = null;
    this.pendingEnd = null;
    this.endDelay = 0;
    this.bossStats = createBossStats();
    this.bossRng = mulberry32((this.encounter.seed ^ 0x9e3779b9) >>> 0);
    if (this.cb.onCinematic) this.cb.onCinematic(null);
  };

  // ---------- Arrival ----------
  P._beginBossEncounter = function () {
    if (this.boss || !this.bossProfile) return;
    const prof = this.bossProfile;
    this.citadelHp = 0;
    this.bossActive = true;
    this.bossStats.bossFought = true;
    this.bossStats.phaseReached = 1;

    // Clear leftover siege threats so the arrival reads cleanly
    for (const tg of this.telegraphs) this.fxGroup.remove(tg.mesh);
    this.telegraphs = [];
    for (const h of this.hazards) this.fxGroup.remove(h.mesh);
    this.hazards = [];

    const mesh = createBossFlagshipMesh(prof);
    const p = this.player;
    // Rise on the far side of the island from the player, then swing around
    const away = Math.atan2(-p.x, -p.z);
    const orbitAngle = away;
    const x = Math.cos(orbitAngle) * prof.orbitRadius;
    const z = Math.sin(orbitAngle) * prof.orbitRadius;
    mesh.position.set(x, -26, z);
    this.worldGroup.add(mesh);

    this.boss = {
      mesh,
      profile: prof,
      x,
      z,
      heading: orbitAngle + Math.PI / 2,
      orbitAngle,
      orbitDir: 1,
      hp: prof.maxHp,
      maxHp: prof.maxHp,
      phase: 1,
      alive: true,
      attackTimer: 3.2,
      attackStep: 0,
      shielded: false,
      hitFlash: 0,
      rise: 0,
      summonTimer: 0,
      wakeTimer: 0,
    };

    // Push the player out to a fair fighting distance if hugging the island
    const pd = Math.hypot(p.x, p.z);
    const want = prof.orbitRadius + 34;
    if (pd < want) {
      const a = Math.atan2(p.x, p.z);
      p.x = Math.sin(a) * want;
      p.z = Math.cos(a) * want;
    }

    this._spawnBurst(0, this.encounter.cliffHeight + 8, 0, 0xffcf56, 30, 18);
    this._startCinematic("arrival", 1);
    if (this.sound.bossArrival) this.sound.bossArrival();
    else this.sound.bossHorn();
    this._emitToast("🏰 The citadel falls... but the " + prof.title + " rises from the deep!", "boss");
  };

  P._startCinematic = function (kind, phase) {
    const info = BOSS_PHASES[phase] || BOSS_PHASES[1];
    const dur = kind === "arrival" ? 5.2 : kind === "defeat" ? 3.6 : 3.8;
    this.cine = { kind, phase, t: 0, dur };
    this.cameraShake = Math.max(this.cameraShake, kind === "defeat" ? 1.4 : 1.0);
    if (kind === "phase") {
      if (this.sound.phaseShift) this.sound.phaseShift(phase);
      else this.sound.bossHorn();
    }
    if (this.cb.onCinematic) {
      const prof = this.bossProfile;
      let title;
      let sub;
      if (kind === "arrival") {
        title = prof.title.toUpperCase();
        sub = "WHALE BOSS · " + prof.tierLabel + " · PHASE I · " + BOSS_PHASES[1].name.toUpperCase();
      } else if (kind === "defeat") {
        title = "FLAGSHIP DESTROYED";
        sub = prof.title;
      } else {
        title = "PHASE " + info.roman + " · " + info.name.toUpperCase();
        sub = info.hint;
      }
      this.cb.onCinematic({ kind, phase, title, sub, final: !!prof.isFinal });
    }
  };

  P._updateCinematic = function (dt) {
    const c = this.cine;
    if (!c) return;
    c.t += dt;
    const b = this.boss;
    if (b && c.kind === "arrival") {
      const k = Math.min(1, c.t / 3.2);
      const ease = 1 - Math.pow(1 - k, 3);
      b.rise = ease;
      b.mesh.position.y = -26 + ease * 26.4;
      if (Math.random() < 0.6) {
        const a = Math.random() * Math.PI * 2;
        const rr = b.profile.hitRadius * (0.8 + Math.random() * 0.6);
        this._spawnBurst(b.x + Math.cos(a) * rr, 0.6, b.z + Math.sin(a) * rr, 0xdff6ff, 2, 9);
      }
      if (k >= 1 && !c.splashed) {
        c.splashed = true;
        this.cameraShake = 1.5;
        this.sound.explosion(true);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          this._spawnBurst(b.x + Math.cos(a) * b.profile.hitRadius, 1.2, b.z + Math.sin(a) * b.profile.hitRadius, 0xe0f7ff, 6, 16);
        }
      }
    }
    if (b && c.kind === "phase") {
      b.mesh.position.y = 0.4 + Math.sin(this.time * 1.6) * 0.35;
      if (Math.random() < 0.5) {
        this._spawnBurst(b.x + (Math.random() - 0.5) * 20, 6 + Math.random() * 8, b.z + (Math.random() - 0.5) * 20, c.phase === 3 ? 0xff3b3b : 0xc084fc, 2, 8);
      }
    }
    if (b && c.kind === "defeat") {
      b.mesh.position.y -= dt * 1.6;
      b.mesh.rotation.z += dt * 0.25;
      b.mesh.rotation.x += dt * 0.08;
      if (Math.random() < 0.7) {
        this._spawnBurst(b.x + (Math.random() - 0.5) * b.profile.hitRadius * 2, 3 + Math.random() * 8, b.z + (Math.random() - 0.5) * b.profile.hitRadius * 2, Math.random() < 0.5 ? 0xff7b00 : 0xffcf56, 5, 14);
        if (Math.random() < 0.3) this.sound.explosion(true);
      }
    }
    if (c.t >= c.dur) {
      this.cine = null;
      if (this.cb.onCinematic) this.cb.onCinematic(null);
      if (c.kind === "arrival" && b) {
        b.mesh.position.y = 0.4;
        b.attackTimer = 2.4;
      }
      if (c.kind === "defeat") {
        this._finishBossVictory();
      } else if (b && b.alive) {
        this._checkBossPhase();
      }
    }
  };

  // ---------- Boss AI & attacks ----------
  P._updateBossFight = function (dt) {
    const b = this.boss;
    const p = this.player;
    if (!b || !p) return;
    const prof = b.profile;

    this._updateLanes(dt);
    this._updateEnemyTorps(dt);
    this._updateGenerators(dt);

    if (!b.alive) return;
    this.bossStats.bossTime += dt;

    // Slow menacing orbit around the island, bow along the tangent
    b.orbitAngle += b.orbitDir * (prof.orbitSpeed / prof.orbitRadius) * dt * (b.phase === 3 ? 1.35 : 1);
    const tx = Math.cos(b.orbitAngle) * prof.orbitRadius;
    const tz = Math.sin(b.orbitAngle) * prof.orbitRadius;
    b.x += (tx - b.x) * Math.min(1, dt * 2);
    b.z += (tz - b.z) * Math.min(1, dt * 2);
    const tangent = b.orbitAngle + (b.orbitDir * Math.PI) / 2;
    let diff = ((tangent - b.heading + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    b.heading += diff * Math.min(1, dt * 1.5);

    b.mesh.position.set(b.x, Math.min(0.45, 0.25 + Math.sin(this.time * 1.3) * 0.2), b.z);
    b.mesh.rotation.y = b.heading;
    b.mesh.rotation.z = Math.sin(this.time * 0.9) * 0.025;

    const ud = b.mesh.userData;
    if (ud.corePivot) {
      ud.corePivot.rotation.y += dt * (b.phase === 3 ? 2.4 : 1.1);
      ud.coreRing.rotation.z += dt * 0.8;
      ud.coreRing2.rotation.y -= dt * 0.6;
    }
    if (ud.banner) ud.banner.rotation.y = Math.PI / 2 + Math.sin(this.time * 6) * 0.2;
    // Main batteries track the player
    const angP = Math.atan2(p.x - b.x, p.z - b.z) - b.heading;
    for (const t of ud.turrets || []) t.rotation.y += ((((angP - t.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI)) * Math.min(1, dt * 3);
    if (ud.shield) {
      ud.shield.visible = b.shielded;
      if (b.shielded) {
        ud.shield.rotation.y += dt * 0.7;
        const pulse = 1 + Math.sin(this.time * 5) * 0.03;
        ud.shield.scale.setScalar(pulse);
      }
    }

    b.wakeTimer += dt;
    if (b.wakeTimer > 0.2) {
      b.wakeTimer = 0;
      const back = ud.length * 0.5;
      this._spawnWake(b.x - Math.sin(b.heading) * back, b.z - Math.cos(b.heading) * back, 2.6, 0xffe3ea, b.heading);
    }

    // Attack scheduler
    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      const phaseInfo = BOSS_PHASES[b.phase];
      const list = phaseInfo.attacks;
      const attack = list[b.attackStep % list.length];
      b.attackStep++;
      this._bossAttack(attack);
      b.attackTimer = prof.attackInterval[b.phase] * (0.9 + this.bossRng() * 0.25);
    }

    // Phase 3 shield regenerates slowly while generators still feed it (final boss regenerates faster)
    if (b.phase === 3 && b.shielded && b.hp < b.maxHp * 0.33) {
      // no regen of hull; shield only blocks
    }
  };

  P._bossAttack = function (attack) {
    const b = this.boss;
    if (!b || !b.alive) return;
    if (attack === "broadside") this._bossBroadside();
    else if (attack === "torpedo") this._bossTorpedoSalvo();
    else if (attack === "summon") this._bossSummon();
    else if (attack === "spiral") this._bossSpiral();
    else if (attack === "aimed") this._bossAimedVolley();
  };

  P._bossAimedVolley = function () {
    const b = this.boss;
    const p = this.player;
    const prof = b.profile;
    const shots = 2 + Math.floor(prof.tier / 2);
    for (let i = 0; i < shots; i++) {
      const lead = 0.7;
      const tx = p.x + Math.sin(p.heading) * p.speed * lead + (i - (shots - 1) / 2) * 9;
      const tz = p.z + Math.cos(p.heading) * p.speed * lead + (this.bossRng() - 0.5) * 6;
      this._spawnProjectile({
        fromPlayer: false,
        start: { x: b.x, y: 9, z: b.z },
        target: { x: tx, y: 0.5, z: tz },
        damage: prof.damage * 0.7,
        color: 0xff4d6d,
        duration: 1.25,
        arcHeight: 18,
        radius: 4.6,
      });
    }
    this.sound.cannon(0.3, 0.6);
  };

  P._bossBroadside = function () {
    const b = this.boss;
    const p = this.player;
    const prof = b.profile;
    const lanes = prof.broadsideLanes + (b.phase >= 2 ? 1 : 0);
    // Predict where the player is heading
    const lead = 0.9;
    const px = p.x + Math.sin(p.heading) * p.speed * lead;
    const pz = p.z + Math.cos(p.heading) * p.speed * lead;
    const pattern = broadsideLanes(b.x, b.z, px, pz, lanes, this.bossRng, b.phase);
    const delay = prof.broadsideTelegraph * (b.phase === 3 ? 0.88 : 1);
    for (const lane of pattern.lanes) this._spawnLane(lane, delay, prof.broadsideDamage, 0);

    // Phase 2+: second staggered broadside rotated across the first, closing escape routes late
    if (b.phase >= 2) {
      const second = broadsideLanes(b.x + 40, b.z - 25, px, pz, Math.max(3, lanes - 2), this.bossRng, b.phase);
      for (const lane of second.lanes) this._spawnLane(lane, delay + 0.85, prof.broadsideDamage * 0.85, 1);
    }
    if (this.sound.broadsideWarn) this.sound.broadsideWarn();
    this._emitToast("⚠ " + prof.title.toUpperCase() + " BROADSIDE — GET OUT OF THE RED LANES!", "danger");
    this.cameraShake = Math.min(1.2, this.cameraShake + 0.25);
  };

  P._spawnLane = function (lane, delay, damage, wave) {
    const mesh = createLaneTelegraph(lane, wave ? 0xff7a1a : 0xff2e54);
    this.fxGroup.add(mesh);
    this.lanes.push({ mesh, lane, delay, elapsed: 0, damage, wave });
  };

  P._updateLanes = function (dt) {
    for (let i = this.lanes.length - 1; i >= 0; i--) {
      const L = this.lanes[i];
      L.elapsed += dt;
      const ratio = Math.min(1, L.elapsed / L.delay);
      const sweep = L.mesh.userData.sweep;
      if (L.mesh.userData.mat) L.mesh.userData.mat.uniforms.uTime.value = L.elapsed;
      if (L.mesh.userData.curtainMat) L.mesh.userData.curtainMat.uniforms.uTime.value = L.elapsed;
      sweep.scale.y = Math.max(0.02, ratio);
      L.mesh.userData.fill.opacity = 0.16 + ratio * 0.22;
      if (ratio > 0.75) {
        const blink = Math.sin(this.time * 30) > 0 ? 1 : 0.55;
        L.mesh.userData.fill.opacity = 0.4 * blink + 0.15;
      }
      if (L.elapsed >= L.delay) {
        this.fxGroup.remove(L.mesh);
        this.lanes.splice(i, 1);
        // Shell splashes marching down the lane
        const lane = L.lane;
        const fx = Math.sin(lane.angle);
        const fz = Math.cos(lane.angle);
        for (let k = -3; k <= 3; k++) {
          const d = (k / 3) * lane.halfLength * 0.85;
          this._spawnBurst(lane.cx + fx * d, 1.2, lane.cz + fz * d, 0xfff1c2, 5, 13);
          this._spawnBurst(lane.cx + fx * d, 0.8, lane.cz + fz * d, 0xe0f7ff, 4, 11);
        }
        this.sound.explosion(true);
        this.cameraShake = Math.min(1.3, this.cameraShake + 0.3);
        if (this.player && pointInLane(this.player.x, this.player.z, lane, 3.2)) {
          this._damagePlayer(L.damage);
        }
      }
    }
  };

  P._bossTorpedoSalvo = function () {
    const b = this.boss;
    const p = this.player;
    const prof = b.profile;
    const count = prof.torpedoCount + (b.phase === 3 ? 1 : 0);
    const side = Math.sign(Math.sin(Math.atan2(p.x - b.x, p.z - b.z) - b.heading)) || 1;
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * 0.32;
      const baseAng = Math.atan2(p.x - b.x, p.z - b.z) + side * 0.55 + spread;
      const sx = b.x + Math.sin(baseAng) * (prof.hitRadius * 0.7);
      const sz = b.z + Math.cos(baseAng) * (prof.hitRadius * 0.7);
      const mat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a1f, emissiveIntensity: 1.2 });
      const mesh = new THREE.Mesh(this._torpGeoBoss, mat);
      mesh.position.set(sx, 0.4, sz);
      mesh.rotation.y = baseAng;
      this.fxGroup.add(mesh);
      // Lock ring that follows the torpedo on the water
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(3.6, 4.6, 24),
        new THREE.MeshBasicMaterial({ color: 0xff5a3c, side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sx, 0.55, sz);
      this.fxGroup.add(ring);
      // Tall warning beacon so incoming homing torpedoes read clearly from the chase camera
      const beacon = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 8.5, 6),
        new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.95 }),
      );
      beacon.rotation.x = Math.PI;
      beacon.position.set(sx, 9.5, sz);
      this.fxGroup.add(beacon);
      const glowTrail = new THREE.Mesh(
        new THREE.CircleGeometry(2.2, 14),
        new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
      );
      glowTrail.rotation.x = -Math.PI / 2;
      glowTrail.position.set(sx, 0.5, sz);
      this.fxGroup.add(glowTrail);
      this.enemyTorps.push({
        beacon,
        glowTrail,
        mesh,
        ring,
        x: sx,
        z: sz,
        heading: baseAng,
        speed: prof.torpedoSpeed,
        turn: prof.torpedoTurn,
        damage: prof.torpedoDamage,
        life: 9.5,
        armDelay: 0.9,
        wakeTimer: 0,
        counted: false,
      });
    }
    if (this.sound.torpedoLaunch) this.sound.torpedoLaunch();
    else this.sound.torpedo();
    this._emitToast("🎯 HOMING TORPEDO SALVO ×" + count + " — TURN HARD OR TURBO!", "danger");
  };

  P._updateEnemyTorps = function (dt) {
    const p = this.player;
    for (let i = this.enemyTorps.length - 1; i >= 0; i--) {
      const t = this.enemyTorps[i];
      t.life -= dt;
      t.armDelay -= dt;
      if (p && t.armDelay <= 0) {
        t.heading = steerHoming(t.heading, t.x, t.z, p.x, p.z, t.turn, dt);
      }
      // Torpedoes accelerate slightly over time
      t.speed += dt * 0.6;
      t.x += Math.sin(t.heading) * t.speed * dt;
      t.z += Math.cos(t.heading) * t.speed * dt;
      t.mesh.position.set(t.x, 0.4, t.z);
      t.mesh.rotation.y = t.heading;
      t.ring.position.set(t.x, 0.55, t.z);
      if (t.beacon) {
        t.beacon.position.set(t.x, 9.2 + Math.sin(this.time * 9) * 0.8, t.z);
        t.beacon.rotation.y += dt * 4;
        t.glowTrail.position.set(t.x, 0.5, t.z);
      }
      const rs = 1 + Math.sin(this.time * 12) * 0.15;
      t.ring.scale.set(rs, rs, 1);

      t.wakeTimer += dt;
      if (t.wakeTimer > 0.08) {
        t.wakeTimer = 0;
        this._spawnWake(t.x - Math.sin(t.heading) * 2.6, t.z - Math.cos(t.heading) * 2.6, 0.7, 0xffb3a6, t.heading);
      }

      let explode = false;
      let hitPlayer = false;
      if (p && checkCircleHit(t.x, t.z, 2.2, p.x, p.z, 4.2)) {
        explode = true;
        hitPlayer = true;
      }
      // Running into the island or boss hull detonates harmlessly
      if (!explode && Math.hypot(t.x, t.z) < this.encounter.islandRadius + 1) explode = true;
      if (explode || t.life <= 0) {
        this.fxGroup.remove(t.mesh);
        this.fxGroup.remove(t.ring);
        if (t.beacon) { this.fxGroup.remove(t.beacon); this.fxGroup.remove(t.glowTrail); }
        this.enemyTorps.splice(i, 1);
        this.sound.explosion(hitPlayer);
        this._spawnBurst(t.x, 1.4, t.z, hitPlayer ? 0xff5a3c : 0xdff6ff, 16, 13);
        if (hitPlayer) {
          this._damagePlayer(t.damage);
        } else if (p && !t.counted) {
          this.bossStats.torpedoesDodged++;
        }
        if (!hitPlayer) this.cameraShake = Math.min(1.1, this.cameraShake + 0.12);
      }
    }
  };

  P._bossSummon = function () {
    const b = this.boss;
    const prof = b.profile;
    const alive = this.patrols.filter((e) => e.alive).length;
    if (alive >= 7) return;
    const count = Math.min(prof.escortCount, 7 - alive);
    const before = this.patrols.length;
    this._spawnPatrolWave(count, prof.orbitRadius + 18);
    for (let i = before; i < this.patrols.length; i++) {
      const e = this.patrols[i];
      e.escort = true;
      this._spawnBurst(e.x, 1, e.z, 0xc084fc, 12, 10);
    }
    this._emitToast("⚓ " + prof.title.toUpperCase() + " SUMMONS " + count + " ESCORT WARSHIPS!", "boss");
    this.sound.bossHorn();
  };

  P._bossSpiral = function () {
    const b = this.boss;
    const prof = b.profile;
    const rings = 4 + (prof.tier >= 4 ? 1 : 0);
    const shotsPerRing = 12 + prof.tier;
    const gapStart = this.bossRng() * Math.PI * 2;
    const dir = this.bossRng() < 0.5 ? 1 : -1;
    for (let r = 0; r < rings; r++) {
      const gap = gapStart + dir * r * 0.55;
      const shots = spiralSalvo(b.x, b.z, r, shotsPerRing, this.bossRng, gap);
      for (const s of shots) {
        this._spawnTelegraph(s.x, s.z, s.radius, 1.35 + r * 0.38, prof.spiralDamage);
      }
    }
    this._emitToast("🌀 ENRAGED SPIRAL BARRAGE — FOLLOW THE GAP!", "danger");
    if (this.sound.broadsideWarn) this.sound.broadsideWarn();
  };

  // ---------- Phases ----------
  P._checkBossPhase = function () {
    const b = this.boss;
    if (!b || !b.alive) return;
    const next = nextBossPhase(b.phase, b.hp / b.maxHp);
    if (next !== b.phase) this._enterBossPhase(next);
  };

  P._enterBossPhase = function (phase) {
    const b = this.boss;
    b.phase = phase;
    b.attackStep = 0;
    b.attackTimer = 2.6;
    this.bossStats.phaseReached = Math.max(this.bossStats.phaseReached, phase);
    this.phase2Triggered = true;
    this.targetStorm = phase === 3 ? 1.0 : 0.8;
    if (phase === 2) {
      this._bossSummon();
    } else if (phase === 3) {
      this._spawnShieldGenerators();
      // Clear mines/telegraphs for a readable start to the enrage
      for (let i = 0; i < 3; i++) {
        const a = this.bossRng() * Math.PI * 2;
        const d = this.encounter.islandRadius + 40 + this.bossRng() * 30;
        this._spawnCrate(Math.cos(a) * d, Math.sin(a) * d, 60 + this.encounter.stage.stage * 20);
      }
    }
    this._startCinematic("phase", phase);
  };

  P._spawnShieldGenerators = function () {
    const b = this.boss;
    const prof = b.profile;
    const n = prof.generatorCount;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const mesh = createShieldGeneratorMesh(prof.isFinal ? 0xffc23d : 0x9d6bff);
      this.worldGroup.add(mesh);
      const hpBar = createWorldHpBar(6.5, 0xc4a1ff);
      hpBar.position.set(0, 13.5, 0);
      mesh.add(hpBar);
      const beam = createShieldBeam(prof.isFinal ? 0xffd76a : 0xb388ff);
      this.fxGroup.add(beam);
      this.generators.push({
        mesh,
        beam,
        angle: a,
        x: 0,
        z: 0,
        hp: prof.generatorHp,
        maxHp: prof.generatorHp,
        alive: true,
        hpBar,
      });
    }
    b.shielded = true;
    this._emitToast("🛡 VAULT SHIELD ONLINE — DESTROY THE " + n + " SHIELD GENERATORS!", "boss");
  };

  P._updateGenerators = function (dt) {
    const b = this.boss;
    if (!b) return;
    let aliveCount = 0;
    for (const g of this.generators) {
      if (!g.alive) continue;
      aliveCount++;
      g.angle += dt * 0.32;
      const d = b.profile.hitRadius + 24;
      g.x = b.x + Math.cos(g.angle) * d;
      g.z = b.z + Math.sin(g.angle) * d;
      g.mesh.position.set(g.x, Math.sin(this.time * 2 + g.angle) * 0.4, g.z);
      g.mesh.rotation.y += dt * 0.5;
      const ud = g.mesh.userData;
      ud.crystal.rotation.y += dt * 1.8;
      ud.ring.rotation.z += dt * 1.2;
      ud.ring2.rotation.y -= dt * 0.9;
      if (g.hpBar) {
        g.hpBar.lookAt(this.camera.position);
        g.hpBar.userData.fill.scale.x = Math.max(0.001, g.hp / g.maxHp);
      }
      // Beam from generator crystal to boss core
      const from = new THREE.Vector3(g.x, 9.6, g.z);
      const to = new THREE.Vector3(b.x, b.mesh.userData.deckY + 3 * b.profile.scale, b.z);
      const dir = to.clone().sub(from);
      const len = dir.length();
      g.beam.position.copy(from);
      g.beam.scale.set(1 + Math.sin(this.time * 8 + g.angle) * 0.25, len, 1 + Math.sin(this.time * 8 + g.angle) * 0.25);
      g.beam.quaternion.setFromUnitVectors(UP, dir.normalize());
      g.beam.visible = true;
    }
    if (b.shielded && aliveCount === 0 && this.generators.length > 0) {
      b.shielded = false;
      this._emitToast("💥 VAULT SHIELD BROKEN — THE FLAGSHIP IS EXPOSED!", "good");
      this.cameraShake = 1.3;
      this.sound.explosion(true);
      this._spawnBurst(b.x, 10, b.z, 0xc4a1ff, 30, 18);
    }
  };

  P._damageGenerator = function (g, dmg) {
    if (!g.alive) return;
    g.hp -= dmg;
    this._emitFloatText(g.x, 12, g.z, "-" + Math.round(dmg), "dmg");
    this._spawnBurst(g.x, 9, g.z, 0xc4a1ff, 5, 7);
    if (g.hp <= 0) {
      g.alive = false;
      g.mesh.visible = false;
      g.beam.visible = false;
      this.bossStats.generatorsDestroyed++;
      this.sound.explosion(true);
      this.cameraShake = Math.min(1.3, this.cameraShake + 0.5);
      this._spawnBurst(g.x, 8, g.z, 0xff7b00, 26, 16);
      const left = this.generators.filter((x) => x.alive).length;
      this._emitToast(left > 0 ? "Shield Generator Destroyed! " + left + " left" : "Last Shield Generator Destroyed!", "good");
      const reward = 80 + this.encounter.stage.stage * 30;
      this.battleGoldEarned += reward;
      if (this.cb.addGold) this.cb.addGold(reward);
    }
  };

  P._damageBoss = function (rawDmg) {
    const b = this.boss;
    if (!b || !b.alive || this.cine) return;
    if (b.shielded) {
      this._emitFloatText(b.x, 16, b.z, "SHIELDED", "crit");
      this._spawnBurst(b.x + (Math.random() - 0.5) * 14, 8, b.z + (Math.random() - 0.5) * 14, 0xc4a1ff, 6, 8);
      return;
    }
    const dmg = Math.max(1, Math.round(rawDmg));
    b.hp = Math.max(0, b.hp - dmg);
    this.bossStats.bossDamage += dmg;
    this._emitFloatText(b.x + (Math.random() - 0.5) * 10, 14, b.z + (Math.random() - 0.5) * 10, "-" + dmg, "crit");
    if (b.hp <= 0) {
      this._defeatBoss();
      return;
    }
    this._checkBossPhase();
  };

  P._defeatBoss = function () {
    const b = this.boss;
    b.alive = false;
    b.hp = 0;
    this.bossDefeated = true;
    this.bossStats.bossDefeated = true;
    this.mode = "victory";
    for (const L of this.lanes) this.fxGroup.remove(L.mesh);
    this.lanes = [];
    for (const t of this.enemyTorps) {
      this.fxGroup.remove(t.mesh);
      this.fxGroup.remove(t.ring);
      if (t.beacon) { this.fxGroup.remove(t.beacon); this.fxGroup.remove(t.glowTrail); }
    }
    this.enemyTorps = [];
    for (const tg of this.telegraphs) this.fxGroup.remove(tg.mesh);
    this.telegraphs = [];
    this.sound.explosion(true);
    this._startCinematic("defeat", b.phase);
  };

  P._finishBossVictory = function () {
    const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 0.5;
    const stars = computeBossStarRating(hpRatio, this.elapsedBattle, true);
    this.sound.victory();
    if (this.cb.onBattleEnd) {
      this.cb.onBattleEnd({
        victory: true,
        stars,
        goldEarned: this.battleGoldEarned,
        xpEarned: this.encounter.stage.rewardXp,
        shipsSunk: this.battleShipsSunk,
        turretsDestroyed: this.battleTurretsDestroyed,
        elapsedSec: Math.round(this.elapsedBattle),
        boss: this._bossResultInfo(),
        hullRatio: hpRatio,
        damageTaken: this.bossStats.damageTaken,
      });
    }
  };

  P._bossResultInfo = function () {
    if (!this.bossStats.bossFought || !this.bossProfile) return null;
    return {
      title: this.bossProfile.title,
      tier: this.bossProfile.tier,
      tierLabel: this.bossProfile.tierLabel,
      defeated: this.bossStats.bossDefeated,
      phaseReached: this.bossStats.phaseReached,
      torpedoesDodged: this.bossStats.torpedoesDodged,
      generatorsDestroyed: this.bossStats.generatorsDestroyed,
      bossDamage: Math.round(this.bossStats.bossDamage),
      damageTaken: Math.round(this.bossStats.damageTaken),
      bossTime: Math.round(this.bossStats.bossTime),
    };
  };

  // Route player shots that land near the boss or its generators.
  P._bossTryHit = function (x, z, radius, damage) {
    if (!this.bossActive || !this.boss) return false;
    let hit = false;
    for (const g of this.generators) {
      if (g.alive && checkCircleHit(x, z, radius, g.x, g.z, 4.6)) {
        this._damageGenerator(g, damage);
        hit = true;
      }
    }
    const b = this.boss;
    if (b.alive && checkCircleHit(x, z, radius, b.x, b.z, b.profile.hitRadius)) {
      this._damageBoss(damage);
      hit = true;
    }
    return hit;
  };

  P._bossHudInfo = function () {
    if (!this.bossProfile) return { whaleBoss: false };
    const b = this.boss;
    if (!b) {
      return { whaleBoss: true, bossActive: false, bossTitle: this.bossProfile.title, tierLabel: this.bossProfile.tierLabel };
    }
    const gens = this.generators.filter((g) => g.alive).length;
    return {
      whaleBoss: true,
      bossActive: true,
      bossTitle: this.bossProfile.title,
      tierLabel: this.bossProfile.tierLabel,
      bossHp: Math.round(b.hp),
      bossMaxHp: Math.round(b.maxHp),
      bossPhase: b.phase,
      bossShielded: b.shielded,
      generatorsAlive: gens,
      generatorsTotal: this.generators.length,
      cinematic: !!this.cine,
    };
  };

  P._updateBossCamera = function (dt) {
    const c = this.cine;
    const b = this.boss;
    if (!c || !b) return false;
    const k = Math.min(1, c.t / c.dur);
    const ease = k * k * (3 - 2 * k);
    const portrait = window.innerHeight > window.innerWidth;
    const fit = portrait ? 1.55 : 1;
    const side = Math.atan2(b.x, b.z); // outward direction from island through boss
    let pos;
    let look = new THREE.Vector3(b.x, 8, b.z);
    if (c.kind === "arrival") {
      // Start low at the waterline on the seaward side as the hull breaks the surface, then crane up and around to a broadside view
      // High three-quarter view looking down onto the sea, so the horizon stays well above
      // the flagship and the hull is always framed against open water, never against the sky.
      const ang = side + 1.25 - ease * 0.95;
      const dist = (96 + ease * 46) * fit;
      const hgt = 40 + ease * 22 + (1 - (b.rise || 0)) * 10;
      pos = new THREE.Vector3(b.x + Math.sin(ang) * dist, hgt, b.z + Math.cos(ang) * dist);
      look = new THREE.Vector3(b.x, 1 + (b.rise || 0) * 3, b.z);
    } else if (c.kind === "defeat") {
      const ang = side + 0.7 + ease * 0.9;
      const dist = (78 + ease * 22) * fit;
      pos = new THREE.Vector3(b.x + Math.sin(ang) * dist, 46 + ease * 16, b.z + Math.cos(ang) * dist);
      look = new THREE.Vector3(b.x, 2, b.z);
    } else {
      const ang = side + (c.phase === 3 ? -1.1 : 1.0) + ease * (c.phase === 3 ? 0.9 : -0.8);
      const dist = (portrait ? 118 : 84) - ease * 8;
      pos = new THREE.Vector3(b.x + Math.sin(ang) * dist, 44 + ease * 16, b.z + Math.cos(ang) * dist);
      look = new THREE.Vector3(b.x, 3, b.z);
    }
    if (!c.snapped) {
      c.snapped = true;
      this.camera.position.copy(pos);
    }
    this.camera.position.lerp(pos, Math.min(1, dt * 2.4));
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.6);
    this.camera.position.x += (Math.random() - 0.5) * this.cameraShake * 1.4;
    this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 1.0;
    this.camera.lookAt(look);
    return true;
  };
}
