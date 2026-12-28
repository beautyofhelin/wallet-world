// Handcrafted 2.5D Isometric Art & FX Renderer for Wallet World v2.
// Zero external dependencies. Draws multi-tiered terrain, 5 distinct archetypes,
// 4 atmospheric themes, living ocean, supply ships, and tactical battle FX.

const THEME_PALETTES = {
  day: {
    skyTop: "#1a6fc4",
    skyMid: "#56a8e8",
    skyHorizon: "#b8e4f9",
    seaTop: "#1a84b8",
    seaMid: "#116496",
    seaDeep: "#093a63",
    foam: "rgba(235, 250, 255, 0.58)",
    shimmer: "rgba(255, 248, 210, 0.32)",
    sunColor: "#fff4c2",
    sunGlow: "rgba(255, 224, 130, 0.42)",
    grassTop: "#5cb868",
    grassLeft: "#449450",
    grassRight: "#347840",
    sandTop: "#edd59e",
    sandLeft: "#d4b77b",
    sandRight: "#b8995e",
    stoneTop: "#c4ced8",
    stoneLeft: "#97a5b4",
    stoneRight: "#788798",
    cliffLeft: "#7c6b5a",
    cliffRight: "#5c4e41",
    marbleTop: "#f3efe6",
    marbleLeft: "#d8d1c2",
    marbleRight: "#b9b09e",
    obsidianTop: "#253147",
    obsidianLeft: "#172033",
    obsidianRight: "#101726",
    circuitGlow: "rgba(56, 228, 255, 0.65)",
    windowLit: "#dff5ff",
    windowGlow: "rgba(180, 235, 255, 0.25)",
    roofTerracotta: "#d95d44",
    roofTeal: "#2998a8",
    goldMain: "#f5c443",
    goldDark: "#c79320",
    goldLight: "#ffeb99",
    neonAccent: "#38e8ff",
    ambientShadow: "rgba(9, 31, 56, 0.22)",
    snowCap: null,
  },
  sunset: {
    skyTop: "#241942",
    skyMid: "#9c3b64",
    skyHorizon: "#ff9e5e",
    seaTop: "#a84a58",
    seaMid: "#5b2a4d",
    seaDeep: "#251433",
    foam: "rgba(255, 206, 173, 0.48)",
    shimmer: "rgba(255, 198, 120, 0.44)",
    sunColor: "#ffd17a",
    sunGlow: "rgba(255, 130, 74, 0.52)",
    grassTop: "#7c9952",
    grassLeft: "#5b733b",
    grassRight: "#42572b",
    sandTop: "#e6b07e",
    sandLeft: "#c78e5d",
    sandRight: "#a36e45",
    stoneTop: "#c4a8b0",
    stoneLeft: "#967a87",
    stoneRight: "#735a68",
    cliffLeft: "#6d484d",
    cliffRight: "#4b2f38",
    marbleTop: "#f5dfc8",
    marbleLeft: "#d6b9a0",
    marbleRight: "#b0917c",
    obsidianTop: "#2c2240",
    obsidianLeft: "#1d162e",
    obsidianRight: "#130d21",
    circuitGlow: "rgba(255, 168, 86, 0.72)",
    windowLit: "#ffd27d",
    windowGlow: "rgba(255, 175, 75, 0.55)",
    roofTerracotta: "#c74838",
    roofTeal: "#3a7a8c",
    goldMain: "#f5b83d",
    goldDark: "#c27f1b",
    goldLight: "#ffe39c",
    neonAccent: "#ff9d52",
    ambientShadow: "rgba(32, 12, 36, 0.3)",
    snowCap: null,
  },
  neon: {
    skyTop: "#050918",
    skyMid: "#0d1b3d",
    skyHorizon: "#1c2d5c",
    seaTop: "#0d254f",
    seaMid: "#081736",
    seaDeep: "#030a1c",
    foam: "rgba(92, 232, 255, 0.42)",
    shimmer: "rgba(180, 238, 255, 0.3)",
    sunColor: "#e8f6ff",
    sunGlow: "rgba(110, 210, 255, 0.35)",
    grassTop: "#1f5a57",
    grassLeft: "#144042",
    grassRight: "#0d2d33",
    sandTop: "#4f627d",
    sandLeft: "#384863",
    sandRight: "#26334a",
    stoneTop: "#2d3c5c",
    stoneLeft: "#1f2a45",
    stoneRight: "#151d33",
    cliffLeft: "#1a2238",
    cliffRight: "#111629",
    marbleTop: "#47577a",
    marbleLeft: "#323f5c",
    marbleRight: "#232d45",
    obsidianTop: "#172038",
    obsidianLeft: "#0e1529",
    obsidianRight: "#080d1a",
    circuitGlow: "rgba(0, 240, 255, 0.9)",
    windowLit: "#6ef3ff",
    windowGlow: "rgba(64, 235, 255, 0.65)",
    roofTerracotta: "#b8386f",
    roofTeal: "#1bb0c9",
    goldMain: "#f5c443",
    goldDark: "#b88218",
    goldLight: "#fff0a6",
    neonAccent: "#00f0ff",
    neonPink: "#ff4fd8",
    ambientShadow: "rgba(2, 6, 18, 0.45)",
    snowCap: null,
  },
  frost: {
    skyTop: "#0e2a45",
    skyMid: "#1e5678",
    skyHorizon: "#8cd3e8",
    seaTop: "#1c6f8c",
    seaMid: "#114d69",
    seaDeep: "#092b42",
    foam: "rgba(235, 252, 255, 0.65)",
    shimmer: "rgba(180, 245, 255, 0.34)",
    sunColor: "#e6faff",
    sunGlow: "rgba(130, 245, 225, 0.32)",
    grassTop: "#d9eef5",
    grassLeft: "#b0d3e0",
    grassRight: "#8db7c9",
    sandTop: "#c8dce6",
    sandLeft: "#9db9c9",
    sandRight: "#7d9db0",
    stoneTop: "#d4e4ed",
    stoneLeft: "#a8c1d1",
    stoneRight: "#84a1b5",
    cliffLeft: "#557187",
    cliffRight: "#3b5369",
    marbleTop: "#eef7fa",
    marbleLeft: "#cde0eb",
    marbleRight: "#a7c3d4",
    obsidianTop: "#1e374d",
    obsidianLeft: "#132638",
    obsidianRight: "#0c1926",
    circuitGlow: "rgba(110, 255, 232, 0.78)",
    windowLit: "#ffe9a8",
    windowGlow: "rgba(255, 224, 140, 0.45)",
    roofTerracotta: "#b35860",
    roofTeal: "#3a94a8",
    goldMain: "#f2ca5c",
    goldDark: "#b89030",
    goldLight: "#fff3c2",
    neonAccent: "#6effea",
    ambientShadow: "rgba(8, 30, 48, 0.28)",
    snowCap: "#f2fbff",
  },
};

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

import { skyLook } from "./skies.js";

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function computeHorizonY(w, h) {
  return h * (w < h ? 0.24 : 0.25);
}

