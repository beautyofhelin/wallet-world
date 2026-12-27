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

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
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
  }

  setTheme(theme) {
    this.theme = THEME_PALETTES[theme] ? theme : "day";
  }

  setIsland(island, metrics) {
    this.island = island;
    this.metrics = metrics;
    this.mode = "island";
    this.selectedId = null;
    this.revealAge = 0;
    this.particles = [];
    this.resetCamera(true);
    this._spawnBoats();
  }

  setBattle(cityA, cityB, state) {
    this.mode = "battle";
    this.battle = { cityA, cityB, state };
    this.fx = [];
    this.particles = [];
    this.shake = 0;
    this.resetCamera(true);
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

  _spawnBoats() {
    this.boats = [];
    const count = 4;
    for (let i = 0; i < count; i++) {
      const supply = i < 2;
      this.boats.push({
        id: "boat-" + i,
        angle: (i / count) * Math.PI * 2 + 0.4,
        orbitRx: 5.5 + (i % 2) * 1.15,
        orbitRy: 4.9 + ((i + 1) % 2) * 1.1,
        speed: (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 3) * 0.03),
        supply,
        respawn: 0,
        screenX: 0,
        screenY: 0,
      });
    }
  }

  addBattleFx(event) {
    if (!event) return;
    if (event.kind === "aegis") {
      this.fx.push({ kind: "aegis", side: event.from, age: 0, dur: 1.1, heal: event.heal });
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

  spawnHarvestBurst(x, y, label = "+15 XP") {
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
        color: i % 2 === 0 ? "#ffe270" : "#70f5ff",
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

    // Supply boats get priority so they are always crisp to tap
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

  harvestBoat(boat) {
    boat.respawn = 9;
    this.spawnHarvestBurst(boat.screenX, boat.screenY, "+15 XP");
  }

  step(dt) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += safeDt;
    this.revealAge += safeDt;

    // Smooth camera interpolation
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, safeDt * 11);
    this.panX += (this.targetPanX - this.panX) * Math.min(1, safeDt * 11);
    this.panY += (this.targetPanY - this.panY) * Math.min(1, safeDt * 11);

    if (this.shake > 0) this.shake = Math.max(0, this.shake - safeDt * 24);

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
    const pal = THEME_PALETTES[this.theme] || THEME_PALETTES.day;
    const horizonY = h * 0.41;

    ctx.save();
    if (this.shake > 0 && opts.interactive) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    // 1. Atmospheric Sky & Celestial Bodies
    this._drawSky(ctx, w, h, horizonY, pal);

    // 2. Multi-layered Living Ocean
    this._drawOcean(ctx, w, h, horizonY, pal);

    // 3. Mode-specific world
    if (this.mode === "battle" && this.battle) {
      this._drawBattleScene(ctx, w, h, pal);
    } else if (this.island) {
      this._drawSingleIsland(ctx, w, h, pal, opts);
    }

    // 4. Foreground atmospheric details (birds, snow, particles)
    this._drawForegroundAtmosphere(ctx, w, h, pal, opts);

    ctx.restore();
  }

  _drawSky(ctx, w, h, horizonY, pal) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(0.62, pal.skyMid);
    skyGrad.addColorStop(1, pal.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 14);

    // Stars in Neon Night & Arctic Frost
    if (this.theme === "neon" || this.theme === "frost") {
      for (const s of this.stars) {
        const twinkle = 0.45 + 0.55 * Math.sin(this.time * 2.1 + s.phase);
        ctx.fillStyle = "rgba(230, 245, 255," + (twinkle * (this.theme === "neon" ? 0.9 : 0.45)).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Aurora Borealis ribbons in Arctic Frost
    if (this.theme === "frost") {
      ctx.save();
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = h * (0.09 + band * 0.055);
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
    const celX = this.theme === "sunset" ? w * 0.74 : w * 0.8;
    const celY = this.theme === "sunset" ? horizonY - 22 : h * 0.16;
    const glowR = this.theme === "sunset" ? 95 : 68;
    const halo = ctx.createRadialGradient(celX, celY, 6, celX, celY, glowR);
    halo.addColorStop(0, pal.sunGlow);
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(celX, celY, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (this.theme === "neon") {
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
      ctx.arc(celX, celY, this.theme === "sunset" ? 28 : 22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft sculpted clouds (Daylight & Sunset)
    if (this.theme === "day" || this.theme === "sunset") {
      for (const c of this.clouds) {
        const cx = c.x * w;
        const cy = c.y * h;
        const s = c.scale * (w / 900);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        ctx.fillStyle = this.theme === "sunset" ? "rgba(255, 205, 178, 0.42)" : "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.ellipse(0, 8, 44, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(-18, 0, 22, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(10, -4, 28, 19, 0, 0, Math.PI * 2);
        ctx.ellipse(30, 4, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _drawOcean(ctx, w, h, horizonY, pal) {
    const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    seaGrad.addColorStop(0, pal.seaTop);
    seaGrad.addColorStop(0.42, pal.seaMid);
    seaGrad.addColorStop(1, pal.seaDeep);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Subtle horizon mist glow
    const mist = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 26);
    mist.addColorStop(0, "rgba(255,255,255,0)");
    mist.addColorStop(0.4, this.theme === "neon" ? "rgba(56, 220, 255, 0.14)" : "rgba(255, 240, 215, 0.22)");
    mist.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizonY - 10, w, 36);

    // Shimmering specular sun/moon reflection column on water
    const celX = this.theme === "sunset" ? w * 0.74 : w * 0.8;
    ctx.fillStyle = pal.shimmer;
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      const y = horizonY + 8 + t * (h - horizonY - 14);
      const spread = 16 + t * 54;
      const waveX = Math.sin(this.time * 1.9 + i * 1.3) * (6 + t * 14);
      const segW = spread * (0.45 + 0.55 * Math.abs(Math.sin(this.time * 1.4 + i)));
      ctx.beginPath();
      ctx.roundRect(celX + waveX - segW * 0.5, y, segW, 2.2 + t * 1.6, 2);
      ctx.fill();
    }

    // Gentle layered ocean swells
    ctx.lineWidth = 1.25;
    for (let row = 0; row < 12; row++) {
      const frac = row / 12;
      const y = horizonY + 18 + frac * (h - horizonY - 24);
      ctx.strokeStyle =
        this.theme === "neon"
          ? "rgba(80, 225, 255," + (0.06 + frac * 0.08).toFixed(2) + ")"
          : "rgba(255, 255, 255," + (0.06 + frac * 0.09).toFixed(2) + ")";
      ctx.beginPath();
      for (let x = 0; x <= w; x += 48) {
        const dy = Math.sin(x * 0.015 + this.time * (0.9 + frac * 0.5) + row * 1.4) * (2 + frac * 3);
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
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
    const baseScale = Math.min(w / 760, h / 500);
    const z = opts.interactive ? this.zoom : 1.08;
    const tw = 56 * baseScale * z;
    const th = 28 * baseScale * z;
    const originX = w * 0.5 + (opts.interactive ? this.panX : 0);
    const originY = h * 0.58 + (opts.interactive ? this.panY : 0);

    if (opts.interactive) this.hitBoxes = [];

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

    // Back boats (behind island)
    this._drawBoats(ctx, island.size, originX, originY, tw, th, pal, false);

    // Draw full island (terrain, piers, bridges, trees, buildings)
    this._drawIslandBody(ctx, island, this.metrics, originX, originY, tw, th, pal, {
      interactive: !!opts.interactive,
      revealAge: opts.interactive ? this.revealAge : 10,
      selectedId: this.selectedId,
      hoverId: this.hoverId,
    });

    // Front boats (in front of island)
    this._drawBoats(ctx, island.size, originX, originY, tw, th, pal, true);
  }

  _drawIslandBody(ctx, island, metrics, originX, originY, tw, th, pal, cfg) {
    const size = island.size;
    const arch = island.archetype || "harbor-outpost";
    const tileAt = (x, y) => (x >= 0 && y >= 0 && x < size && y < size ? island.tiles[y * size + x] : null);

    // 1. Soft underwater reef / lagoon glow under island
    const reefGrad = ctx.createRadialGradient(originX, originY + th * 0.4, tw * 0.6, originX, originY + th * 0.4, tw * 5.2);
    if (arch === "program-titan") {
      reefGrad.addColorStop(0, "rgba(0, 225, 255, 0.24)");
      reefGrad.addColorStop(1, "rgba(0, 225, 255, 0)");
    } else if (arch === "castaway-raft") {
      reefGrad.addColorStop(0, "rgba(64, 232, 214, 0.34)");
      reefGrad.addColorStop(1, "rgba(64, 232, 214, 0)");
    } else {
      reefGrad.addColorStop(0, "rgba(72, 218, 210, 0.26)");
      reefGrad.addColorStop(1, "rgba(72, 218, 210, 0)");
    }
    ctx.fillStyle = reefGrad;
    ctx.beginPath();
    ctx.ellipse(originX, originY + th * 0.4, tw * 5.2, th * 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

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
        ctx.strokeStyle = pal.foam;
        ctx.lineWidth = 2.2;
        const expand = 1.04 + foamPulse * 0.07;
        this._diamondPath(ctx, p.x, p.y + 2, tw * 0.5 * expand, th * 0.5 * expand);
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

    // Left cliff face
    ctx.fillStyle = leftColor;
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x, topY + hh);
    ctx.lineTo(x, topY + hh + baseDrop);
    ctx.lineTo(x - hw, topY + baseDrop);
    ctx.closePath();
    ctx.fill();

    // Right cliff face
    ctx.fillStyle = rightColor;
    ctx.beginPath();
    ctx.moveTo(x + hw, topY);
    ctx.lineTo(x, topY + hh);
    ctx.lineTo(x, topY + hh + baseDrop);
    ctx.lineTo(x + hw, topY + baseDrop);
    ctx.closePath();
    ctx.fill();

    // Top diamond with subtle gradient shading
    const tGrad = ctx.createLinearGradient(x - hw, topY - hh, x + hw, topY + hh);
    tGrad.addColorStop(0, topColor);
    tGrad.addColorStop(1, leftColor);
    ctx.fillStyle = tile.kind === "raft" ? topColor : tGrad;
    this._diamondPath(ctx, x, topY, hw, hh);
    ctx.fill();

    // Subtle bevel edge highlight
    ctx.strokeStyle = tile.kind === "circuit" || tile.kind === "core-pad"
      ? pal.circuitGlow
      : "rgba(255,255,255,0.16)";
    ctx.lineWidth = tile.kind === "core-pad" ? 1.4 : 0.8;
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
    }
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

    // Sweeping volumetric light cone!
    const sweepSpeed = 1.1 + Math.min(2.6, Math.log10((metrics?.tempoPerDay || 1) + 1) * 0.55);
    const beamAngle = Math.sin(this.time * sweepSpeed) * 0.65;
    const beamLen = tw * (this.theme === "neon" ? 2.9 : 2.1);
    ctx.save();
    ctx.translate(x, lampY);
    ctx.rotate(beamAngle);
    const bGrad = ctx.createLinearGradient(0, 0, beamLen, 0);
    bGrad.addColorStop(0, isProgram ? "rgba(80, 245, 255, 0.58)" : "rgba(255, 242, 168, 0.55)");
    bGrad.addColorStop(1, "rgba(255, 242, 168, 0)");
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(beamLen, -tw * 0.42);
    ctx.lineTo(beamLen, tw * 0.42);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
    for (const b of this.boats) {
      if (b.respawn > 0) continue;
      const gx = (size - 1) / 2 + Math.cos(b.angle) * b.orbitRx;
      const gy = (size - 1) / 2 + Math.sin(b.angle) * b.orbitRy;
      const p = this._project(gx, gy, size, originX, originY, tw, th);
      const isFront = p.y >= originY;
      if (isFront !== frontLayer) continue;

      const bob = Math.sin(this.time * 3 + b.angle * 2) * 2;
      const bx = p.x;
      const by = p.y + bob;
      b.screenX = bx;
      b.screenY = by;

      // V-shaped water wake
      ctx.strokeStyle = "rgba(220, 248, 255, 0.38)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by + 4);
      ctx.lineTo(bx, by + 1);
      ctx.lineTo(bx - 14, by - 3);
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

      // Wooden hull
      ctx.fillStyle = b.supply ? "#8f4e22" : "#6b4226";
      ctx.beginPath();
      ctx.moveTo(bx - 11, by);
      ctx.lineTo(bx + 12, by);
      ctx.lineTo(bx + 8, by + 5);
      ctx.lineTo(bx - 8, by + 5);
      ctx.closePath();
      ctx.fill();

      // Billowing sail
      ctx.fillStyle = b.supply ? "#fff2bf" : "#f5f8fc";
      ctx.beginPath();
      ctx.moveTo(bx - 1, by - 1);
      ctx.lineTo(bx - 1, by - 16);
      ctx.quadraticCurveTo(bx + 10, by - 10, bx + 8, by - 2);
      ctx.closePath();
      ctx.fill();

      // Lantern tip on cargo ship
      if (b.supply) {
        ctx.fillStyle = "#ffe36e";
        ctx.beginPath();
        ctx.arc(bx - 1, by - 17, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawBattleScene(ctx, w, h, pal) {
    const { cityA, cityB, state } = this.battle;
    const scale = Math.min(w / 1080, h / 560);
    const tw = 38 * scale;
    const th = 19 * scale;
    const ax = w * 0.27;
    const bx = w * 0.73;
    const cy = h * 0.62;

    this._drawIslandBody(ctx, cityA.island, cityA.metrics, ax, cy, tw, th, pal, {
      interactive: false,
      revealAge: 10,
    });
    this._drawIslandBody(ctx, cityB.island, cityB.metrics, bx, cy, tw, th, pal, {
      interactive: false,
      revealAge: 10,
    });

    // Active Aegis Shield Hexagonal Dome overlays
    if (state?.a?.shieldTurns > 0) this._drawShieldDome(ctx, ax, cy - tw * 0.35, tw * 3.8, th * 4.4);
    if (state?.b?.shieldTurns > 0) this._drawShieldDome(ctx, bx, cy - tw * 0.35, tw * 3.8, th * 4.4);

    // Battle FX: arcing cannonballs, lightning storms, impact bursts, fireworks
    for (const fx of this.fx) {
      if (fx.age < 0) continue;
      const t = clamp(fx.age / fx.dur, 0, 1);
      const sx = fx.from === "A" ? ax : bx;
      const ex = fx.to === "A" ? ax : bx;

      if (fx.kind === "aegis") {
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
          this._drawDamageNumber(ctx, ex, cy - tw * 1.6 - ep * 32, fx.dmg, fx.crit, fx.shielded, fx.crit ? "#ffe159" : "#ff8a65");
        }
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
  }

  _drawShieldDome(ctx, cx, cy, rx, ry, alpha = 0.85) {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy - ry * 0.2, rx * 0.15, cx, cy, rx);
    grad.addColorStop(0, "rgba(80, 245, 255, 0.05)");
    grad.addColorStop(0.75, "rgba(80, 245, 255, " + (0.24 * alpha).toFixed(2) + ")");
    grad.addColorStop(1, "rgba(120, 255, 240, " + (0.55 * alpha).toFixed(2) + ")");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(130, 252, 255," + (0.85 * alpha).toFixed(2) + ")";
    ctx.lineWidth = 2;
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

  _drawForegroundAtmosphere(ctx, w, h, pal, opts) {
    // Soaring seagulls in Daylight & Sunset
    if (this.theme === "day" || this.theme === "sunset") {
      ctx.strokeStyle = this.theme === "sunset" ? "rgba(60, 24, 42, 0.65)" : "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 1.6;
      for (const b of this.birds) {
        const bx = w * 0.5 + Math.cos(b.angle) * w * b.radius;
        const by = h * (0.28 + b.yOff) + Math.sin(b.angle * 2) * 14;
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
