// Upgraded 1200x630 Postcard & Battle Card PNG exporters for Wallet World v2.
import { shortAddress, combatStats } from "./core.js";
import { WorldRenderer } from "./render.js";

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function renderPostcardCanvas(city, theme = "day") {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");

  const r = new WorldRenderer(canvas);
  r.setTheme(theme);
  r.setIsland(city.island, city.metrics);
  r.revealAge = 10;
  r.renderToContext(ctx, 1200, 630, { interactive: false });

  // Subtle dark vignette at top & bottom for crisp typography
  const topGrad = ctx.createLinearGradient(0, 0, 0, 145);
  topGrad.addColorStop(0, "rgba(7, 13, 28, 0.82)");
  topGrad.addColorStop(1, "rgba(7, 13, 28, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1200, 145);

  const botGrad = ctx.createLinearGradient(0, 470, 0, 630);
  botGrad.addColorStop(0, "rgba(7, 13, 28, 0)");
  botGrad.addColorStop(1, "rgba(7, 13, 28, 0.92)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 470, 1200, 160);

  // Never duplicate shortAddress: use friendly label OR descriptive archetypeTitle
  const mainTitle = city.label || city.metrics.archetypeTitle || "Solana Island";
  const addrLine = shortAddress(city.address);
  const archBadge = city.metrics.archetype?.name || city.metrics.tier.name;

  // Top-left Title + auto-sized Archetype pill
  const pillText = archBadge.toUpperCase() + " · " + city.metrics.accountKindLabel.toUpperCase();
  ctx.font = "700 14px system-ui, -apple-system, sans-serif";
  const pillW = Math.ceil(ctx.measureText(pillText).width) + 32;
  ctx.fillStyle = "rgba(12, 32, 60, 0.72)";
  ctx.strokeStyle = "rgba(56, 228, 255, 0.75)";
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 42, 30, pillW, 32, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#9ef8ff";
  ctx.fillText(pillText, 58, 51);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 40px system-ui, -apple-system, sans-serif";
  ctx.fillText(mainTitle, 42, 106);

  ctx.fillStyle = "rgba(210, 228, 248, 0.85)";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(addrLine, 42, 134);

  // Top-right Brand watermark
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("WALLET WORLD", 1158, 56);
  ctx.fillStyle = "rgba(180, 215, 245, 0.82)";
  ctx.font = "500 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Live Solana Mainnet Island", 1158, 78);
  ctx.textAlign = "left";

  // Bottom glass metric strip
  ctx.fillStyle = "rgba(10, 19, 38, 0.78)";
  ctx.strokeStyle = "rgba(130, 195, 255, 0.25)";
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 42, 506, 1116, 92, 18);
  ctx.fill();
  ctx.stroke();

  const stats = combatStats(city.metrics);
  const cols = [
    { k: "BALANCE", v: city.metrics.sol.toFixed(city.metrics.sol >= 10 ? 1 : 3) + " SOL" },
    { k: "RECENT TXS", v: String(city.metrics.txCount) },
    { k: "TEMPO", v: city.metrics.tempoDisplay },
    { k: "CLEAN EXEC", v: Math.round(city.metrics.successRate * 100) + "%" },
    { k: "CITY POWER", v: String(stats.power) },
  ];
  const colW = 1116 / cols.length;
  cols.forEach((c, i) => {
    const cx = 42 + i * colW + 24;
    ctx.fillStyle = "rgba(155, 190, 224, 0.8)";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.k, cx, 538);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(c.v, cx, 574);
  });

  // Footer URL
  ctx.fillStyle = "rgba(175, 205, 235, 0.75)";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("beautyofhelin.github.io/wallet-world", 1158, 619);
  ctx.textAlign = "left";

  return canvas;
}

export function renderBattleCardCanvas(cityA, cityB, result, theme = "neon") {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");

  const r = new WorldRenderer(canvas);
  r.setTheme(theme);
  r.setBattle(cityA, cityB, null);
  r.renderToContext(ctx, 1200, 630, { interactive: false });

  const botGrad = ctx.createLinearGradient(0, 460, 0, 630);
  botGrad.addColorStop(0, "rgba(7, 12, 26, 0)");
  botGrad.addColorStop(1, "rgba(7, 12, 26, 0.94)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 460, 1200, 170);

  const topGrad = ctx.createLinearGradient(0, 0, 0, 130);
  topGrad.addColorStop(0, "rgba(7, 12, 26, 0.86)");
  topGrad.addColorStop(1, "rgba(7, 12, 26, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1200, 130);

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe26a";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("WALLET WORLD · CITY VS CITY BATTLE CARD", 600, 42);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 36px system-ui, -apple-system, sans-serif";
  ctx.fillText(result.winnerName + " WINS!", 600, 88);

  // Bottom versus strip
  ctx.fillStyle = "rgba(10, 19, 38, 0.82)";
  ctx.strokeStyle = "rgba(120, 210, 255, 0.3)";
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 48, 504, 1104, 90, 18);
  ctx.fill();
  ctx.stroke();

  const nameA = cityA.label || cityA.metrics.archetypeTitle || shortAddress(cityA.address);
  const nameB = cityB.label || cityB.metrics.archetypeTitle || shortAddress(cityB.address);

  ctx.textAlign = "left";
  ctx.fillStyle = result.winner === "A" ? "#ffe26a" : "#ffffff";
  ctx.font = "800 24px system-ui, -apple-system, sans-serif";
  ctx.fillText(nameA + (result.winner === "A" ? " ★" : ""), 76, 546);
  ctx.fillStyle = "rgba(185, 215, 240, 0.82)";
  ctx.font = "600 15px ui-monospace, monospace";
  ctx.fillText(shortAddress(cityA.address) + " · HP " + result.a.hp + "/" + result.a.maxHp, 76, 574);

  ctx.textAlign = "center";
  ctx.fillStyle = "#5cf2ff";
  ctx.font = "900 26px system-ui, -apple-system, sans-serif";
  ctx.fillText("VS", 600, 558);

  ctx.textAlign = "right";
  ctx.fillStyle = result.winner === "B" ? "#ffe26a" : "#ffffff";
  ctx.font = "800 24px system-ui, -apple-system, sans-serif";
  ctx.fillText((result.winner === "B" ? "★ " : "") + nameB, 1124, 546);
  ctx.fillStyle = "rgba(185, 215, 240, 0.82)";
  ctx.font = "600 15px ui-monospace, monospace";
  ctx.fillText("HP " + result.b.hp + "/" + result.b.maxHp + " · " + shortAddress(cityB.address), 1124, 574);

  ctx.textAlign = "left";
  return canvas;
}

export function downloadCanvasPng(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
