// Share images: island postcards, battle cards and the social preview. Drawn with Canvas 2D.
import { WorldRenderer } from "./render.js";
import { tierFor, profileBars, shortAddress, formatSol, formatInt, combatStats } from "./core.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawIslandInto(target, island, metrics, theme, rot, rect, time = 2.4) {
  const off = makeCanvas(rect.w, rect.h);
  const r = new WorldRenderer(off);
  r.dpr = 1;
  r.w = rect.w;
  r.h = rect.h;
  r.theme = theme;
  r.rot = rot || 0;
  r.time = time;
  r.island = island;
  r.metrics = metrics;
  const ctx = off.getContext("2d");
  r.drawSky(ctx, rect.w, rect.h, time);
  const scale = r.fitScale(rect.w, rect.h) * 1.02;
  const origin = { x: rect.w / 2, y: rect.h * 0.52 };
  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(scale, scale);
  ctx.translate(-origin.x, -origin.y);
  r.drawIsland(ctx, island, metrics, origin, { mini: true });
  r.drawAmbientBoats(ctx, origin);
  ctx.restore();
  target.drawImage(off, rect.x, rect.y);
}

function cityLabel(city) {
  return city.label || shortAddress(city.snapshot.address);
}

function sourceLine(city) {
  const s = city.snapshot;
  const when = (s.fetchedAt || "").replace("T", " ").replace("Z", " UTC");
  return `${city.cached ? "Cached snapshot" : "Live mainnet"} · slot ${formatInt(s.slot || 0)} · ${when}`;
}

export function drawIslandPostcard(city, theme = "day", rot = 0) {
  const W = 1200, H = 630;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  drawIslandInto(ctx, city.island, city.metrics, theme, rot, { x: 0, y: 0, w: 760, h: H });

  const g = ctx.createLinearGradient(700, 0, W, 0);
  g.addColorStop(0, "rgba(8,12,30,0)");
  g.addColorStop(0.18, "rgba(8,12,30,0.96)");
  g.addColorStop(1, "#080c1e");
  ctx.fillStyle = g;
  ctx.fillRect(680, 0, W - 680, H);

  const m = city.metrics;
  const tier = tierFor(m);
  const x = 790;
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 22px Trebuchet MS, sans-serif";
  ctx.fillText("WALLET WORLD", x, 70);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px Trebuchet MS, sans-serif";
  const name = cityLabel(city);
  ctx.fillText(name.length > 18 ? name.slice(0, 17) + "…" : name, x, 124);
  ctx.fillStyle = "#9aa7c7";
  ctx.font = "22px ui-monospace, Menlo, Consolas, monospace";
  ctx.fillText(shortAddress(city.snapshot.address), x, 158);

  ctx.fillStyle = "#ffd166";
  roundRect(ctx, x, 182, 290, 40, 20);
  ctx.fill();
  ctx.fillStyle = "#3a2500";
  ctx.font = "bold 22px Trebuchet MS, sans-serif";
  ctx.fillText(`${tier.name} · Tier ${tier.level}`, x + 16, 209);

  ctx.fillStyle = "#eef3ff";
  ctx.font = "bold 26px Trebuchet MS, sans-serif";
  ctx.fillText(`${formatSol(m.sol)} SOL`, x, 268);
  ctx.font = "20px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#c9d2ea";
  const rate = m.successRate == null ? "—" : (m.successRate * 100).toFixed(1) + "%";
  ctx.fillText(`${m.txCount} recent txs · ${rate} succeeded`, x, 298);

  const bars = profileBars(m);
  const labels = { power: "Power", defense: "Defense", economy: "Economy", speed: "Speed" };
  let y = 340;
  for (const k of ["power", "defense", "economy", "speed"]) {
    ctx.fillStyle = "#c9d2ea";
    ctx.font = "18px Trebuchet MS, sans-serif";
    ctx.fillText(labels[k], x, y + 14);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    roundRect(ctx, x + 100, y, 230, 16, 8);
    ctx.fill();
    ctx.fillStyle = "#5ee0c5";
    roundRect(ctx, x + 100, y, Math.max(8, 230 * bars[k] / 100), 16, 8);
    ctx.fill();
    ctx.fillStyle = "#9aa7c7";
    ctx.fillText(String(bars[k]), x + 340, y + 14);
    y += 40;
  }
  ctx.fillStyle = "#8f9bbd";
  ctx.font = "15px Trebuchet MS, sans-serif";
  ctx.fillText(sourceLine(city), x, 540);
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 18px Trebuchet MS, sans-serif";
  ctx.fillText("wallet-world · read-only Solana island game", x, 580);
  return c;
}

