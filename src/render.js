// 2.5D isometric canvas renderer for Wallet World. Plain Canvas 2D, no libraries.

export const THEME_PALETTES = {
  day: {
    skyTop: "#3f9bea", skyBottom: "#bfe9ff", seaTop: "#1f8fd1", seaBottom: "#0d5a96",
    wave: "rgba(255,255,255,0.22)", foam: "rgba(255,255,255,0.75)",
    grass: "#62c462", grassSide: "#8a5a34", sand: "#f3dc9c", sandSide: "#c9a766", shore: "#7fd3e6",
    cloud: "rgba(255,255,255,0.85)", stars: false, sun: "#fff4b8", glow: 0.0, window: "#fff1a8", night: false,
    rock: "#8d8f99", trunk: "#8b5a2b", leaf: "#2f9e44", snow: false,
  },
  sunset: {
    skyTop: "#3b2a6b", skyBottom: "#ff9a62", seaTop: "#c4567a", seaBottom: "#4a2a6e",
    wave: "rgba(255,220,180,0.25)", foam: "rgba(255,235,210,0.8)",
    grass: "#7fae55", grassSide: "#7a4a30", sand: "#f2c98a", sandSide: "#b98a55", shore: "#e79a86",
    cloud: "rgba(255,200,180,0.75)", stars: false, sun: "#ffd27a", glow: 0.35, window: "#ffe08a", night: false,
    rock: "#8a7480", trunk: "#7a4a2b", leaf: "#3f8f3a", snow: false,
  },
  neon: {
    skyTop: "#05061a", skyBottom: "#1b1240", seaTop: "#121a4a", seaBottom: "#06081f",
    wave: "rgba(120,200,255,0.18)", foam: "rgba(120,240,255,0.7)",
    grass: "#1f6f6a", grassSide: "#2a2340", sand: "#4b4470", sandSide: "#2c2848", shore: "#1d6f9a",
    cloud: "rgba(120,110,190,0.35)", stars: true, sun: "#e8ecff", glow: 1.0, window: "#7df9ff", night: true,
    rock: "#4a4666", trunk: "#4a3550", leaf: "#1f8f7a", snow: false,
  },
  frost: {
    skyTop: "#8fb8dc", skyBottom: "#e8f4ff", seaTop: "#5aa0c8", seaBottom: "#2c6a96",
    wave: "rgba(255,255,255,0.35)", foam: "rgba(255,255,255,0.9)",
    grass: "#e9f3fb", grassSide: "#8fa6bd", sand: "#d6e6f2", sandSide: "#9fb4c8", shore: "#a9dcf0",
    cloud: "rgba(255,255,255,0.9)", stars: false, sun: "#ffffff", glow: 0.15, window: "#fff6c8", night: false,
    rock: "#9fb0c2", trunk: "#6b4a33", leaf: "#3d7a6a", snow: true,
  },
};

const TW = 44; // tile width
const TH = 22; // tile height
const DEPTH = 12; // island side thickness

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

