// Wallet World 3D — Application Controller & HUD Wiring
import { loadCity } from "./chain.js?v=13";
import { SoundEngine } from "./audio.js?v=13";
import {
  CAMPAIGN_STAGES,
  HELIN_WALLET,
  SAVE_KEY,
  SHIPYARD_UPGRADES,
  UPGRADE_ORDER,
  buildStageEncounter,
  computePlayerShipStats,
  createCustomStage,
  defaultSaveState,
  formatSol,
  isValidAddress,
  normalizeSaveState,
  shortAddress,
  upgradeCost,
} from "./core.js?v=13";
import { NavalGame3D } from "./game3d.js?v=13";

const $ = (id) => document.getElementById(id);

let showcase = { cities: [] };
let save = loadSave();
let sound = new SoundEngine(save.muted);
let game = null;
let currentStage = CAMPAIGN_STAGES[0];
let currentSnapshot = null;
let currentSectorTab = 1;
let pausedBeforeModal = false;

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? normalizeSaveState(JSON.parse(raw)) : defaultSaveState();
  } catch {
    return defaultSaveState();
  }
}

function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

function snapshotForAddress(addr) {
  const found = (showcase.cities || []).find((c) => c.address === addr);
  if (found) return found;
  return { address: addr, lamports: 0, signatures: [] };
}

function showToast(text, kind = "info") {
  const bar = $("toast-bar");
  if (!bar) return;
  const el = document.createElement("div");
  el.className = "toast-item " + kind;
  el.textContent = text;
  bar.appendChild(el);
  while (bar.children.length > 3) bar.removeChild(bar.firstChild);
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 2700);
}

function updateTopBossMeta(stage, snapshot) {
  const sol = (Number(snapshot?.lamports) || 0) / 1e9;
  $("hud-stage-badge").textContent = stage.isCustom ? "CUSTOM" : "STAGE " + stage.stage;
  $("hud-island-name").textContent = stage.name;
  $("hud-island-sol").textContent = formatSol(sol);
  $("hud-island-sub").textContent = stage.subtitle;
}

function updatePlayerSummaryHud() {
  const stats = computePlayerShipStats(save.upgrades, save.xp);
  $("hud-ship-class").textContent = stats.shipClass.name;
  $("hud-rank-tag").textContent = "Lv " + stats.rank.level + " " + stats.rank.title;
  $("hud-gold").textContent = save.gold.toLocaleString("en-US");
  $("hud-power").textContent = stats.powerScore.toLocaleString("en-US");
  $("ab-repair-cost").textContent = stats.repairCost + "g";
  $("btn-audio").textContent = save.muted ? "🔇" : "🔊";
}

function launchStage(stage, snapshot, startMode = "playing") {
  currentStage = stage;
  currentSnapshot = snapshot || snapshotForAddress(stage.address);
  if (!stage.isCustom) {
    save.selectedStageId = stage.id;
    persistSave();
  }
  const stats = computePlayerShipStats(save.upgrades, save.xp);
  const encounter = buildStageEncounter(stage, currentSnapshot);
  updateTopBossMeta(stage, currentSnapshot);
  updatePlayerSummaryHud();
  game.loadEncounter(encounter, stats, startMode);
}

function openModal(id) {
  const el = $(id);
  if (!el) return;
  if (game && game.mode === "playing") {
    pausedBeforeModal = true;
    game.setMode("paused");
  }
  el.classList.remove("hidden");
}

function closeModal(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add("hidden");
  if (pausedBeforeModal && game && game.mode === "paused") {
    pausedBeforeModal = false;
    game.setMode("playing");
  }
}

function closeAllModals() {
  ["modal-chart", "modal-shipyard", "modal-lookup", "modal-result"].forEach((id) => {
    const el = $(id);
    if (el) el.classList.add("hidden");
  });
  if (pausedBeforeModal && game && game.mode === "paused") {
    pausedBeforeModal = false;
    game.setMode("playing");
  }
}

