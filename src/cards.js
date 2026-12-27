// 1200x630 Postcard & Battle Card PNG exporters for Wallet World v3.
import { shortAddress, combatStats, commanderRankFor, totalBuildingLevels } from "./core.js";
import { WorldRenderer } from "./render.js";

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function renderPostcardCanvas(city, theme = "day", walletState = null) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");

  const r = new WorldRenderer(canvas);
  r.setTheme(theme);
  r.setIsland(city.island, city.metrics);
  r.revealAge = 10;
  r.renderToContext(ctx, 1200, 630, { interactive: false });

  const topGrad = ctx.createLinearGradient(0, 0, 0, 150);
  topGrad.addColorStop(0, "rgba(7, 13, 28, 0.86)");
  topGrad.addColorStop(1, "rgba(7, 13, 28, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1200, 150);

  const botGrad = ctx.createLinearGradient(0, 455, 0, 630);
  botGrad.addColorStop(0, "rgba(7, 13, 28, 0)");
  botGrad.addColorStop(1, "rgba(7, 13, 28, 0.94)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 455, 1200, 175);

  const mainTitle = city.label || city.metrics.archetype?.name || "Solana Island";
  const addrLine = shortAddress(city.address);
  const archBadge = city.metrics.archetype?.name || city.metrics.tier.name;
  const acctLbl = city.metrics.accountLabel || "Wallet";

  const pillText = archBadge.toUpperCase() + " · " + acctLbl.toUpperCase();
  ctx.font = "700 14px system-ui, -apple-system, sans-serif";
  const pillW = Math.ceil(ctx.measureText(pillText).width) + 32;
  ctx.fillStyle = "rgba(12, 32, 60, 0.78)";
  ctx.strokeStyle = "rgba(56, 228, 255, 0.78)";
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

  const rank = commanderRankFor(walletState?.xp || 0);
  const stats = combatStats(city.metrics, walletState?.buildings || null, { xp: walletState?.xp || 0 });
  const totalLv = walletState ? totalBuildingLevels(walletState.buildings) : 0;
  const totalStars = walletState
    ? Object.values(walletState.campaignStars || {}).reduce((s, v) => s + (Number(v) || 0), 0)
    : 0;

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("WALLET WORLD", 1158, 54);
  ctx.fillStyle = "#ffe580";
  ctx.font = "700 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Lv " + rank.level + " " + rank.name + " · ⚔ " + stats.power + " Power", 1158, 78);
  ctx.fillStyle = "rgba(180, 215, 245, 0.82)";
  ctx.font = "500 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Live Solana Mainnet Island Builder", 1158, 100);
  ctx.textAlign = "left";

  const solStr = city.metrics.sol >= 100 ? city.metrics.sol.toFixed(1) : city.metrics.sol.toFixed(3);
  const pills = [
    { k: "SOL TREASURY", v: solStr + " SOL" },
    { k: "ISLAND POWER", v: String(stats.power) },
    { k: "STRUCTURES", v: totalLv + " / 25 Lv" },
    { k: "CAMPAIGN STARS", v: totalStars + " / 18 ★" },
  ];

  const cardW = 266;
  const gap = 18;
  pills.forEach((p, idx) => {
    const x = 42 + idx * (cardW + gap);
    const y = 512;
    ctx.fillStyle = "rgba(11, 20, 42, 0.84)";
    ctx.strokeStyle = "rgba(110, 175, 235, 0.35)";
    ctx.lineWidth = 1.2;
    drawRoundRect(ctx, x, y, cardW, 78, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(165, 202, 235, 0.82)";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(p.k, x + 18, y + 28);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(p.v, x + 18, y + 60);
  });

  return canvas;
}

export function renderBattleCardCanvas(cityA, cityB, state, theme = "day", stars = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");

  const r = new WorldRenderer(canvas);
  r.setTheme(theme);
  r.setBattle(cityA, cityB, state);
  r.renderToContext(ctx, 1200, 630, { interactive: false });

  const topGrad = ctx.createLinearGradient(0, 0, 0, 165);
  topGrad.addColorStop(0, "rgba(7, 11, 26, 0.92)");
  topGrad.addColorStop(1, "rgba(7, 11, 26, 0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 1200, 165);

  const botGrad = ctx.createLinearGradient(0, 465, 0, 630);
  botGrad.addColorStop(0, "rgba(7, 11, 26, 0)");
  botGrad.addColorStop(1, "rgba(7, 11, 26, 0.95)");
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 465, 1200, 165);

  const winnerName = state.winner === "A" ? state.a.name : state.b.name;
  const starLine = stars > 0 ? " · " + "★".repeat(stars) + "☆".repeat(3 - stars) : "";

  ctx.textAlign = "center";
  ctx.fillStyle = state.winner === "A" ? "#ffe36e" : "#ff6b81";
  ctx.font = "800 16px system-ui, -apple-system, sans-serif";
  ctx.fillText((state.campaignStage ? "CAMPAIGN BATTLE" : "NAVAL BATTLE ARENA") + starLine, 600, 46);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 42px system-ui, -apple-system, sans-serif";
  ctx.fillText(winnerName + " Wins!", 600, 96);

  ctx.fillStyle = "rgba(195, 224, 250, 0.9)";
  ctx.font = "600 18px system-ui, -apple-system, sans-serif";
  ctx.fillText(state.a.name + "  VS  " + state.b.name + " · " + state.round + " rounds", 600, 130);

  // Bottom fighter summary boxes
  const drawSide = (side, x) => {
    const win = state.winner === side.side;
    ctx.textAlign = "left";
    ctx.fillStyle = win ? "rgba(16, 48, 56, 0.88)" : "rgba(16, 22, 42, 0.84)";
    ctx.strokeStyle = win ? "rgba(76, 240, 192, 0.85)" : "rgba(120, 150, 195, 0.35)";
    ctx.lineWidth = win ? 2 : 1.2;
    drawRoundRect(ctx, x, 502, 535, 92, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 22px system-ui, -apple-system, sans-serif";
    ctx.fillText(side.name + (win ? " ★" : ""), x + 20, 538);

    ctx.fillStyle = "rgba(190, 218, 245, 0.85)";
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      "HP " + side.hp + "/" + side.maxHp + " · ATK " + side.stats.atk + " · DEF " + side.stats.def + " · PWR " + side.stats.power,
      x + 20,
      572
    );
  };

  drawSide(state.a, 42);
  drawSide(state.b, 623);

  return canvas;
}

export function downloadCanvasPng(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