export function drawBattleCard(bt, theme = "day") {
  const W = 1200, H = 630;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  const off = makeCanvas(W, 400);
  const r = new WorldRenderer(off);
  r.w = W; r.h = 400; r.dpr = 1;
  r.theme = theme;
  r.time = 3;
  r.battle = { ...bt, left: bt.a, right: bt.b, shot: null, damage: [], flash: { A: 0, B: 0 }, shake: { A: 0, B: 0 } };
  r.renderBattleScene(0);
  ctx.fillStyle = "#080c1e";
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(off, 0, 0);

  const res = bt.result;
  const nameA = cityLabel(bt.a);
  const nameB = cityLabel(bt.b);
  const w = res.winner;
  ctx.fillStyle = "rgba(8,12,30,0.72)";
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 22px Trebuchet MS, sans-serif";
  ctx.fillText("WALLET WORLD · CITY VS CITY", 30, 40);
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 28px Trebuchet MS, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(w === "draw" ? "Draw" : `${w === "A" ? nameA : nameB} wins`, W - 30, 42);
  ctx.textAlign = "left";

  ctx.fillStyle = "#0b1026";
  ctx.fillRect(0, 400, W, H - 400);
  const cols = [
    { f: res.fighters[0], city: bt.a, hp: bt.hp.A, x: 40 },
    { f: res.fighters[1], city: bt.b, hp: bt.hp.B, x: 660 },
  ];
  for (const col of cols) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px Trebuchet MS, sans-serif";
    ctx.fillText(cityLabel(col.city), col.x, 444);
    ctx.fillStyle = "#9aa7c7";
    ctx.font = "18px ui-monospace, Menlo, Consolas, monospace";
    ctx.fillText(shortAddress(col.city.snapshot.address), col.x + 300, 442);
    const s = col.f.stats;
    ctx.font = "bold 22px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#eef3ff";
    ctx.fillText(`HP ${s.hp}   ATK ${s.atk}   DEF ${s.def}   SPD ${s.spd}`, col.x, 484);
    ctx.font = "19px Trebuchet MS, sans-serif";
    ctx.fillStyle = "#c9d2ea";
    const m = col.city.metrics;
    const rate = m.successRate == null ? "—" : (m.successRate * 100).toFixed(0) + "%";
    ctx.fillText(`${formatSol(m.sol)} SOL · ${m.txCount} recent txs · ${rate} ok · ${col.hp}/${col.f.maxHp} HP left`, col.x, 516);
    ctx.fillStyle = "#8f9bbd";
    ctx.font = "15px Trebuchet MS, sans-serif";
    ctx.fillText(sourceLine(col.city), col.x, 544);
  }
  ctx.fillStyle = "#ffd166";
  ctx.font = "bold 30px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VS", W / 2, 470);
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 18px Trebuchet MS, sans-serif";
  ctx.fillText("wallet-world · stats from real Solana mainnet data", W / 2, 600);
  ctx.textAlign = "left";
  void combatStats;
  return c;
}

export function drawSocial(city, theme = "sunset") {
  const W = 1280, H = 640;
  const c = makeCanvas(W, H);
  const ctx = c.getContext("2d");
  drawIslandInto(ctx, city.island, city.metrics, theme, 0, { x: 0, y: 0, w: 820, h: H }, 1.7);
  const g = ctx.createLinearGradient(740, 0, W, 0);
  g.addColorStop(0, "rgba(20,10,40,0)");
  g.addColorStop(0.2, "rgba(24,12,44,0.95)");
  g.addColorStop(1, "#140a2c");
  ctx.fillStyle = g;
  ctx.fillRect(720, 0, W - 720, H);
  const x = 850;
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 24px Trebuchet MS, sans-serif";
  ctx.fillText("SOLANA MAINNET", x, 150);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px Trebuchet MS, sans-serif";
  ctx.fillText("Wallet", x, 225);
  ctx.fillText("World", x, 295);
  ctx.fillStyle = "#ffd9b0";
  ctx.font = "24px Trebuchet MS, sans-serif";
  const lines = ["Any public address becomes", "a living island city.", "Explore famous cities.", "Battle them."] ;
  lines.forEach((l, i) => ctx.fillText(l, x, 360 + i * 36));
  ctx.fillStyle = "#5ee0c5";
  ctx.font = "bold 20px Trebuchet MS, sans-serif";
  ctx.fillText("read-only · real on-chain data", x, 540);
  return c;
}

export function downloadCanvas(canvas, filename) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }, "image/png");
}