// ---------- Sea Chart Rendering ----------
function renderSeaChart() {
  const grid = $("chart-grid");
  const stats = computePlayerShipStats(save.upgrades, save.xp);
  $("tab-sec-1").classList.toggle("active", currentSectorTab === 1);
  $("tab-sec-2").classList.toggle("active", currentSectorTab === 2);

  const stages = CAMPAIGN_STAGES.filter((s) => s.sector === currentSectorTab);
  grid.innerHTML = "";
  for (const st of stages) {
    const snap = snapshotForAddress(st.address);
    const sol = (Number(snap.lamports) || 0) / 1e9;
    const stars = save.stageStars[st.id] || 0;
    const starStr = "★".repeat(stars) + "☆".repeat(3 - stars);
    const ready = stats.powerScore >= st.recommendedPower * 0.85;

    const card = document.createElement("div");
    card.className = "stage-card" + (currentStage.id === st.id ? " active-stage" : "");
    card.innerHTML = `
      <div class="stage-card-top">
        <span class="stage-num">${st.difficulty}</span>
        <span class="stage-stars">${starStr}</span>
      </div>
      <div class="stage-name">${st.name}</div>
      <div class="stage-sol">${formatSol(sol)}</div>
      <div class="stage-addr">${shortAddress(st.address)}</div>
      <div class="stage-meta-row">
        <span>Rec PWR: ${st.recommendedPower}</span>
        <span style="color:${ready ? "#34d399" : "#fbbf24"}">${ready ? "Ready" : "Tough"}</span>
      </div>
      <button class="stage-sail-btn" type="button" data-stage="${st.id}">⚓ Sail to Battle</button>
    `;
    card.querySelector(".stage-sail-btn").addEventListener("click", () => {
      sound.unlock();
      $("start-overlay").classList.add("hidden");
      pausedBeforeModal = false;
      closeAllModals();
      launchStage(st, snap, "playing");
      showToast("Sailing to " + st.name + " (" + formatSol(sol) + ")", "info");
    });
    grid.appendChild(card);
  }
}

// ---------- Shipyard Rendering ----------
function renderShipyard() {
  const stats = computePlayerShipStats(save.upgrades, save.xp);
  $("shipyard-summary").innerHTML = `
    <div>
      <strong style="color:#38f8e8;font-size:15px">${stats.shipClass.name}</strong>
      <div style="font-size:12px;color:#9cb4ca">${stats.shipClass.desc}</div>
    </div>
    <div style="text-align:right">
      <div style="color:#ffcf56;font-weight:800;font-size:15px">🪙 ${save.gold.toLocaleString("en-US")} Gold</div>
      <div style="font-size:12px;color:#c7d2fe">Power: ${stats.powerScore} · HP: ${stats.maxHp} · Wingmen: ${stats.wingmanCount}</div>
    </div>
  `;

  const list = $("shipyard-list");
  list.innerHTML = "";
  for (const id of UPGRADE_ORDER) {
    const def = SHIPYARD_UPGRADES[id];
    const lv = save.upgrades[id] || 0;
    const cost = upgradeCost(id, lv);
    const canAfford = cost !== null && save.gold >= cost;

    const pips = Array.from({ length: def.maxLevel }, (_, i) =>
      `<span class="upg-pip ${i < lv ? "on" : ""}"></span>`,
    ).join("");

    const row = document.createElement("div");
    row.className = "upgrade-row";
    row.innerHTML = `
      <div class="upg-info">
        <h3>${def.icon} ${def.name} <span style="color:#38f8e8;font-size:12px">Lv ${lv}/${def.maxLevel}</span></h3>
        <p>${def.effectAt(Math.max(1, lv === 0 ? 1 : lv))}</p>
        <div class="upg-pips">${pips}</div>
      </div>
      <button class="upg-buy" type="button" ${canAfford ? "" : "disabled"}>
        ${cost === null ? "MAXED" : "Upgrade · " + cost + "g"}
      </button>
    `;
    const btn = row.querySelector(".upg-buy");
    if (canAfford) {
      btn.addEventListener("click", () => {
        sound.unlock();
        save.gold -= cost;
        save.upgrades[id] = lv + 1;
        persistSave();
        const newStats = computePlayerShipStats(save.upgrades, save.xp);
        game.refreshPlayerShip(newStats);
        updatePlayerSummaryHud();
        renderShipyard();
        sound.loot();
        showToast(def.name + " upgraded to Lv " + (lv + 1) + "!", "good");
      });
    }
    list.appendChild(row);
  }
}