export function hsl(h, s, l, a = 1) {
  return `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
}

function rotXY(x, y, rot, n) {
  let rx = x, ry = y;
  for (let i = 0; i < rot; i++) {
    const nx = ry;
    const ny = n - 1 - rx;
    rx = nx; ry = ny;
  }
  return [rx, ry];
}

function diamond(ctx, sx, sy, w = TW, h = TH) {
  ctx.beginPath();
  ctx.moveTo(sx, sy - h / 2);
  ctx.lineTo(sx + w / 2, sy);
  ctx.lineTo(sx, sy + h / 2);
  ctx.lineTo(sx - w / 2, sy);
  ctx.closePath();
}

// Draw a box standing on tile center (sx, sy). w/d are fractions of a tile.
function box(ctx, sx, sy, w, d, hgt, top, left, right, ox = 0, oy = 0) {
  const hw = (TW / 2) * w;
  const hd = (TH / 2) * d;
  const cx = sx + ox;
  const cy = sy + oy;
  const topY = cy - hgt;
  // left face
  ctx.fillStyle = left;
  ctx.beginPath();
  ctx.moveTo(cx - hw, cy);
  ctx.lineTo(cx, cy + hd);
  ctx.lineTo(cx, topY + hd);
  ctx.lineTo(cx - hw, topY);
  ctx.closePath();
  ctx.fill();
  // right face
  ctx.fillStyle = right;
  ctx.beginPath();
  ctx.moveTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hd);
  ctx.lineTo(cx, topY + hd);
  ctx.lineTo(cx + hw, topY);
  ctx.closePath();
  ctx.fill();
  // top
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(cx, topY - hd);
  ctx.lineTo(cx + hw, topY);
  ctx.lineTo(cx, topY + hd);
  ctx.lineTo(cx - hw, topY);
  ctx.closePath();
  ctx.fill();
  return { cx, topY, hw, hd };
}

function pyramid(ctx, sx, sy, w, hgt, left, right, oy = 0) {
  const hw = (TW / 2) * w;
  const hd = (TH / 2) * w;
  const cy = sy + oy;
  ctx.fillStyle = left;
  ctx.beginPath();
  ctx.moveTo(cx0(sx) - hw, cy);
  ctx.lineTo(sx, cy + hd);
  ctx.lineTo(sx, cy - hgt);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = right;
  ctx.beginPath();
  ctx.moveTo(sx + hw, cy);
  ctx.lineTo(sx, cy + hd);
  ctx.lineTo(sx, cy - hgt);
  ctx.closePath();
  ctx.fill();
}
function cx0(x) { return x; }

function windows(ctx, face, sx, sy, hgt, rows, cols, color, glow, w = 0.7) {
  // face: 'left' or 'right'
  const hw = (TW / 2) * w;
  const hd = (TH / 2) * w;
  ctx.save();
  if (glow > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 6 * glow;
  }
  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = (c + 1) / (cols + 1);
      const z = 6 + r * 9;
      if (z > hgt - 5) continue;
      let px, py;
      if (face === "left") {
        px = sx - hw + hw * t;
        py = sy + hd * t - z;
      } else {
        px = sx + hw - hw * t;
        py = sy + hd * t - z;
      }
      ctx.fillRect(px - 1.6, py - 2.2, 3.2, 4.2);
    }
  }
  ctx.restore();
}

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.theme = "day";
    this.rot = 0;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.time = 0;
    this.hits = [];
    this.floaters = [];
    this.supplies = [];
    this.mode = "island";
    this.island = null;
    this.metrics = null;
    this.battle = null;
    this.hover = null;
    this.selected = null;
    this.dpr = 1;
    this.clouds = [
      { x: 0.1, y: 0.12, s: 1.0, v: 0.006 },
      { x: 0.55, y: 0.07, s: 0.7, v: 0.004 },
      { x: 0.8, y: 0.2, s: 1.2, v: 0.005 },
    ];
  }

  resize() {
    if (!this.canvas.isConnected) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (this.canvas.width !== w * dpr || this.canvas.height !== h * dpr) {
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
    }
    this.dpr = dpr;
    this.w = w;
    this.h = h;
  }

  palette() {
    return THEME_PALETTES[this.theme] || THEME_PALETTES.day;
  }

  drawSky(ctx, w, h, t) {
    const p = this.palette();
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.skyTop);
    g.addColorStop(0.48, p.skyBottom);
    g.addColorStop(0.5, p.seaTop);
    g.addColorStop(1, p.seaBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (p.stars) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (let i = 0; i < 70; i++) {
        const x = ((i * 97.13) % 1 + ((i * 37) % 100) / 100) % 1;
        const sx = ((i * 0.618033) % 1) * w;
        const sy = ((i * 0.381966) % 1) * h * 0.46;
        const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
        ctx.globalAlpha = 0.35 + 0.6 * tw;
        ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1.3, i % 5 === 0 ? 2 : 1.3);
      }
      ctx.globalAlpha = 1;
    }
    // sun or moon
    const sunX = this.theme === "sunset" ? w * 0.5 : w * 0.84;
    const sunY = this.theme === "sunset" ? h * 0.43 : h * 0.13;
    const rad = this.theme === "sunset" ? 46 : 26;
    const sg = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, rad * 2.4);
    sg.addColorStop(0, p.sun);
    sg.addColorStop(0.35, p.sun);
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = this.theme === "neon" ? 0.8 : 0.9;
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sunX, sunY, rad * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (this.theme === "neon") {
      ctx.fillStyle = p.seaBottom;
      ctx.beginPath();
      ctx.arc(sunX + 9, sunY - 6, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // clouds
    for (const c of this.clouds) {
      const cx = ((c.x + t * c.v) % 1.3 - 0.15) * w;
      const cy = c.y * h;
      this.cloud(ctx, cx, cy, 34 * c.s, p.cloud);
    }
    // waves
    ctx.strokeStyle = p.wave;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      const y = h * 0.52 + ((i * 37) % Math.max(1, h * 0.48));
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yy = y + Math.sin(x * 0.02 + t * 1.3 + i) * 2.2;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  cloud(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.5, 0, Math.PI * 2);
    ctx.arc(x + s * 0.5, y - s * 0.2, s * 0.62, 0, Math.PI * 2);
    ctx.arc(x + s * 1.05, y, s * 0.48, 0, Math.PI * 2);
    ctx.arc(x + s * 0.5, y + s * 0.15, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Project a grid coordinate (tile center) for an island placed at origin.
  project(island, x, y, origin) {
    const [rx, ry] = rotXY(x, y, this.rot, island.size);
    const c = (island.size - 1) / 2;
    return {
      sx: origin.x + (rx - ry) * (TW / 2),
      sy: origin.y + (rx + ry - 2 * c) * (TH / 2) - (c * 0) ,
      depth: rx + ry,
      rx, ry,
    };
  }

  drawIsland(ctx, island, metrics, origin, opts = {}) {
    const p = this.palette();
    const t = this.time;
    const n = island.size;
    const tiles = island.tiles.map((tl) => ({ ...tl, ...this.project(island, tl.x, tl.y, origin) }));
    tiles.sort((a, b) => a.depth - b.depth || a.rx - b.rx);

    // water glow under island
    const shadow = ctx.createRadialGradient(origin.x, origin.y + 40, 10, origin.x, origin.y + 40, TW * 6);
    shadow.addColorStop(0, "rgba(0,0,0,0.22)");
    shadow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(origin.x, origin.y + 60, TW * 6.2, TH * 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // foam ring
    for (const tl of tiles) {
      if (tl.kind !== "shore") continue;
      const pulse = 1 + Math.sin(t * 1.8 + tl.x * 0.7 + tl.y * 0.5) * 0.06;
      ctx.strokeStyle = p.foam;
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 2 + tl.x + tl.y);
      ctx.lineWidth = 1.5;
      diamond(ctx, tl.sx, tl.sy + 2, TW * 1.25 * pulse, TH * 1.25 * pulse);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const byKey = new Map();
    for (const b of island.buildings) byKey.set(b.y * n + b.x, b);
    const pierTiles = new Map();
    for (const pr of island.piers) {
      for (let k = 1; k <= pr.len; k++) pierTiles.set(pr.y * n + (pr.x + k), pr);
    }

    const hits = opts.hits;
    for (const tl of tiles) {
      if (tl.kind === "sea") continue;
      if (tl.kind === "shore") {
        ctx.fillStyle = p.shore;
        ctx.globalAlpha = 0.55;
        diamond(ctx, tl.sx, tl.sy + 3, TW * 0.98, TH * 0.98);
        ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }
      const top = tl.kind === "grass" ? p.grass : p.sand;
      const side = tl.kind === "grass" ? p.grassSide : p.sandSide;
      // sides (only visible on front edges, draw always; hidden ones get covered)
      ctx.fillStyle = shade(side, -0.12);
      ctx.beginPath();
      ctx.moveTo(tl.sx - TW / 2, tl.sy);
      ctx.lineTo(tl.sx, tl.sy + TH / 2);
      ctx.lineTo(tl.sx, tl.sy + TH / 2 + DEPTH);
      ctx.lineTo(tl.sx - TW / 2, tl.sy + DEPTH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shade(side, -0.28);
      ctx.beginPath();
      ctx.moveTo(tl.sx + TW / 2, tl.sy);
      ctx.lineTo(tl.sx, tl.sy + TH / 2);
      ctx.lineTo(tl.sx, tl.sy + TH / 2 + DEPTH);
      ctx.lineTo(tl.sx + TW / 2, tl.sy + DEPTH);
      ctx.closePath();
      ctx.fill();
      const checker = (tl.x + tl.y) % 2 === 0 ? 0.03 : -0.02;
      ctx.fillStyle = shade(top, checker);
      diamond(ctx, tl.sx, tl.sy);
      ctx.fill();
      if (p.snow && tl.kind === "grass") {
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        diamond(ctx, tl.sx, tl.sy, TW * 0.6, TH * 0.6);
        ctx.fill();
      }
    }

    // piers
    for (const pr of island.piers) {
      for (let k = 1; k <= pr.len; k++) {
        const pos = this.project(island, pr.x + k, pr.y, origin);
        const bob = Math.sin(t * 1.5 + k) * 0.6;
        box(ctx, pos.sx, pos.sy + 4 + bob, 0.8, 0.55, 5, "#b9854f", "#8a5e34", "#6f4a28");
        if (hits && k === pr.len) {
          hits.push({ kind: "pier", b: { type: "pier", x: pr.x, y: pr.y }, sx: pos.sx, sy: pos.sy, r: 20, origin });
        }
      }
    }

    // buildings in painter order
    const objs = [];
    for (const b of island.buildings) {
      const pos = this.project(island, b.x, b.y, origin);
      objs.push({ b, ...pos });
    }
    objs.sort((a, b) => a.depth - b.depth || a.rx - b.rx);
    for (const o of objs) {
      this.drawBuilding(ctx, o.b, o.sx, o.sy, island, metrics, t);
      if (hits) {
        const tall = o.b.type === "citadel" ? 60 : o.b.type === "tower" || o.b.type === "lighthouse" || o.b.type === "spire" ? 50 : 26;
        hits.push({ kind: "building", b: o.b, sx: o.sx, sy: o.sy - tall * 0.35, r: o.b.type === "citadel" ? 40 : 22, tall, origin });
      }
      if (this.selected && this.selected.id === o.b.id && !opts.mini) {
        ctx.strokeStyle = "#ffe066";
        ctx.lineWidth = 2.5;
        diamond(ctx, o.sx, o.sy, TW * 0.95, TH * 0.95);
        ctx.stroke();
      }
    }
    return objs;
  }

  drawBuilding(ctx, b, sx, sy, island, metrics, t) {
    const p = this.palette();
    const hue = island.hue;
    const accent = hsl(hue, 62, p.night ? 58 : 52);
    const accentL = hsl(hue, 62, p.night ? 68 : 64);
    const accentD = hsl(hue, 55, p.night ? 40 : 38);
    const glow = p.glow;
    const wallL = p.night ? "#3a3560" : "#f1e6d2";
    const wallR = p.night ? "#2a2648" : "#d8c8ae";
    const wallT = p.night ? "#4a4578" : "#fff6e6";
    switch (b.type) {
      case "citadel": {
        const lvl = b.level;
        // base platform
        box(ctx, sx + TW / 4, sy + TH / 4, 1.7, 1.7, 8, p.night ? "#4b4575" : "#e8dcc4", p.night ? "#332f55" : "#c9b89a", p.night ? "#282444" : "#b3a184");
        const hgt = 26 + lvl * 12;
        const gold = lvl >= 4;
        const top = gold ? "#ffd75a" : accentL;
        box(ctx, sx + TW / 4, sy + TH / 4 - 8, 1.25, 1.25, hgt, top, gold ? "#e0b23c" : accent, gold ? "#b88a22" : accentD);
        windows(ctx, "left", sx + TW / 4, sy + TH / 4 - 8, hgt, Math.max(1, lvl), 2, p.window, 0.4 + glow, 1.25);
        windows(ctx, "right", sx + TW / 4, sy + TH / 4 - 8, hgt, Math.max(1, lvl), 2, p.window, 0.4 + glow, 1.25);
        // upper tier
        if (lvl >= 2) {
          box(ctx, sx + TW / 4, sy + TH / 4 - 8 - hgt, 0.8, 0.8, 16 + lvl * 4, top, gold ? "#e0b23c" : accent, gold ? "#b88a22" : accentD);
        }
        const topZ = 8 + hgt + (lvl >= 2 ? 16 + lvl * 4 : 0);
        // roof
        pyramid(ctx, sx + TW / 4, sy + TH / 4, 0.95, 18, "#d9534f", "#b23b3b", -topZ);
        // flag
        const fx = sx + TW / 4;
        const fy = sy + TH / 4 - topZ - 18;
        ctx.strokeStyle = "#5a4632";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - 16);
        ctx.stroke();
        const wave = Math.sin(t * 4) * 2;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 16);
        ctx.lineTo(fx + 13, fy - 12 + wave);
        ctx.lineTo(fx, fy - 8);
        ctx.closePath();
        ctx.fill();
        // treasury glow
        if (lvl >= 3) {
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 2.5);
          const g = ctx.createRadialGradient(sx + TW / 4, sy + TH / 4 - 10, 2, sx + TW / 4, sy + TH / 4 - 10, 50);
          g.addColorStop(0, gold ? "rgba(255,215,90,0.9)" : "rgba(80,230,170,0.7)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx + TW / 4, sy + TH / 4 - 10, 50, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case "tower": {
        const hgt = 24 + b.h * 12;
        const tint = b.variant === 1 ? hsl(hue + 30, 40, p.night ? 45 : 70) : b.variant === 2 ? (p.night ? "#3b4a70" : "#cfd8e6") : (p.night ? "#3a3560" : "#e9eef5");
        box(ctx, sx, sy, 0.72, 0.72, hgt, shade(tint.startsWith("#") ? tint : "#dde5f0", 0.1), tint.startsWith("#") ? shade(tint, -0.05) : tint, tint.startsWith("#") ? shade(tint, -0.2) : hsl(hue + 30, 40, p.night ? 34 : 56));
        windows(ctx, "left", sx, sy, hgt, Math.floor(hgt / 9), 2, p.window, 0.3 + glow, 0.72);
        windows(ctx, "right", sx, sy, hgt, Math.floor(hgt / 9), 2, p.window, 0.3 + glow, 0.72);
        if (p.night || glow > 0.3) {
          ctx.fillStyle = hsl(hue + 160, 90, 65);
          ctx.fillRect(sx - 1, sy - hgt - 12, 2, 6);
        }
        break;
      }
      case "house": {
        const hgt = 12 + b.h * 4;
        box(ctx, sx, sy, 0.62, 0.62, hgt, wallT, wallL, wallR);
        const roofC = ["#d9663f", "#c7503a", "#b5651d", hsl(hue, 50, 48)][b.variant % 4];
        pyramid(ctx, sx, sy, 0.78, 12, shade(roofC.startsWith("#") ? roofC : "#c0603a", 0.08), roofC.startsWith("#") ? shade(roofC, -0.15) : roofC, -hgt);
        ctx.fillStyle = p.window;
        ctx.fillRect(sx - 7, sy - hgt + 3, 3, 4);
        ctx.fillStyle = "#6b4a2b";
        ctx.fillRect(sx + 3, sy - 2, 3.5, 6);
        break;
      }
      case "market": {
        box(ctx, sx, sy, 0.7, 0.55, 9, "#a8743f", "#8a5a30", "#6e4624");
        const cols = [["#ff6b6b", "#fff"], ["#ffd166", "#fff"], ["#4ecdc4", "#fff"]][b.variant % 3];
        const y0 = sy - 20;
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i % 2 ? cols[1] : cols[0];
          ctx.fillRect(sx - 15 + i * 6, y0, 6, 6);
        }
        ctx.fillStyle = "#6b4a2b";
        ctx.fillRect(sx - 15, y0 + 6, 1.5, 12);
        ctx.fillRect(sx + 13.5, y0 + 6, 1.5, 12);
        break;
      }
      case "bridge": {
        ctx.strokeStyle = "#a8743f";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sx - 16, sy + 2);
        ctx.quadraticCurveTo(sx, sy - 14, sx + 16, sy + 2);
        ctx.stroke();
        ctx.strokeStyle = "#6e4624";
        ctx.lineWidth = 1;
        ctx.stroke();
        break;
      }
      case "shield": {
        box(ctx, sx, sy, 0.34, 0.34, 22, "#cfd8e6", "#9aa7ba", "#7f8b9e");
        const pulse = 0.55 + 0.35 * Math.sin(t * 3 + b.x);
        ctx.save();
        ctx.globalAlpha = b.intact ? pulse : pulse * 0.5;
        ctx.shadowColor = "#5ff0ff";
        ctx.shadowBlur = 12;
        ctx.fillStyle = b.intact ? "#6ff3ff" : "#9fd0d8";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 34);
        ctx.lineTo(sx + 6, sy - 30);
        ctx.lineTo(sx + 5, sy - 23);
        ctx.quadraticCurveTo(sx, sy - 18, sx - 5, sy - 23);
        ctx.lineTo(sx - 6, sy - 30);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        break;
      }
      case "workshop": {
        box(ctx, sx, sy, 0.7, 0.6, 13, "#8d8f99", "#6f717a", "#585a63");
        pyramid(ctx, sx, sy, 0.82, 8, "#5d4a3c", "#4a3a2e", -13);
        // smoke
        for (let i = 0; i < 3; i++) {
          const ph = (t * 0.5 + i / 3) % 1;
          ctx.globalAlpha = (1 - ph) * 0.45;
          ctx.fillStyle = "#555";
          ctx.beginPath();
          ctx.arc(sx + 7 + ph * 6, sy - 26 - ph * 22, 3 + ph * 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case "crane": {
        ctx.strokeStyle = "#e0a526";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy - 40);
        ctx.lineTo(sx + 22, sy - 40);
        ctx.stroke();
        const swing = Math.sin(t * 1.2) * 3;
        ctx.lineWidth = 1;
        ctx.strokeStyle = "#444";
        ctx.beginPath();
        ctx.moveTo(sx + 18, sy - 40);
        ctx.lineTo(sx + 18 + swing, sy - 24);
        ctx.stroke();
        ctx.fillStyle = "#b23b3b";
        ctx.fillRect(sx + 15 + swing, sy - 24, 6, 5);
        break;
      }
      case "spire": {
        const hgt = 30 + b.h * 8;
        box(ctx, sx, sy, 0.3, 0.3, hgt, "#dfe7f5", p.night ? "#4b4f80" : "#aab6cc", p.night ? "#383b66" : "#8c98b0");
        const pulse = 0.5 + 0.5 * Math.sin(t * 5 + b.x * 2);
        ctx.save();
        ctx.shadowColor = "#b388ff";
        ctx.shadowBlur = 10 + pulse * 8;
        ctx.fillStyle = `rgba(190,140,255,${0.6 + pulse * 0.4})`;
        ctx.beginPath();
        ctx.arc(sx, sy - hgt - 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case "lighthouse": {
        const hgt = 46;
        // striped tower
        const stripes = 5;
        for (let i = 0; i < stripes; i++) {
          const col = i % 2 ? "#e8504a" : "#f7f3ea";
          box(ctx, sx, sy - (i * hgt) / stripes, 0.36 - i * 0.015, 0.36 - i * 0.015, hgt / stripes + 0.5, col, shade(col, -0.08), shade(col, -0.22));
        }
        box(ctx, sx, sy - hgt, 0.42, 0.42, 8, "#ffe58a", "#3b3b48", "#2b2b36");
        pyramid(ctx, sx, sy, 0.5, 9, "#b23b3b", "#8e2c2c", -hgt - 8);
        // beam
        const ang = t * (b.beamSpeed || 0.6);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const dir of [0, Math.PI]) {
          const a = ang + dir;
          const len = 120;
          const ex = sx + Math.cos(a) * len;
          const ey = sy - hgt - 4 + Math.sin(a) * len * 0.45;
          const g = ctx.createLinearGradient(sx, sy - hgt - 4, ex, ey);
          g.addColorStop(0, "rgba(255,240,170,0.55)");
          g.addColorStop(1, "rgba(255,240,170,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(sx, sy - hgt - 4);
          ctx.lineTo(ex + Math.cos(a + 1.57) * 14, ey + Math.sin(a + 1.57) * 7);
          ctx.lineTo(ex - Math.cos(a + 1.57) * 14, ey - Math.sin(a + 1.57) * 7);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case "tree": {
        ctx.fillStyle = p.trunk;
        ctx.fillRect(sx - 1.5, sy - 14, 3, 14);
        ctx.strokeStyle = p.leaf;
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI + (i * Math.PI) / 4 + Math.sin(t * 1.5 + b.x) * 0.05;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 14);
          ctx.quadraticCurveTo(sx + Math.cos(a) * 9, sy - 18 + Math.sin(a) * 4, sx + Math.cos(a) * 15, sy - 12 + Math.sin(a) * 9);
          ctx.stroke();
        }
        break;
      }
      case "pine": {
        ctx.fillStyle = p.trunk;
        ctx.fillRect(sx - 1.5, sy - 8, 3, 8);
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = shade(p.leaf.startsWith("#") ? p.leaf : "#2f7a55", -i * 0.08);
          ctx.beginPath();
          ctx.moveTo(sx, sy - 30 + i * 7);
          ctx.lineTo(sx + 10 - i, sy - 14 + i * 5);
          ctx.lineTo(sx - 10 + i, sy - 14 + i * 5);
          ctx.closePath();
          ctx.fill();
        }
        if (p.snow) {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.moveTo(sx, sy - 30);
          ctx.lineTo(sx + 4, sy - 24);
          ctx.lineTo(sx - 4, sy - 24);
          ctx.fill();
        }
        break;
      }
      case "rock": {
        const s = 0.3 + (b.variant || 0) * 0.2;
        box(ctx, sx, sy, s + 0.2, s + 0.1, 6 + s * 10, shade(p.rock, 0.15), p.rock, shade(p.rock, -0.2));
        break;
      }
      case "raft": {
        box(ctx, sx, sy + Math.sin(t * 2) * 1, 0.8, 0.6, 3, "#b9854f", "#8a5e34", "#6f4a28");
        ctx.strokeStyle = "#6b4a2b";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 2);
        ctx.lineTo(sx, sy - 20);
        ctx.stroke();
        ctx.fillStyle = "#f4f1e8";
        ctx.beginPath();
        ctx.moveTo(sx, sy - 20);
        ctx.lineTo(sx + 10, sy - 12);
        ctx.lineTo(sx, sy - 8);
        ctx.fill();
        break;
      }
      default:
        box(ctx, sx, sy, 0.5, 0.5, 10, wallT, wallL, wallR);
    }
  }

  boat(ctx, x, y, t, opts = {}) {
    const bob = Math.sin(t * 2.2 + x * 0.05) * 1.8;
    const yy = y + bob;
    ctx.fillStyle = opts.color || "#8a4f2a";
    ctx.beginPath();
    ctx.moveTo(x - 14, yy);
    ctx.lineTo(x + 14, yy);
    ctx.lineTo(x + 9, yy + 7);
    ctx.lineTo(x - 9, yy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#5a4632";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, yy);
    ctx.lineTo(x, yy - 20);
    ctx.stroke();
    ctx.fillStyle = opts.sail || "#fffaf0";
    ctx.beginPath();
    ctx.moveTo(x + 1, yy - 19);
    ctx.quadraticCurveTo(x + 12, yy - 10, x + 1, yy - 3);
    ctx.closePath();
    ctx.fill();
    if (opts.glow) {
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 4);
      const g = ctx.createRadialGradient(x, yy - 6, 2, x, yy - 6, 26);
      g.addColorStop(0, opts.glow);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, yy - 6, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (opts.crate) {
      ctx.fillStyle = "#d9a441";
      ctx.fillRect(x - 10, yy - 6, 7, 6);
      ctx.strokeStyle = "#8a6420";
      ctx.strokeRect(x - 10, yy - 6, 7, 6);
    }
  }

  buoy(ctx, x, y, t) {
    const bob = Math.sin(t * 2.6 + x * 0.03) * 2;
    ctx.save();
    ctx.shadowColor = "#ffd75a";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffd75a";
    ctx.beginPath();
    ctx.arc(x, y + bob, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(x - 2, y + bob - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  fitScale(w, h) {
    const islandW = TW * (this.island ? this.island.size : 15) * 0.92;
    const islandH = TH * (this.island ? this.island.size : 15) * 0.95 + 120;
    return Math.min(w / islandW, h / islandH);
  }

  renderIslandScene(dt) {
    this.resize();
    const ctx = this.ctx;
    const w = this.w, h = this.h;
    this.time += dt;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSky(ctx, w, h, this.time);
    if (!this.island) return;
    const base = this.fitScale(w, h);
    const scale = base * this.zoom;
    const origin = { x: w / 2 + this.panX, y: h * 0.5 + this.panY };
    ctx.save();
    ctx.translate(origin.x, origin.y);
    ctx.scale(scale, scale);
    ctx.translate(-origin.x, -origin.y);
    const hits = [];
    this.drawIsland(ctx, this.island, this.metrics, origin, { hits });
    this.drawAmbientBoats(ctx, origin, scale);
    this.drawSupplies(ctx, origin);
    this.drawFloaters(ctx, origin);
    ctx.restore();
    // convert hits to screen coords
    this.hits = hits.map((hh) => ({
      ...hh,
      x: origin.x + (hh.sx - origin.x) * scale,
      y: origin.y + (hh.sy - origin.y) * scale,
      rr: hh.r * scale,
    }));
    this.supplyHits = this.supplies.filter((s) => !s.taken).map((s) => ({
      supply: s,
      x: origin.x + s.x * scale,
      y: origin.y + s.y * scale,
      rr: Math.max(24, 22 * scale),
    }));
    this.lastScale = scale;
    this.lastOrigin = origin;
  }

  harborScreen(origin) {
    const hb = this.island.harbor;
    return this.project(this.island, hb.x, hb.y, origin);
  }

  drawAmbientBoats(ctx, origin) {
    const m = this.metrics;
    const hb = this.harborScreen(origin);
    const tempo = m ? m.tempoPerDay : 0;
    const count = 1 + Math.min(3, Math.floor(Math.log10(tempo + 1)));
    const t = this.time;
    for (let i = 0; i < count; i++) {
      const ph = t * (0.08 + Math.min(0.2, tempo / 20000)) + i / count;
      const ang = ph * Math.PI * 2;
      const rx = TW * 6.6;
      const ry = TH * 5.4;
      const x = origin.x + Math.cos(ang) * rx;
      const y = origin.y + Math.sin(ang) * ry + 30;
      // skip if behind island (upper half) roughly draw anyway, painter is approximate
      if (Math.sin(ang) < -0.2) {
        this.boat(ctx, x, y, t, { sail: "#f4efe2" });
      }
    }
    for (let i = 0; i < count; i++) {
      const ph = t * (0.08 + Math.min(0.2, tempo / 20000)) + i / count;
      const ang = ph * Math.PI * 2;
      if (Math.sin(ang) >= -0.2) {
        const x = origin.x + Math.cos(ang) * TW * 6.6;
        const y = origin.y + Math.sin(ang) * TH * 5.4 + 30;
        this.boat(ctx, x, y, t, { sail: "#f4efe2" });
      }
    }
    void hb;
  }

  drawSupplies(ctx, origin) {
    const t = this.time;
    for (const s of this.supplies) {
      const x = s.x + origin.x;
      const y = s.y + origin.y;
      if (s.taken) {
        if (s.popT < 0.5) {
          s.popT += 0.016;
          ctx.globalAlpha = Math.max(0, 1 - s.popT * 2);
          ctx.strokeStyle = "#ffe58a";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, 10 + s.popT * 50, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        continue;
      }
      if (s.kind === "buoy") this.buoy(ctx, x, y, t);
      else this.boat(ctx, x, y, t, { glow: "rgba(120,255,220,0.9)", crate: true, sail: "#b8ffe9" });
      const my = y - 30 + Math.sin(t * 4 + s.x) * 3;
      ctx.save();
      ctx.fillStyle = "rgba(10,15,36,0.75)";
      ctx.beginPath();
      ctx.arc(x, my - 5, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe066";
      ctx.font = "bold 16px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", x, my + 1);
      ctx.restore();
    }
  }

  addFloater(x, y, text, color = "#ffe066") {
    this.floaters.push({ x, y, text, color, life: 0 });
  }

  drawFloaters(ctx, origin = { x: 0, y: 0 }) {
    for (const f of this.floaters) {
      f.life += 0.016;
      ctx.globalAlpha = Math.max(0, 1 - f.life / 1.4);
      ctx.font = "bold 18px Trebuchet MS, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.strokeText(f.text, f.x + origin.x, f.y + origin.y - f.life * 40);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x + origin.x, f.y + origin.y - f.life * 40);
      ctx.globalAlpha = 1;
    }
    this.floaters = this.floaters.filter((f) => f.life < 1.4);
  }

  pick(px, py) {
    for (const s of this.supplyHits || []) {
      if (Math.hypot(px - s.x, py - s.y) <= s.rr) return { kind: "supply", supply: s.supply };
    }
    let best = null;
    let bestD = Infinity;
    for (const hh of this.hits || []) {
      const d = Math.hypot(px - hh.x, py - hh.y);
      if (d <= hh.rr && d < bestD) {
        best = hh;
        bestD = d;
      }
    }
    return best;
  }


  renderBattleScene(dt) {
    this.resize();
    const ctx = this.ctx;
    const w = this.w, h = this.h;
    this.time += dt;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawSky(ctx, w, h, this.time);
    const b = this.battle;
    if (!b) return;
    const narrow = w < 620;
    const savedRot = this.rot;
    const scale = Math.min(w / (TW * 15 * (narrow ? 1.3 : 1.95)), h / (TH * 15 * (narrow ? 2.5 : 1.4))) * 0.98;
    const left = narrow ? { x: w * 0.29, y: h * 0.46 } : { x: w * 0.27, y: h * 0.6 };
    const right = narrow ? { x: w * 0.71, y: h * 0.76 } : { x: w * 0.73, y: h * 0.6 };
    const shake = (side) => {
      const s = b.shake && b.shake[side];
      if (!s || s <= 0) return { x: 0, y: 0 };
      return { x: Math.sin(this.time * 60) * 5 * s, y: Math.cos(this.time * 50) * 3 * s };
    };
    const sl = shake("A");
    const sr = shake("B");
    ctx.save();
    ctx.translate(left.x + sl.x, left.y + sl.y);
    ctx.scale(scale, scale);
    ctx.translate(-left.x, -left.y);
    this.rot = 0;
    this.drawIsland(ctx, b.left.island, b.left.metrics, left, { mini: true });
    ctx.restore();
    ctx.save();
    ctx.translate(right.x + sr.x, right.y + sr.y);
    ctx.scale(scale, scale);
    ctx.translate(-right.x, -right.y);
    this.rot = 2;
    this.drawIsland(ctx, b.right.island, b.right.metrics, right, { mini: true });
    ctx.restore();
    this.rot = savedRot;

    // shield flash
    for (const [side, pos] of [["A", left], ["B", right]]) {
      const f = b.flash && b.flash[side];
      if (f > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, f) * 0.8;
        ctx.strokeStyle = "#7df9ff";
        ctx.lineWidth = 4;
        ctx.shadowColor = "#7df9ff";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y, TW * 5.2 * scale, TH * 6.2 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // projectile
    const shot = b.shot;
    if (shot && shot.p < 1) {
      const from = shot.from === "A" ? left : right;
      const to = shot.from === "A" ? right : left;
      const p = shot.p;
      const x = from.x + (to.x - from.x) * p;
      const y = from.y - 40 * scale + (to.y - from.y) * p - Math.sin(p * Math.PI) * h * 0.22;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let k = 1; k <= 6; k++) {
        const q = Math.max(0, p - k * 0.035);
        const tx = from.x + (to.x - from.x) * q;
        const ty = from.y - 40 * scale + (to.y - from.y) * q - Math.sin(q * Math.PI) * h * 0.22;
        ctx.globalAlpha = 0.5 - k * 0.07;
        ctx.fillStyle = shot.crit ? "#ff8a3d" : shot.from === "A" ? "#7df9ff" : "#ff6bd6";
        ctx.beginPath();
        ctx.arc(tx, ty, 6 - k * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowColor = shot.crit ? "#ffb347" : "#ffffff";
      ctx.shadowBlur = 20;
      ctx.fillStyle = shot.crit ? "#ffd166" : "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, shot.crit ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (shot && shot.p >= 1 && shot.boom < 1) {
      const to = shot.from === "A" ? right : left;
      const q = shot.boom;
      ctx.save();
      ctx.globalAlpha = 1 - q;
      ctx.strokeStyle = shot.crit ? "#ffb347" : "#fff3b0";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(to.x, to.y - 20 * scale, 10 + q * 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = shot.crit ? "rgba(255,140,60,0.6)" : "rgba(255,230,150,0.5)";
      ctx.beginPath();
      ctx.arc(to.x, to.y - 20 * scale, (1 - q) * 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // damage numbers
    for (const d of b.damage || []) {
      const pos = d.side === "A" ? left : right;
      ctx.globalAlpha = Math.max(0, 1 - d.life);
      ctx.font = `bold ${d.crit ? 30 : 24}px Trebuchet MS, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      const yy = pos.y - 150 * scale - d.life * 50;
      const txt = (d.crit ? "CRIT -" : "-") + d.dmg;
      ctx.strokeText(txt, pos.x, yy);
      ctx.fillStyle = d.crit ? "#ffb347" : "#ff6b6b";
      ctx.fillText(txt, pos.x, yy);
      ctx.globalAlpha = 1;
    }
    this.battleAnchors = { left, right, scale };
  }

}