export function clampWaterPosition(y, originY, horizonY, minMargin = 24) {
  const minWaterY = horizonY + minMargin;
  if (y >= originY) {
    return { y: Math.max(minWaterY, y), depthScale: 1 };
  }
  const span = Math.max(12, originY - minWaterY);
  const rawBack = originY - y;
  const compressed = span * 0.86 * (rawBack / (rawBack + span * 0.42));
  const finalY = Math.max(minWaterY, originY - compressed);
  const t = clamp((originY - finalY) / span, 0, 1);
  const depthScale = 1 - t * 0.28;
  return { y: finalY, depthScale };
}

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.theme = "day";
    this.rotation = 0; // 0..3
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.targetZoom = 1;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.mode = "island"; // "island" | "battle"
    this.island = null;
    this.metrics = null;
    this.battle = null;
    this.selectedId = null;
    this.hoverId = null;
    this.hitBoxes = [];
    this.boats = [];
    this.birds = [];
    this.clouds = [];
    this.particles = [];
    this.fx = [];
    this.shake = 0;
    this.time = 0;
    this.revealAge = 10;
    this.raiders = [];
    this.homeShots = [];
    this.buildAnims = {};
    this.cannonLevel = 0;
    this.harborLevel = 0;
    this.fleetLevels = { gunboat: 0, destroyer: 0, dreadnought: 0 };
    this.fleetShips = [];
    this.stormFlash = 0;
    this.stormFlashTimer = 2.6;
    this.raiderTimer = 9;
    this.cannonCooldown = 0;
    this.onRaiderAlert = null;
    this.onRaiderSunk = null;
    this.onRaiderPillage = null;
    this._lastOrigin = { x: 400, y: 290, tw: 56, th: 28 };
    this.sky = null;
    this.raiderPace = 1;
    this.cannonRecoil = 0;
    this.fleetRecoil = 0;
    this.battleTargets = [];
    this.battleDrones = [];
    this.weakPointTimer = 1.4;
    this.droneTimer = 3.0;
    this.onDroneImpact = null;
    this.onWeakPointSpawn = null;
    this.commanderLevel = 1;
    this.levelUpFlash = 0;
    this.chests = [];
    this.chestTimer = 5.5;
    this.leviathan = null;
    this.leviathanTimer = 48;
    this.onChestSpawn = null;
    this.onLeviathanStart = null;
    this.onLeviathanHit = null;
    this.onLeviathanSlain = null;
    this.onLeviathanEscape = null;
    this._initAmbient();
  }

  _initAmbient() {
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({
        x: (i / 6) * 1.3 - 0.15,
        y: 0.06 + (i % 3) * 0.065,
        scale: 0.7 + (i % 3) * 0.35,
        speed: 0.0045 + (i % 4) * 0.0018,
      });
    }
    this.birds = [];
    for (let i = 0; i < 5; i++) {
      this.birds.push({
        angle: i * 1.3,
        radius: 0.24 + (i % 3) * 0.07,
        yOff: -0.14 - (i % 2) * 0.06,
        speed: 0.35 + (i % 3) * 0.12,
        flap: i * 0.9,
      });
    }
    this.stars = [];
    for (let i = 0; i < 75; i++) {
      this.stars.push({
        x: ((i * 73.13) % 100) / 100,
        y: ((i * 37.71) % 36) / 100,
        r: 0.7 + (i % 3) * 0.45,
        phase: i * 0.7,
      });
    }
    this.snowflakes = [];
    for (let i = 0; i < 65; i++) {
      this.snowflakes.push({
        x: ((i * 53.7) % 100) / 100,
        y: ((i * 29.3) % 100) / 100,
        r: 1 + (i % 3) * 0.7,
        speed: 0.03 + (i % 4) * 0.014,
        drift: i * 0.5,
      });
    }
    this.rainDrops = [];
    for (let i = 0; i < 85; i++) {
      this.rainDrops.push({
        x: ((i * 41.3) % 100) / 100,
        y: ((i * 67.9) % 100) / 100,
        len: 14 + (i % 4) * 6,
        speed: 0.95 + (i % 5) * 0.18,
      });
    }
  }

  setSky(sky) {
    this.sky = sky || null;
  }

  _look() {
    return this.sky ? skyLook(this.sky) : null;
  }

  setTheme(theme) {
    this.theme = THEME_PALETTES[theme] ? theme : "day";
  }

  setIsland(island, metrics, options = {}) {
    this.island = island;
    this.metrics = metrics;
    this.mode = "island";
    if (!options.keepCamera) {
      this.selectedId = null;
      this.revealAge = 0;
      this.particles = [];
      this.raiders = [];
      this.homeShots = [];
      this.raiderTimer = 8.5;
      this.resetCamera(true);
      this._spawnBoats();
    }
  }

  setDefenseLevels(cannonLv, harborLv) {
    this.cannonLevel = Math.max(0, Number(cannonLv) || 0);
    this.harborLevel = Math.max(0, Number(harborLv) || 0);
  }

  setCommanderLevel(level) {
    this.commanderLevel = Math.max(1, Math.min(20, Math.floor(Number(level) || 1)));
  }

  triggerLevelUpBurst(level, title = "") {
    this.levelUpFlash = 1.6;
    this.shake = Math.max(this.shake, 5.5);
    const ox = this._lastOrigin.x;
    const oy = this._lastOrigin.y - 26;
    for (let i = 0; i < 34; i++) {
      const ang = (Math.PI * 2 * i) / 34 + Math.random() * 0.12;
      const spd = 65 + Math.random() * 145;
      this.particles.push({
        x: ox,
        y: oy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        age: 0,
        dur: 0.9 + Math.random() * 0.55,
        r: 2.5 + Math.random() * 3.2,
        color: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? "#ffe26a" : "#4ef3d0",
      });
    }
    this.particles.push({
      x: ox,
      y: oy - 36,
      vx: 0,
      vy: -32,
      age: 0,
      dur: 1.8,
      text: "★ LEVEL " + level + (title ? " · " + title : "") + " ★",
      color: "#ffe875",
    });
  }

  spawnTreasureChest(forceJackpot = false) {
    if (!this.island || this.mode !== "island" || this.chests.length >= 2) return null;
    const jackpot = forceJackpot || Math.random() < 0.22;
    const startAngle = 0.25 + Math.random() * 2.55; // front/side open sea
    const dist = (this.island.size / 2) + 2.2 + Math.random() * 1.4;
    const chest = {
      id: "chest-" + Math.round(this.time * 1000) + "-" + Math.floor(Math.random() * 999),
      angle: startAngle,
      dist,
      speed: (Math.random() < 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.08),
      jackpot,
      age: 0,
      maxAge: 22,
      screenX: -999,
      screenY: -999,
    };
    this.chests.push(chest);
    if (this.onChestSpawn) this.onChestSpawn(chest);
    return chest;
  }

  collectChest(chest, label = "+85g +25 XP") {
    const idx = this.chests.indexOf(chest);
    if (idx >= 0) this.chests.splice(idx, 1);
    const col = chest.jackpot ? "#4ef5c8" : "#ffe270";
    this.spawnHarvestBurst(chest.screenX, chest.screenY, label, col);
    if (chest.jackpot) {
      this.shake = Math.max(this.shake, 5);
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: chest.screenX,
          y: chest.screenY,
          vx: Math.cos(a) * (70 + Math.random() * 80),
          vy: Math.sin(a) * 60 - 55,
          age: 0,
          dur: 0.9,
          r: 3,
          color: "#ffe875",
        });
      }
    }
  }

  spawnLeviathan(commanderLevel = this.commanderLevel) {
    if (!this.island || this.mode !== "island" || this.leviathan) return null;
    const lv = Math.max(1, Number(commanderLevel) || 1);
    const maxHp = Math.round(240 + lv * 48);
    // Surface dramatically in open right or left ocean beside the island, clear of front piers
    const side = Math.random() < 0.5 ? 0.24 : 2.88;
    const lev = {
      angle: side,
      dist: (this.island.size / 2) + 3.15,
      hp: maxHp,
      maxHp,
      timeLeft: 20,
      maxTime: 20,
      hitFlash: 0,
      emerge: 0,
      screenX: this._lastOrigin.x + (side < 1.5 ? 160 : -160),
      screenY: this._lastOrigin.y + 70,
    };
    this.leviathan = lev;
    this.shake = Math.max(this.shake, 7);
    if (this.onLeviathanStart) this.onLeviathanStart(lev);
    return lev;
  }

  clickLeviathan(dmg = 34) {
    if (!this.leviathan || this.leviathan.hp <= 0) return null;
    return this._damageLeviathan(dmg, true);
  }

  _damageLeviathan(dmg, fromPlayer = false) {
    const lev = this.leviathan;
    if (!lev || lev.hp <= 0) return null;
    const finalDmg = Math.max(8, Math.round(dmg));
    lev.hp = Math.max(0, lev.hp - finalDmg);
    lev.hitFlash = 0.22;
    this.homeShots.push({
      sx: this._lastOrigin.x + (Math.random() - 0.5) * 32,
      sy: this._lastOrigin.y - 18,
      ex: lev.screenX + (Math.random() - 0.5) * 18,
      ey: lev.screenY - 10,
      age: 0,
      dur: 0.24,
      color: fromPlayer ? "#ffe36e" : "#4ef3ff",
      enemy: false,
    });
    if (fromPlayer) {
      this.cannonRecoil = Math.max(this.cannonRecoil, 0.85);
      this.shake = Math.max(this.shake, 3.2);
    }
    this.particles.push({
      x: lev.screenX + (Math.random() - 0.5) * 26,
      y: lev.screenY - 26,
      vx: (Math.random() - 0.5) * 24,
      vy: -42,
      age: 0,
      dur: 0.72,
      text: "-" + finalDmg,
      color: fromPlayer ? "#ffe875" : "#80f3ff",
    });
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: lev.screenX,
        y: lev.screenY - 6,
        vx: (Math.random() - 0.5) * 110,
        vy: -35 - Math.random() * 65,
        age: 0,
        dur: 0.45,
        r: 2.4,
        color: i % 2 === 0 ? "#4ef5d6" : "#ff6b8b",
      });
    }
    if (this.onLeviathanHit) this.onLeviathanHit(lev, finalDmg, fromPlayer);
    if (lev.hp <= 0) {
      this.leviathan = null;
      this.leviathanTimer = 50 + Math.random() * 14;
      this.shake = Math.max(this.shake, 9.5);
      for (let i = 0; i < 30; i++) {
        const a = (Math.PI * 2 * i) / 30;
        this.particles.push({
          x: lev.screenX,
          y: lev.screenY - 8,
          vx: Math.cos(a) * (70 + Math.random() * 120),
          vy: Math.sin(a) * 80 - 50,
          age: 0,
          dur: 0.95,
          r: 3.4,
          color: i % 3 === 0 ? "#ffe36e" : i % 2 === 0 ? "#4ef5d6" : "#ff6b8b",
        });
      }
      if (this.onLeviathanSlain) this.onLeviathanSlain(lev);
    }
    return { dmg: finalDmg, slain: lev.hp <= 0, lev };
  }

  setFleetLevels(fleet) {
    const f = fleet || {};
    this.fleetLevels = {
      gunboat: Math.max(0, Math.min(5, Number(f.gunboat) || 0)),
      destroyer: Math.max(0, Math.min(5, Number(f.destroyer) || 0)),
      dreadnought: Math.max(0, Math.min(5, Number(f.dreadnought) || 0)),
    };
    const existing = new Map(this.fleetShips.map((s) => [s.type, s]));
    const specs = [
      { type: "gunboat", radius: 4.5, speed: 0.36, angle: 0.6 },
      { type: "destroyer", radius: 5.4, speed: -0.22, angle: 2.8 },
      { type: "dreadnought", radius: 6.25, speed: 0.15, angle: 4.9 },
    ];
    this.fleetShips = [];
    for (const sp of specs) {
      const lv = this.fleetLevels[sp.type];
      if (lv > 0) {
        const prev = existing.get(sp.type);
        this.fleetShips.push({
          type: sp.type,
          level: lv,
          radius: sp.radius,
          speed: sp.speed,
          angle: prev ? prev.angle : sp.angle,
          fireCooldown: prev ? prev.fireCooldown : 0.4,
          screenX: prev ? prev.screenX : this._lastOrigin.x,
          screenY: prev ? prev.screenY : this._lastOrigin.y,
        });
      }
    }
  }

  triggerShipBuildEffect(shipType, label = "LAUNCHED!") {
    this.shake = Math.max(this.shake, 5.5);
    const s = this.fleetShips.find((x) => x.type === shipType);
    const px = s?.screenX || this._lastOrigin.x + 80;
    const py = s?.screenY || this._lastOrigin.y + 40;
    this.spawnHarvestBurst(px, py - 14, label, shipType === "dreadnought" ? "#c084fc" : shipType === "destroyer" ? "#ffd85e" : "#56f0ff");
  }

  triggerBuildEffect(builtId, label = "BUILT!") {
    this.buildAnims["built-" + builtId] = 0;
    this.shake = Math.max(this.shake, 4.5);
    const b = this.island?.buildings?.find((x) => x.id === "built-" + builtId);
    if (b) {
      const p = this._project(b.x, b.y, this.island.size, this._lastOrigin.x, this._lastOrigin.y, this._lastOrigin.tw, this._lastOrigin.th);
      this.spawnHarvestBurst(p.x, p.y - 24, label, "#ffe26a");
    }
  }

  setBattle(cityA, cityB, state) {
    this.mode = "battle";
    this.battle = { cityA, cityB, state };
    this.fx = [];
    this.particles = [];
    this.shake = 0;
    this.battleTargets = [];
    this.battleDrones = [];
    this.weakPointTimer = 0.45;
    this.droneTimer = 1.1;
    this.cannonRecoil = 0;
    this.fleetRecoil = 0;
    this.resetCamera(true);
  }

  triggerPrecisionFx(target, ev) {
    this.battleTargets = this.battleTargets.filter((t) => t.id !== target.id);
    this.cannonRecoil = 1.0;
    this.fleetRecoil = 0.85;
    this.shake = Math.max(this.shake, 10);
    this.fx.push({
      kind: "precision_crit",
      from: "A",
      to: "B",
      tx: target.screenX,
      ty: target.screenY,
      dmg: ev?.dmg || 0,
      crit: true,
      age: 0,
      dur: 0.95,
    });
  }

  triggerDroneInterceptFx(drone, ev) {
    this.battleDrones = this.battleDrones.filter((d) => d.id !== drone.id);
    this.cannonRecoil = Math.max(this.cannonRecoil, 0.7);
    this.shake = Math.max(this.shake, 5);
    this.fx.push({
      kind: "drone_intercept",
      from: "A",
      to: "B",
      tx: drone.screenX,
      ty: drone.screenY,
      energyGain: ev?.energyGain || 12,
      age: 0,
      dur: 0.75,
    });
  }

  rotate(delta) {
    this.rotation = (this.rotation + delta + 4) % 4;
  }

  setZoom(next) {
    this.targetZoom = clamp(next, 0.72, 1.85);
    this._clampPan();
  }

  panBy(dx, dy) {
    this.targetPanX += dx;
    this.targetPanY += dy;
    this._clampPan();
    this.panX = this.targetPanX;
    this.panY = this.targetPanY;
  }

  _clampPan() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width || 800);
    const h = Math.max(240, rect.height || 500);
    const maxX = w * 0.28 * this.targetZoom;
    const maxY = h * 0.24 * this.targetZoom;
    this.targetPanX = clamp(this.targetPanX, -maxX, maxX);
    this.targetPanY = clamp(this.targetPanY, -maxY, maxY);
  }

  resetCamera(instant = false) {
    this.targetZoom = 1;
    this.targetPanX = 0;
    this.targetPanY = 0;
    if (instant) {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
    }
  }

  _rollShipTier() {
    const r = Math.random();
    const boost = this.harborLevel * 0.05;
    if (r < Math.min(0.28, 0.09 + boost * 0.7)) return "legendary";
    if (r < Math.min(0.62, 0.35 + boost * 1.3)) return "gold";
    return "bronze";
  }

  _spawnBoats() {
    this.boats = [];
    const count = 4;
    for (let i = 0; i < count; i++) {
      const supply = i < 3;
      const tier = i === 0 ? "gold" : i === 1 ? "bronze" : this._rollShipTier();
      this.boats.push({
        id: "boat-" + i,
        angle: (i / count) * Math.PI * 2 + 0.4,
        orbitRx: 5.4 + (i % 2) * 1.15,
        orbitRy: 4.8 + ((i + 1) % 2) * 1.05,
        speed: (i % 2 === 0 ? 1 : -1) * (0.11 + (i % 3) * 0.025),
        supply,
        tier,
        respawn: 0,
        screenX: 0,
        screenY: 0,
      });
    }
  }

  spawnRaider() {
    if (this.mode !== "island" || !this.island || this.raiders.length >= 2) return null;
    const angle = 0.65 + Math.random() * 1.9;
    const maxHp = 60 + this.cannonLevel * 24;
    const raider = {
      id: "raider-" + Date.now() + "-" + Math.floor(Math.random() * 999),
      angle,
      dist: 6.2,
      targetDist: 4.1,
      hp: maxHp,
      maxHp,
      fireTimer: 2.2,
      screenX: 0,
      screenY: 0,
      hitFlash: 0,
      bountyGold: 48 + this.cannonLevel * 14,
      bountyXp: 16 + this.cannonLevel * 4,
    };
    this.raiders.push(raider);
    if (this.onRaiderAlert) this.onRaiderAlert(this.raiders.length);
    return raider;
  }

  clickRaider(raider) {
    if (!raider || raider.hp <= 0) return false;
    const dmg = 26 + this.cannonLevel * 12;
    this._damageRaider(raider, dmg, true);
    return true;
  }

  _damageRaider(raider, dmg, fromPlayer = false) {
    raider.hp = Math.max(0, raider.hp - dmg);
    raider.hitFlash = 0.25;
    const ox = this._lastOrigin.x;
    const oy = this._lastOrigin.y;
    this.homeShots.push({
      sx: ox + (Math.random() - 0.5) * 30,
      sy: oy - 18,
      ex: raider.screenX,
      ey: raider.screenY - 6,
      age: 0,
      dur: 0.36,
      color: fromPlayer ? "#ffe169" : "#ff9b42",
      enemy: false,
    });
    this.particles.push({
      x: raider.screenX,
      y: raider.screenY - 22,
      vx: (Math.random() - 0.5) * 16,
      vy: -36,
      age: 0,
      dur: 0.85,
      text: "-" + dmg,
      color: fromPlayer ? "#ffe46b" : "#ff9a52",
    });
    if (raider.hp <= 0) {
      this.shake = Math.max(this.shake, 6.5);
      this.spawnHarvestBurst(raider.screenX, raider.screenY, "+" + raider.bountyGold + "g +" + raider.bountyXp + " XP", "#ff7854");
      const idx = this.raiders.indexOf(raider);
      if (idx >= 0) this.raiders.splice(idx, 1);
      if (this.onRaiderSunk) this.onRaiderSunk(raider);
      if (this.onRaiderAlert) this.onRaiderAlert(this.raiders.length);
    }
  }

  addBattleFx(event) {
    if (!event) return;
    if (event.kind === "telegraph") {
      this.shake = Math.max(this.shake, 3);
      return;
    }
    if (event.kind === "phase2") {
      this.fx.push({ kind: "phase2", side: "B", age: 0, dur: 1.85, label: event.phaseName || "PHASE 2 ENRAGE!" });
      this.shake = Math.max(this.shake, 14);
      this.stormFlash = 1;
      return;
    }
    if (event.kind === "repair") {
      this.fx.push({ kind: "repair", side: event.side || "A", age: 0, dur: 1.0, heal: event.heal });
      return;
    }
    if (event.from === "A") {
      if (event.kind === "fleet_volley") this.fleetRecoil = 1.0;
      else if (event.kind === "salvo" || event.kind === "volley" || event.kind === "orbital") this.cannonRecoil = 1.0;
    }
    if (event.kind === "fleet_volley") {
      this.fx.push({
        kind: "fleet_volley",
        from: event.from || "A",
        to: event.to || "B",
        shipClass: event.shipClass || "gunboat",
        ships: event.ships || ["gunboat"],
        age: 0,
        dur: 0.78,
        dmg: event.dmg,
        crit: event.crit,
        shielded: event.shielded,
      });
      this.shake = Math.max(this.shake, event.shipClass === "dreadnought" ? 9 : 5.5);
      return;
    }
    if (event.kind === "perfect_block") {
      this.fx.push({
        kind: "perfect_block",
        from: event.from,
        to: event.to,
        age: 0,
        dur: 1.35,
        dmg: event.dmg,
        perfectEnergy: event.perfectEnergy || 25,
        perfectHeal: event.perfectHeal || 0,
      });
      this.shake = Math.max(this.shake, 9);
      return;
    }
    if (event.kind === "orbital") {
      this.fx.push({ kind: "orbital", from: event.from, to: event.to, age: 0, dur: 1.35, dmg: event.dmg, crit: true, shielded: event.shielded });
      this.shake = Math.max(this.shake, 16);
      return;
    }
    if (event.kind === "aegis") {
      this.fx.push({ kind: "aegis", side: event.from, age: 0, dur: 1.1, heal: event.heal, perfectPrimed: !!event.perfectPrimed });
      return;
    }
    if (event.kind === "storm") {
      this.fx.push({ kind: "storm", from: event.from, to: event.to, age: 0, dur: 0.95, dmg: event.dmg, crit: event.crit, shielded: event.shielded });
      this.shake = Math.max(this.shake, 11);
      return;
    }
    if (event.kind === "salvo") {
      this.fx.push({ kind: "salvo", from: event.from, to: event.to, age: 0, dur: 0.85, dmg: event.dmg, crit: event.crit, shielded: event.shielded });
      this.shake = Math.max(this.shake, 9);
      return;
    }
    this.fx.push({ kind: "volley", from: event.from, to: event.to, age: 0, dur: 0.65, dmg: event.dmg, crit: event.crit, shielded: event.shielded });
    this.shake = Math.max(this.shake, event.crit ? 7 : 3.5);
  }

  triggerVictoryFireworks(side) {
    for (let i = 0; i < 4; i++) {
      this.fx.push({
        kind: "firework",
        side,
        age: -i * 0.35,
        dur: 1.35,
        offX: (i - 1.5) * 42,
        offY: -50 - (i % 2) * 35,
        color: ["#ffdf6b", "#56f0ff", "#ff6ec7", "#7dff9b"][i % 4],
      });
    }
  }

  spawnHarvestBurst(x, y, label = "+25g +10 XP", primaryColor = "#ffe270") {
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 75;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        age: 0,
        dur: 0.85 + Math.random() * 0.35,
        r: 2.2 + Math.random() * 2.5,
        color: i % 2 === 0 ? primaryColor : "#70f5ff",
      });
    }
    this.particles.push({
      x,
      y: y - 10,
      vx: 0,
      vy: -42,
      age: 0,
      dur: 1.15,
      text: label,
      color: "#ffe885",
    });
  }

  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (this.mode === "battle") {
      for (const d of this.battleDrones) {
        if (Math.hypot(x - d.screenX, y - d.screenY) <= 36) {
          return { kind: "battle_drone", drone: d, x: d.screenX, y: d.screenY };
        }
      }
      for (const t of this.battleTargets) {
        if (Math.hypot(x - t.screenX, y - t.screenY) <= 40) {
          return { kind: "weak_point", target: t, x: t.screenX, y: t.screenY };
        }
      }
      return null;
    }

    if (this.leviathan && this.leviathan.hp > 0) {
      if (Math.hypot(x - this.leviathan.screenX, y - this.leviathan.screenY) <= 56) {
        return { kind: "leviathan", leviathan: this.leviathan, x: this.leviathan.screenX, y: this.leviathan.screenY };
      }
    }
    for (const c of this.chests) {
      if (Math.hypot(x - c.screenX, y - c.screenY) <= 32) {
        return { kind: "chest", chest: c, x: c.screenX, y: c.screenY };
      }
    }
    for (const r of this.raiders) {
      if (r.hp <= 0) continue;
      if (Math.hypot(x - r.screenX, y - r.screenY) <= 36) {
        return { kind: "raider", raider: r, x: r.screenX, y: r.screenY };
      }
    }
    for (const b of this.boats) {
      if (!b.supply || b.respawn > 0) continue;
      if (Math.hypot(x - b.screenX, y - b.screenY) <= 30) {
        return { kind: "boat", boat: b, x: b.screenX, y: b.screenY };
      }
    }

    // Front-to-back building & pier hit test
    for (let i = this.hitBoxes.length - 1; i >= 0; i--) {
      const hb = this.hitBoxes[i];
      if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
        return { kind: "building", building: hb.building };
      }
    }
    return null;
  }

  harvestBoat(boat, label = "+25g +10 XP") {
    const wasLegendary = boat.tier === "legendary";
    boat.respawn = wasLegendary ? 12 : 8.5;
    boat.tier = this._rollShipTier();
    this.spawnHarvestBurst(boat.screenX, boat.screenY, label, wasLegendary ? "#ff6ec7" : "#ffe270");
    if (wasLegendary) this.shake = Math.max(this.shake, 5);
  }

  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;
    this.revealAge += safeDt;
    const livingLook = this._look();
    if (livingLook && livingLook.rain > 0.04 && !(this.mode === "battle" && this.battle?.state?.bossPhase === 2)) {
      const sp = 0.8 + livingLook.storm * 0.6;
      for (const r of this.rainDrops) {
        r.y += r.speed * sp * safeDt;
        r.x -= r.speed * (0.15 + livingLook.wind * 0.3) * safeDt;
        if (r.y > 1.08) { r.y = -0.08; r.x = (r.x + 1.37) % 1; }
        if (r.x < -0.05) r.x += 1.1;
      }
    }

    // Smooth camera interpolation
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, safeDt * 11);
    this.panX += (this.targetPanX - this.panX) * Math.min(1, safeDt * 11);
    this.panY += (this.targetPanY - this.panY) * Math.min(1, safeDt * 11);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - safeDt * 24);
    if (this.cannonRecoil > 0) this.cannonRecoil = Math.max(0, this.cannonRecoil - safeDt * 4.5);
    if (this.fleetRecoil > 0) this.fleetRecoil = Math.max(0, this.fleetRecoil - safeDt * 4.2);

    // Interactive v5 Battle Weak-Point Reticles & Incoming Boss Drones
    if (this.mode === "battle" && this.battle?.state && !this.battle.state.done) {
      const bState = this.battle.state;
      this.weakPointTimer -= safeDt;
      if (this.weakPointTimer <= 0 && this.battleTargets.length < 1) {
        const spots = [
          { ox: -0.75, oy: -0.9, label: "Citadel Core" },
          { ox: 0.85, oy: -0.55, label: "Defense Turret" },
          { ox: -0.2, oy: -1.45, label: "Reactor Spire" },
          { ox: 0.45, oy: 0.15, label: "Ammo Depot" },
        ];
        const pick = spots[Math.floor(Math.random() * spots.length)];
        this.battleTargets.push({
          id: "wp-" + Math.random().toString(36).slice(2, 7),
          ox: pick.ox,
          oy: pick.oy,
          label: pick.label,
          age: 0,
          maxAge: 5.8,
          screenX: 0,
          screenY: 0,
        });
        this.weakPointTimer = 2.4;
        if (this.onWeakPointSpawn) this.onWeakPointSpawn();
      }
      for (let i = this.battleTargets.length - 1; i >= 0; i--) {
        this.battleTargets[i].age += safeDt;
        if (this.battleTargets[i].age >= this.battleTargets[i].maxAge) {
          this.battleTargets.splice(i, 1);
        }
      }

      const stageNum = bState.campaignStage?.stage || 0;
      const spawnsDrones = bState.isBoss || bState.bossPhase === 2 || stageNum >= 3;
      if (spawnsDrones) {
        this.droneTimer -= safeDt;
        const maxDrones = bState.bossPhase === 2 ? 2 : 1;
        if (this.droneTimer <= 0 && this.battleDrones.length < maxDrones) {
          this.battleDrones.push({
            id: "dr-" + Math.random().toString(36).slice(2, 7),
            t: 0,
            speed: bState.bossPhase === 2 ? 0.23 : 0.18,
            arcH: 48 + Math.random() * 34,
            wobble: Math.random() * Math.PI * 2,
            screenX: 0,
            screenY: 0,
          });
          this.droneTimer = bState.bossPhase === 2 ? 2.8 : 3.8;
        }
      }
      for (let i = this.battleDrones.length - 1; i >= 0; i--) {
        const d = this.battleDrones[i];
        d.t += d.speed * safeDt;
        if (d.t >= 1) {
          this.battleDrones.splice(i, 1);
          this.shake = Math.max(this.shake, 6);
          if (this.onDroneImpact) this.onDroneImpact(d);
        }
      }
    } else if (this.mode === "battle" && this.battle?.state?.done) {
      this.battleTargets = [];
      this.battleDrones = [];
    }

    for (const c of this.clouds) {
      c.x += c.speed * safeDt;
      if (c.x > 1.25) c.x = -0.25;
    }
    for (const b of this.birds) {
      b.angle += b.speed * safeDt;
      b.flap += safeDt * 7.5;
    }
    for (const f of this.snowflakes) {
      f.y += f.speed * safeDt;
      if (f.y > 1.05) f.y = -0.05;
    }
    for (const boat of this.boats) {
      boat.angle += boat.speed * safeDt;
      if (boat.respawn > 0) boat.respawn = Math.max(0, boat.respawn - safeDt);
    }
    for (const k of Object.keys(this.buildAnims)) {
      this.buildAnims[k] += safeDt;
      if (this.buildAnims[k] > 1.2) delete this.buildAnims[k];
    }
    if (this.levelUpFlash > 0) this.levelUpFlash = Math.max(0, this.levelUpFlash - safeDt);
    if (this.mode === "island" && this.island) {
      // Floating Golden Treasure Chests
      this.chestTimer -= safeDt;
      if (this.chestTimer <= 0) {
        this.spawnTreasureChest();
        this.chestTimer = 18 + Math.random() * 9;
      }
      for (let i = this.chests.length - 1; i >= 0; i--) {
        const c = this.chests[i];
        c.age += safeDt;
        c.angle += c.speed * safeDt;
        if (c.age >= c.maxAge) this.chests.splice(i, 1);
      }

      // Timed Abyssal Sea Leviathan Boss Event
      if (this.leviathan) {
        const lev = this.leviathan;
        lev.emerge = Math.min(1, lev.emerge + safeDt * 2.4);
        if (lev.hitFlash > 0) lev.hitFlash = Math.max(0, lev.hitFlash - safeDt);
        lev.angle += Math.sin(this.time * 0.7) * 0.04 * safeDt;
        lev.timeLeft = Math.max(0, lev.timeLeft - safeDt);
        if (lev.timeLeft <= 0 && lev.hp > 0) {
          const escaped = this.leviathan;
          this.leviathan = null;
          this.leviathanTimer = 46 + Math.random() * 14;
          if (this.onLeviathanEscape) this.onLeviathanEscape(escaped);
        }
      } else {
        this.leviathanTimer -= safeDt;
        if (this.leviathanTimer <= 0) {
          this.spawnLeviathan(this.commanderLevel);
        }
      }
      this.raiderTimer -= safeDt;
      if (this.raiderTimer <= 0) {
        this.spawnRaider();
        this.raiderTimer = (20 + Math.random() * 9) / Math.max(0.5, this.raiderPace || 1);
      }
      if (this.cannonCooldown > 0) this.cannonCooldown -= safeDt;
      for (let i = this.raiders.length - 1; i >= 0; i--) {
        const r = this.raiders[i];
        if (r.hitFlash > 0) r.hitFlash = Math.max(0, r.hitFlash - safeDt);
        if (r.dist > r.targetDist) {
          r.dist = Math.max(r.targetDist, r.dist - safeDt * 0.65);
          r.angle += safeDt * 0.14;
        } else {
          r.angle += safeDt * 0.24;
          r.fireTimer -= safeDt;
          if (r.fireTimer <= 0) {
            r.fireTimer = 3.2;
            this.homeShots.push({
              sx: r.screenX,
              sy: r.screenY - 6,
              ex: this._lastOrigin.x + (Math.random() - 0.5) * 44,
              ey: this._lastOrigin.y + (Math.random() - 0.5) * 20,
              age: 0,
              dur: 0.45,
              color: "#ff4757",
              enemy: true,
            });
            this.shake = Math.max(this.shake, 3.5);
            if (this.onRaiderPillage) this.onRaiderPillage(r);
          }
        }
      }
      if (this.cannonLevel > 0 && this.cannonCooldown <= 0) {
        if (this.leviathan && this.leviathan.hp > 0) {
          this.cannonCooldown = Math.max(0.65, 1.75 - this.cannonLevel * 0.2);
          this._damageLeviathan(14 + this.cannonLevel * 10, false);
        } else if (this.raiders.length > 0) {
          const target = this.raiders[0];
          if (target && target.dist < 7.8) {
            this.cannonCooldown = Math.max(0.65, 1.85 - this.cannonLevel * 0.22);
            this._damageRaider(target, 16 + this.cannonLevel * 10, false);
          }
        }
      }
      // Patrolling 3D Naval Fleet warships orbit island & engage raiders automatically!
      for (const ship of this.fleetShips) {
        ship.angle += ship.speed * safeDt;
        if (ship.fireCooldown > 0) ship.fireCooldown -= safeDt;
        if (this.leviathan && this.leviathan.hp > 0 && ship.fireCooldown <= 0) {
          const cd = ship.type === "gunboat" ? 1.15 : ship.type === "destroyer" ? 1.55 : 2.05;
          const dmg = ship.type === "gunboat" ? 12 + ship.level * 5 : ship.type === "destroyer" ? 22 + ship.level * 9 : 36 + ship.level * 14;
          const shotCol = ship.type === "dreadnought" ? "#c084fc" : ship.type === "destroyer" ? "#ffd85e" : "#56f0ff";
          ship.fireCooldown = Math.max(0.55, cd - ship.level * 0.09);
          this.homeShots.push({
            sx: ship.screenX || this._lastOrigin.x,
            sy: (ship.screenY || this._lastOrigin.y) - 8,
            ex: this.leviathan.screenX,
            ey: this.leviathan.screenY - 10,
            age: 0,
            dur: ship.type === "dreadnought" ? 0.34 : 0.25,
            color: shotCol,
            enemy: false,
          });
          this._damageLeviathan(dmg, false);
        } else if (this.raiders.length > 0 && ship.fireCooldown <= 0) {
          const target = this.raiders[0];
          if (target && target.dist < 8.4) {
            const cd = ship.type === "gunboat" ? 1.15 : ship.type === "destroyer" ? 1.55 : 2.05;
            const dmg = ship.type === "gunboat" ? 14 + ship.level * 5 : ship.type === "destroyer" ? 24 + ship.level * 9 : 40 + ship.level * 14;
            const shotCol = ship.type === "dreadnought" ? "#c084fc" : ship.type === "destroyer" ? "#ffd85e" : "#56f0ff";
            ship.fireCooldown = Math.max(0.55, cd - ship.level * 0.09);
            this.homeShots.push({
              sx: ship.screenX || this._lastOrigin.x,
              sy: (ship.screenY || this._lastOrigin.y) - 8,
              ex: target.screenX,
              ey: target.screenY - 6,
              age: 0,
              dur: ship.type === "dreadnought" ? 0.36 : 0.26,
              color: shotCol,
              enemy: false,
            });
            this._damageRaider(target, dmg, false);
          }
        }
      }
    } else if (this.mode === "battle" && this.battle?.state?.bossPhase === 2) {
      for (const r of this.rainDrops) {
        r.y += r.speed * safeDt;
        r.x -= r.speed * 0.22 * safeDt;
        if (r.y > 1.08) { r.y = -0.08; r.x = (r.x + 1.37) % 1; }
        if (r.x < -0.05) r.x += 1.1;
      }
      if (this.stormFlash > 0) this.stormFlash = Math.max(0, this.stormFlash - safeDt * 2.8);
      this.stormFlashTimer -= safeDt;
      if (this.stormFlashTimer <= 0) {
        this.stormFlash = 0.65;
        this.stormFlashTimer = 2.4 + Math.random() * 2.8;
      }
    }
    for (let i = this.homeShots.length - 1; i >= 0; i--) {
      const s = this.homeShots[i];
      s.age += safeDt;
      if (s.age >= s.dur) this.homeShots.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += safeDt;
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      if (!p.text) p.vy += 90 * safeDt;
      if (p.age >= p.dur) this.particles.splice(i, 1);
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const fx = this.fx[i];
      fx.age += safeDt;
      if (fx.age >= fx.dur) this.fx.splice(i, 1);
    }
  }

  render() {
    const canvas = this.canvas;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(260, canvas.clientWidth || 800);
    const h = Math.max(220, canvas.clientHeight || 500);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);
    this.renderToContext(ctx, w, h, { interactive: true });
    ctx.restore();
  }

  // Reusable for both live canvas and 1200x630 high-res postcards
  renderToContext(ctx, w, h, opts = {}) {
    const basePal = THEME_PALETTES[this.theme] || THEME_PALETTES.day;
    const look = this._look();
    const pal = look ? gradePalette(basePal, look, this.theme) : basePal;
    this._frameLook = look;
    const horizonY = computeHorizonY(w, h);
    this._horizonY = horizonY;

    ctx.save();
    if (this.shake > 0 && opts.interactive) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Atmospheric Sky & Celestial Bodies
    this._drawSky(ctx, w, h, horizonY, pal);

    // 2. Multi-layered Living Ocean
    this._drawOcean(ctx, w, h, horizonY, pal);

    // 3. Mode-specific world
    ctx.save();
    if (opts.interactive && this.shake > 0.2) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
    }
    if (this.mode === "battle" && this.battle) {
      this._drawBattleScene(ctx, w, h, pal);
    } else if (this.island) {
      this._drawSingleIsland(ctx, w, h, pal, opts);
    }
    ctx.restore();

    // 4. Foreground atmospheric details (birds, snow, particles)
    this._drawForegroundAtmosphere(ctx, w, h, pal, opts);

    // 5. Living Skies: night tint, fog banks, rain, lightning
    if (look) this._drawLivingWeather(ctx, w, h, horizonY, look);

    ctx.restore();
  }

  _drawSky(ctx, w, h, horizonY, pal) {
    const look = this._frameLook;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(0.62, pal.skyMid);
    skyGrad.addColorStop(1, pal.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 14);

    // Stars in Neon Night & Arctic Frost, and whenever the living sky is dark
    const starBase = this.theme === "neon" ? 0.9 : this.theme === "frost" ? 0.45 : 0;
    const starAmt = look ? Math.max(starBase * 0.6, look.night * (1 - look.cloud * 0.75) * (1 - look.fog * 0.8)) : starBase;
    if (starAmt > 0.03) {
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.1 + s.phase);
        ctx.fillStyle = "rgba(230, 245, 255," + (twinkle * starAmt).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(s.x * w, (s.y / 0.36) * (horizonY * 0.9), s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Aurora Borealis ribbons in Arctic Frost
    if (this.theme === "frost") {
      ctx.save();
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = horizonY * (0.26 + band * 0.2);
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= w; x += 28) {
          const wave = Math.sin(x * 0.006 + this.time * (0.5 + band * 0.15) + band) * 18;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(w, baseY + 42);
        ctx.lineTo(0, baseY + 42);
        ctx.closePath();
        const aGrad = ctx.createLinearGradient(0, baseY - 15, 0, baseY + 45);
        aGrad.addColorStop(0, "rgba(70, 255, 210, 0)");
        aGrad.addColorStop(0.45, band === 1 ? "rgba(110, 210, 255, 0.22)" : "rgba(75, 255, 200, 0.25)");
        aGrad.addColorStop(1, "rgba(110, 255, 220, 0)");
        ctx.fillStyle = aGrad;
        ctx.fill();
      }
      ctx.restore();
    }

    // Sun or Crescent Moon
    let celX = this.theme === "sunset" ? w * 0.74 : w * 0.8;
    let celY = this.theme === "sunset" ? horizonY - 16 : horizonY * 0.48;
    let showMoon = this.theme === "neon";
    let celAlpha = 1;
    if (look) {
      const body = celestialPosition(look, w, h, horizonY);
      celX = body.x;
      celY = body.y;
      showMoon = body.moon;
      celAlpha = body.alpha * (1 - look.cloud * 0.55) * (1 - look.fog * 0.7);
      this._celX = celX;
      if (celAlpha <= 0.02) {
        this._drawSkyClouds(ctx, w, h, horizonY, pal, look);
        return;
      }
      ctx.save();
      ctx.globalAlpha = celAlpha;
    }
    const glowR = this.theme === "sunset" ? 95 : 68;
    const halo = ctx.createRadialGradient(celX, celY, 6, celX, celY, glowR);
    halo.addColorStop(0, pal.sunGlow);
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(celX, celY, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (showMoon) {
      // Crisp Crescent Moon
      ctx.save();
      ctx.fillStyle = pal.sunColor;
      ctx.beginPath();
      ctx.arc(celX, celY, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.skyMid;
      ctx.beginPath();
      ctx.arc(celX + 8, celY - 5, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = pal.sunColor;
      ctx.beginPath();
      const lowSun = look ? Math.max(0, 1 - Math.max(0, look.elevation) / 0.35) : 0;
      ctx.arc(celX, celY, (this.theme === "sunset" ? 28 : 22) + lowSun * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (look) ctx.restore();

    this._drawSkyClouds(ctx, w, h, horizonY, pal, look);
  }

  _drawSkyClouds(ctx, w, h, horizonY, pal, look) {
    // Soft, multi-puff feathered translucent clouds (zero flat outlines)
    if (this.theme === "day" || this.theme === "sunset" || look) {
      const drawSoftPuff = (px, py, rx, ry, r, g, b, alpha) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ry / rx);
        const grad = ctx.createRadialGradient(0, -rx * 0.12, rx * 0.08, 0, 0, rx);
        grad.addColorStop(0, "rgba(" + r + "," + g + "," + b + "," + alpha.toFixed(3) + ")");
        grad.addColorStop(0.58, "rgba(" + r + "," + g + "," + b + "," + (alpha * 0.68).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      for (const c of this.clouds) {
        const cx = c.x * w;
        const fracY = clamp((c.y - 0.06) / 0.13, 0, 1);
        const cy = horizonY * (0.28 + fracY * 0.36);
        const s = c.scale * clamp(w / 1080, 0.55, 1.05);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);

        let cr = 255, cg = 255, cb = 255, baseAlpha = 0.58;
        let ur = 195, ug = 216, ub = 236;
        if (look) {
          const dark = Math.min(1, look.cloud * 0.65 + look.storm * 0.55);
          const warm = look.twilight * 0.65;
          cr = Math.round(clamp(255 - dark * 135 - look.night * 120 * (1 - dark) + warm * 25, 40, 255));
          cg = Math.round(clamp(255 - dark * 128 - look.night * 110 * (1 - dark) - warm * 28, 42, 255));
          cb = Math.round(clamp(255 - dark * 105 - look.night * 80 * (1 - dark) - warm * 58, 52, 255));
          ur = Math.round(cr * 0.82);
          ug = Math.round(cg * 0.84);
          ub = Math.round(Math.min(255, cb * 0.92));
          baseAlpha = 0.44 + look.cloud * 0.24;
        } else if (this.theme === "sunset") {
          cr = 255; cg = 218; cb = 186; baseAlpha = 0.48;
          ur = 196; ug = 128; ub = 148;
        }

        // Gentle shaded underside puffs
        drawSoftPuff(-16, 7, 30, 12, ur, ug, ub, baseAlpha * 0.45);
        drawSoftPuff(14, 8, 32, 12, ur, ug, ub, baseAlpha * 0.45);
        // Layered billowing translucent cloud puffs
        drawSoftPuff(-30, 3, 24, 13, cr, cg, cb, baseAlpha * 0.78);
        drawSoftPuff(-10, -4, 28, 17, cr, cg, cb, baseAlpha * 0.92);
        drawSoftPuff(14, -6, 32, 19, cr, cg, cb, baseAlpha * 0.95);
        drawSoftPuff(34, 2, 22, 13, cr, cg, cb, baseAlpha * 0.76);
        drawSoftPuff(2, 5, 36, 13, cr, cg, cb, baseAlpha * 0.82);
        // Sunlit top wisps
        drawSoftPuff(12, -11, 20, 9, 255, 252, 245, baseAlpha * 0.42);
        drawSoftPuff(-11, -8, 16, 8, 255, 252, 245, baseAlpha * 0.36);
        ctx.restore();
      }
      if (look && look.cloud > 0.45) {
        // Heavy cloud deck rolling in with rain and storms
        const cover = (look.cloud - 0.45) / 0.55;
        ctx.save();
        const deckH = horizonY * 1.02;
        const deck = ctx.createLinearGradient(0, 0, 0, deckH);
        const shade = Math.round(70 - look.storm * 35 - look.night * 30);
        deck.addColorStop(0, "rgba(" + shade + ", " + (shade + 6) + ", " + (shade + 18) + ", " + (cover * 0.78).toFixed(2) + ")");
        deck.addColorStop(1, "rgba(" + shade + ", " + (shade + 6) + ", " + (shade + 18) + ", 0)");
        ctx.fillStyle = deck;
        ctx.fillRect(0, 0, w, deckH);
        for (let i = 0; i < 7; i++) {
          const cx = (((i / 7) + this.time * (0.006 + look.wind * 0.012)) % 1.2 - 0.1) * w;
          const cy = horizonY * (0.22 + (i % 3) * 0.22);
          const rr = w * (0.09 + (i % 3) * 0.03);
          drawSoftPuff(cx, cy, rr, rr * 0.32, Math.max(20, shade - 10), Math.max(24, shade - 4), Math.max(34, shade + 8), cover * 0.46);
        }
        ctx.restore();
      }
    }
  }

  _drawOcean(ctx, w, h, horizonY, pal) {
    this._horizonY = horizonY;
    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    seaGrad.addColorStop(0, pal.seaTop);
    seaGrad.addColorStop(0.42, pal.seaMid);
    seaGrad.addColorStop(1, pal.seaDeep);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Soft atmospheric sea-mist horizon blend so sky melts naturally into distant ocean
    const mistCol = parseColor(pal.skyHorizon) || [184, 228, 249, 1];
    const mistTop = "rgba(" + Math.round(mistCol[0]) + "," + Math.round(mistCol[1]) + "," + Math.round(mistCol[2]) + ",0)";
    const mistPeak = "rgba(" + Math.round(mistCol[0]) + "," + Math.round(mistCol[1]) + "," + Math.round(mistCol[2]) + "," + (this.theme === "neon" ? "0.38" : "0.62") + ")";
    const mistLow = "rgba(" + Math.round(mistCol[0]) + "," + Math.round(mistCol[1]) + "," + Math.round(mistCol[2]) + "," + (this.theme === "neon" ? "0.14" : "0.22") + ")";
    const mist = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 42);
    mist.addColorStop(0, mistTop);
    mist.addColorStop(0.38, mistPeak);
    mist.addColorStop(0.64, mistLow);
    mist.addColorStop(1, mistTop);
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 26, w, 68);

    // Deep abyss vignette along bottom & side edges for depth
    const depthVig = ctx.createRadialGradient(w * 0.5, horizonY + (h - horizonY) * 0.35, w * 0.12, w * 0.5, h * 0.72, w * 0.75);
    depthVig.addColorStop(0, "rgba(64, 215, 225, 0.09)");
    depthVig.addColorStop(0.55, "rgba(0, 0, 0, 0)");
    depthVig.addColorStop(1, "rgba(2, 10, 28, 0.34)");
    ctx.fillStyle = depthVig;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Soft organic feathered sun/moon shimmer on the water (zero straight trapezoid edges)
    const celX = this._frameLook && this._celX != null ? this._celX : this.theme === "sunset" ? w * 0.74 : w * 0.8;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizonY, w, h - horizonY);
    ctx.clip();
    const cloudFade = this._frameLook ? Math.max(0.18, 1 - this._frameLook.cloud * 0.68) : 1;
    const isWarm = this.theme === "sunset" || (this._frameLook && this._frameLook.twilight > 0.3);
    const isNight = this.theme === "neon" || (this._frameLook && this._frameLook.night > 0.45);
    const rgb = isWarm ? "255, 206, 140" : isNight ? "136, 220, 255" : "255, 249, 220";

    // Feathered horizon-surface glow
    ctx.save();
    ctx.translate(celX, horizonY + 14);
    ctx.scale(2.1, 0.65);
    const topGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 78);
    topGlow.addColorStop(0, "rgba(" + rgb + "," + (0.28 * cloudFade).toFixed(3) + ")");
    topGlow.addColorStop(0.52, "rgba(" + rgb + "," + (0.11 * cloudFade).toFixed(3) + ")");
    topGlow.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = topGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft deep-water diffuse reflection aura
    ctx.save();
    ctx.translate(celX, horizonY + (h - horizonY) * 0.32);
    ctx.scale(0.85, 1.55);
    const midGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, (h - horizonY) * 0.34);
    midGlow.addColorStop(0, "rgba(" + rgb + "," + (0.12 * cloudFade).toFixed(3) + ")");
    midGlow.addColorStop(0.6, "rgba(" + rgb + "," + (0.04 * cloudFade).toFixed(3) + ")");
    midGlow.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = midGlow;
    ctx.beginPath();
    ctx.arc(0, 0, (h - horizonY) * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Organic feathered horizontal wave glints
    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      const y = horizonY + 5 + Math.pow(t, 1.25) * (h - horizonY - 16);
      const spread = 16 + t * 58;
      const waveX = Math.sin(this.time * 1.9 + i * 1.45) * (6 + t * 18) + Math.cos(this.time * 1.1 + i * 2.1) * (4 + t * 10);
      const segW = spread * (0.32 + 0.68 * Math.abs(Math.sin(this.time * 1.5 + i * 0.92)));
      const x0 = celX + waveX - segW * 0.5;
      const x1 = x0 + segW;
      const alpha = cloudFade * (1 - t * 0.62) * (i % 3 === 0 ? 0.52 : 0.30);
      const g = ctx.createLinearGradient(x0, y, x1, y);
      g.addColorStop(0, "rgba(" + rgb + ",0)");
      g.addColorStop(0.5, "rgba(" + rgb + "," + alpha.toFixed(3) + ")");
      g.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(x0, y, segW, 1.3 + t * 1.6);
    }
    ctx.restore();

    // Rolling ocean swells + translucent white-cap wave crests
    ctx.lineWidth = 1.3;
    for (let row = 0; row < 14; row++) {
      const frac = row / 14;
      const y = horizonY + 14 + Math.pow(frac, 1.08) * (h - horizonY - 18);
      ctx.strokeStyle =
        this.theme === "neon"
          ? "rgba(80, 225, 255," + (0.05 + frac * 0.09).toFixed(2) + ")"
          : "rgba(210, 244, 255," + (0.05 + frac * 0.1).toFixed(2) + ")";
      ctx.beginPath();
      for (let x = 0; x <= w; x += 40) {
        const dy = Math.sin(x * 0.016 + this.time * (1.0 + frac * 0.6) + row * 1.5) * (1.8 + frac * 3.2);
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();

      if (row >= 3 && row % 2 === 1) {
        const crestX = ((row * 197 + this.time * (18 + frac * 14)) % (w + 120)) - 60;
        const crestY = y + Math.sin(crestX * 0.016 + this.time * (1.0 + frac * 0.6) + row * 1.5) * (1.8 + frac * 3.2);
        const crestW = 14 + frac * 22;
        ctx.strokeStyle = "rgba(235, 252, 255," + (0.14 + frac * 0.14).toFixed(2) + ")";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(crestX - crestW * 0.5, crestY);
        ctx.quadraticCurveTo(crestX, crestY - 2.4, crestX + crestW * 0.5, crestY + 0.5);
        ctx.stroke();
        ctx.lineWidth = 1.3;
      }
    }

    // Floating ice floes in Arctic Frost
    if (this.theme === "frost") {
      ctx.fillStyle = "rgba(225, 248, 255, 0.72)";
      const floes = [
        [0.12, 0.62, 26], [0.88, 0.58, 30], [0.18, 0.84, 34], [0.82, 0.82, 28],
      ];
      for (let i = 0; i < floes.length; i++) {
        const [fx, fy, r] = floes[i];
        const x = fx * w + Math.sin(this.time * 0.4 + i) * 10;
        const y = fy * h + Math.cos(this.time * 0.5 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.lineTo(x - r * 0.3, y - r * 0.34);
        ctx.lineTo(x + r * 0.6, y - r * 0.24);
        ctx.lineTo(x + r, y + r * 0.12);
        ctx.lineTo(x + r * 0.2, y + r * 0.38);
        ctx.lineTo(x - r * 0.7, y + r * 0.22);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _project(gx, gy, size, originX, originY, tw, th) {
    let rx = gx;
    let ry = gy;
    const s = size - 1;
    if (this.rotation === 1) { rx = s - gy; ry = gx; }
    else if (this.rotation === 2) { rx = s - gx; ry = s - gy; }
    else if (this.rotation === 3) { rx = gy; ry = s - gx; }
    const cx = (size - 1) / 2;
    const dx = rx - cx;
    const dy = ry - cx;
    return {
      x: originX + (dx - dy) * (tw * 0.5),
      y: originY + (dx + dy) * (th * 0.5),
      depth: rx + ry,
    };
  }

  _drawSingleIsland(ctx, w, h, pal, opts) {
    const island = this.island;
    const baseScale = Math.min(w / 840, h / 560);
    const z = opts.interactive ? this.zoom : 1.05;
    const tw = 56 * baseScale * z;
    const th = 28 * baseScale * z;
    const originX = w * 0.5 + (opts.interactive ? this.panX : 0);
    const originY = h * 0.63 + (opts.interactive ? this.panY : 0);

    if (opts.interactive) {
      this.hitBoxes = [];
      this._lastOrigin = { x: originX, y: originY, tw, th };
      const s = island.size - 1;
      const corners = [
        this._project(0, 0, island.size, originX, originY, tw, th).y,
        this._project(s, 0, island.size, originX, originY, tw, th).y,
        this._project(0, s, island.size, originX, originY, tw, th).y,
        this._project(s, s, island.size, originX, originY, tw, th).y,
      ];
      this._lastIslandBackY = Math.min(...corners);
    }

    // Expanding water ripple on island reveal
    if (this.revealAge < 1.6) {
      const p = this.revealAge / 1.6;
      ctx.save();
      ctx.strokeStyle = "rgba(180, 245, 255," + ((1 - p) * 0.55).toFixed(2) + ")";
      ctx.lineWidth = 2.5 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(originX, originY + th * 0.5, tw * (2.5 + p * 4.5), th * (2.5 + p * 4.5), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Back boats, warships, chests & raiders (behind island)
    this._drawBoats(ctx, island.size, originX, originY, tw, th, pal, false);
    this._drawFleetShips(ctx, island.size, originX, originY, tw, th, false);
    if (opts.interactive) {
      this._drawChests(ctx, island.size, originX, originY, tw, th, false);
      this._drawRaiders(ctx, island.size, originX, originY, tw, th, false);
    }

    // Draw full island (terrain, piers, bridges, trees, buildings)
    this._drawIslandBody(ctx, island, this.metrics, originX, originY, tw, th, pal, {
      interactive: !!opts.interactive,
      revealAge: opts.interactive ? this.revealAge : 10,
      selectedId: this.selectedId,
      hoverId: this.hoverId,
    });

    // Front boats, warships, chests, Leviathan & raiders (in front of island)
    this._drawBoats(ctx, island.size, originX, originY, tw, th, pal, true);
    this._drawFleetShips(ctx, island.size, originX, originY, tw, th, true);
    if (opts.interactive) {
      this._drawChests(ctx, island.size, originX, originY, tw, th, true);
      this._drawLeviathan(ctx, island.size, originX, originY, tw, th);
      this._drawRaiders(ctx, island.size, originX, originY, tw, th, true);
      this._drawHomeShots(ctx);
      if (this.levelUpFlash > 0) {
        const p = 1 - this.levelUpFlash / 1.6;
        ctx.save();
        ctx.strokeStyle = "rgba(255, 226, 102," + ((1 - p) * 0.85).toFixed(2) + ")";
        ctx.lineWidth = 4 * (1 - p * 0.6);
        ctx.beginPath();
        ctx.ellipse(originX, originY - 12, tw * (1.2 + p * 4.2), th * (1.2 + p * 4.2), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawIslandBody(ctx, island, metrics, originX, originY, tw, th, pal, cfg) {
    const size = island.size;
    const arch = island.archetype || "harbor-outpost";
    const tileAt = (x, y) => (x >= 0 && y >= 0 && x < size && y < size ? island.tiles[y * size + x] : null);

    // 1. Multi-layered turquoise shallow reef shelf clipped strictly below the ocean horizon
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    const reefY = originY + th * 0.55;
    const outerReef = ctx.createRadialGradient(originX, reefY, tw * 0.9, originX, reefY, tw * 4.4);
    if (arch === "program-titan") {
      outerReef.addColorStop(0, "rgba(0, 238, 255, 0.36)");
      outerReef.addColorStop(0.5, "rgba(18, 155, 210, 0.18)");
      outerReef.addColorStop(1, "rgba(0, 120, 190, 0)");
    } else {
      outerReef.addColorStop(0, "rgba(52, 235, 214, 0.42)");
      outerReef.addColorStop(0.45, "rgba(26, 190, 194, 0.22)");
      outerReef.addColorStop(0.78, "rgba(16, 120, 158, 0.08)");
      outerReef.addColorStop(1, "rgba(10, 60, 110, 0)");
    }
    ctx.fillStyle = outerReef;
    ctx.beginPath();
    ctx.ellipse(originX, reefY, tw * 4.4, th * 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Sort all tiles back-to-front by rotated depth
    const sortedTiles = island.tiles
      .map((t) => ({ t, p: this._project(t.x, t.y, size, originX, originY, tw, th) }))
      .sort((a, b) => a.p.depth - b.p.depth);

    // 2. Animated coastal surf & foam rings on shallows/canal
    const foamPulse = 0.5 + 0.5 * Math.sin(this.time * 2.3);
    for (const { t, p } of sortedTiles) {
      if (t.kind === "shallows" || t.kind === "canal") {
        ctx.save();
        ctx.fillStyle = t.kind === "canal"
          ? (this.theme === "neon" ? "rgba(18, 95, 145, 0.72)" : "rgba(38, 178, 212, 0.65)")
          : "rgba(96, 224, 232, " + (0.14 + foamPulse * 0.09).toFixed(2) + ")";
        this._diamondPath(ctx, p.x, p.y, tw * 0.52, th * 0.52);
        ctx.fill();
        ctx.restore();
      }
    }

    // Build lookup maps for entities per tile
    const bMap = new Map();
    for (const b of island.buildings) bMap.set(b.x + "," + b.y, b);
    const treeMap = new Map();
    for (const tr of island.trees || []) treeMap.set(tr.x + "," + tr.y, tr);
    const bridgeMap = new Map();
    for (const br of island.bridges || []) bridgeMap.set(br.x + "," + br.y, br);
    const pierMap = new Map();
    for (const pr of island.piers || []) pierMap.set(pr.x + "," + pr.y, pr);

    // 3. Draw terrain tiles + entities in strict painter's order (back-to-front)
    for (const { t, p } of sortedTiles) {
      const key = t.x + "," + t.y;
      const elevPx = t.elevation * th * 0.68;

      // Pier on water tile
      const pier = pierMap.get(key);
      if (pier) {
        this._drawPier(ctx, pier, p.x, p.y, tw, th, pal, cfg);
      }

      // Bridge spanning inland canal tile
      const bridge = bridgeMap.get(key);
      if (bridge) {
        this._drawBridge(ctx, bridge, p.x, p.y, tw, th, pal, cfg);
      }

      if (!t.land) continue;

      // Subtle coastline foam shimmer where land meets water
      const touchesWater =
        !tileAt(t.x + 1, t.y)?.land ||
        !tileAt(t.x - 1, t.y)?.land ||
        !tileAt(t.x, t.y + 1)?.land ||
        !tileAt(t.x, t.y - 1)?.land;
      if (touchesWater) {
        ctx.save();
        const tileWave = 0.5 + 0.5 * Math.sin(this.time * 2.6 + t.x * 0.9 + t.y * 0.7);
        ctx.fillStyle = "rgba(72, 240, 226," + (0.2 + tileWave * 0.14).toFixed(2) + ")";
        this._diamondPath(ctx, p.x, p.y + th * 0.34, tw * 0.62, th * 0.62);
        ctx.fill();
        ctx.strokeStyle = "rgba(240, 252, 255," + (0.48 + tileWave * 0.35).toFixed(2) + ")";
        ctx.lineWidth = 2.4;
        const expand1 = 1.05 + tileWave * 0.09;
        this._diamondPath(ctx, p.x, p.y + th * 0.28, tw * 0.51 * expand1, th * 0.51 * expand1);
        ctx.stroke();
        ctx.strokeStyle = "rgba(210, 248, 255," + ((1 - tileWave) * 0.34).toFixed(2) + ")";
        ctx.lineWidth = 1.4;
        const expand2 = 1.14 + (1 - tileWave) * 0.12;
        this._diamondPath(ctx, p.x, p.y + th * 0.35, tw * 0.52 * expand2, th * 0.52 * expand2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw sculpted terrain block
      this._drawTerrainTile(ctx, t, p.x, p.y, tw, th, elevPx, pal, arch);

      // Draw tree on tile
      const tree = treeMap.get(key);
      if (tree) {
        this._drawTree(ctx, tree, p.x, p.y - elevPx, tw, th, pal);
      }

      // Draw building on tile (with staggered spring pop-in on reveal)
      const building = bMap.get(key);
      if (building) {
        const delay = building.type === "citadel" ? 0.05 : 0.14 + ((building.x + building.y) % 7) * 0.05;
        const rawT = clamp((cfg.revealAge - delay) / 0.55, 0, 1);
        const popScale = rawT >= 1 ? 1 : Math.max(0.01, easeOutBack(rawT));
        ctx.save();
        ctx.translate(p.x, p.y - elevPx);
        ctx.scale(1, popScale);
        this._drawBuilding(ctx, building, 0, 0, tw, th, pal, metrics, cfg);
        ctx.restore();

        if (cfg.interactive) {
          const hitH = building.type === "citadel" ? tw * 1.45 : building.type === "tower" ? tw * 1.15 : tw * 0.8;
          this.hitBoxes.push({
            x: p.x - tw * 0.42,
            y: p.y - elevPx - hitH,
            w: tw * 0.84,
            h: hitH + th * 0.35,
            building,
          });
        }
      }
    }
  }

  _diamondPath(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx + rx, cy);
    ctx.lineTo(cx, cy + ry);
    ctx.lineTo(cx - rx, cy);
    ctx.closePath();
  }

  _drawTerrainTile(ctx, tile, x, y, tw, th, elevPx, pal, arch) {
    const hw = tw * 0.505;
    const hh = th * 0.505;
    const topY = y - elevPx;

    let topColor = pal.grassTop;
    let leftColor = pal.cliffLeft;
    let rightColor = pal.cliffRight;

    if (tile.kind === "raft") {
      // Hand-lashed wooden driftwood raft logs
      topColor = "#a87948";
      leftColor = "#754f2b";
      rightColor = "#593a1e";
    } else if (tile.kind === "obsidian" || tile.kind === "circuit" || tile.kind === "core-pad") {
      topColor = tile.kind === "core-pad" ? "#1e3454" : pal.obsidianTop;
      leftColor = pal.obsidianLeft;
      rightColor = pal.obsidianRight;
    } else if (tile.kind === "marble" || tile.kind === "terrace") {
      topColor = pal.marbleTop;
      leftColor = pal.marbleLeft;
      rightColor = pal.marbleRight;
    } else if (tile.kind === "sand" || tile.kind === "quay") {
      topColor = tile.kind === "quay" ? pal.stoneTop : pal.sandTop;
      leftColor = tile.kind === "quay" ? pal.stoneLeft : pal.sandLeft;
      rightColor = tile.kind === "quay" ? pal.stoneRight : pal.sandRight;
    } else if (tile.kind === "plaza" || tile.kind === "stone") {
      topColor = pal.stoneTop;
      leftColor = pal.stoneLeft;
      rightColor = pal.stoneRight;
    } else {
      leftColor = tile.elevation > 1.5 ? pal.cliffLeft : pal.grassLeft;
      rightColor = tile.elevation > 1.5 ? pal.cliffRight : pal.grassRight;
    }

    const baseDrop = Math.max(8, elevPx + th * 0.36);

    // Left cliff face with stratified basalt depth gradient
    const leftGrad = ctx.createLinearGradient(x - hw, topY, x - hw, topY + hh + baseDrop);
    leftGrad.addColorStop(0, leftColor);
    leftGrad.addColorStop(0.55, rightColor);
    leftGrad.addColorStop(1, "#1e2736");
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x, topY + hh);
    ctx.lineTo(x, topY + hh + baseDrop);
    ctx.lineTo(x - hw, topY + baseDrop);
    ctx.closePath();
    ctx.fill();

    // Right cliff face with deeper shadow & wet waterline base
    const rightGrad = ctx.createLinearGradient(x + hw, topY, x + hw, topY + hh + baseDrop);
    rightGrad.addColorStop(0, rightColor);
    rightGrad.addColorStop(0.6, "#242e3f");
    rightGrad.addColorStop(1, "#121a28");
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(x + hw, topY);
    ctx.lineTo(x, topY + hh);
    ctx.lineTo(x, topY + hh + baseDrop);
    ctx.lineTo(x + hw, topY + baseDrop);
    ctx.closePath();
    ctx.fill();

    // Sculpted basalt rock crevices & stratified cliff ledges
    if (tile.kind !== "raft") {
      ctx.save();
      ctx.strokeStyle = "rgba(10, 16, 28, 0.34)";
      ctx.lineWidth = 1;
      const ledgeY = baseDrop * 0.44;
      ctx.beginPath();
      ctx.moveTo(x - hw, topY + ledgeY);
      ctx.lineTo(x, topY + hh + ledgeY);
      ctx.lineTo(x + hw, topY + ledgeY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - hw * 0.52, topY + hh * 0.52 + 2);
      ctx.lineTo(x - hw * 0.48, topY + hh * 0.52 + baseDrop * 0.85);
      ctx.moveTo(x + hw * 0.48, topY + hh * 0.48 + 2);
      ctx.lineTo(x + hw * 0.54, topY + hh * 0.48 + baseDrop * 0.82);
      ctx.stroke();
      ctx.fillStyle = "rgba(6, 20, 40, 0.32)";
      ctx.beginPath();
      ctx.moveTo(x - hw, topY + baseDrop - 3.5);
      ctx.lineTo(x, topY + hh + baseDrop - 3.5);
      ctx.lineTo(x + hw, topY + baseDrop - 3.5);
      ctx.lineTo(x + hw, topY + baseDrop);
      ctx.lineTo(x, topY + hh + baseDrop);
      ctx.lineTo(x - hw, topY + baseDrop);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle per-tile organic shade variation so sand/grass feel natural, not plastic clones
    const isNatural = tile.kind === "sand" || tile.kind === "grass" || (!tile.kind || tile.kind === "land");
    const tileSeed = (((tile.x || 0) * 37 + (tile.y || 0) * 17) % 11) / 11 - 0.5;
    const variedTop = isNatural ? scaleColor(topColor, 1 + tileSeed * 0.065) : topColor;
    const variedLow = isNatural ? scaleColor(leftColor, 1 + tileSeed * 0.045) : leftColor;

    // Top diamond with subtle gradient shading
    const tGrad = ctx.createLinearGradient(x - hw, topY - hh, x + hw, topY + hh);
    tGrad.addColorStop(0, variedTop);
    tGrad.addColorStop(1, isNatural ? mixColors(variedTop, variedLow, 0.52) : variedLow);
    ctx.fillStyle = tile.kind === "raft" ? topColor : tGrad;
    this._diamondPath(ctx, x, topY, hw, hh);
    ctx.fill();

    // Subtle organic surface texture on natural sand & grass tiles
    if (isNatural && tw > 22) {
      ctx.save();
      if (tile.kind === "sand") {
        ctx.strokeStyle = "rgba(255, 246, 214, 0.16)";
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x - hw * 0.34, topY + tileSeed * hh * 0.3);
        ctx.quadraticCurveTo(x, topY + (tileSeed * 0.3 - 0.14) * hh, x + hw * 0.32, topY + tileSeed * hh * 0.25);
        ctx.stroke();
      } else {
        ctx.fillStyle = tileSeed > 0 ? "rgba(255, 255, 230, 0.08)" : "rgba(18, 52, 26, 0.09)";
        ctx.beginPath();
        ctx.ellipse(x + tileSeed * hw * 0.45, topY - tileSeed * hh * 0.3, hw * 0.24, hh * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft sunlit bevel edge highlight (crisp for tech/marble, gentle for natural terrain)
    ctx.strokeStyle = tile.kind === "circuit" || tile.kind === "core-pad"
      ? pal.circuitGlow
      : isNatural ? "rgba(255, 252, 232, 0.12)" : "rgba(255, 252, 232, 0.22)";
    ctx.lineWidth = tile.kind === "core-pad" ? 1.5 : isNatural ? 0.75 : 0.95;
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x, topY - hh);
    ctx.lineTo(x + hw, topY);
    ctx.stroke();
    ctx.strokeStyle = isNatural ? "rgba(12, 22, 38, 0.07)" : "rgba(12, 22, 38, 0.14)";
    ctx.lineWidth = isNatural ? 0.55 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x, topY + hh);
    ctx.lineTo(x + hw, topY);
    ctx.stroke();

    // Program Titan glowing circuit traces on top
    if (arch === "program-titan" && (tile.kind === "circuit" || tile.kind === "core-pad")) {
      ctx.strokeStyle = pal.circuitGlow;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - hw * 0.45, topY);
      ctx.lineTo(x, topY - hh * 0.45);
      ctx.lineTo(x + hw * 0.45, topY);
      ctx.stroke();
    }

    // Castaway Raft timber planks
    if (tile.kind === "raft") {
      ctx.strokeStyle = "rgba(60, 35, 14, 0.55)";
      ctx.lineWidth = 1.2;
      for (let i = -2; i <= 2; i++) {
        const off = i * 0.28;
        ctx.beginPath();
        ctx.moveTo(x - hw * 0.7 + off * hw * 0.4, topY + off * hh * 0.7);
        ctx.lineTo(x + hw * 0.7 + off * hw * 0.4, topY - hh * 0.35 + off * hh * 0.7);
        ctx.stroke();
      }
    }

    // Whale Palace gilded terrace trim
    if (arch === "whale-palace" && tile.kind === "marble") {
      ctx.strokeStyle = "rgba(245, 196, 67, 0.52)";
      ctx.lineWidth = 1.1;
      this._diamondPath(ctx, x, topY, hw * 0.82, hh * 0.82);
      ctx.stroke();
    }
  }

  _drawIsoBox(ctx, x, y, w, d, h, topCol, leftCol, rightCol) {
    // Left face
    ctx.fillStyle = leftCol;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.lineTo(x, y + d);
    ctx.lineTo(x, y + d - h);
    ctx.lineTo(x - w, y - h);
    ctx.closePath();
    ctx.fill();

    // Right face
    ctx.fillStyle = rightCol;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + d);
    ctx.lineTo(x, y + d - h);
    ctx.lineTo(x + w, y - h);
    ctx.closePath();
    ctx.fill();

    // Top face
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.moveTo(x, y - d - h);
    ctx.lineTo(x + w, y - h);
    ctx.lineTo(x, y + d - h);
    ctx.lineTo(x - w, y - h);
    ctx.closePath();
    ctx.fill();
  }

  _drawBuilding(ctx, b, x, y, tw, th, pal, metrics, cfg) {
    const isSelected = cfg.selectedId === b.id;
    const isHover = cfg.hoverId === b.id;

    // Ground ambient occlusion shadow
    ctx.fillStyle = pal.ambientShadow;
    ctx.beginPath();
    ctx.ellipse(x + tw * 0.06, y + th * 0.05, tw * 0.36, th * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();

    // Selection / hover halo ring
    if (isSelected || isHover) {
      ctx.save();
      ctx.strokeStyle = isSelected ? "#ffe169" : "#70f5ff";
      ctx.lineWidth = isSelected ? 2.5 : 1.8;
      this._diamondPath(ctx, x, y, tw * 0.44, th * 0.44);
      ctx.stroke();
      ctx.restore();
    }

    if (b.type === "citadel") {
      this._drawCitadel(ctx, b, x, y, tw, th, pal);
    } else if (b.type === "lighthouse") {
      this._drawLighthouse(ctx, b, x, y, tw, th, pal, metrics);
    } else if (b.type === "tower") {
      this._drawTower(ctx, b, x, y, tw, th, pal);
    } else if (b.type === "market") {
      this._drawMarket(ctx, b, x, y, tw, th, pal);
    } else if (b.type === "house") {
      this._drawVilla(ctx, b, x, y, tw, th, pal);
    } else if (b.type === "shield") {
      this._drawShieldPylon(ctx, x, y, tw, th, pal);
    } else if (b.type === "repair") {
      this._drawRepairYard(ctx, x, y, tw, th, pal);
    } else if (b.type === "villa") {
      this._drawVilla(ctx, b, x, y, tw, th, pal);
    } else if (b.type && b.type.startsWith("built_")) {
      const animAge = this.buildAnims[b.id];
      const rise = animAge != null ? Math.min(1, animAge / 0.45) : 1;
      const ease = 1 - Math.pow(1 - rise, 3);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(0.65 + 0.35 * ease, 0.25 + 0.75 * ease);
      ctx.translate(-x, -y);
      if (b.type === "built_cannon") this._drawBuiltCannon(ctx, b, x, y, tw, th, pal);
      else if (b.type === "built_bastion") this._drawBuiltBastion(ctx, b, x, y, tw, th, pal);
      else if (b.type === "built_harbor") this._drawBuiltHarbor(ctx, b, x, y, tw, th, pal);
      else if (b.type === "built_spire") this._drawBuiltSpire(ctx, b, x, y, tw, th, pal);
      else if (b.type === "built_vault") this._drawBuiltVault(ctx, b, x, y, tw, th, pal);
      ctx.restore();
      if (cfg.interactive && (isHover || isSelected)) {
        ctx.save();
        ctx.font = "800 " + Math.max(9, Math.round(tw * 0.2)) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        const ly = y - tw * (0.98 + b.level * 0.12);
        ctx.fillStyle = "rgba(8, 15, 32, 0.84)";
        ctx.beginPath();
        ctx.roundRect(x - 16, ly - 10, 32, 13, 6);
        ctx.fill();
        ctx.strokeStyle = "#f7c948";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = "#ffe580";
        ctx.fillText("Lv " + b.level, x, ly);
        ctx.restore();
      }
    }
  }

  _drawBuiltCannon(ctx, b, x, y, tw, th, pal) {
    const lv = b.level || 1;
    const bw = tw * (0.35 + lv * 0.025);
    const bh = th * (0.31 + lv * 0.02);
    this._drawIsoBox(ctx, x, y, bw, bh, tw * (0.26 + lv * 0.045), "#9fb0c4", "#6d7d92", "#4f5d70");
    const ty = y - tw * (0.28 + lv * 0.045);
    ctx.fillStyle = lv >= 4 ? "#d4a634" : "#3a485c";
    ctx.beginPath();
    ctx.ellipse(x, ty, bw * 0.68, bh * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lv >= 3 ? "#ffe169" : "#9db4ce";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    let aim = Math.sin(this.time * 1.1) * 0.45 - 0.3;
    if (this.raiders.length > 0 && this.mode === "island") {
      aim = Math.atan2(this.raiders[0].screenY - ty, this.raiders[0].screenX - x);
    }
    if (this.mode === "battle") aim = -0.18;
    const recoilPx = this.cannonRecoil * tw * 0.14;
    const barrels = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
    const len = Math.max(tw * 0.28, tw * (0.42 + lv * 0.06) - recoilPx);
    for (let i = 0; i < barrels; i++) {
      const off = (i - (barrels - 1) / 2) * 4.4;
      const bx1 = x + Math.cos(aim + Math.PI / 2) * off - Math.cos(aim) * recoilPx * 0.5;
      const by1 = ty - 3 + Math.sin(aim + Math.PI / 2) * off - Math.sin(aim) * recoilPx * 0.3;
      const bx2 = bx1 + Math.cos(aim) * len;
      const by2 = by1 + Math.sin(aim) * len * 0.65 - 3;
      ctx.strokeStyle = lv >= 4 ? "#ffda6b" : "#1e2736";
      ctx.lineWidth = 4.2 + (lv >= 3 ? 1 : 0);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx1, by1);
      ctx.lineTo(bx2, by2);
      ctx.stroke();
      if (this.cannonRecoil > 0.55) {
        this._drawMuzzleFlash(ctx, bx2, by2, tw * 0.16 * this.cannonRecoil, "#fff0a0");
      } else if (lv >= 3) {
        ctx.fillStyle = "#ff8c3a";
        ctx.beginPath();
        ctx.arc(bx2, by2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawBuiltBastion(ctx, b, x, y, tw, th, pal) {
    const lv = b.level || 1;
    const h = tw * (0.4 + lv * 0.1);
    this._drawIsoBox(ctx, x, y, tw * 0.36, th * 0.32, tw * 0.2, "#d4e6f7", "#8ba6c4", "#5c7594");
    const bob = Math.sin(this.time * 3.2) * 3;
    const cy = y - h + bob;
    const aura = ctx.createRadialGradient(x, cy, 2, x, cy, tw * (0.44 + lv * 0.06));
    aura.addColorStop(0, "rgba(100, 255, 240, 0.78)");
    aura.addColorStop(1, "rgba(60, 200, 255, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, cy, tw * (0.44 + lv * 0.06), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lv >= 4 ? "#a8fff8" : "#5beeff";
    ctx.beginPath();
    ctx.moveTo(x, cy - tw * (0.26 + lv * 0.03));
    ctx.lineTo(x + tw * 0.16, cy);
    ctx.lineTo(x, cy + tw * 0.22);
    ctx.lineTo(x - tw * 0.16, cy);
    ctx.closePath();
    ctx.fill();
    // Shimmering holographic hex shield dome
    ctx.save();
    const hexR = tw * (0.38 + lv * 0.035);
    const hexPulse = 0.45 + 0.35 * Math.sin(this.time * 3.4);
    ctx.strokeStyle = lv >= 4
      ? "rgba(255, 232, 128," + hexPulse.toFixed(2) + ")"
      : "rgba(96, 248, 255," + hexPulse.toFixed(2) + ")";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const ang = this.time * 0.8 + (k / 6) * Math.PI * 2;
      const hx = x + Math.cos(ang) * hexR;
      const hy = cy + Math.sin(ang) * hexR * 0.62;
      if (k === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = lv >= 4 ? "rgba(255, 232, 128, 0.85)" : "rgba(112, 245, 255, 0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, cy, tw * 0.32, th * 0.24, Math.sin(this.time * 2) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawBuiltHarbor(ctx, b, x, y, tw, th, pal) {
    const lv = b.level || 1;
    this._drawIsoBox(ctx, x, y, tw * 0.36, th * 0.33, tw * (0.26 + lv * 0.04), "#e8b96a", "#b57c3a", "#855625");
    this._drawIsoBox(ctx, x, y - tw * (0.26 + lv * 0.04), tw * 0.38, th * 0.35, tw * 0.09, "#29b5a8", "#1d8c82", "#14665f");
    const cy = y - tw * (0.35 + lv * 0.04);
    ctx.strokeStyle = "#f2c95c";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.1, cy);
    ctx.lineTo(x - tw * 0.1, cy - tw * (0.34 + lv * 0.05));
    ctx.lineTo(x + tw * (0.25 + lv * 0.04), cy - tw * (0.25 + lv * 0.04));
    ctx.stroke();
    const swing = Math.sin(this.time * 2.5) * 2.5;
    const hx = x + tw * (0.23 + lv * 0.04) + swing;
    const hy = cy - tw * 0.08;
    ctx.strokeStyle = "rgba(255,240,190,0.85)";
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + tw * (0.23 + lv * 0.04), cy - tw * (0.25 + lv * 0.04));
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.fillStyle = "#ffd859";
    ctx.fillRect(hx - 4.5, hy, 9, 8);
    // Floating golden coins rising above Trade Harbor
    ctx.save();
    for (let c = 0; c < Math.min(3, lv + 1); c++) {
      const age = (this.time * 0.55 + c * 0.33) % 1;
      const coinX = x + Math.sin(this.time * 2.2 + c * 2.1) * tw * 0.16;
      const coinY = cy - tw * 0.15 - age * tw * 0.42;
      ctx.globalAlpha = Math.sin(age * Math.PI) * 0.9;
      ctx.fillStyle = "#ffd84d";
      ctx.beginPath();
      ctx.ellipse(coinX, coinY, 3.2 * (0.5 + 0.5 * Math.abs(Math.cos(this.time * 5 + c))), 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff5b8";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBuiltSpire(ctx, b, x, y, tw, th, pal) {
    const lv = b.level || 1;
    const h = tw * (0.58 + lv * 0.12);
    this._drawIsoBox(ctx, x, y, tw * 0.25, th * 0.23, h * 0.55, "#425878", "#273752", "#1a253a");
    const rings = Math.min(4, 1 + lv);
    for (let i = 0; i < rings; i++) {
      const ry = y - h * 0.4 - i * (tw * 0.11);
      ctx.strokeStyle = i % 2 === 0 ? "#68f3ff" : "#f5a642";
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.ellipse(x, ry, tw * (0.23 - i * 0.025), th * (0.15 - i * 0.015), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const topY = y - h;
    const pulse = 0.7 + 0.3 * Math.sin(this.time * 8);
    const g = ctx.createRadialGradient(x, topY, 1, x, topY, tw * 0.36);
    g.addColorStop(0, "rgba(180, 255, 255," + pulse.toFixed(2) + ")");
    g.addColorStop(1, "rgba(0, 210, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, topY, tw * 0.36, 0, Math.PI * 2);
    ctx.fill();
    // Crackling multi-branch animated electric lightning arcs
    ctx.save();
    const arcCount = lv >= 3 ? 3 : 2;
    for (let a = 0; a < arcCount; a++) {
      const ang = this.time * 4.5 + a * ((Math.PI * 2) / arcCount);
      const ax2 = x + Math.cos(ang) * tw * (0.28 + lv * 0.03);
      const ay2 = topY + tw * 0.22 + Math.sin(ang) * th * 0.22;
      const midX = (x + ax2) * 0.5 + Math.sin(this.time * 19 + a * 3.1) * 5;
      const midY = (topY + ay2) * 0.5 + Math.cos(this.time * 16 + a * 2.3) * 3.5;
      ctx.strokeStyle = a % 2 === 0 ? "#a8fbff" : "#ffe680";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(midX, midY);
      ctx.lineTo(ax2, ay2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBuiltVault(ctx, b, x, y, tw, th, pal) {
    const lv = b.level || 1;
    const h = tw * (0.5 + lv * 0.11);
    this._drawIsoBox(ctx, x, y, tw * 0.39, th * 0.35, tw * 0.2, "#ffe074", "#d9a528", "#a87914");
    this._drawIsoBox(ctx, x, y - tw * 0.2, tw * 0.26, th * 0.23, h * 0.65, "#fff0a8", "#e5b532", "#b88618");
    const bob = Math.sin(this.time * 2.8) * 3.5;
    const cy = y - h - tw * 0.24 + bob;
    const aura = ctx.createRadialGradient(x, cy, 2, x, cy, tw * 0.44);
    aura.addColorStop(0, "rgba(255, 230, 110, 0.82)");
    aura.addColorStop(1, "rgba(255, 196, 40, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, cy, tw * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff4b8";
    ctx.beginPath();
    ctx.moveTo(x, cy - tw * 0.19);
    ctx.lineTo(x + tw * 0.14, cy);
    ctx.lineTo(x, cy + tw * 0.19);
    ctx.lineTo(x - tw * 0.14, cy);
    ctx.closePath();
    ctx.fill();
  }

  _drawCitadel(ctx, b, x, y, tw, th, pal) {
    const style = b.style || "harbor-outpost";
    const lvl = b.level || 3;

    if (style === "castaway-raft") {
      // Wooden mast + warm glowing ship lantern + pennant
      ctx.strokeStyle = "#6e4724";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - tw * 0.95);
      ctx.stroke();

      // Crossbar
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.22, y - tw * 0.72);
      ctx.lineTo(x + tw * 0.24, y - tw * 0.72);
      ctx.stroke();

      // Glowing lantern
      const sway = Math.sin(this.time * 2.5) * 2.5;
      const lx = x + tw * 0.2 + sway;
      const ly = y - tw * 0.56;
      const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, tw * 0.36);
      glow.addColorStop(0, "rgba(255, 220, 120, 0.9)");
      glow.addColorStop(1, "rgba(255, 180, 60, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, tw * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe58a";
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    if (style === "program-titan") {
      // Futuristic Hexagonal Data-Core Monolith with orbiting pulsing energy rings!
      const h = tw * (0.95 + lvl * 0.14);
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.1);

      // Rising vertical data beam
      const beamGrad = ctx.createLinearGradient(x, y - h - tw * 0.9, x, y - h * 0.4);
      beamGrad.addColorStop(0, "rgba(0, 240, 255, 0)");
      beamGrad.addColorStop(1, "rgba(0, 240, 255, " + (0.28 + pulse * 0.18).toFixed(2) + ")");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.16, y - h * 0.8);
      ctx.lineTo(x + tw * 0.16, y - h * 0.8);
      ctx.lineTo(x + tw * 0.04, y - h - tw * 0.95);
      ctx.lineTo(x - tw * 0.04, y - h - tw * 0.95);
      ctx.closePath();
      ctx.fill();

      // Obsidian base pedestal
      this._drawIsoBox(ctx, x, y, tw * 0.38, th * 0.38, tw * 0.22, "#2a3e63", "#18243d", "#0f1729");
      // Faceted monolith tower
      this._drawIsoBox(ctx, x, y - tw * 0.2, tw * 0.24, th * 0.24, h * 0.78, "#38f0ff", "#1c2d4f", "#111c36");

      // Glowing core seam lines
      ctx.strokeStyle = "#5ef7ff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y - tw * 0.15);
      ctx.lineTo(x, y - h * 0.95);
      ctx.stroke();

      // Radiant floating crystal octahedron crowning the Reactor Core
      const cryY = y - h - tw * 0.18 + Math.sin(this.time * 3.2) * 3.5;
      const cGlow = ctx.createRadialGradient(x, cryY, 2, x, cryY, tw * 0.42);
      cGlow.addColorStop(0, "rgba(110, 252, 255, 0.95)");
      cGlow.addColorStop(0.5, "rgba(165, 95, 255, 0.45)");
      cGlow.addColorStop(1, "rgba(0, 240, 255, 0)");
      ctx.fillStyle = cGlow;
      ctx.beginPath();
      ctx.arc(x, cryY, tw * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d9fdff";
      ctx.beginPath();
      ctx.moveTo(x, cryY - tw * 0.22);
      ctx.lineTo(x + tw * 0.13, cryY);
      ctx.lineTo(x, cryY + tw * 0.22);
      ctx.lineTo(x - tw * 0.13, cryY);
      ctx.closePath();
      ctx.fill();

      // Two floating translucent orbital energy rings
      for (let r = 0; r < 2; r++) {
        const ry = y - h * (0.52 + r * 0.3) + Math.sin(this.time * 2.4 + r * 2) * 3;
        ctx.save();
        ctx.strokeStyle = r === 0 ? "rgba(0, 245, 255, 0.94)" : "rgba(195, 115, 255, 0.9)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(x, ry, tw * (0.48 - r * 0.08), th * (0.48 - r * 0.08), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (style === "whale-palace") {
      // Grand Golden Terraced Dome Citadel with volumetric light beam & marble colonnade
      const h = tw * (0.65 + lvl * 0.1);
      // Soft golden skyward light beam
      const beam = ctx.createLinearGradient(x, y - h - tw * 0.9, x, y - h * 0.4);
      beam.addColorStop(0, "rgba(255, 224, 120, 0)");
      beam.addColorStop(1, "rgba(255, 215, 95, 0.24)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.25, y - h * 0.6);
      ctx.lineTo(x + tw * 0.25, y - h * 0.6);
      ctx.lineTo(x + tw * 0.08, y - h - tw * 0.95);
      ctx.lineTo(x - tw * 0.08, y - h - tw * 0.95);
      ctx.closePath();
      ctx.fill();

      // Marble lower fortress base
      this._drawIsoBox(ctx, x, y, tw * 0.42, th * 0.42, h * 0.48, pal.marbleTop, pal.marbleLeft, pal.marbleRight);
      // Upper colonnade tier
      this._drawIsoBox(ctx, x, y - h * 0.46, tw * 0.31, th * 0.31, h * 0.42, pal.goldLight, pal.marbleTop, pal.marbleLeft);

      // Arched colonnade windows
      ctx.fillStyle = this.theme === "neon" ? pal.windowLit : "#574838";
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(x - tw * 0.14 + i * tw * 0.07, y - h * 0.56, 2.2, Math.PI, 0);
        ctx.fill();
      }

      // Gilded Ribbed Dome
      const domeY = y - h * 0.88;
      const domeR = tw * 0.26;
      const dGrad = ctx.createRadialGradient(x - domeR * 0.3, domeY - domeR * 0.35, 2, x, domeY, domeR * 1.15);
      dGrad.addColorStop(0, pal.goldLight);
      dGrad.addColorStop(0.55, pal.goldMain);
      dGrad.addColorStop(1, pal.goldDark);
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.arc(x, domeY, domeR, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      // Spire finial
      ctx.strokeStyle = pal.goldLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, domeY - domeR);
      ctx.lineTo(x, domeY - domeR - tw * 0.26);
      ctx.stroke();
      return;
    }

    // DeFi Citadel & Trader Cove: Stepped bevelled spire with glass sheen & flag
    const h1 = tw * (0.48 + lvl * 0.09);
    const h2 = tw * (0.36 + lvl * 0.07);
    const isDeFi = style === "defi-citadel";
    const baseTop = isDeFi ? "#e0f2ff" : pal.goldLight;
    const baseLeft = isDeFi ? "#4e89b8" : pal.goldMain;
    const baseRight = isDeFi ? "#2d5b82" : pal.goldDark;

    this._drawIsoBox(ctx, x, y, tw * 0.39, th * 0.39, h1, baseTop, baseLeft, baseRight);
    this._drawIsoBox(ctx, x, y - h1, tw * 0.25, th * 0.25, h2, "#ffffff", baseTop, baseLeft);

    // Illuminated window stripes
    ctx.fillStyle = pal.windowLit;
    for (let row = 0; row < 3; row++) {
      const wy = y - h1 * (0.25 + row * 0.24);
      ctx.fillRect(x - tw * 0.28, wy, tw * 0.18, 2.5);
      ctx.fillRect(x + tw * 0.1, wy, tw * 0.18, 2.5);
    }

    // Pitched spire cap + animated banner
    const topY = y - h1 - h2;
    ctx.fillStyle = isDeFi ? pal.neonAccent : pal.roofTerracotta;
    ctx.beginPath();
    ctx.moveTo(x, topY - tw * 0.34);
    ctx.lineTo(x + tw * 0.24, topY);
    ctx.lineTo(x, topY + th * 0.24);
    ctx.lineTo(x - tw * 0.24, topY);
    ctx.closePath();
    ctx.fill();

    // Flagpole & waving pennant
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, topY - tw * 0.34);
    ctx.lineTo(x, topY - tw * 0.58);
    ctx.stroke();
    const wave = Math.sin(this.time * 4.2) * 3;
    ctx.fillStyle = isDeFi ? "#5cf2ff" : "#38d996";
    ctx.beginPath();
    ctx.moveTo(x, topY - tw * 0.58);
    ctx.lineTo(x + tw * 0.22, topY - tw * 0.51 + wave);
    ctx.lineTo(x, topY - tw * 0.44);
    ctx.closePath();
    ctx.fill();
  }

  _drawTower(ctx, b, x, y, tw, th, pal) {
    const style = b.style || "harbor-outpost";
    const h = tw * (0.45 + (b.level || 1) * 0.2);

    if (style === "program-titan") {
      // Sleek obsidian relay spire with glowing neon crown
      this._drawIsoBox(ctx, x, y, tw * 0.24, th * 0.24, h, "#2c466e", "#1a2945", "#101a2e");
      ctx.strokeStyle = pal.neonAccent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y - h - th * 0.24);
      ctx.lineTo(x, y - h - tw * 0.32);
      ctx.stroke();
      ctx.fillStyle = pal.neonAccent;
      ctx.beginPath();
      ctx.arc(x, y - h - tw * 0.34, 2.8, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Stepped bevelled skyscraper with 3 distinct architectural facades
    const w = tw * 0.27;
    const d = th * 0.27;
    const variant = (b.x + b.y) % 3;
    const leftCol =
      this.theme === "neon"
        ? (variant === 0 ? "#244375" : variant === 1 ? "#362b63" : "#1d4f5c")
        : (variant === 0 ? "#6da4cc" : variant === 1 ? "#d8c9b0" : "#5ca89f");
    const rightCol =
      this.theme === "neon"
        ? (variant === 0 ? "#14294a" : variant === 1 ? "#201740" : "#10323d")
        : (variant === 0 ? "#437499" : variant === 1 ? "#b39f82" : "#3a7d76");
    const topCol =
      pal.snowCap ||
      (this.theme === "neon"
        ? (variant === 1 ? "#5a4699" : "#3c6ba8")
        : (variant === 1 ? "#f7efe0" : "#ddf2ff"));

    this._drawIsoBox(ctx, x, y, w, d, h, topCol, leftCol, rightCol);
    // Upper setback penthouse
    this._drawIsoBox(ctx, x, y - h, w * 0.65, d * 0.65, tw * 0.14, "#ffffff", leftCol, rightCol);

    // Glass window bands
    const rows = Math.max(2, Math.floor(h / (tw * 0.18)));
    ctx.fillStyle = pal.windowLit;
    for (let r = 0; r < rows; r++) {
      const wy = y - (r + 0.7) * (h / (rows + 0.5));
      ctx.fillRect(x - w * 0.72, wy, w * 0.5, 2.2);
      ctx.fillRect(x + w * 0.22, wy, w * 0.5, 2.2);
    }

    // Neon crown trim in Neon Night
    if (this.theme === "neon") {
      ctx.strokeStyle = b.level % 2 === 0 ? pal.neonPink : pal.neonAccent;
      ctx.lineWidth = 1.6;
      this._diamondPath(ctx, x, y - h, w, d);
      ctx.stroke();
    }

    // Rooftop antenna
    ctx.strokeStyle = "rgba(230,245,255,0.75)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y - h - tw * 0.14);
    ctx.lineTo(x, y - h - tw * 0.34);
    ctx.stroke();
  }

  _drawVilla(ctx, b, x, y, tw, th, pal) {
    // Mediterranean terracotta pitched-roof villa
    const w = tw * 0.26;
    const d = th * 0.26;
    const h = tw * 0.26;
    this._drawIsoBox(ctx, x, y, w, d, h, "#f5ead6", "#e8d5b7", "#ccb491");

    // Sloped pitched roof
    const roofCol = b.level % 2 === 0 ? pal.roofTeal : pal.roofTerracotta;
    ctx.fillStyle = pal.snowCap || roofCol;
    ctx.beginPath();
    ctx.moveTo(x, y - h - tw * 0.24);
    ctx.lineTo(x + w * 1.12, y - h + d * 0.1);
    ctx.lineTo(x, y - h + d * 1.15);
    ctx.lineTo(x - w * 1.12, y - h + d * 0.1);
    ctx.closePath();
    ctx.fill();

    // Warm glowing window
    ctx.fillStyle = pal.windowLit;
    ctx.fillRect(x - w * 0.5, y - h * 0.55, 4.5, 4.5);
  }

  _drawMarket(ctx, b, x, y, tw, th, pal) {
    if (b.style === "castaway-raft") {
      // Wooden supply crate
      this._drawIsoBox(ctx, x, y, tw * 0.18, th * 0.18, tw * 0.18, "#c99659", "#9e6e38", "#7a5125");
      return;
    }
    if (b.style === "program-titan") {
      // Liquidity routing node
      this._drawIsoBox(ctx, x, y, tw * 0.22, th * 0.22, tw * 0.22, "#355585", "#1d3154", "#111f38");
      ctx.fillStyle = pal.neonAccent;
      ctx.beginPath();
      ctx.arc(x, y - tw * 0.24, 3.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Striped-awning Harbor Market Stall
    const w = tw * 0.28;
    const d = th * 0.28;
    const h = tw * 0.22;
    this._drawIsoBox(ctx, x, y, w, d, h, "#f0e2c8", "#d6c09c", "#b59d78");
    // Striped canopy
    const colors = [pal.roofTerracotta, "#fff6e6", pal.roofTeal, "#fff6e6"];
    for (let i = 0; i < 4; i++) {
      const f0 = i / 4;
      const f1 = (i + 1) / 4;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(x - w + f0 * w * 2, y - h - d * 0.2);
      ctx.lineTo(x - w + f1 * w * 2, y - h - d * 0.2);
      ctx.lineTo(x - w + f1 * w * 2, y - h + d * 0.65);
      ctx.lineTo(x - w + f0 * w * 2, y - h + d * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawLighthouse(ctx, b, x, y, tw, th, pal, metrics) {
    const h = tw * 0.82;
    const isProgram = b.style === "program-titan";

    // Tapered striped tower
    const stripes = 4;
    for (let i = 0; i < stripes; i++) {
      const f0 = i / stripes;
      const f1 = (i + 1) / stripes;
      const r0 = tw * (0.16 - f0 * 0.05);
      const r1 = tw * (0.16 - f1 * 0.05);
      const y0 = y - f0 * h;
      const y1 = y - f1 * h;
      ctx.fillStyle = isProgram
        ? (i % 2 === 0 ? "#1f3557" : "#30d5ff")
        : (i % 2 === 0 ? "#f7f3eb" : "#d94b3d");
      ctx.beginPath();
      ctx.moveTo(x - r0, y0);
      ctx.lineTo(x + r0, y0);
      ctx.lineTo(x + r1, y1);
      ctx.lineTo(x - r1, y1);
      ctx.closePath();
      ctx.fill();
    }

    // Lantern glass room + cap
    const lampY = y - h - 4;
    ctx.fillStyle = "#fff5b8";
    ctx.beginPath();
    ctx.arc(x, lampY, tw * 0.1, 0, Math.PI * 2);
    ctx.fill();

    // 360-degree rotating volumetric lighthouse beam (extra dramatic at Sunset/Night!)
    const look = this._frameLook;
    const nightBoost = this.theme === "neon" ? 1.45 : this.theme === "sunset" ? 1.3 : look ? 1 + look.night * 0.55 + look.twilight * 0.35 : 1;
    const sweepSpeed = 0.85 + Math.min(1.6, Math.log10((metrics?.tempoPerDay || 1) + 1) * 0.35);
    const rot = this.time * sweepSpeed;
    const beamLen = tw * (2.6 * nightBoost);

    const halo = ctx.createRadialGradient(x, lampY, 1, x, lampY, tw * 0.45 * nightBoost);
    halo.addColorStop(0, isProgram ? "rgba(140, 252, 255, 0.92)" : "rgba(255, 248, 196, 0.92)");
    halo.addColorStop(1, "rgba(255, 242, 168, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, lampY, tw * 0.45 * nightBoost, 0, Math.PI * 2);
    ctx.fill();

    for (let cone = 0; cone < 2; cone++) {
      // 3D horizontal plane sweep projected onto isometric view (sweeps across sea & island, never up into sky)
      const theta = rot + cone * Math.PI;
      const dx = Math.cos(theta);
      const dy = Math.sin(theta) * 0.26 + 0.16;
      const a = Math.atan2(dy, dx);
      const foreshorten = 0.48 + 0.52 * Math.abs(dx);
      const len = beamLen * foreshorten;
      const depthAlpha = (0.34 + 0.36 * Math.max(0, Math.sin(theta))) * Math.min(1, 0.48 * nightBoost);
      ctx.save();
      ctx.translate(x, lampY);
      ctx.rotate(a);
      const bGrad = ctx.createLinearGradient(0, 0, len, 0);
      bGrad.addColorStop(0, isProgram ? "rgba(96, 248, 255," + depthAlpha.toFixed(2) + ")" : "rgba(255, 244, 178," + depthAlpha.toFixed(2) + ")");
      bGrad.addColorStop(0.5, isProgram ? "rgba(60, 210, 255," + (depthAlpha * 0.38).toFixed(2) + ")" : "rgba(255, 232, 145," + (depthAlpha * 0.38).toFixed(2) + ")");
      bGrad.addColorStop(1, "rgba(255, 242, 168, 0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.moveTo(0, -2.2);
      ctx.lineTo(len, -tw * 0.38);
      ctx.lineTo(len, tw * 0.38);
      ctx.lineTo(0, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  _drawShieldPylon(ctx, x, y, tw, th, pal) {
    this._drawIsoBox(ctx, x, y, tw * 0.15, th * 0.15, tw * 0.24, "#92e8ff", "#3a89b5", "#245d82");
    const hover = Math.sin(this.time * 3.5 + x) * 2.5;
    const cy = y - tw * 0.36 + hover;
    const glow = ctx.createRadialGradient(x, cy, 1, x, cy, tw * 0.22);
    glow.addColorStop(0, "rgba(110, 248, 255, 0.95)");
    glow.addColorStop(1, "rgba(110, 248, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, cy, tw * 0.22, 0, Math.PI * 2);
    ctx.fill();
    // Floating crystal diamond
    ctx.fillStyle = "#c9fbff";
    ctx.beginPath();
    ctx.moveTo(x, cy - 7);
    ctx.lineTo(x + 5, cy);
    ctx.lineTo(x, cy + 7);
    ctx.lineTo(x - 5, cy);
    ctx.closePath();
    ctx.fill();
  }

  _drawRepairYard(ctx, x, y, tw, th) {
    this._drawIsoBox(ctx, x, y, tw * 0.22, th * 0.22, tw * 0.2, "#e0a96d", "#b87439", "#8c5222");
    // Mini crane arm
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + tw * 0.08, y - tw * 0.2);
    ctx.lineTo(x + tw * 0.08, y - tw * 0.5);
    ctx.lineTo(x + tw * 0.3, y - tw * 0.44);
    ctx.stroke();
  }

  _drawBridge(ctx, br, x, y, tw, th, pal, cfg) {
    // Arched stone bridge spanning the inland canal
    ctx.save();
    ctx.fillStyle = pal.stoneTop;
    ctx.strokeStyle = pal.stoneRight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - tw * 0.46, y + th * 0.1);
    ctx.quadraticCurveTo(x, y - th * 0.72, x + tw * 0.46, y + th * 0.1);
    ctx.lineTo(x + tw * 0.46, y + th * 0.32);
    ctx.quadraticCurveTo(x, y - th * 0.35, x - tw * 0.46, y + th * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (cfg.interactive) {
      this.hitBoxes.push({
        x: x - tw * 0.46,
        y: y - th * 0.5,
        w: tw * 0.92,
        h: th * 0.95,
        building: br,
      });
    }
  }

  _drawPier(ctx, pier, x, y, tw, th, pal, cfg) {
    const isSelected = cfg.selectedId === pier.id;
    const isHover = cfg.hoverId === pier.id;
    const isProgram = pier.style === "program-titan";

    // Timber pilings in water
    ctx.fillStyle = isProgram ? "#1b3354" : "#5c3d22";
    ctx.fillRect(x - tw * 0.22, y + 2, 3.5, 11);
    ctx.fillRect(x + tw * 0.18, y + 2, 3.5, 11);

    // Pier deck
    this._drawIsoBox(
      ctx,
      x,
      y + 3,
      tw * 0.34,
      th * 0.34,
      5,
      isProgram ? "#2b4b75" : "#c7965c",
      isProgram ? "#192d4a" : "#966939",
      isProgram ? "#101d33" : "#704d26",
    );

    // Moored mini sailboat gently bobbing beside pier
    const bob = Math.sin(this.time * 2.6 + pier.x) * 1.8;
    ctx.fillStyle = "#8a522a";
    ctx.beginPath();
    ctx.ellipse(x + tw * 0.24, y + th * 0.28 + bob, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isProgram ? pal.neonAccent : "#fff8eb";
    ctx.beginPath();
    ctx.moveTo(x + tw * 0.24, y + th * 0.24 + bob);
    ctx.lineTo(x + tw * 0.24, y + th * 0.24 - 11 + bob);
    ctx.lineTo(x + tw * 0.38, y + th * 0.24 - 2 + bob);
    ctx.closePath();
    ctx.fill();

    if (isSelected || isHover) {
      ctx.strokeStyle = isSelected ? "#ffe169" : "#70f5ff";
      ctx.lineWidth = 2;
      this._diamondPath(ctx, x, y, tw * 0.42, th * 0.42);
      ctx.stroke();
    }

    // Properly clickable Harbor Pier hit box (Fixes Bug #6!)
    if (cfg.interactive) {
      this.hitBoxes.push({
        x: x - tw * 0.42,
        y: y - th * 0.55,
        w: tw * 0.88,
        h: th * 1.25,
        building: pier,
      });
    }
  }

  _drawTree(ctx, tree, x, y, tw, th, pal) {
    const sway = Math.sin(this.time * 1.8 + tree.swayOffset) * 2.5;
    if (this.theme === "frost") {
      // Snow-dusted pine tree
      ctx.fillStyle = "#5c4330";
      ctx.fillRect(x - 1.5, y - 6, 3, 7);
      ctx.fillStyle = "#2d6e68";
      ctx.beginPath();
      ctx.moveTo(x + sway * 0.4, y - tw * 0.42);
      ctx.lineTo(x + tw * 0.14, y - 5);
      ctx.lineTo(x - tw * 0.14, y - 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#eefaff";
      ctx.beginPath();
      ctx.moveTo(x + sway * 0.4, y - tw * 0.42);
      ctx.lineTo(x + tw * 0.08, y - tw * 0.24);
      ctx.lineTo(x - tw * 0.08, y - tw * 0.24);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // Curved palm trunk + swaying fronds
    ctx.strokeStyle = "#8a623c";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - tw * 0.16, x + sway, y - tw * 0.3);
    ctx.stroke();

    const topX = x + sway;
    const topY = y - tw * 0.3;
    ctx.strokeStyle = this.theme === "neon" ? "#26c49a" : "#3a9e52";
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI + (i / 4) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(ang) * 8,
        topY + Math.sin(ang) * 5 - 3,
        topX + Math.cos(ang) * 13,
        topY + Math.sin(ang) * 7 + 4,
      );
      ctx.stroke();
    }
  }

  _drawBoats(ctx, size, originX, originY, tw, th, pal, frontLayer) {
    const horizonY = this._horizonY ?? 0;
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    for (const b of this.boats) {
      if (b.respawn > 0) continue;
      const gx = (size - 1) / 2 + Math.cos(b.angle) * b.orbitRx;
      const gy = (size - 1) / 2 + Math.sin(b.angle) * b.orbitRy;
      const p = this._project(gx, gy, size, originX, originY, tw, th);
      const isFront = p.y >= originY;
      if (isFront !== frontLayer) continue;

      const clamped = clampWaterPosition(p.y, originY, horizonY, 26);
      const persp = clamped.depthScale;
      const bob = Math.sin(this.time * 3 + b.angle * 2) * 1.8 * persp;
      const bx = p.x;
      const by = Math.max(horizonY + 22, clamped.y + bob);
      b.screenX = bx;
      b.screenY = by;

      // V-shaped water wake
      ctx.strokeStyle = "rgba(220, 248, 255, 0.38)";
      ctx.lineWidth = 1.3 * persp;
      ctx.beginPath();
      ctx.moveTo(bx - 16 * persp, by + 4 * persp);
      ctx.lineTo(bx, by + 1 * persp);
      ctx.lineTo(bx - 14 * persp, by - 3 * persp);
      ctx.stroke();

      // Golden glowing lantern aura for harvestable cargo ships (NO ugly black '+' circles!)
      if (b.supply) {
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 4.2 + b.angle);
        const aura = ctx.createRadialGradient(bx, by - 6, 2, bx, by - 6, 26);
        aura.addColorStop(0, "rgba(255, 224, 102," + (0.62 * pulse).toFixed(2) + ")");
        aura.addColorStop(1, "rgba(255, 200, 60, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(bx, by - 6, 26, 0, Math.PI * 2);
        ctx.fill();

        // Drifting golden sparkles
        for (let s = 0; s < 3; s++) {
          const spAge = (this.time * 1.4 + s * 0.33) % 1;
          const sx = bx + Math.sin(this.time * 3 + s * 2) * 9;
          const sy = by - 8 - spAge * 18;
          ctx.fillStyle = "rgba(255, 242, 165," + (1 - spAge).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const isLeg = b.supply && b.tier === "legendary";
      const isGold = b.supply && b.tier === "gold";
      const sc = (isLeg ? 1.38 : isGold ? 1.15 : 1) * persp;
      ctx.fillStyle = isLeg ? "#7a1628" : isGold ? "#9e5c1f" : "#6b4226";
      ctx.beginPath();
      ctx.moveTo(bx - 11 * sc, by);
      ctx.lineTo(bx + 12 * sc, by);
      ctx.lineTo(bx + 8 * sc, by + 5 * sc);
      ctx.lineTo(bx - 8 * sc, by + 5 * sc);
      ctx.closePath();
      ctx.fill();
      if (isLeg || isGold) {
        ctx.strokeStyle = "#ffd95a";
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.fillStyle = isLeg ? "#ffe270" : isGold ? "#fff0b5" : "#f5f8fc";
      ctx.beginPath();
      ctx.moveTo(bx - 1, by - 1);
      ctx.lineTo(bx - 1, by - 16 * sc);
      ctx.quadraticCurveTo(bx + 10 * sc, by - 10 * sc, bx + 8 * sc, by - 2);
      ctx.closePath();
      ctx.fill();
      if (isLeg) {
        ctx.fillStyle = "#ff5c8a";
        ctx.beginPath();
        ctx.moveTo(bx - 7, by - 1);
        ctx.lineTo(bx - 7, by - 14);
        ctx.quadraticCurveTo(bx + 1, by - 9, bx, by - 2);
        ctx.closePath();
        ctx.fill();
      }
      if (b.supply) {
        ctx.fillStyle = isLeg ? "#ff6ec7" : isGold ? "#ffe36e" : "#ffb969";
        ctx.beginPath();
        ctx.arc(bx - 1, by - 17 * sc, (isLeg ? 3.8 : 2.8) * persp, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawChests(ctx, size, originX, originY, tw, th, frontLayer = true) {
    if (!this.chests.length) return;
    const horizonY = this._horizonY ?? 0;
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    for (const c of this.chests) {
      const gx = (size - 1) / 2 + Math.cos(c.angle) * c.dist;
      const gy = (size - 1) / 2 + Math.sin(c.angle) * (c.dist * 0.85);
      const p = this._project(gx, gy, size, originX, originY, tw, th);
      const isFront = p.y >= originY;
      if (isFront !== frontLayer) continue;
      const clamped = clampWaterPosition(p.y, originY, horizonY, 34);
      const bob = Math.sin(this.time * 4.2 + c.angle * 3) * 2.4 * clamped.depthScale;
      const cx = p.x;
      const cy = Math.max(horizonY + 30, clamped.y + bob);
      c.screenX = cx;
      c.screenY = cy;

      const s = clamped.depthScale;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 6.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);

      // Shimmering water halo & pulsing tap ring
      ctx.strokeStyle = c.jackpot
        ? "rgba(78, 245, 200," + (0.85 * pulse).toFixed(2) + ")"
        : "rgba(255, 218, 92," + (0.82 * pulse).toFixed(2) + ")";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 18 + pulse * 4, 8 + pulse * 2, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Chest shadow in water
      ctx.fillStyle = "rgba(6, 18, 36, 0.42)";
      ctx.beginPath();
      ctx.ellipse(0, 5, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chest body (wood + gold bands)
      ctx.fillStyle = c.jackpot ? "#1d5c54" : "#7c4518";
      ctx.fillRect(-10, -6, 20, 11);
      ctx.fillStyle = c.jackpot ? "#2b8a78" : "#a85d22";
      ctx.beginPath();
      ctx.moveTo(-11, -6);
      ctx.lineTo(11, -6);
      ctx.lineTo(9, -12);
      ctx.lineTo(-9, -12);
      ctx.closePath();
      ctx.fill();

      // Gold trim & clasp
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(-10, -7, 20, 2.4);
      ctx.fillRect(-2.5, -8, 5, 5.5);
      ctx.fillStyle = "#fff6cc";
      ctx.fillRect(-1.2, -6.5, 2.4, 2.4);

      // Floating sparkle tag
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = c.jackpot ? "#6fffe0" : "#ffe680";
      ctx.fillText(c.jackpot ? "★ JACKPOT" : "TREASURE", 0, -16);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawLeviathan(ctx, size, originX, originY, tw, th) {
    const lev = this.leviathan;
    if (!lev || lev.hp <= 0) return;
    const horizonY = this._horizonY ?? 0;
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    const gx = (size - 1) / 2 + Math.cos(lev.angle) * lev.dist;
    const gy = (size - 1) / 2 + Math.sin(lev.angle) * (lev.dist * 0.85);
    const p = this._project(gx, gy, size, originX, originY, tw, th);
    const clamped = clampWaterPosition(p.y, originY, horizonY, 54);
    const lx = p.x;
    const ly = Math.max(horizonY + 52, clamped.y + Math.sin(this.time * 2.8) * 3);
    lev.screenX = lx;
    lev.screenY = ly;

    const sc = clamped.depthScale * (0.65 + 0.35 * lev.emerge);
    const flash = lev.hitFlash > 0;
    const pulse = 0.55 + 0.45 * Math.sin(this.time * 5.2);

    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(sc, sc);

    // Abyssal whirlpool & bioluminescent foam ring
    ctx.fillStyle = "rgba(8, 22, 42, 0.58)";
    ctx.beginPath();
    ctx.ellipse(0, 12, 46, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(72, 245, 220," + (0.68 * pulse).toFixed(2) + ")";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 12, 42 + pulse * 5, 15 + pulse * 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 6 Animated Undulating Kraken Tentacles
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const idx = i % 3;
      const baseX = side * (16 + idx * 10);
      const baseY = 6 + idx * 2;
      const sway = Math.sin(this.time * 4.4 + i * 1.15) * 9;
      const tipX = baseX + side * (12 + idx * 4) + sway;
      const tipY = -18 - (2 - idx) * 6 + Math.cos(this.time * 3.8 + i) * 5;
      ctx.strokeStyle = flash ? "#fff1b8" : (i % 2 === 0 ? "#1b5968" : "#253b6e");
      ctx.lineWidth = 6.5 - idx * 0.9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(baseX + side * 6 + sway * 0.5, -6, tipX, tipY);
      ctx.stroke();
      // Bioluminescent sucker glow
      ctx.fillStyle = "#56ffe3";
      ctx.beginPath();
      ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Armored Leviathan Head / Crown
    const bodyGrad = ctx.createLinearGradient(0, -34, 0, 14);
    bodyGrad.addColorStop(0, flash ? "#fff3c4" : "#226c7c");
    bodyGrad.addColorStop(0.55, flash ? "#ffd166" : "#163659");
    bodyGrad.addColorStop(1, "#0d1f3a");
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-22, 10);
    ctx.quadraticCurveTo(-26, -16, 0, -34);
    ctx.quadraticCurveTo(26, -16, 22, 10);
    ctx.closePath();
    ctx.fill();

    // Glowing dorsal crest spikes
    ctx.fillStyle = flash ? "#ffffff" : "#56ffe3";
    ctx.beginPath();
    ctx.moveTo(-4, -32); ctx.lineTo(0, -43); ctx.lineTo(4, -32);
    ctx.closePath();
    ctx.fill();

    // Fierce glowing eyes
    ctx.fillStyle = "#ff4d79";
    ctx.beginPath();
    ctx.ellipse(-8, -11, 4.2, 2.4, 0.25, 0, Math.PI * 2);
    ctx.ellipse(8, -11, 4.2, 2.4, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff5b8";
    ctx.beginPath();
    ctx.arc(-8, -11, 1.4, 0, Math.PI * 2);
    ctx.arc(8, -11, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Live HP Bar & Countdown Pill (below monster so it stays well below horizon!)
    const hpPct = Math.max(0, Math.min(1, lev.hp / lev.maxHp));
    ctx.fillStyle = "rgba(8, 16, 32, 0.88)";
    ctx.fillRect(-38, 18, 76, 8);
    ctx.fillStyle = hpPct > 0.45 ? "#4ef5d6" : "#ff4d79";
    ctx.fillRect(-37, 19, 74 * hpPct, 6);
    ctx.strokeStyle = "rgba(255, 224, 102, 0.7)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-38, 18, 76, 8);

    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe680";
    ctx.fillText("🐉 LEVIATHAN · " + Math.ceil(lev.timeLeft) + "s", 0, 38);

    ctx.restore();
    ctx.restore();
  }

  _drawRaiders(ctx, size, originX, originY, tw, th, frontLayer = true) {
    const horizonY = this._horizonY ?? 0;
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    for (const r of this.raiders) {
      const gx = (size - 1) / 2 + Math.cos(r.angle) * r.dist;
      const gy = (size - 1) / 2 + Math.sin(r.angle) * (r.dist * 0.86);
      const p = this._project(gx, gy, size, originX, originY, tw, th);
      const isFront = p.y >= originY;
      if (isFront !== frontLayer) continue;
      const clamped = clampWaterPosition(p.y, originY, horizonY, 32);
      const bob = Math.sin(this.time * 4.5 + r.angle) * 2.0 * clamped.depthScale;
      const rx = p.x;
      const ry = Math.max(horizonY + 28, clamped.y + bob);
      r.screenX = rx;
      r.screenY = ry;
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 6);
      ctx.save();
      ctx.strokeStyle = "rgba(255, 71, 87," + (0.8 * pulse).toFixed(2) + ")";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(rx, ry + 3, 26, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = r.hitFlash > 0 ? "#ffffff" : "#1c1e2a";
      ctx.beginPath();
      ctx.moveTo(rx - 18, ry);
      ctx.lineTo(rx + 19, ry);
      ctx.lineTo(rx + 13, ry + 8);
      ctx.lineTo(rx - 13, ry + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ff4757";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#e02438";
      ctx.beginPath();
      ctx.moveTo(rx - 2, ry - 1);
      ctx.lineTo(rx - 2, ry - 26);
      ctx.quadraticCurveTo(rx + 15, ry - 16, rx + 12, ry - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#fff5f5";
      ctx.beginPath();
      ctx.arc(rx + 4, ry - 12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      const bw = 38;
      const pct = Math.max(0, r.hp / Math.max(1, r.maxHp));
      ctx.fillStyle = "rgba(10, 14, 26, 0.88)";
      ctx.fillRect(rx - bw / 2, ry - 36, bw, 6);
      ctx.fillStyle = "#ff4757";
      ctx.fillRect(rx - bw / 2 + 1, ry - 35, (bw - 2) * pct, 4);
      ctx.restore();
    }
    ctx.restore();
  }

  _drawHomeShots(ctx) {
    for (const s of this.homeShots) {
      const t = clamp(s.age / s.dur, 0, 1);
      const px = s.sx + (s.ex - s.sx) * t;
      const py = s.sy + (s.ey - s.sy) * t - Math.sin(t * Math.PI) * 52;
      ctx.save();
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, s.enemy ? 5 : 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawWarshipModel(ctx, x, y, shipType, level, dir = 1, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);
    const bob = Math.sin(this.time * 3.4 + (shipType === "destroyer" ? 1.5 : shipType === "dreadnought" ? 3 : 0)) * 1.8;
    ctx.translate(0, bob);

    // Commander Milestone Aura & Trim (Lv 5 Bronze-Gold, Lv 10 Royal Gold, Lv 15+ Mythic Solar)
    const fTier = this.commanderLevel >= 15 ? 3 : this.commanderLevel >= 10 ? 2 : this.commanderLevel >= 5 ? 1 : 0;
    if (fTier > 0) {
      const auraPulse = 0.65 + 0.35 * Math.sin(this.time * 4.5);
      const auraCol = fTier === 3 ? "rgba(255, 214, 72," : fTier === 2 ? "rgba(255, 224, 118," : "rgba(240, 178, 92,";
      const rx = shipType === "dreadnought" ? 36 : shipType === "destroyer" ? 28 : 20;
      ctx.strokeStyle = auraCol + ((0.22 + fTier * 0.12) * auraPulse).toFixed(2) + ")";
      ctx.lineWidth = fTier >= 2 ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 6, rx, rx * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Animated ocean V-wake behind stern
    const wakePulse = 0.72 + 0.28 * Math.sin(this.time * 6);
    ctx.strokeStyle = shipType === "dreadnought"
      ? "rgba(182, 148, 255," + (0.48 * wakePulse).toFixed(2) + ")"
      : "rgba(195, 244, 255," + (0.5 * wakePulse).toFixed(2) + ")";
    ctx.lineWidth = shipType === "dreadnought" ? 2.6 : 1.8;
    const wLen = shipType === "dreadnought" ? 34 : shipType === "destroyer" ? 26 : 18;
    ctx.beginPath();
    ctx.moveTo(-wLen * 0.45, 2);
    ctx.lineTo(-wLen * 1.25, -5);
    ctx.moveTo(-wLen * 0.45, 4);
    ctx.lineTo(-wLen * 1.25, 11);
    ctx.stroke();

    if (shipType === "gunboat") {
      // Corsair Gunboat: sleek angular patrol craft with cyan racing stripe & radar mast
      ctx.fillStyle = "rgba(8, 22, 42, 0.35)";
      ctx.beginPath();
      ctx.ellipse(0, 6, 17, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1a3b5c";
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(15, 0);
      ctx.lineTo(20, -4);
      ctx.lineTo(10, -7);
      ctx.lineTo(-13, -5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#39d5ff";
      ctx.fillRect(-10, -3.5, 24, 2);

      // Cabin + bow turret
      ctx.fillStyle = "#d9ecff";
      ctx.fillRect(-6, -11, 10, 6);
      ctx.fillStyle = "#0e2238";
      ctx.fillRect(-1, -10, 4, 2.5);
      // Forward rapid cannon
      ctx.strokeStyle = "#9ef5ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, -6);
      ctx.lineTo(17, -9);
      ctx.stroke();
      // Fluttering teal pennant
      const flutter = Math.sin(this.time * 9) * 2;
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, -11);
      ctx.lineTo(-4, -20);
      ctx.stroke();
      ctx.fillStyle = "#22e3c8";
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(-12, -17.5 + flutter);
      ctx.lineTo(-4, -15);
      ctx.closePath();
      ctx.fill();
    } else if (shipType === "destroyer") {
      // Solana Destroyer: armored twin-turret warship with golden trim & war flag
      ctx.fillStyle = "rgba(8, 22, 42, 0.38)";
      ctx.beginPath();
      ctx.ellipse(0, 7, 25, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#273549";
      ctx.beginPath();
      ctx.moveTo(-22, 1);
      ctx.lineTo(22, 1);
      ctx.lineTo(29, -5);
      ctx.lineTo(16, -9);
      ctx.lineTo(-20, -8);
      ctx.closePath();
      ctx.fill();

      // Gold armor belt
      ctx.fillStyle = "#f5c542";
      ctx.fillRect(-18, -4.5, 38, 2.2);

      // Command bridge
      ctx.fillStyle = "#64748b";
      ctx.fillRect(-9, -17, 14, 9);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(-6, -22, 8, 5);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-3, -20, 4, 2);

      // Twin turrets (fore & aft)
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(8, -11, 7, 4);
      ctx.fillRect(-17, -10, 6, 4);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(15, -9.5);
      ctx.lineTo(25, -13);
      ctx.moveTo(14, -8);
      ctx.lineTo(24, -10.5);
      ctx.stroke();

      // War flag
      const flutter = Math.sin(this.time * 8 + 1) * 2.2;
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, -22);
      ctx.lineTo(-4, -32);
      ctx.stroke();
      ctx.fillStyle = "#ff5c77";
      ctx.beginPath();
      ctx.moveTo(-4, -32);
      ctx.lineTo(-15, -29 + flutter);
      ctx.lineTo(-4, -26);
      ctx.closePath();
      ctx.fill();
    } else {
      // Titan Dreadnought: flagship capital ship with glowing plasma core & energy trim
      ctx.fillStyle = "rgba(18, 8, 42, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 9, 34, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Heavy obsidian-violet hull
      ctx.fillStyle = "#1d1b38";
      ctx.beginPath();
      ctx.moveTo(-30, 2);
      ctx.lineTo(28, 2);
      ctx.lineTo(38, -6);
      ctx.lineTo(22, -13);
      ctx.lineTo(-27, -11);
      ctx.closePath();
      ctx.fill();

      // Glowing Solana plasma rails
      const glow = 0.72 + 0.28 * Math.sin(this.time * 6.5);
      ctx.fillStyle = "rgba(168, 85, 247," + glow.toFixed(2) + ")";
      ctx.fillRect(-25, -5.5, 52, 2.5);
      ctx.fillStyle = "#22f0d8";
      ctx.fillRect(-20, -2.5, 44, 1.6);

      // Layered capital superstructure
      ctx.fillStyle = "#312e59";
      ctx.fillRect(-15, -22, 24, 11);
      ctx.fillStyle = "#4c3f82";
      ctx.fillRect(-9, -30, 13, 8);

      // Glowing plasma core reactor
      const cg = ctx.createRadialGradient(14, -12, 1, 14, -12, 10);
      cg.addColorStop(0, "#ffffff");
      cg.addColorStop(0.45, "#c084fc");
      cg.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(14, -12, 10, 0, Math.PI * 2);
      ctx.fill();

      // Forward plasma lance cannon
      ctx.strokeStyle = "#e9d5ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, -12);
      ctx.lineTo(35, -15);
      ctx.stroke();

      // Admiral pennant
      const flutter = Math.sin(this.time * 7.5 + 2) * 2.5;
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, -30);
      ctx.lineTo(-4, -42);
      ctx.stroke();
      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.moveTo(-4, -42);
      ctx.lineTo(-18, -38.5 + flutter);
      ctx.lineTo(-4, -35);
      ctx.closePath();
      ctx.fill();
    }

    // Level star pips above high-level ships
    if (level >= 2) {
      ctx.scale(dir, 1); // keep text unflipped
      const ly = shipType === "dreadnought" ? -47 : shipType === "destroyer" ? -37 : -25;
      ctx.fillStyle = "rgba(8, 16, 34, 0.84)";
      ctx.beginPath();
      ctx.roundRect(-13, ly - 9, 26, 12, 4);
      ctx.fill();
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffe566";
      ctx.fillText("Lv" + level, 0, ly);
    }
    ctx.restore();
  }

  _drawFleetShips(ctx, size, originX, originY, tw, th, frontLayer) {
    if (!this.fleetShips.length) return;
    const horizonY = this._horizonY ?? 0;
    const scale = clamp(tw / 54, 0.65, 1.15);
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    for (const ship of this.fleetShips) {
      const gx = size * 0.5 + Math.cos(ship.angle) * ship.radius;
      const gy = size * 0.5 + Math.sin(ship.angle) * ship.radius;
      const p = this._project(gx, gy, size, originX, originY, tw, th);
      const isFront = p.y >= originY + th * 0.1;
      if (isFront !== frontLayer) continue;
      const clamped = clampWaterPosition(p.y, originY, horizonY, 28);
      const sy = Math.max(horizonY + 24, clamped.y);
      const shipScale = scale * clamped.depthScale;
      ship.screenX = p.x;
      ship.screenY = sy;
      const nextP = this._project(
        size * 0.5 + Math.cos(ship.angle + ship.speed * 0.15) * ship.radius,
        size * 0.5 + Math.sin(ship.angle + ship.speed * 0.15) * ship.radius,
        size,
        originX,
        originY,
        tw,
        th
      );
      const dir = nextP.x >= p.x ? 1 : -1;
      // Animated V-shaped ocean wake trail behind patrolling warship
      ctx.save();
      const wakeDir = -dir;
      const wakeLen = tw * (0.72 + shipScale * 0.35) * clamped.depthScale;
      ctx.strokeStyle = "rgba(225, 250, 255, 0.44)";
      ctx.lineWidth = 1.5 * clamped.depthScale;
      ctx.beginPath();
      ctx.moveTo(p.x + wakeDir * 6, sy + 5 * clamped.depthScale);
      ctx.lineTo(p.x + wakeDir * wakeLen, sy + (12 + Math.sin(this.time * 4 + ship.angle) * 2) * clamped.depthScale);
      ctx.moveTo(p.x + wakeDir * 6, sy + 7 * clamped.depthScale);
      ctx.lineTo(p.x + wakeDir * (wakeLen * 0.85), sy + (2 - Math.sin(this.time * 4 + ship.angle) * 2) * clamped.depthScale);
      ctx.stroke();
      ctx.restore();
      this._drawWarshipModel(ctx, p.x, sy, ship.type, ship.level, dir, shipScale);
    }
    ctx.restore();
  }

  _drawMuzzleFlash(ctx, x, y, r, color = "#fff2a6") {
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
    g.addColorStop(0, "rgba(255,255,255,0.96)");
    g.addColorStop(0.45, color);
    g.addColorStop(1, "rgba(255,140,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
      ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWaterSplash(ctx, x, y, progress, tw, color = "rgba(186, 245, 255,") {
    ctx.save();
    const alpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = color + (alpha * 0.85).toFixed(2) + ")";
    ctx.lineWidth = 2.5 * alpha + 0.6;
    ctx.beginPath();
    ctx.ellipse(x, y, tw * (0.45 + progress * 1.6), tw * 0.45 * (0.45 + progress * 1.6), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(232, 252, 255," + (alpha * 0.9).toFixed(2) + ")";
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + 0.4;
      const dist = progress * tw * 0.9;
      const lift = Math.sin(progress * Math.PI) * 18;
      ctx.beginPath();
      ctx.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist * 0.42 - lift, 2.3 * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBattleScene(ctx, w, h, pal) {
    const { cityA, cityB, state } = this.battle;
    const scale = Math.min(w / 920, h / 500);
    const tw = 42 * scale;
    const th = 21 * scale;
    const ax = w * 0.27;
    const bx = w * 0.73;
    const cy = h * 0.64;

    // Dramatic Boss Phase 2 Storm Front: darkened stormy sky + distant lightning flashes
    if (state?.bossPhase === 2) {
      ctx.save();
      const sg = ctx.createLinearGradient(0, 0, 0, h);
      sg.addColorStop(0, "rgba(18, 6, 36, 0.58)");
      sg.addColorStop(0.45, "rgba(54, 10, 48, 0.34)");
      sg.addColorStop(1, "rgba(8, 10, 26, 0.26)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);
      if (this.stormFlash > 0.05) {
        ctx.fillStyle = "rgba(220, 200, 255," + (this.stormFlash * 0.28).toFixed(2) + ")";
        ctx.fillRect(0, 0, w, h * 0.52);
      }
      ctx.restore();
    }

    this._drawIslandBody(ctx, cityA.island, cityA.metrics, ax, cy, tw, th, pal, {
      interactive: false,
      revealAge: 10,
    });
    this._drawIslandBody(ctx, cityB.island, cityB.metrics, bx, cy, tw, th, pal, {
      interactive: false,
      revealAge: 10,
    });

    // Player's built 3D Naval Fleet warships sailing in combat formation beside Island A!
    const fleetA = state?.a?.fleet || this.fleetLevels;
    const bHorizon = this._horizonY ?? 0;
    const shipSlots = {
      gunboat: { x: ax + tw * 3.15, y: clampWaterPosition(cy + th * 2.15, cy, bHorizon, 26).y },
      destroyer: { x: ax + tw * 2.6, y: clampWaterPosition(cy - th * 1.95, cy, bHorizon, 26).y },
      dreadnought: { x: ax + tw * 3.65, y: clampWaterPosition(cy + th * 0.15, cy, bHorizon, 26).y },
    };
    const shipScale = clamp(scale * 0.96, 0.62, 1.05);
    ctx.save();
    if (this._horizonY != null) {
      ctx.beginPath();
      ctx.rect(0, this._horizonY, ctx.canvas.width, ctx.canvas.height);
      ctx.clip();
    }
    if (fleetA?.destroyer > 0) this._drawWarshipModel(ctx, shipSlots.destroyer.x, shipSlots.destroyer.y, "destroyer", fleetA.destroyer, 1, shipScale);
    if (fleetA?.dreadnought > 0) this._drawWarshipModel(ctx, shipSlots.dreadnought.x, shipSlots.dreadnought.y, "dreadnought", fleetA.dreadnought, 1, shipScale);
    if (fleetA?.gunboat > 0) this._drawWarshipModel(ctx, shipSlots.gunboat.x, shipSlots.gunboat.y, "gunboat", fleetA.gunboat, 1, shipScale);
    ctx.restore();

    const hpRatioA = state?.a ? state.a.hp / Math.max(1, state.a.maxHp) : 1;
    const hpRatioB = state?.b ? state.b.hp / Math.max(1, state.b.maxHp) : 1;
    if (state?.a && state.a.hp > 0 && hpRatioA < 0.6) this._drawDamageSmoke(ctx, ax, cy - tw * 0.75, tw, hpRatioA < 0.3 ? 2 : 1);
    if (state?.b && state.b.hp > 0 && hpRatioB < 0.6) this._drawDamageSmoke(ctx, bx, cy - tw * 0.75, tw, hpRatioB < 0.3 ? 2 : 1);

    // Boss Phase 2 pulsing crimson/violet power aura + rising embers
    if (state?.bossPhase === 2) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 7);
      ctx.save();
      const auraG = ctx.createRadialGradient(bx, cy - tw * 0.3, tw * 1.1, bx, cy - tw * 0.3, tw * 5.2);
      auraG.addColorStop(0, "rgba(255, 52, 128," + (0.24 * pulse).toFixed(2) + ")");
      auraG.addColorStop(0.55, "rgba(168, 55, 255," + (0.18 * pulse).toFixed(2) + ")");
      auraG.addColorStop(1, "rgba(168, 55, 255, 0)");
      ctx.fillStyle = auraG;
      ctx.beginPath();
      ctx.ellipse(bx, cy - tw * 0.2, tw * 5.2, th * 5.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 68, 136," + (0.85 * pulse).toFixed(2) + ")";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(bx, cy, tw * 4.3, th * 4.7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(192, 108, 255," + (0.65 * (1.2 - pulse)).toFixed(2) + ")";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(bx, cy, tw * 4.9, th * 5.3, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Rising crimson/violet plasma embers
      for (let e = 0; e < 8; e++) {
        const age = (this.time * 0.9 + e * 0.125) % 1;
        const ex = bx + Math.sin(this.time * 2.4 + e * 1.9) * tw * 2.3;
        const ey = cy + th * 1.4 - age * tw * 3.6;
        ctx.fillStyle = e % 2 === 0 ? "rgba(255, 92, 152," + (1 - age).toFixed(2) + ")" : "rgba(196, 132, 255," + (1 - age).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(ex, ey, 2.8 * (1 - age) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (state?.enemyTelegraph) {
      const pulse = 0.7 + 0.3 * Math.sin(this.time * 12);
      const orbY = cy - tw * 2.5;
      ctx.save();
      const og = ctx.createRadialGradient(bx, orbY, 3, bx, orbY, tw * 1.45 * pulse);
      og.addColorStop(0, "rgba(255, 250, 220, 0.95)");
      og.addColorStop(0.45, "rgba(255, 58, 82, 0.85)");
      og.addColorStop(1, "rgba(255, 30, 60, 0)");
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(bx, orbY, tw * 1.45 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 74, 98, 0.55)";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, orbY);
      ctx.lineTo(ax, cy - tw * 0.5);
      ctx.stroke();
      ctx.restore();
    }
    if (state?.a?.shieldTurns > 0) this._drawShieldDome(ctx, ax, cy - tw * 0.35, tw * 3.8, th * 4.4, state.a.perfectShield ? 1 : 0.85, !!state.a.perfectShield);
    if (state?.b?.shieldTurns > 0) this._drawShieldDome(ctx, bx, cy - tw * 0.35, tw * 3.8, th * 4.4, 0.85, false);

    // Battle FX: arcing cannonballs, lightning storms, impact bursts, fireworks
    for (const fx of this.fx) {
      if (fx.age < 0) continue;
      const t = clamp(fx.age / fx.dur, 0, 1);
      const sx = fx.from === "A" ? ax : bx;
      const ex = fx.to === "A" ? ax : bx;

      if (fx.kind === "phase2") {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 82, 152," + (1 - t).toFixed(2) + ")";
        ctx.lineWidth = 5 * (1 - t) + 1;
        ctx.beginPath();
        ctx.ellipse(bx, cy, tw * (2.2 + t * 6.5), th * (2.4 + t * 6.5), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (fx.kind === "repair") {
        const cx = fx.side === "A" ? ax : bx;
        ctx.save();
        ctx.strokeStyle = "rgba(88, 240, 195," + (1 - t).toFixed(2) + ")";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy - tw * 0.2, tw * (2.6 + t * 1.2), th * (2.8 + t * 1.2), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = "800 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "rgba(6, 18, 24, 0.9)";
        const lbl = "🔧 +" + fx.heal + " HP";
        ctx.strokeText(lbl, cx, cy - tw * 2.2 - t * 28);
        ctx.fillStyle = "#6ef7c8";
        ctx.fillText(lbl, cx, cy - tw * 2.2 - t * 28);
        ctx.restore();
      } else if (fx.kind === "fleet_volley") {
        const originSlot = shipSlots[fx.shipClass] || shipSlots.gunboat;
        const fsx = originSlot.x + 18;
        const fsy = originSlot.y - 10;
        if (t < 0.22) {
          this._drawMuzzleFlash(ctx, fsx, fsy, fx.shipClass === "dreadnought" ? 20 : 13, fx.shipClass === "dreadnought" ? "#d8b4fe" : fx.shipClass === "destroyer" ? "#fde047" : "#67e8f9");
        }
        if (fx.shipClass === "dreadnought") {
          // Massive glowing plasma beam from Titan Dreadnought!
          if (t < 0.68) {
            ctx.save();
            ctx.strokeStyle = "rgba(192, 132, 252, 0.9)";
            ctx.shadowColor = "#a855f7";
            ctx.shadowBlur = 16;
            ctx.lineWidth = 7 * (1 - t * 0.5);
            ctx.beginPath();
            ctx.moveTo(fsx, fsy);
            ctx.lineTo(ex, cy - tw * 0.5);
            ctx.stroke();
            ctx.strokeStyle = "#f5f3ff";
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();
          } else {
            const ep = (t - 0.68) / 0.32;
            this._drawWaterSplash(ctx, ex - tw * 0.9, cy + th * 1.1, ep, tw, "rgba(216, 180, 254,");
            this._drawDamageNumber(ctx, ex, cy - tw * 2.0 - ep * 32, fx.dmg, fx.crit, fx.shielded, "#d8b4fe");
          }
        } else {
          // Gunboat rapid cyan tracers or Destroyer twin golden broadsides
          const shots = fx.shipClass === "destroyer" ? 2 : 3;
          if (t < 0.66) {
            const p = t / 0.66;
            for (let k = 0; k < shots; k++) {
              const sp = clamp(p - k * 0.08, 0, 1);
              const px = fsx + (ex - fsx) * sp;
              const py = fsy + (cy - tw * 0.4 - fsy) * sp - Math.sin(sp * Math.PI) * (fx.shipClass === "destroyer" ? h * 0.16 : h * 0.09);
              ctx.fillStyle = fx.shipClass === "destroyer" ? "#fde047" : "#56f0ff";
              ctx.beginPath();
              ctx.arc(px, py, fx.shipClass === "destroyer" ? 4.8 : 3.4, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const ep = (t - 0.66) / 0.34;
            this._drawWaterSplash(ctx, ex - tw * 0.7, cy + th * 1.2, ep, tw);
            this._drawDamageNumber(ctx, ex, cy - tw * 1.9 - ep * 30, fx.dmg, fx.crit, fx.shielded, fx.shipClass === "destroyer" ? "#ffe066" : "#67e8f9");
          }
        }
      } else if (fx.kind === "perfect_block") {
        this._drawShieldDome(ctx, ax, cy - tw * 0.35, tw * (4.1 + t * 1.4), th * (4.6 + t * 1.4), 1 - t * 0.8, true);
        ctx.save();
        ctx.font = "900 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = "rgba(10, 14, 28, 0.92)";
        const lbl = "★ PERFECT BLOCK! +" + (fx.perfectEnergy || 25) + "⚡" + (fx.perfectHeal ? " +" + fx.perfectHeal + " HP" : "");
        ctx.strokeText(lbl, ax, cy - tw * 2.6 - t * 34);
        ctx.fillStyle = "#ffe566";
        ctx.fillText(lbl, ax, cy - tw * 2.6 - t * 34);
        ctx.restore();
      } else if (fx.kind === "orbital") {
        if (t < 0.72) {
          ctx.save();
          for (let k = -2; k <= 2; k++) {
            const lx = ex + k * tw * 0.7;
            const bw = (14 - Math.abs(k) * 2) * (1 - t * 0.4);
            const bg = ctx.createLinearGradient(lx - bw, 0, lx + bw, 0);
            bg.addColorStop(0, "rgba(255, 200, 60, 0)");
            bg.addColorStop(0.5, "rgba(255, 248, 195, 0.96)");
            bg.addColorStop(1, "rgba(255, 200, 60, 0)");
            ctx.fillStyle = bg;
            ctx.fillRect(lx - bw, 0, bw * 2, cy + tw * 0.2);
          }
          ctx.restore();
        }
        ctx.strokeStyle = "rgba(255, 224, 96," + (1 - t).toFixed(2) + ")";
        ctx.lineWidth = 5 * (1 - t);
        ctx.beginPath();
        ctx.ellipse(ex, cy, tw * (1.2 + t * 5), th * (1.2 + t * 5), 0, 0, Math.PI * 2);
        ctx.stroke();
        this._drawDamageNumber(ctx, ex, cy - tw * 2.1 - t * 44, fx.dmg, true, fx.shielded, "#ffe566");
      } else if (fx.kind === "aegis") {
        const cx = fx.side === "A" ? ax : bx;
        this._drawShieldDome(ctx, cx, cy - tw * 0.35, tw * (3.6 + t * 0.6), th * (4.2 + t * 0.6), 1 - t * 0.5);
        ctx.fillStyle = "#7effd4";
        ctx.font = "bold 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("AEGIS +" + fx.heal + " HP", cx, cy - tw * 2.5 - t * 28);
      } else if (fx.kind === "storm") {
        // Jagged cyan Solana Storm lightning bolt from sky onto target island!
        if (t < 0.65) {
          ctx.save();
          ctx.strokeStyle = "#80f8ff";
          ctx.shadowColor = "#00f0ff";
          ctx.shadowBlur = 18;
          ctx.lineWidth = 4.5 * (1 - t);
          ctx.beginPath();
          let lx = ex + (Math.random() - 0.5) * 16;
          ctx.moveTo(lx, 0);
          for (let seg = 1; seg <= 7; seg++) {
            lx = ex + (Math.random() - 0.5) * 34;
            ctx.lineTo(lx, (cy / 7) * seg);
          }
          ctx.stroke();
          ctx.restore();
        }
        // Impact shockwave ring
        ctx.strokeStyle = "rgba(96, 245, 255," + (1 - t).toFixed(2) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(ex, cy, tw * (0.8 + t * 3.4), th * (0.8 + t * 3.4), 0, 0, Math.PI * 2);
        ctx.stroke();
        this._drawDamageNumber(ctx, ex, cy - tw * 1.8 - t * 36, fx.dmg, fx.crit, fx.shielded, "#70f5ff");
      } else if (fx.kind === "salvo" || fx.kind === "volley") {
        const arcH = fx.kind === "salvo" ? h * 0.34 : h * 0.24;
        if (t < 0.18) {
          this._drawMuzzleFlash(ctx, sx + (fx.from === "A" ? tw * 1.1 : -tw * 1.1), cy - tw * 0.95, fx.kind === "salvo" ? 20 : 12);
        }
        if (t < 0.68) {
          const p = t / 0.68;
          const px = sx + (ex - sx) * p;
          const py = cy - tw * 0.9 - Math.sin(p * Math.PI) * arcH;
          // Fiery trail
          ctx.strokeStyle = fx.kind === "salvo" ? "rgba(255, 140, 48, 0.72)" : "rgba(255, 224, 120, 0.58)";
          ctx.lineWidth = fx.kind === "salvo" ? 4.5 : 2.5;
          ctx.beginPath();
          const prevP = Math.max(0, p - 0.14);
          ctx.moveTo(sx + (ex - sx) * prevP, cy - tw * 0.9 - Math.sin(prevP * Math.PI) * arcH);
          ctx.lineTo(px, py);
          ctx.stroke();
          // Glowing projectile head
          ctx.fillStyle = fx.kind === "salvo" ? "#ff9d3b" : "#fff099";
          ctx.beginPath();
          ctx.arc(px, py, fx.kind === "salvo" ? 7 : 4.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Impact explosion burst
          const ep = (t - 0.68) / 0.32;
          const expR = (fx.kind === "salvo" ? 48 : 28) * ep;
          const g = ctx.createRadialGradient(ex, cy - tw * 0.4, 2, ex, cy - tw * 0.4, Math.max(4, expR));
          g.addColorStop(0, "rgba(255, 244, 180," + (1 - ep).toFixed(2) + ")");
          g.addColorStop(0.55, "rgba(255, 118, 48," + ((1 - ep) * 0.85).toFixed(2) + ")");
          g.addColorStop(1, "rgba(255, 60, 20, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ex, cy - tw * 0.4, Math.max(4, expR), 0, Math.PI * 2);
          ctx.fill();
          this._drawWaterSplash(ctx, ex + (fx.to === "B" ? -tw * 0.85 : tw * 0.85), cy + th * 1.35, ep, tw);
          this._drawDamageNumber(ctx, ex, cy - tw * 1.6 - ep * 32, fx.dmg, fx.crit, fx.shielded, fx.crit ? "#ffe159" : "#ff8a65");
        }
      } else if (fx.kind === "precision_crit") {
        const tx = fx.tx || bx;
        const ty = fx.ty || (cy - tw * 0.8);
        if (t < 0.35) {
          const beamAlpha = 1 - t / 0.35;
          ctx.save();
          ctx.strokeStyle = "rgba(112, 248, 255," + (beamAlpha * 0.95).toFixed(2) + ")";
          ctx.lineWidth = 7 * beamAlpha + 1.5;
          ctx.beginPath();
          ctx.moveTo(ax + tw * 0.9, cy - tw * 0.9);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.strokeStyle = "rgba(255, 246, 178," + beamAlpha.toFixed(2) + ")";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          this._drawMuzzleFlash(ctx, ax + tw * 0.9, cy - tw * 0.9, 22 * beamAlpha, "#fff4aa");
          ctx.restore();
        }
        ctx.save();
        ctx.strokeStyle = "rgba(255, 224, 96," + (1 - t).toFixed(2) + ")";
        ctx.lineWidth = 3.2 * (1 - t) + 1;
        ctx.beginPath();
        ctx.arc(tx, ty, 10 + t * 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(8, 12, 26, 0.92)";
        ctx.strokeText("🎯 PRECISION CRIT!", tx, ty - 28 - t * 30);
        ctx.fillStyle = "#ffe566";
        ctx.fillText("🎯 PRECISION CRIT!", tx, ty - 28 - t * 30);
        this._drawDamageNumber(ctx, tx, ty - 6 - t * 30, fx.dmg, true, false, "#70f8ff");
        ctx.restore();
      } else if (fx.kind === "drone_intercept") {
        const tx = fx.tx || (w * 0.5);
        const ty = fx.ty || (cy - tw * 1.4);
        ctx.save();
        const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, 8 + t * 38);
        g.addColorStop(0, "rgba(255, 250, 210," + (1 - t).toFixed(2) + ")");
        g.addColorStop(0.5, "rgba(80, 240, 255," + ((1 - t) * 0.85).toFixed(2) + ")");
        g.addColorStop(1, "rgba(40, 180, 255, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, 8 + t * 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 4;
        ctx.strokeStyle = "rgba(6, 12, 28, 0.9)";
        ctx.strokeText("+" + fx.energyGain + " ⚡ INTERCEPT!", tx, ty - 14 - t * 28);
        ctx.fillStyle = "#70f8ff";
        ctx.fillText("+" + fx.energyGain + " ⚡ INTERCEPT!", tx, ty - 14 - t * 28);
        ctx.restore();
      } else if (fx.kind === "firework") {
        const cx = (fx.side === "A" ? ax : bx) + fx.offX;
        const fy = cy - tw * 1.8 + fx.offY;
        for (let k = 0; k < 14; k++) {
          const ang = (k / 14) * Math.PI * 2;
          const dist = t * 52;
          ctx.fillStyle = fx.color;
          ctx.globalAlpha = Math.max(0, 1 - t);
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * dist, fy + Math.sin(ang) * dist + t * t * 18, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }

    const targetLabelBoxes = [];
    const drawTargetLabels = [];

    // Draw clickable Weak-Point Reticles on enemy island
    for (const wp of this.battleTargets) {
      const wx = bx + wp.ox * tw * 1.45;
      const wy = cy + wp.oy * tw * 1.05;
      wp.screenX = wx;
      wp.screenY = wy;
      const remain = Math.max(0, 1 - wp.age / wp.maxAge);
      const pulse = 1 + 0.12 * Math.sin(this.time * 9);
      const r = 22 * pulse;
      ctx.save();
      const halo = ctx.createRadialGradient(wx, wy, 2, wx, wy, r * 1.5);
      halo.addColorStop(0, "rgba(255, 224, 96, 0.36)");
      halo.addColorStop(0.65, "rgba(255, 68, 92, 0.24)");
      halo.addColorStop(1, "rgba(255, 68, 92, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(wx, wy, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wx, wy, r, -Math.PI / 2, -Math.PI / 2 + remain * Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ff4d6d";
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 4; k++) {
        const ang = this.time * 2.2 + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(wx + Math.cos(ang) * (r * 0.45), wy + Math.sin(ang) * (r * 0.45));
        ctx.lineTo(wx + Math.cos(ang) * (r * 1.25), wy + Math.sin(ang) * (r * 1.25));
        ctx.stroke();
      }
      ctx.fillStyle = "#fff5b8";
      ctx.beginPath();
      ctx.arc(wx, wy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      const labelY = wy - r * 1.25 - 46;
      drawTargetLabels.push({ wx, labelY });
      const clampedX = Math.max(54, Math.min(w - 54, wx));
      targetLabelBoxes.push({ x: clampedX - 50, y: labelY, w: 100, h: 17 });
      ctx.restore();
    }

    // Draw clickable incoming Boss Drones / Torpedoes
    for (const dr of this.battleDrones) {
      const p = clamp(dr.t, 0, 1);
      const dx = bx + (ax - bx) * p;
      const dy = cy - tw * 1.15 - Math.sin(p * Math.PI) * dr.arcH + Math.sin(this.time * 9 + dr.wobble) * 5;
      dr.screenX = dx;
      dr.screenY = dy;
      ctx.save();
      const trailGrad = ctx.createLinearGradient(dx + 34, dy - 4, dx, dy);
      trailGrad.addColorStop(0, "rgba(255, 72, 100, 0)");
      trailGrad.addColorStop(1, "rgba(255, 130, 72, 0.85)");
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(dx + 34, dy - 4);
      ctx.lineTo(dx + 4, dy);
      ctx.stroke();
      const ringR = 18 + 3 * Math.sin(this.time * 11);
      ctx.strokeStyle = "rgba(112, 248, 255, 0.88)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(dx, dy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#1f293d";
      ctx.beginPath();
      ctx.moveTo(dx - 13, dy);
      ctx.lineTo(dx + 6, dy - 7);
      ctx.lineTo(dx + 11, dy);
      ctx.lineTo(dx + 6, dy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ff5c7c";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#ff4d6d";
      ctx.beginPath();
      ctx.arc(dx - 4, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      let labelTop = dy - ringR - 17;
      let labelX = dx;
      for (const b of targetLabelBoxes) {
        const nearX = labelX + 36 > b.x && labelX - 36 < b.x + b.w;
        if (nearX && labelTop + 16 > b.y - 2 && labelTop < b.y + b.h + 2) {
          labelTop = b.y - 19;
        }
      }
      ctx.restore();
      dr._body = { x: dx, y: dy, r: ringR + 8 };
      dr._label = { x: labelX, y: labelTop };
    }


    for (const lab of drawTargetLabels) {
      let lx = Math.max(54, Math.min(w - 54, lab.wx));
      let ly = lab.labelY;
      const hitDrone = () => this.battleDrones.some((dr) => {
        if (!dr._body) return false;
        const cx = Math.max(lx - 50, Math.min(dr._body.x, lx + 50));
        const cy = Math.max(ly, Math.min(dr._body.y, ly + 17));
        const dx = dr._body.x - cx;
        const dy = dr._body.y - cy;
        return dx * dx + dy * dy < dr._body.r * dr._body.r;
      });
      let guard = 0;
      while (hitDrone() && guard < 5) { ly -= 18; guard++; }
      ctx.save();
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(12, 16, 32, 0.92)";
      ctx.beginPath();
      ctx.roundRect(lx - 50, ly, 100, 17, 6);
      ctx.fill();
      ctx.strokeStyle = "#ffe066";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = "#ffe880";
      ctx.fillText("TARGET LOCK · 1.75×", lx, ly + 12);
      ctx.restore();
      lab._final = { x: lx - 50, y: ly, w: 100, h: 17 };
    }
    for (const dr of this.battleDrones) {
      if (!dr._label) continue;
      const body = dr._body;
      const candidates = [
        { x: body.x, y: body.y - body.r - 18 },
        { x: body.x + body.r + 40, y: body.y - 8 },
        { x: body.x - body.r - 40, y: body.y - 8 },
        { x: body.x, y: body.y + body.r + 4 },
        { x: body.x + body.r + 40, y: body.y - body.r - 18 },
        { x: body.x - body.r - 40, y: body.y - body.r - 18 },
      ];
      const hits = (x, y) => {
        const box = { x: x - 34, y, w: 68, h: 15 };
        if (box.x < 4 || box.x + box.w > w - 4 || box.y < 4 || box.y + box.h > h - 4) return true;
        const cx = Math.max(box.x, Math.min(body.x, box.x + box.w));
        const cy = Math.max(box.y, Math.min(body.y, box.y + box.h));
        if ((body.x - cx) ** 2 + (body.y - cy) ** 2 < (body.r + 2) ** 2) return true;
        for (const lab of drawTargetLabels) {
          const b = lab._final;
          if (!b) continue;
          if (box.x < b.x + b.w + 3 && box.x + box.w > b.x - 3 && box.y < b.y + b.h + 3 && box.y + box.h > b.y - 3) return true;
        }
        return false;
      };
      let labelX = candidates[0].x;
      let labelTop = candidates[0].y;
      for (const cnd of candidates) {
        if (!hits(cnd.x, cnd.y)) { labelX = cnd.x; labelTop = cnd.y; break; }
      }
      ctx.save();
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(8, 16, 32, 0.9)";
      ctx.beginPath();
      ctx.roundRect(labelX - 34, labelTop, 68, 15, 5);
      ctx.fill();
      ctx.strokeStyle = "#70f8ff";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = "#8cf8ff";
      ctx.fillText("TAP +12 ⚡", labelX, labelTop + 11);
      ctx.restore();
    }
    // Slanted storm rain streaks in Boss Phase 2
    if (state?.bossPhase === 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(195, 225, 255, 0.32)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (const r of this.rainDrops) {
        const rx = r.x * w;
        const ry = r.y * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * 0.28, ry + r.len);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawDamageSmoke(ctx, cx, cy, tw, level = 1) {
    ctx.save();
    const plumes = level >= 2 ? 9 : 5;
    for (let i = 0; i < plumes; i++) {
      const age = (this.time * (0.65 + level * 0.15) + i / plumes) % 1;
      const sx = cx + Math.sin(this.time * 2.1 + i * 1.9) * tw * (0.7 + age * 0.45);
      const sy = cy - age * tw * (1.7 + level * 0.5);
      ctx.fillStyle = "rgba(28, 28, 38," + ((1 - age) * (0.34 + level * 0.16)).toFixed(2) + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, (6 + level * 2) + age * 13, 0, Math.PI * 2);
      ctx.fill();
      if (level >= 2 || i % 2 === 1) {
        const emberY = cy - ((this.time * 1.3 + i * 0.27) % 1) * tw * 1.9;
        const emberX = cx + Math.cos(this.time * 3.4 + i * 2.3) * tw * 0.9;
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 198, 64," + ((1 - age) * 0.9).toFixed(2) + ")" : "rgba(255, 92, 36," + ((1 - age) * 0.85).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(emberX, emberY, level >= 2 ? 3.2 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawShieldDome(ctx, cx, cy, rx, ry, alpha = 0.85, gold = false) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.15, cx, cy, rx);
    if (gold) {
      grad.addColorStop(0, "rgba(255, 232, 110, 0.08)");
      grad.addColorStop(0.75, "rgba(255, 210, 70, " + (0.28 * alpha).toFixed(2) + ")");
      grad.addColorStop(1, "rgba(255, 240, 140, " + (0.68 * alpha).toFixed(2) + ")");
    } else {
      grad.addColorStop(0, "rgba(80, 245, 255, 0.05)");
      grad.addColorStop(0.75, "rgba(80, 245, 255, " + (0.24 * alpha).toFixed(2) + ")");
      grad.addColorStop(1, "rgba(120, 255, 240, " + (0.55 * alpha).toFixed(2) + ")");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = gold ? "rgba(255, 232, 120," + (0.95 * alpha).toFixed(2) + ")" : "rgba(130, 252, 255," + (0.85 * alpha).toFixed(2) + ")";
    ctx.lineWidth = gold ? 2.8 : 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawDamageNumber(ctx, x, y, dmg, crit, shielded, color) {
    ctx.save();
    ctx.font = (crit ? "900 22px" : "800 17px") + " system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(6, 12, 28, 0.88)";
    const label = "-" + dmg + (crit ? " CRIT!" : "") + (shielded ? " 🛡" : "");
    ctx.strokeText(label, x, y);
    ctx.fillStyle = color;
    ctx.fillText(label, x, y);
    ctx.restore();
  }

  _drawLivingWeather(ctx, w, h, horizonY, look) {
    const bossStorm = this.mode === "battle" && this.battle?.state?.bossPhase === 2;

    // Night tint over the whole scene (kept light so the island stays readable)
    if (look.night > 0.02) {
      ctx.fillStyle = "rgba(6, 12, 44, " + (look.night * 0.22).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }
    // Warm sunset wash
    if (look.twilight > 0.05 && look.night < 0.9) {
      ctx.fillStyle = "rgba(255, 120, 60, " + (look.twilight * 0.1 * (1 - look.cloud * 0.6)).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }
    // Overcast gloom
    const gloom = Math.max(0, look.cloud - 0.4) * 0.14 + look.storm * 0.1;
    if (gloom > 0.01) {
      ctx.fillStyle = "rgba(20, 28, 46, " + gloom.toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }

    // Rain streaks (skip when boss storm already draws its own)
    if (look.rain > 0.04 && !bossStorm) {
      const slant = 0.18 + look.wind * 0.35;
      ctx.save();
      ctx.strokeStyle = "rgba(200, 228, 255, " + (0.18 + look.rain * 0.32).toFixed(2) + ")";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      const count = Math.floor(this.rainDrops.length * Math.min(1, look.rain * 1.2));
      for (let i = 0; i < count; i++) {
        const r = this.rainDrops[i];
        const rx = r.x * w;
        const ry = r.y * h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * slant, ry + r.len * (0.8 + look.storm * 0.5));
      }
      ctx.stroke();
      // Splashes on the sea
      ctx.strokeStyle = "rgba(215, 240, 255, " + (look.rain * 0.35).toFixed(2) + ")";
      for (let i = 0; i < count; i += 3) {
        const r = this.rainDrops[(i + 7) % this.rainDrops.length];
        const sx = ((r.x + r.y * 0.7) % 1) * w;
        const sy = horizonY + 10 + ((r.y * 1.9 + i * 0.13) % 1) * (h - horizonY - 16);
        const rr = 2 + ((this.time * 3 + i) % 1) * 5;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rr, rr * 0.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sea fog banks drifting across the horizon and foreground
    if (look.fog > 0.03) {
      ctx.save();
      for (let band = 0; band < 4; band++) {
        const by = horizonY - 30 + band * (h - horizonY) * 0.28;
        const drift = Math.sin(this.time * 0.25 + band * 1.7) * w * 0.08;
        const g = ctx.createLinearGradient(0, by - 40, 0, by + 50);
        const a = look.fog * (band === 0 ? 0.5 : 0.24);
        g.addColorStop(0, "rgba(214, 226, 236, 0)");
        g.addColorStop(0.5, "rgba(214, 226, 236, " + a.toFixed(3) + ")");
        g.addColorStop(1, "rgba(214, 226, 236, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(drift - 20, by - 40, w + 40, 90);
      }
      ctx.fillStyle = "rgba(206, 220, 232, " + (look.fog * 0.12).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Lightning: sky flash + jagged bolt
    if (look.lightning > 0.03 && !bossStorm) {
      ctx.save();
      ctx.fillStyle = "rgba(225, 232, 255, " + (look.lightning * 0.42).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
      if (look.lightning > 0.35) {
        let bx = look.lightningX * w;
        let by = 0;
        ctx.strokeStyle = "rgba(240, 244, 255, " + Math.min(1, look.lightning * 1.2).toFixed(2) + ")";
        ctx.lineWidth = 3.4;
        ctx.shadowColor = "#bcd4ff";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        const segs = 7;
        for (let i = 1; i <= segs; i++) {
          by = (horizonY * 0.95 * i) / segs;
          bx += Math.sin(i * 12.9898 + look.lightningX * 78.233) * 22;
          ctx.lineTo(bx, by);
          if (i === 3) {
            ctx.lineTo(bx + 26, by + 22);
            ctx.moveTo(bx, by);
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawForegroundAtmosphere(ctx, w, h, pal, opts) {
    // Soaring seagulls in Daylight & Sunset
    const lk = this._frameLook;
    const birdsOk = (this.theme === "day" || this.theme === "sunset") && !(lk && (lk.rain > 0.35 || lk.night > 0.6));
    if (birdsOk) {
      ctx.strokeStyle = this.theme === "sunset" || (lk && lk.twilight > 0.45) ? "rgba(60, 24, 42, 0.65)" : "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.6;
      const skyBand = this._horizonY || h * 0.25;
      for (const b of this.birds) {
        const bx = w * 0.5 + Math.cos(b.angle) * w * b.radius;
        const by = clamp(skyBand * (0.58 + b.yOff * 1.8) + Math.sin(b.angle * 2) * 8, 12, skyBand - 12);
        const wing = Math.sin(b.flap) * 4.5;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by + wing);
        ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 3, bx + 7, by + wing);
        ctx.stroke();
      }
    }

    // Drifting snow in Arctic Frost
    if (this.theme === "frost") {
      ctx.fillStyle = "rgba(240, 252, 255, 0.78)";
      for (const f of this.snowflakes) {
        const fx = (f.x * w + Math.sin(this.time * 1.4 + f.drift) * 14 + w) % w;
        const fy = f.y * h;
        ctx.beginPath();
        ctx.arc(fx, fy, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Harvest burst particles & floating XP text
    if (opts.interactive) {
      for (const p of this.particles) {
        const alpha = Math.max(0, 1 - p.age / p.dur);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.text) {
          ctx.font = "800 16px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = "rgba(8, 16, 32, 0.85)";
          ctx.strokeText(p.text, p.x, p.y);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, p.x, p.y);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}

// ---------- Living Skies palette grading ----------
function parseColor(c) {
  if (typeof c !== "string") return null;
  if (c[0] === "#") {
    const hex = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), 1];
  }
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(",").map((x) => parseFloat(x));
  return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
}

function fmtColor(rgba) {
  const [r, g, b, a] = rgba;
  const R = Math.round(clamp(r, 0, 255)), G = Math.round(clamp(g, 0, 255)), B = Math.round(clamp(b, 0, 255));
  return a >= 0.999 ? "rgb(" + R + ", " + G + ", " + B + ")" : "rgba(" + R + ", " + G + ", " + B + ", " + a.toFixed(3) + ")";
}

function mixColors(a, b, t) {
  const pa = parseColor(a), pb = parseColor(b);
  if (!pa || !pb) return a;
  return fmtColor([0, 1, 2, 3].map((i) => pa[i] + (pb[i] - pa[i]) * t));
}

function scaleColor(a, k, add = 0) {
  const p = parseColor(a);
  if (!p) return a;
  return fmtColor([p[0] * k + add, p[1] * k + add, p[2] * k + add, p[3]]);
}

const SKY_KEYS = ["skyTop", "skyMid", "skyHorizon", "seaTop", "seaMid", "seaDeep", "sunColor", "sunGlow", "shimmer", "foam"];
const LAND_KEYS = [
  "grassTop", "grassLeft", "grassRight", "sandTop", "sandLeft", "sandRight", "stoneTop", "stoneLeft", "stoneRight",
  "cliffLeft", "cliffRight", "marbleTop", "marbleLeft", "marbleRight", "obsidianTop", "obsidianLeft", "obsidianRight",
  "roofTerracotta", "roofTeal",
];

// Blend the chosen theme toward sunset / night palettes by sun position, then dull it under clouds.
export function gradePalette(base, look, theme) {
  const out = { ...base };
  const sunsetPal = THEME_PALETTES.sunset;
  const nightPal = THEME_PALETTES.neon;
  const nightBias = theme === "neon" ? 0 : look.night;
  const sunsetBias = theme === "neon" || theme === "frost" ? look.twilight * 0.35 : Math.min(1, look.twilight * 0.95 + look.golden * 0.45);
  for (const k of SKY_KEYS) {
    if (!out[k]) continue;
    if (sunsetBias > 0.01) out[k] = mixColors(out[k], sunsetPal[k] || out[k], sunsetBias);
    if (nightBias > 0.01) out[k] = mixColors(out[k], nightPal[k] || out[k], nightBias);
  }
  for (const k of LAND_KEYS) {
    if (!out[k]) continue;
    if (sunsetBias > 0.01) out[k] = mixColors(out[k], sunsetPal[k] || out[k], sunsetBias * 0.7);
    if (nightBias > 0.01) out[k] = mixColors(out[k], nightPal[k] || out[k], nightBias * 0.8);
  }
  const dull = Math.min(0.5, look.cloud * 0.18 + look.storm * 0.2 + look.fog * 0.2);
  if (dull > 0.01) {
    for (const k of SKY_KEYS.concat(LAND_KEYS)) {
      if (out[k]) out[k] = mixColors(out[k], "#6d7a8c", dull);
    }
  }
  if (look.lightning > 0.05) {
    for (const k of SKY_KEYS) if (out[k]) out[k] = scaleColor(out[k], 1, look.lightning * 40);
  }
  // Windows glow warmer at night
  if (look.night > 0.3) {
    out.windowLit = mixColors(out.windowLit, "#ffd98a", look.night * 0.8);
    out.windowGlow = "rgba(255, 205, 110, " + (0.25 + look.night * 0.5).toFixed(2) + ")";
  }
  return out;
}

export function celestialPosition(look, w, h, horizonY) {
  const t = look.time;
  // Day arc from t=0.25 (left horizon) to t=0.75 (right horizon)
  const dayFrac = (t - 0.25) / 0.5;
  const isDay = dayFrac >= -0.04 && dayFrac <= 1.04;
  if (isDay) {
    const f = clamp(dayFrac, -0.04, 1.04);
    return {
      x: w * (0.08 + f * 0.84),
      y: horizonY + 8 - Math.sin(f * Math.PI) * (horizonY * 0.76 + 8),
      moon: false,
      alpha: 1,
    };
  }
  // Night arc for the moon: from t=0.75 to t=1.25
  let nf = t >= 0.75 ? (t - 0.75) / 0.5 : (t + 0.25) / 0.5;
  nf = clamp(nf, 0, 1);
  return {
    x: w * (0.08 + nf * 0.84),
    y: horizonY + 8 - Math.sin(nf * Math.PI) * (horizonY * 0.76 + 8),
    moon: true,
    alpha: 1,
  };
}