// ---------- Lookup Presets ----------
function renderLookupPresets() {
  const wrap = $("lookup-presets");
  wrap.innerHTML = "";
  const presets = [
    { label: "Helin's Harbor", addr: HELIN_WALLET },
    { label: "Mert Mumtaz", addr: "GsHcxDPu5SKejRrpsdfPqNz5b8x3Fgxz3rv1QYXnz1h3" },
    { label: "Anatoly (Toly)", addr: "Fdv3EQykFyxFpDf6SFB9TuaWdVFtmZeav3hrhrvQzZbM" },
    { label: "Wintermute Bot", addr: "MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa" },
    { label: "Binance 3 (9M SOL)", addr: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM" },
  ];
  for (const pr of presets) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-chip";
    btn.textContent = pr.label;
    btn.addEventListener("click", () => {
      $("lookup-input").value = pr.addr;
      handleWalletLookup(pr.addr);
    });
    wrap.appendChild(btn);
  }
}

async function handleWalletLookup(rawAddr) {
  const addr = String(rawAddr || "").trim();
  const statusEl = $("lookup-status");
  if (!isValidAddress(addr)) {
    statusEl.className = "lookup-status err";
    statusEl.textContent = "Please enter a valid base58 Solana wallet address.";
    return;
  }
  statusEl.className = "lookup-status";
  statusEl.textContent = "Reading live Solana mainnet state...";
  try {
    const res = await loadCity(addr, showcase);
    const stage = createCustomStage(res.snapshot, res.label, res.sub);
    $("start-overlay").classList.add("hidden");
    pausedBeforeModal = false;
    closeAllModals();
    launchStage(stage, res.snapshot, "playing");
    showToast(
      (res.cached ? "Cached snapshot: " : "Live Solana RPC: ") + stage.name,
      "good",
    );
  } catch (err) {
    statusEl.className = "lookup-status err";
    statusEl.textContent = "RPC lookup failed: " + (err?.message || "Network busy");
  }
}

// ---------- Mobile Virtual Thumbstick ----------
function setupMobileJoystick() {
  const zone = $("mobile-stick-zone");
  const knob = $("mobile-stick-knob");
  if (!zone || !knob) return;
  let activeId = null;
  let cx = 0;
  let cy = 0;
  const maxR = 36;

  zone.addEventListener("pointerdown", (e) => {
    sound.unlock();
    activeId = e.pointerId;
    zone.setPointerCapture(activeId);
    const rect = zone.getBoundingClientRect();
    cx = rect.left + rect.width / 2;
    cy = rect.top + rect.height / 2;
    updateKnob(e.clientX, e.clientY);
  });

  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== activeId) return;
    updateKnob(e.clientX, e.clientY);
  });

  const end = (e) => {
    if (e.pointerId !== activeId) return;
    activeId = null;
    knob.style.transform = "translate(-50%, -50%)";
    if (game) game.setVirtualStick(0, 0);
  };
  zone.addEventListener("pointerup", end);
  zone.addEventListener("pointercancel", end);

  function updateKnob(px, py) {
    let dx = px - cx;
    let dy = py - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    if (game) game.setVirtualStick(dx / maxR, dy / maxR);
  }
}

// ---------- Battle End Handling ----------
function handleBattleEnd(res) {
  let bonusGold = 0;
  if (res.victory) {
    const prevStars = save.stageStars[currentStage.id] || 0;
    const isFirstClear = prevStars === 0;
    bonusGold = currentStage.rewardGold + (isFirstClear ? currentStage.firstClearBonus : 0);
    save.gold += bonusGold;
    save.xp += res.xpEarned;
    save.islandsConquered += 1;
    if (!currentStage.isCustom) {
      save.stageStars[currentStage.id] = Math.max(prevStars, res.stars);
    }
  } else {
    save.xp += res.xpEarned;
  }
  persistSave();
  updatePlayerSummaryHud();

  $("result-stars").textContent = res.victory ? "★".repeat(res.stars) + "☆".repeat(3 - res.stars) : "☠";
  const boss = res.boss || null;
  const panel = $("modal-result").querySelector(".modal-panel");
  panel.classList.toggle("result-boss", !!(boss && res.victory));
  panel.classList.toggle("result-defeat-boss", !!(boss && !res.victory));
  const bossLine = $("result-boss-line");
  const mins = Math.floor(res.elapsedSec / 60);
  const secs = String(res.elapsedSec % 60).padStart(2, "0");
  const timeStr = mins + ":" + secs;
  const hullPct = Math.round((res.hullRatio || 0) * 100);

  if (boss) {
    bossLine.classList.remove("hidden");
    bossLine.textContent = boss.title + " · " + boss.tierLabel + " (Tier " + boss.tier + ")";
    if (res.victory) {
      $("result-stars").textContent = "★".repeat(res.stars) + "☆".repeat(3 - res.stars);
      $("result-title").textContent = boss.title.toUpperCase().includes("BINANCE") ? "APEX WHALE DEFEATED!" : "WHALE FLAGSHIP SUNK!";
      $("result-sub").textContent = "You broke the citadel and sank the " + boss.title + " in " + timeStr + ". The whale vault is yours.";
    } else {
      $("result-stars").textContent = "☠";
      $("result-title").textContent = boss.phaseReached > 0 ? "FLAGSHIP SANK YOU!" : "SHIP SUNK!";
      $("result-sub").textContent = boss.phaseReached > 0
        ? "The " + boss.title + " destroyed your hull in Phase " + ["", "I", "II", "III"][boss.phaseReached] + ". Upgrade Armor, Cannons & Aegis, and dodge the red lanes."
        : currentStage.name + " overwhelmed your hull before its flagship appeared. Upgrade in the Shipyard!";
    }
    $("result-stats").className = "result-stats boss-grid";
    $("result-stats").innerHTML = `
      <div class="res-stat"><strong>+${res.goldEarned + bonusGold}</strong><span>Gold Earned</span></div>
      <div class="res-stat"><strong>+${res.xpEarned}</strong><span>Commander XP</span></div>
      <div class="res-stat"><strong>${timeStr}</strong><span>Battle Time</span></div>
      <div class="res-stat"><strong>${res.victory ? hullPct + "%" : "0%"}</strong><span>Hull Left</span></div>
      <div class="res-stat"><strong>${res.shipsSunk} / ${res.turretsDestroyed}</strong><span>Ships / Turrets</span></div>
      <div class="res-stat"><strong>${Math.round(res.damageTaken || 0)}</strong><span>Damage Taken</span></div>
      <div class="res-stat"><strong>${boss.phaseReached > 0 ? ["", "I", "II", "III"][boss.phaseReached] + " / III" : "—"}</strong><span>Boss Phase Reached</span></div>
      <div class="res-stat"><strong>${boss.torpedoesDodged}</strong><span>Torpedoes Dodged</span></div>
      <div class="res-stat"><strong>${boss.generatorsDestroyed}</strong><span>Generators Down</span></div>
    `;
  } else {
    bossLine.classList.add("hidden");
    $("result-stars").textContent = res.victory ? "★".repeat(res.stars) + "☆".repeat(3 - res.stars) : "☠";
    $("result-title").textContent = res.victory ? "ISLAND CONQUERED!" : "SHIP SUNK!";
    $("result-sub").textContent = res.victory
      ? currentStage.name + " fell in " + res.elapsedSec + "s! Upgrade in Shipyard before the next whale."
      : currentStage.name + " overwhelmed your hull. Visit the Shipyard to upgrade Armor & Cannons!";
    $("result-stats").className = "result-stats";
    $("result-stats").innerHTML = `
      <div class="res-stat"><strong>+${res.goldEarned + bonusGold}</strong><span>Gold Earned</span></div>
      <div class="res-stat"><strong>+${res.xpEarned}</strong><span>Commander XP</span></div>
      <div class="res-stat"><strong>${res.shipsSunk} / ${res.turretsDestroyed}</strong><span>Ships / Turrets</span></div>
      <div class="res-stat"><strong>${timeStr}</strong><span>Battle Time</span></div>
      <div class="res-stat"><strong>${res.victory ? hullPct + "%" : "0%"}</strong><span>Hull Left</span></div>
      <div class="res-stat"><strong>${Math.round(res.damageTaken || 0)}</strong><span>Damage Taken</span></div>
    `;
  }

  const idx = CAMPAIGN_STAGES.findIndex((s) => s.id === currentStage.id);
  const nextStage = idx >= 0 && idx + 1 < CAMPAIGN_STAGES.length ? CAMPAIGN_STAGES[idx + 1] : null;
  const nextBtn = $("btn-result-next");
  nextBtn.classList.toggle("hidden", !res.victory || !nextStage);
  nextBtn.onclick = () => {
    closeAllModals();
    if (nextStage) launchStage(nextStage, snapshotForAddress(nextStage.address), "playing");
  };

  $("modal-result").classList.remove("hidden");
}


let flagshipLag = 100;
function updateFlagshipBar(h) {
  const bar = $("boss-flagship-bar");
  if (!bar) return;
  const active = !!(h.whaleBoss && h.bossActive);
  bar.classList.toggle("hidden", !active);
  $("hud-top-center").classList.toggle("flagship-active", active);
  document.body.classList.toggle("flagship-live", active);
  if (!active) {
    if (h.whaleBoss && h.citadelHp > 0) $("hud-citadel-text").textContent = "CITADEL " + h.citadelHp + " / " + h.citadelMaxHp + " · FLAGSHIP NEXT";
    return;
  }
  $("hud-citadel-text").textContent = "CITADEL DOWN";
  $("flagship-name").textContent = h.bossTitle;
  $("flagship-tier").textContent = h.tierLabel;
  const pct = Math.max(0, Math.min(100, (h.bossHp / Math.max(1, h.bossMaxHp)) * 100));
  $("flagship-fill").style.width = pct + "%";
  flagshipLag = pct > flagshipLag ? pct : flagshipLag + (pct - flagshipLag) * 0.12;
  $("flagship-fill-lag").style.width = flagshipLag + "%";
  const fill = $("flagship-fill");
  fill.classList.toggle("shielded", !!h.bossShielded);
  fill.classList.toggle("enraged", h.bossPhase === 3 && !h.bossShielded);
  $("flagship-text").textContent = h.bossShielded
    ? "SHIELDED · GENERATORS " + h.generatorsAlive + "/" + h.generatorsTotal
    : Math.round(h.bossHp).toLocaleString("en-US") + " / " + Math.round(h.bossMaxHp).toLocaleString("en-US");
  for (let i = 1; i <= 3; i++) {
    const el = $("flagship-phase-" + i);
    el.classList.toggle("current", h.bossPhase === i);
    el.classList.toggle("done", h.bossPhase > i);
  }
  $("flagship-shield").classList.toggle("hidden", !h.bossShielded);
}

// ---------- Boot ----------
async function init() {
  try {
    const res = await fetch("./data/showcase.json");
    if (res.ok) showcase = await res.json();
  } catch {
    // Fallback empty showcase
  }

  game = new NavalGame3D($("game-canvas"), $("radar-canvas"), sound, {
    onToast: showToast,
    onFloatText(sx, sy, text, kind) {
      const el = document.createElement("div");
      el.className = "float-dmg " + kind;
      el.textContent = text;
      el.style.left = Math.round(sx) + "px";
      el.style.top = Math.round(sy) + "px";
      document.body.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 850);
    },
    onFloatText(sx, sy, text, kind) {
      const el = document.createElement("div");
      el.className = "float-dmg " + kind;
      el.textContent = text;
      el.style.left = Math.round(sx) + "px";
      el.style.top = Math.round(sy) + "px";
      document.body.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 850);
    },
    addGold(amt) {
      save.gold += amt;
      persistSave();
      $("hud-gold").textContent = save.gold.toLocaleString("en-US");
    },
    spendGold(amt) {
      if (save.gold < amt) return false;
      save.gold -= amt;
      persistSave();
      $("hud-gold").textContent = save.gold.toLocaleString("en-US");
      return true;
    },
    onShipSunk() {
      save.shipsSunk += 1;
      persistSave();
    },
    onBattleEnd: handleBattleEnd,
    onCinematic(c) {
      const el = $("boss-cinematic");
      if (!c) {
        el.classList.remove("on");
        document.body.classList.remove("cine-active");
        setTimeout(() => { if (!el.classList.contains("on")) el.classList.add("hidden"); }, 650);
        return;
      }
      $("cine-kicker").textContent = c.kind === "arrival" ? (c.final ? "FINAL APEX BOSS" : "WHALE BOSS RISING") : c.kind === "defeat" ? "VICTORY" : "PHASE SHIFT";
      $("cine-title").textContent = c.title;
      $("cine-sub").textContent = c.sub || "";
      el.classList.toggle("final", !!c.final);
      el.classList.remove("hidden");
      const t = $("cine-title");
      t.style.animation = "none";
      void t.offsetWidth;
      t.style.animation = "";
      requestAnimationFrame(() => el.classList.add("on"));
      document.body.classList.add("cine-active");
    },
    onHudUpdate(h) {
      const citPct = Math.max(0, Math.min(100, (h.citadelHp / Math.max(1, h.citadelMaxHp)) * 100));
      $("hud-citadel-fill").style.width = citPct + "%";
      $("hud-citadel-text").textContent = "CITADEL " + h.citadelHp + " / " + h.citadelMaxHp;
      $("hud-turrets-count").textContent = "Turrets: " + h.turretsAlive + "/" + h.turretsTotal;
      $("hud-patrols-count").textContent = "Patrols: " + h.patrolsAlive;
      $("hud-phase2-badge").classList.toggle("hidden", !h.phase2);

      const hullPct = Math.max(0, Math.min(100, (h.hp / Math.max(1, h.maxHp)) * 100));
      $("hud-hull-fill").style.width = hullPct + "%";
      $("hud-hull-text").textContent = "HULL " + h.hp + " / " + h.maxHp;

      $("cd-fire").style.height = Math.round((1 - h.cannonReady) * 100) + "%";
      $("cd-torp").style.height = Math.round((1 - h.torpedoReady) * 100) + "%";
      $("cd-boost").style.height = Math.round((1 - h.boostReady) * 100) + "%";
      $("cd-shield").style.height = Math.round((1 - h.shieldReady) * 100) + "%";
      $("ab-boost").classList.toggle("active", h.boostActive);
      $("ab-shield").classList.toggle("active", h.shieldActive);
      updateFlagshipBar(h);
      const vig = $("damage-vignette");
      if (vig) vig.style.opacity = h.hp / Math.max(1, h.maxHp) < 0.3 && h.mode === "playing" ? "1" : "0";
    },
  });

  // Load saved stage into live animated 3D attract backdrop
  const initialStage = CAMPAIGN_STAGES.find((s) => s.id === save.selectedStageId) || CAMPAIGN_STAGES[0];
  launchStage(initialStage, snapshotForAddress(initialStage.address), "attract");

  // Wire UI Events
  $("btn-play-now").addEventListener("click", () => {
    sound.unlock();
    $("start-overlay").classList.add("hidden");
    game.setMode("playing");
    const isTouch = window.innerWidth <= 768;
    showToast(isTouch ? "Steer with joystick · Tap Cannons & Torpedoes!" : "WASD to steer · Mouse to aim & fire!", "info");
  });

  $("btn-start-chart").addEventListener("click", () => {
    sound.unlock();
    renderSeaChart();
    openModal("modal-chart");
  });

  $("btn-chart").addEventListener("click", () => {
    sound.unlock();
    renderSeaChart();
    openModal("modal-chart");
  });

  $("btn-shipyard").addEventListener("click", () => {
    sound.unlock();
    renderShipyard();
    openModal("modal-shipyard");
  });

  $("btn-lookup").addEventListener("click", () => {
    sound.unlock();
    renderLookupPresets();
    openModal("modal-lookup");
  });

  $("btn-audio").addEventListener("click", () => {
    save.muted = !save.muted;
    sound.setMuted(save.muted);
    if (!save.muted) sound.unlock();
    persistSave();
    updatePlayerSummaryHud();
  });

  $("tab-sec-1").addEventListener("click", () => {
    currentSectorTab = 1;
    renderSeaChart();
  });
  $("tab-sec-2").addEventListener("click", () => {
    currentSectorTab = 2;
    renderSeaChart();
  });

  $("lookup-form").addEventListener("submit", (e) => {
    e.preventDefault();
    handleWalletLookup($("lookup-input").value);
  });

  $("btn-result-shipyard").addEventListener("click", () => {
    $("modal-result").classList.add("hidden");
    renderShipyard();
    openModal("modal-shipyard");
  });

  $("btn-result-replay").addEventListener("click", () => {
    closeAllModals();
    launchStage(currentStage, currentSnapshot, "playing");
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close")));
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape") closeAllModals();
  });

  // Combat Ability Buttons (work on both desktop click and mobile tap)
  $("ab-fire").addEventListener("pointerdown", (e) => { e.stopPropagation(); sound.unlock(); game.fireCannons(); });
  $("ab-torp").addEventListener("pointerdown", (e) => { e.stopPropagation(); sound.unlock(); game.fireTorpedoes(); });
  $("ab-boost").addEventListener("pointerdown", (e) => { e.stopPropagation(); sound.unlock(); game.triggerBoost(); });
  $("ab-shield").addEventListener("pointerdown", (e) => { e.stopPropagation(); sound.unlock(); game.triggerShield(); });
  $("ab-repair").addEventListener("pointerdown", (e) => { e.stopPropagation(); sound.unlock(); game.triggerRepair(); });

  setupMobileJoystick();
}

init();

// Hidden test hook for automated checks. Only enabled by an explicit query flag and never shown in the UI.
if (new URLSearchParams(location.search).get("qa") === "boss") {
  const waitGame = setInterval(() => {
    if (!game) return;
    clearInterval(waitGame);
    window.__wwTest = {
      game,
      loadStage(stageNo, upgrades, xp = 0) {
        const st = CAMPAIGN_STAGES.find((x) => x.stage === stageNo);
        if (upgrades) save.upgrades = { ...save.upgrades, ...upgrades };
        save.xp = xp;
        $("start-overlay").classList.add("hidden");
        launchStage(st, snapshotForAddress(st.address), "playing");
      },
      breakCitadel() {
        game.citadelHp = 1;
        game._damageCitadel(50);
      },
      setBossHpRatio(r) {
        if (game.boss) game._damageBoss(Math.max(0, game.boss.hp - game.boss.maxHp * r) + 0.01);
      },
      keepAlive(on) {
        clearInterval(window.__wwKeep);
        if (on) window.__wwKeep = setInterval(() => { if (game.player && game.mode === "playing") game.player.hp = game.player.maxHp; }, 100);
      },
      hurtGenerators(frac) {
        for (const g of game.generators) if (g.alive) game._damageGenerator(g, g.maxHp * frac);
      },
      state() {
        return {
          mode: game.mode,
          citadelHp: game.citadelHp,
          boss: game.boss ? { hp: game.boss.hp, maxHp: game.boss.maxHp, phase: game.boss.phase, shielded: game.boss.shielded, alive: game.boss.alive } : null,
          cine: game.cine ? game.cine.kind : null,
          lanes: game.lanes.length,
          torps: game.enemyTorps.length,
          generators: game.generators.filter((g) => g.alive).length,
          playerHp: game.player?.hp,
          profile: game.bossProfile,
        };
      },
    };
  }, 50);
}
