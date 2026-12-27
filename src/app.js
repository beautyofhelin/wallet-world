// Wallet World v3 — Application Controller, Economy, Raid Defense, 6-Stage Campaign & Live 3D Battle Arena
import {
  isValidAddress, shortAddress, computeMetrics, generateIsland, combatStats,
  THEMES, themeUnlocked, BADGES, freshProgress, getWalletState, evaluateBadges,
  COMMANDER_RANKS, commanderRankFor, BUILDING_ORDER, BUILDING_DEFS, buildingCost,
  totalBuildingLevels, passiveGoldPerSec, harborCapacity, lootMultiplier,
  bountyMultiplier, xpMultiplier,
  SHIP_ORDER, SHIP_DEFS, shipCost, totalFleetLevels,
  SKILL_BRANCHES, SKILL_DEFS, SKILL_ORDER, emptySkills,
  earnedSkillPoints, availableSkillPoints,
  CAMPAIGN_SECTORS, CAMPAIGN_STAGES, getCampaignChartData, createEndlessWaveStage, raidDifficultyFor,
  COMBO_TIERS, comboMultiplierFor, ensureActiveMissions, recordMissionProgress, claimMissionReward,
  ABILITY_DEFS, createBattleState, tickBattleExchange, useBattleAbility,
  triggerPrecisionStrike, interceptBattleDrone, applyDroneImpact, battleStarsFor,
} from "./core.js";
import { loadCity } from "./chain.js";
import { WorldRenderer } from "./render.js";
import { renderPostcardCanvas, renderBattleCardCanvas, downloadCanvasPng } from "./cards.js";
import {
  createSkyState, stepSky, skyLook, skyEffects, lockWeather, WEATHER, forecastLabel,
} from "./skies.js";

const STORAGE_KEY = "wallet-world-progress-v3";
const HELIN_ADDRESS = "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9";

// ---------- Synthesized WebAudio Soundscape (Off by default, zero external assets) ----------
class Soundscape {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.oceanGain = null;
    this.oceanSource = null;
  }

  _ensureCtx() {
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.enabled) this._startOcean();
    else this._stopOcean();
  }

  _startOcean() {
    const ctx = this._ensureCtx();
    if (!ctx || this.oceanSource) return;
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 135;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.oceanSource = src;
    this.oceanLfo = lfo;
    this.oceanGain = gain;
  }

  _stopOcean() {
    if (this.oceanSource) {
      try { this.oceanSource.stop(); } catch {}
      this.oceanSource = null;
    }
    if (this.oceanLfo) {
      try { this.oceanLfo.stop(); } catch {}
      this.oceanLfo = null;
    }
  }

  _tone(freq, dur = 0.14, type = "sine", vol = 0.12, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  coin() {
    this._tone(660, 0.09, "triangle", 0.11, 990);
    setTimeout(() => this._tone(990, 0.14, "triangle", 0.1, 1320), 65);
  }
  build() {
    this._tone(330, 0.1, "triangle", 0.12, 440);
    setTimeout(() => this._tone(523, 0.12, "triangle", 0.12, 659), 75);
    setTimeout(() => this._tone(784, 0.18, "sine", 0.11), 150);
  }
  levelUp() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this._tone(f, 0.24, "triangle", 0.14), i * 78));
  }
  chest(jackpot = false) {
    const notes = jackpot ? [587, 740, 880, 1175, 1480] : [587, 784, 1046];
    notes.forEach((f, i) => setTimeout(() => this._tone(f, 0.15, "triangle", 0.12), i * 65));
  }
  leviathanRoar() {
    this._tone(96, 0.45, "sawtooth", 0.16, 44);
    setTimeout(() => this._tone(160, 0.32, "triangle", 0.12, 68), 110);
  }
  missionClaim() {
    [659, 880, 1175].forEach((f, i) => setTimeout(() => this._tone(f, 0.14, "sine", 0.12), i * 60));
  }
  cannon() {
    this._tone(135, 0.22, "sawtooth", 0.16, 38);
    this._tone(78, 0.24, "triangle", 0.14, 28);
  }
  fleetShot() {
    this._tone(320, 0.11, "triangle", 0.1, 140);
    setTimeout(() => this._tone(260, 0.1, "sawtooth", 0.08, 90), 55);
  }
  shield() {
    this._tone(380, 0.25, "sine", 0.14, 780);
    this._tone(570, 0.28, "triangle", 0.09, 1140);
  }
  perfectBlock() {
    this._tone(587, 0.14, "triangle", 0.16, 880);
    setTimeout(() => this._tone(880, 0.18, "sine", 0.15, 1318), 65);
    setTimeout(() => this._tone(1174, 0.28, "sine", 0.15), 130);
  }
  storm() {
    this._tone(960, 0.28, "sawtooth", 0.13, 140);
    setTimeout(() => this._tone(110, 0.34, "triangle", 0.14, 42), 70);
  }
  orbital() {
    this._tone(220, 0.48, "sawtooth", 0.16, 55);
    setTimeout(() => this._tone(880, 0.38, "sine", 0.15, 440), 70);
    setTimeout(() => this._tone(1320, 0.28, "triangle", 0.11, 660), 140);
  }
  phase2() {
    this._tone(160, 0.36, "sawtooth", 0.17, 68);
    setTimeout(() => this._tone(120, 0.42, "sawtooth", 0.17, 52), 160);
    setTimeout(() => this._tone(480, 0.26, "triangle", 0.12, 240), 260);
  }
  shipLaunch() {
    this._tone(220, 0.2, "triangle", 0.14, 330);
    setTimeout(() => this._tone(330, 0.24, "sine", 0.14, 440), 110);
    setTimeout(() => this._tone(659, 0.25, "triangle", 0.12), 220);
  }
  skillUnlock() {
    this._tone(523, 0.12, "triangle", 0.13, 659);
    setTimeout(() => this._tone(784, 0.18, "sine", 0.13, 1046), 75);
  }
  targetLock() {
    this._tone(1046, 0.07, "sine", 0.07, 1318);
  }
  precisionCrit() {
    this._tone(880, 0.08, "triangle", 0.14, 1480);
    this._tone(160, 0.24, "sawtooth", 0.17, 46);
    setTimeout(() => this._tone(1174, 0.2, "sine", 0.13, 1568), 60);
  }
  droneIntercept() {
    this._tone(420, 0.1, "sawtooth", 0.12, 160);
    setTimeout(() => this._tone(988, 0.14, "triangle", 0.13, 1480), 45);
  }
  win() {
    [440, 554, 659, 880, 1108].forEach((f, i) => setTimeout(() => this._tone(f, 0.26, "triangle", 0.14), i * 95));
  }
  lose() {
    [330, 277, 220].forEach((f, i) => setTimeout(() => this._tone(f, 0.25, "sawtooth", 0.1), i * 130));
  }
}

// ---------- State & Persistence ----------
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshProgress();
    const parsed = JSON.parse(raw);
    return { ...freshProgress(), ...parsed };
  } catch {
    return freshProgress();
  }
}

function saveSkyPrefs() {
  progress.sky = { time: sky.time, locked: sky.locked, cyclePaused: sky.cyclePaused };
  progress.livingSky = livingSky;
  progress.skyJournal = [...skyJournal];
}

function saveProgress() {
  saveSkyPrefs();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {}
}

const sound = new Soundscape();
let progress = loadProgress();

// ---------- Living Skies (day/night cycle + dynamic weather) ----------
const sky = createSkyState();
if (progress.sky && typeof progress.sky === "object") {
  if (typeof progress.sky.time === "number") sky.time = ((progress.sky.time % 1) + 1) % 1;
  if (WEATHER[progress.sky.locked]) lockWeather(sky, progress.sky.locked);
  sky.cyclePaused = !!progress.sky.cyclePaused;
}
let livingSky = progress.livingSky !== false;
let skyEffectsNow = skyEffects(sky);
const skyJournal = new Set(Array.isArray(progress.skyJournal) ? progress.skyJournal : []);
let showcase = null;
let cityCache = new Map();
let currentCity = null;
let currentMode = "island"; // "island" | "build" | "campaign" | "explore" | "battle"
let battleState = null;
let battleCityA = null;
let battleCityB = null;
let battleTimer = null;
let autoBattle = false;
let raidWave = 1;

const $ = (id) => document.getElementById(id);

const renderer = new WorldRenderer($("world"));

// ---------- Helpers ----------
function toast(msg, duration = 3000) {
  const host = $("toast-host");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

function currentWalletState() {
  const addr = currentCity ? currentCity.address : HELIN_ADDRESS;
  const ws = getWalletState(progress, addr);
  if (typeof ws.raidWave !== "number" || ws.raidWave < 1) ws.raidWave = 1;
  return ws;
}

// ---------- Wallet World v6: Live Combo, Level-Up Celebration, Missions & Sea Events ----------
const COMBO_DURATION = 7.0;
let comboStreak = 0;
let comboTimer = 0;
let activeSector = 1;
let leviathanSummonCd = 0;
let levelUpHideTimer = null;

function updateComboUI() {
  const info = comboMultiplierFor(comboStreak);
  const hud = $("combo-hud");
  const mini = $("missions-combo-pill");
  if (mini) mini.textContent = info.streak >= 2 ? info.label : "Combo x1";
  if (!hud) return;
  if (info.streak >= 2 && comboTimer > 0) {
    hud.hidden = false;
    hud.classList.toggle("tier-3", info.tier >= 3);
    $("combo-label").textContent = info.label;
    $("combo-streak").textContent = info.streak + " hits";
    const pct = Math.max(0, Math.min(100, (comboTimer / COMBO_DURATION) * 100));
    $("combo-decay-fill").style.width = pct.toFixed(1) + "%";
  } else {
    hud.hidden = true;
  }
}

function bumpCombo(amount = 1) {
  comboStreak += Math.max(1, amount);
  comboTimer = COMBO_DURATION;
  const ws = currentWalletState();
  if (comboStreak > (ws.maxCombo || 0)) ws.maxCombo = comboStreak;
  updateComboUI();
  return comboMultiplierFor(comboStreak);
}

function stepComboAndEvents(dt) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - safeDt);
    if (comboTimer === 0) comboStreak = 0;
    updateComboUI();
  }
  if (leviathanSummonCd > 0) {
    const prevSec = Math.ceil(leviathanSummonCd);
    leviathanSummonCd = Math.max(0, leviathanSummonCd - safeDt);
    if (Math.ceil(leviathanSummonCd) !== prevSec) updateLeviathanBarUI();
  }
  const levAlert = $("leviathan-alert");
  if (levAlert) {
    if (renderer.leviathan && renderer.leviathan.hp > 0 && currentMode !== "battle") {
      levAlert.hidden = false;
      const pct = Math.round((renderer.leviathan.hp / renderer.leviathan.maxHp) * 100);
      $("leviathan-alert-text").textContent =
        "🐉 ABYSSAL LEVIATHAN (" + pct + "% HP) — Click to strike! · " + Math.ceil(renderer.leviathan.timeLeft) + "s";
    } else {
      levAlert.hidden = true;
    }
  }
}

function showLevelUpBanner(rank) {
  const banner = $("levelup-banner");
  if (!banner) return;
  $("levelup-title").textContent = "Lv " + rank.level + " · " + rank.name;
  $("levelup-perk").textContent = "+1 Skill Point · " + rank.perk;
  banner.hidden = false;
  if (levelUpHideTimer) clearTimeout(levelUpHideTimer);
  levelUpHideTimer = setTimeout(() => { banner.hidden = true; }, 3400);
}

function pushMission(eventType, amount = 1) {
  const ws = currentWalletState();
  const done = recordMissionProgress(ws, eventType, amount);
  for (const m of done) {
    toast("✨ Mission Complete: " + m.title + " — Claim +" + m.rewardGold + "g +" + m.rewardXp + " XP in Island!", 3800);
  }
  saveProgress();
  renderMissionsUI(ws);
}

function updateLeviathanBarUI() {
  const btn = $("summon-leviathan-btn");
  const lbl = $("leviathan-cd-lbl");
  if (!btn || !lbl) return;
  if (renderer.leviathan && renderer.leviathan.hp > 0) {
    btn.disabled = true;
    btn.textContent = "Active!";
    lbl.textContent = "Click the Leviathan in the ocean before time runs out!";
  } else if (leviathanSummonCd > 0) {
    btn.disabled = true;
    btn.textContent = Math.ceil(leviathanSummonCd) + "s";
    lbl.textContent = "Abyssal waters calming — ready in " + Math.ceil(leviathanSummonCd) + "s";
  } else {
    btn.disabled = false;
    btn.textContent = "Summon";
    lbl.textContent = "Summon a timed Sea Boss for huge Gold, XP & Combo!";
  }
}

function renderMissionsUI(ws) {
  const listEl = $("missions-list");
  if (!listEl) return;
  const missions = ensureActiveMissions(ws);
  let readyCount = 0;
  listEl.innerHTML = "";
  for (const m of missions) {
    const done = m.progress >= m.target;
    if (done) readyCount++;
    const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
    const row = document.createElement("div");
    row.className = "mission-row" + (done ? " ready" : "");
    row.innerHTML =
      '<div class="mission-main">' +
        '<div class="mission-title"><span>' + m.icon + " " + m.title + '</span><span class="mission-prog-lbl">' + m.progress + "/" + m.target + '</span></div>' +
        '<div class="mission-bar"><div class="mission-bar-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      (done
        ? '<button type="button" class="btn small gold" data-claim-mission="' + m.id + '">Claim +' + m.rewardGold + 'g</button>'
        : '<span class="mission-reward-tag">+' + m.rewardGold + 'g · +' + m.rewardXp + ' XP</span>');
    const claimBtn = row.querySelector("button[data-claim-mission]");
    if (claimBtn) {
      claimBtn.addEventListener("click", () => {
        const res = claimMissionReward(ws, m.id);
        if (!res) return;
        sound.missionClaim();
        const r = grantRewards(res.gold, res.xp, "mission");
        toast("🏆 Mission Claimed: +" + r.gold + "g +" + r.xp + " XP! New mission active.");
      });
    }
    listEl.appendChild(row);
  }
  const badge = $("island-badge");
  if (badge) {
    badge.hidden = readyCount === 0;
    badge.textContent = String(readyCount);
  }
  updateLeviathanBarUI();
}

function grantRewards(goldDelta, xpDelta, reason = "") {
  const ws = currentWalletState();
  const prevRank = commanderRankFor(ws.xp);
  const isBounty = reason === "victory" || reason === "raider" || reason === "skirmish";
  const mult = isBounty
    ? bountyMultiplier(ws.buildings, ws.xp, ws.skills)
    : lootMultiplier(ws.buildings, ws.xp, ws.skills);
  const skyBounty = reason === "raider" ? skyEffectsNow.bounty : 1;
  const comboEligible = reason === "raider" || reason === "chest" || reason === "leviathan";
  const cInfo = comboMultiplierFor(comboStreak);
  const comboGoldMult = comboEligible && cInfo.mult > 1 ? 1 + (cInfo.mult - 1) * 0.25 : 1;
  const finalGold = goldDelta > 0 ? Math.round(goldDelta * mult * skyBounty * comboGoldMult) : 0;
  const finalXp = Math.max(0, Math.round(xpDelta * xpMultiplier(ws.skills)));
  ws.gold += finalGold;
  ws.xp += finalXp;
  progress.xp = Math.max(progress.xp || 0, ws.xp);

  const nextRank = commanderRankFor(ws.xp);
  renderer.setCommanderLevel(nextRank.level);
  if (nextRank.level > prevRank.level) {
    sound.levelUp();
    renderer.triggerLevelUpBurst(nextRank.level, nextRank.name);
    showLevelUpBanner(nextRank);
    toast("🎉 LEVEL UP! Lv " + nextRank.level + " " + nextRank.name + " (+1 Skill Point) — " + nextRank.perk, 4800);
  }
  const ev = evaluateBadges(progress, currentCity?.metrics, ws);
  progress.badges = ev.badges;
  for (const id of ev.newly) {
    const b = BADGES.find((x) => x.id === id);
    if (b) toast("🏅 Badge Unlocked: " + b.name);
  }
  saveProgress();
  updateAllUI();
  return { gold: finalGold, xp: finalXp, reason };
}

function rebuildCurrentIslandVisuals(keepCamera = true) {
  if (!currentCity) return;
  const ws = currentWalletState();
  currentCity.island = generateIsland(currentCity.address, currentCity.metrics, ws.buildings);
  renderer.setDefenseLevels(ws.buildings.cannon, ws.buildings.harbor);
  renderer.setFleetLevels(ws.fleet);
  if (currentMode !== "battle") {
    renderer.setIsland(currentCity.island, currentCity.metrics, { keepCamera });
  }
}

// ---------- Renderer Raider Callbacks ----------
renderer.onRaiderAlert = (count) => {
  const alertEl = $("raider-alert");
  if (count > 0 && currentMode !== "battle") {
    const ws = currentWalletState();
    alertEl.textContent = "☠ RAID WAVE " + ws.raidWave + "! Click red warship to fire!";
    alertEl.hidden = false;
  } else {
    alertEl.hidden = true;
  }
};

renderer.onRaiderSunk = (raider) => {
  const ws = currentWalletState();
  ws.raidersSunk = (ws.raidersSunk || 0) + 1;
  ws.raidWave = (ws.raidWave || 1) + 1;
  progress.raidersSunk = (progress.raidersSunk || 0) + 1;
  sound.coin();
  const stormBonus = skyEffectsNow.bounty > 1.05;
  const r = grantRewards(raider.bountyGold, raider.bountyXp, "raider");
  pushMission("raider_sunk", 1);
  toast("☠ Raider sunk! Wave " + (ws.raidWave - 1) + " cleared: +" + r.gold + "g +" + r.xp + " XP" + (stormBonus ? " (weather bounty ×" + skyEffectsNow.bounty.toFixed(2) + ")" : ""));
};

renderer.onLeviathanStart = () => {
  sound.leviathanRoar();
  toast("🐉 ABYSSAL SEA LEVIATHAN surfaced! Click it rapidly before the 20s timer runs out!", 4200);
  updateLeviathanBarUI();
};

renderer.onLeviathanSlain = () => {
  const ws = currentWalletState();
  const rank = commanderRankFor(ws.xp);
  ws.leviathansSlain = (ws.leviathansSlain || 0) + 1;
  leviathanSummonCd = 35;
  sound.win();
  const cInfo = bumpCombo(2);
  const baseGold = 240 + rank.level * 55;
  const baseXp = 125 + rank.level * 30;
  const r = grantRewards(baseGold, baseXp, "leviathan");
  pushMission("leviathan_slain", 1);
  toast("🐉 LEVIATHAN SLAIN! +" + r.gold + "g +" + r.xp + " XP (" + cInfo.label + ")!", 4800);
  updateLeviathanBarUI();
};

renderer.onLeviathanEscape = () => {
  leviathanSummonCd = 20;
  toast("🌊 The Abyssal Leviathan slipped back into the deep! Upgrade Cannons & Fleet to sink it faster.");
  updateLeviathanBarUI();
};

renderer.onWeakPointSpawn = () => {
  sound.targetLock();
};
renderer.onDroneImpact = () => {
  if (!battleState || battleState.done) return;
  const ev = applyDroneImpact(battleState, "A");
  if (!ev) return;
  sound.cannon();
  renderer.addBattleFx(ev);
  appendBattleLog(ev);
  updateBattleHUD();
  if (battleState.done) finishBattle();
};
renderer.onRaiderPillage = () => {
  const ws = currentWalletState();
  if (ws.harborBank >= 5) {
    const stolen = Math.max(3, Math.min(Math.floor(ws.harborBank * 0.2), 25 - ws.buildings.bastion * 3));
    if (stolen > 0) {
      ws.harborBank = Math.max(0, ws.harborBank - stolen);
      sound.cannon();
      toast("🔥 Raider hit your coast! -" + stolen + "g uncollected harbor gold (click red ship or build Cannon Battery!)");
      updateHarborCollectBtn();
    }
  }
};

// ---------- City Loading (Real Solana Mainnet RPC + Showcase Fallback) ----------
async function getOrLoadCity(address, customRpc = "") {
  const key = address + (customRpc ? "|" + customRpc : "");
  if (cityCache.has(key)) return cityCache.get(key);
  const res = await loadCity(address, showcase, { rpc: customRpc || undefined });
  const metrics = computeMetrics(res.snapshot);
  const island = generateIsland(address, metrics);
  const city = {
    address,
    label: res.label || null,
    sub: res.sub || null,
    cached: !!res.cached,
    snapshot: res.snapshot,
    metrics,
    island,
  };
  cityCache.set(key, city);
  return city;
}

async function openCity(address, customRpc = "") {
  $("loading").hidden = false;
  $("loading-text").textContent = "Reading Solana mainnet…";
  $("banner").hidden = true;
  try {
    const city = await getOrLoadCity(address, customRpc);
    currentCity = city;
    const ws = currentWalletState();
    city.island = generateIsland(city.address, city.metrics, ws.buildings);

    if (!progress.visited.includes(city.address)) progress.visited.push(city.address);
    progress.passport[city.address] = {
      label: city.label || shortAddress(city.address),
      score: city.metrics.score,
      sol: city.metrics.sol,
    };
    const ev = evaluateBadges(progress, city.metrics, ws);
    progress.badges = ev.badges;
    saveProgress();

    $("addr-input").value = city.address;
    renderer.setDefenseLevels(ws.buildings.cannon, ws.buildings.harbor);
    renderer.setFleetLevels(ws.fleet);
    renderer.setIsland(city.island, city.metrics, { keepCamera: false });

    const srcEl = $("source-pill");
    if (city.cached) {
      srcEl.textContent = "Cached mainnet snapshot · slot " + city.metrics.slot;
    } else {
      srcEl.textContent = "Live Solana mainnet · slot " + city.metrics.slot;
    }

    updateAllUI();
  } catch (err) {
    $("banner").hidden = false;
    $("banner-text").textContent = "Could not load that Solana address (" + (err?.message || "RPC busy") + ").";
    $("banner-recover").hidden = false;
  } finally {
    $("loading").hidden = true;
  }
}

// ---------- Mode Switching ----------
function setMode(mode) {
  if (currentMode === "battle" && mode !== "battle") {
    stopBattleLoop();
    $("battle-hud").hidden = true;
    $("telegraph-banner").hidden = true;
    $("phase2-banner").hidden = true;
    $("battle-controls").hidden = true;
    $("battle-log-card").hidden = true;
    $("victory").hidden = true;
    $("island-controls").hidden = false;
    $("stage-title").hidden = false;
    if (currentCity) {
      rebuildCurrentIslandVisuals(false);
    }
  }
  currentMode = mode;

  document.querySelectorAll(".tab").forEach((t) => {
    const active = t.dataset.mode === (mode === "battle" ? "campaign" : mode);
    t.classList.toggle("active", active);
  });

  $("pane-island").hidden = mode !== "island";
  $("pane-build").hidden = mode !== "build";
  $("pane-skills").hidden = mode !== "skills";
  $("pane-campaign").hidden = mode !== "campaign" && mode !== "battle";
  $("pane-explore").hidden = mode !== "explore";

  updateHarborCollectBtn();
  updateObjectiveNudge();
}

// ---------- Build & Upgrade Logic ----------
function upgradeBuilding(id) {
  if (!currentCity) return;
  const ws = currentWalletState();
  const def = BUILDING_DEFS[id];
  const curLv = ws.buildings[id] || 0;
  const rank = commanderRankFor(ws.xp);
  if (curLv >= def.maxLevel) return;
  if (curLv >= rank.maxBuildingLv) {
    toast("Reach Commander Lv " + (rank.level + 1) + " to unlock Lv " + (curLv + 1) + " buildings!");
    return;
  }
  const cost = buildingCost(id, curLv);
  if (ws.gold < cost) {
    toast("Need " + cost + "g! Harvest ships, sink raiders, or collect Harbor Gold.");
    return;
  }
  ws.gold -= cost;
  ws.buildings[id] = curLv + 1;
  sound.build();

  rebuildCurrentIslandVisuals(true);
  renderer.triggerBuildEffect(id, def.name + " Lv " + (curLv + 1) + "!");

  const ev = evaluateBadges(progress, currentCity.metrics, ws);
  progress.badges = ev.badges;
  saveProgress();

  toast("🔨 Built " + def.name + " Lv " + (curLv + 1) + "! (" + def.shortEffect + ")");
  updateAllUI();
}

// ---------- UI Rendering ----------
function upgradeShip(id) {
  if (!currentCity) return;
  const ws = currentWalletState();
  const def = SHIP_DEFS[id];
  if (!def) return;
  const lv = ws.fleet[id] || 0;
  const cost = shipCost(id, lv);
  const rank = commanderRankFor(ws.xp);
  if (cost == null) return;
  if (rank.level < def.minRank) {
    toast("Requires Commander Lv " + def.minRank + " to unlock " + def.name + "!");
    return;
  }
  if (lv >= rank.maxBuildingLv) {
    toast("Reach Commander Lv " + (rank.level + 1) + " to upgrade warships to Lv " + (lv + 1) + "!");
    return;
  }
  if (ws.gold < cost) {
    toast("Need " + cost + "g Gold! Collect Harbor Gold or raid Stage 1.");
    return;
  }
  ws.gold -= cost;
  ws.fleet[id] = lv + 1;
  ws.xp += Math.round((28 + lv * 18) * xpMultiplier(ws.skills));
  progress.xp = Math.max(progress.xp, ws.xp);
  sound.shipLaunch();
  renderer.setFleetLevels(ws.fleet);
  renderer.triggerShipBuildEffect(id, def.name.split(" ")[1].toUpperCase() + " LV " + (lv + 1) + "!");
  saveProgress();
  updateAllUI();
  toast(def.icon + " " + def.name + " launched at Lv " + (lv + 1) + "!");
}

function unlockSkill(id) {
  if (!currentCity) return;
  const ws = currentWalletState();
  const def = SKILL_DEFS[id];
  if (!def || ws.skills[id]) return;
  if (availableSkillPoints(ws) <= 0) {
    toast("No Skill Points available! Gain a Commander Level or earn 3 Campaign Stars.");
    return;
  }
  ws.skills[id] = true;
  sound.skillUnlock();
  saveProgress();
  updateAllUI();
  toast(def.icon + " Unlocked " + def.name + "!");
}

function resetSkills() {
  if (!currentCity) return;
  const ws = currentWalletState();
  ws.skills = emptySkills();
  saveProgress();
  updateAllUI();
  toast("Skill Points refunded — pick a new Commander build!");
}

function updateHarborCollectBtn() {
  const btn = $("collect-gold-btn");
  if (!currentCity || currentMode === "battle") {
    btn.hidden = true;
    return;
  }
  const ws = currentWalletState();
  const amt = Math.floor(ws.harborBank || 0);
  if (amt >= 1) {
    $("collect-gold-amt").textContent = "+" + amt + "g";
    btn.hidden = false;
  } else {
    btn.hidden = true;
  }
}

function updateObjectiveNudge() {
  const el = $("stage-tip");
  if (!currentCity) return;
  if (currentMode === "battle") {
    el.innerHTML = "Battle: Tap glowing <strong>TARGET LOCK</strong> (1.75× CRIT!) &amp; <strong>Boss Drones</strong> (+12⚡) · Keys <strong>1–4</strong> for Abilities.";
    return;
  }
  const ws = currentWalletState();
  const totalLv = totalBuildingLevels(ws.buildings) + totalFleetLevels(ws.fleet);
  const availSP = availableSkillPoints(ws);
  if (availSP > 0) {
    el.innerHTML = "You have <strong>" + availSP + " Commander Skill Point" + (availSP > 1 ? "s" : "") + "</strong>! Open <strong>Skills</strong> to unlock Warlord, Fortress, or Tycoon perks!";
    return;
  }
  const rank = commanderRankFor(ws.xp);
  const s1 = ws.campaignStars["stage-1"] || 0;
  const s5 = ws.campaignStars["stage-5"] || 0;
  const s6 = ws.campaignStars["stage-6"] || 0;

  if (totalLv === 0) {
    el.innerHTML = "Next goal: Open <strong>Build</strong> to place your first <strong>Cannon Battery</strong> (auto-fires at red raiders!) or <strong>Trade Harbor</strong> (passive Gold!).";
  } else if (s1 === 0) {
    el.innerHTML = "Next goal: Open <strong>Campaign</strong> and launch <strong>Stage 1: Percolator Outpost</strong> to earn your first Victory &amp; Boss Bounty!";
  } else if (rank.level < 3) {
    el.innerHTML = "Next goal: Push to <strong>Commander Lv 3 (300 XP)</strong> to unlock the <strong>Solar Orbital Ultimate [4]</strong> &amp; Lv 4 structures!";
  } else if (s5 === 0) {
    el.innerHTML = "Next goal: Upgrade Cannon &amp; Bastion to Lv 4+ and challenge <strong>Stage 5: toly.sol Whale Palace</strong>!";
  } else if (s6 === 0) {
    el.innerHTML = "Final goal: Max your fortress and conquer <strong>Stage 6: Jupiter v6 Titan Citadel</strong>!";
  } else {
    el.innerHTML = "Solana Conqueror! Raid any custom wallet in <strong>Raid &amp; Explore</strong> or download your upgraded <strong>Postcard</strong>!";
  }
}

function updateAllUI() {
  if (!currentCity) return;
  const ws = currentWalletState();
  const rank = commanderRankFor(ws.xp);
  const stats = combatStats(currentCity.metrics, ws.buildings, { xp: ws.xp, fleet: ws.fleet, skills: ws.skills });

  // Topbar pills
  $("gold-pill").textContent = "🪙 " + ws.gold + "g";
  $("xp-pill-text").textContent = "Lv " + rank.level + " · " + ws.xp + " XP";
  $("mini-xp-fill").style.width = Math.round(rank.progress * 100) + "%";
  $("power-pill").textContent = "⚔ " + stats.power;

  // Build & Fleet affordable badge
  let affordable = 0;
  for (const id of BUILDING_ORDER) {
    const lv = ws.buildings[id] || 0;
    const cost = buildingCost(id, lv);
    if (cost != null && lv < rank.maxBuildingLv && ws.gold >= cost) affordable++;
  }
  for (const id of SHIP_ORDER) {
    const lv = ws.fleet[id] || 0;
    const cost = shipCost(id, lv);
    if (cost != null && rank.level >= SHIP_DEFS[id].minRank && lv < rank.maxBuildingLv && ws.gold >= cost) affordable++;
  }
  const bb = $("build-badge");
  bb.textContent = String(affordable);
  bb.hidden = affordable === 0;

  // Commander Skill Points badge
  const availSP = availableSkillPoints(ws);
  const skillsBadge = $("skills-badge");
  skillsBadge.textContent = String(availSP);
  skillsBadge.hidden = availSP === 0;

  // Campaign star badge
  const totalStars = Object.values(ws.campaignStars || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  $("campaign-badge").textContent = totalStars + "★";

  // Stage Title
  $("stage-tier").textContent = currentCity.metrics.tier.name;
  $("stage-name").textContent = currentCity.label || currentCity.metrics.archetype.name;
  $("stage-addr").textContent = shortAddress(currentCity.address);

  // Theme bar
  const themeBar = $("theme-bar");
  themeBar.innerHTML = "";
  for (const t of THEMES) {
    const unlocked = themeUnlocked(t.id, ws.xp);
    const btn = document.createElement("button");
    btn.className = "btn small theme-btn" + (progress.theme === t.id ? " active" : "");
    btn.disabled = !unlocked;
    btn.textContent = unlocked ? t.name : t.name + " 🔒 " + t.minXp + " XP";
    btn.addEventListener("click", () => {
      if (!unlocked) return;
      progress.theme = t.id;
      renderer.setTheme(t.id);
      saveProgress();
      updateAllUI();
    });
    themeBar.appendChild(btn);
  }

  // City Overview pane
  $("city-heading").textContent = currentCity.label || shortAddress(currentCity.address);
  $("arch-badge").textContent = currentCity.metrics.archetype.name;
  $("tp-cur").textContent = currentCity.metrics.tier.name + " (" + currentCity.metrics.score + "/100)";
  $("tp-next").textContent = currentCity.metrics.tier.next ? "Next: " + currentCity.metrics.tier.next.name : "Max Tier";
  $("tp-fill").style.width = Math.round(currentCity.metrics.tier.progress * 100) + "%";

  const solStr = currentCity.metrics.sol >= 100 ? currentCity.metrics.sol.toFixed(1) : currentCity.metrics.sol.toFixed(3);
  $("metrics-grid").innerHTML =
    '<div class="metric-box"><small>SOL Balance</small><strong>' + solStr + ' SOL</strong><span>' + currentCity.metrics.accountLabel + '</span></div>' +
    '<div class="metric-box"><small>Recent Txs</small><strong>' + currentCity.metrics.txCount + '</strong><span>' + currentCity.metrics.ok + ' ok · ' + currentCity.metrics.failed + ' failed</span></div>' +
    '<div class="metric-box"><small>Structures Built</small><strong>' + totalBuildingLevels(ws.buildings) + ' / 25 Lv</strong><span>Auto-defends &amp; boosts stats</span></div>' +
    '<div class="metric-box"><small>Defense Wave</small><strong>Wave ' + ws.raidWave + '</strong><span>' + (ws.raidersSunk || 0) + ' raiders sunk</span></div>';

  const bars = [
    { label: "HP", val: stats.hp, max: 1400 },
    { label: "ATK", val: stats.atk, max: 320 },
    { label: "DEF", val: stats.def, max: 200 },
    { label: "PWR", val: stats.power, max: 1800 },
  ];
  $("combat-bars").innerHTML = bars
    .map(
      (b) =>
        '<div class="cbar-row"><span>' + b.label + '</span><div class="cbar-track"><div class="cbar-fill" style="width:' +
        Math.min(100, Math.round((b.val / b.max) * 100)) + '%"></div></div><span class="cbar-val">' + b.val + '</span></div>'
    )
    .join("");
  $("city-note").textContent = currentCity.sub || "Base stats come from live Solana mainnet; upgrade structures in Build to multiply your fleet power.";

  // Commander Rank & Badges
  $("xp-detail").textContent = "Lv " + rank.level + " " + rank.name + " (" + ws.xp + " XP)";
  $("xp-next").textContent = rank.next ? "Lv " + rank.next.level + " at " + rank.next.minXp + " XP" : "MAX RANK";
  $("xp-fill").style.width = Math.round(rank.progress * 100) + "%";
  $("rank-perk").textContent = "Active Perk: " + rank.perk;
  $("badge-count").textContent = (progress.badges || []).length + " / " + BADGES.length;

  const haveBadges = new Set(progress.badges || []);
  $("badges-grid").innerHTML = BADGES.map(
    (b) =>
      '<div class="badge-item' + (haveBadges.has(b.id) ? " earned" : "") + '"><strong>' +
      (haveBadges.has(b.id) ? "★ " : "○ ") + b.name + '</strong><span>' + b.desc + '</span></div>'
  ).join("");

  // Naval Shipyard & Fleet Pane
  $("fleet-gold-display").textContent = "🪙 " + ws.gold + "g";
  const fleetList = $("fleet-list");
  fleetList.innerHTML = "";
  for (const id of SHIP_ORDER) {
    const def = SHIP_DEFS[id];
    const lv = ws.fleet[id] || 0;
    const cost = shipCost(id, lv);
    const rankLocked = rank.level < def.minRank;
    const capped = lv >= rank.maxBuildingLv && lv < def.maxLevel;
    const canAfford = cost != null && !rankLocked && !capped && ws.gold >= cost;

    const card = document.createElement("div");
    card.className = "ship-card ship-" + id + (canAfford ? " can-afford" : "");
    const pips = Array.from({ length: 5 }, (_, i) => '<span class="pip' + (i < lv ? " on" : "") + '"></span>').join("");
    const effectLine = lv > 0 ? def.effectAt(lv) : "Not built yet · " + def.shortEffect;

    card.innerHTML =
      '<div class="build-top">' +
        '<span class="build-title">' + def.icon + ' ' + def.name + ' <span class="muted">Lv ' + lv + '/5</span></span>' +
        '<span class="pips">' + pips + '</span>' +
      '</div>' +
      '<div class="build-effect">' + effectLine + '</div>' +
      '<div class="build-foot">' +
        '<span class="build-role">' + def.role + '</span>' +
        '<button class="btn small ' + (canAfford ? "primary" : "") + '" data-ship="' + id + '"' + (cost == null || rankLocked || capped || !canAfford ? " disabled" : "") + '>' +
          (cost == null ? "MAX LV" : rankLocked ? "Unlock Cmd Lv " + def.minRank : capped ? "Need Cmd Lv " + (rank.level + 1) : (lv === 0 ? "Launch · " : "Upgrade · ") + cost + "g") +
        '</button>' +
      '</div>';

    card.querySelector("button")?.addEventListener("click", () => upgradeShip(id));
    fleetList.appendChild(card);
  }

  // Build & Upgrade Pane
  $("build-gold-display").textContent = "🪙 " + ws.gold + "g";
  $("build-cap-note").textContent =
    "Commander Lv " + rank.level + " unlocks structures up to Lv " + rank.maxBuildingLv + ". Every build appears live on your island!";
  $("passive-rate").textContent = passiveGoldPerSec(ws.buildings, ws.xp, ws.skills).toFixed(1) + "g/sec";
  $("loot-mult").textContent = lootMultiplier(ws.buildings, ws.xp, ws.skills).toFixed(2) + "×";

  // Commander Skill Tree Pane
  const spPill = $("sp-pill");
  spPill.textContent = availSP + " SP Available (" + earnedSkillPoints(ws) + " earned)";
  spPill.classList.toggle("has-sp", availSP > 0);
  const branchHost = $("skill-branches");
  branchHost.innerHTML = "";
  for (const br of SKILL_BRANCHES) {
    const brEl = document.createElement("div");
    brEl.className = "skill-branch";
    const branchSkills = SKILL_ORDER.map((sid) => SKILL_DEFS[sid]).filter((s) => s.branch === br.id);
    const activeCount = branchSkills.filter((s) => ws.skills[s.id]).length;
    brEl.innerHTML =
      '<div class="skill-branch-head">' +
        '<strong>' + br.icon + ' ' + br.name + ' <span class="muted">(' + activeCount + '/3)</span></strong>' +
        '<small>' + br.subtitle + '</small>' +
      '</div><div class="skill-nodes"></div>';
    const nodesHost = brEl.querySelector(".skill-nodes");
    for (const sk of branchSkills) {
      const owned = !!ws.skills[sk.id];
      const canUnlock = !owned && availSP > 0;
      const node = document.createElement("div");
      node.className = "skill-node" + (owned ? " unlocked" : canUnlock ? " can-unlock" : "");
      node.innerHTML =
        '<div class="skill-node-info">' +
          '<strong>' + sk.icon + ' ' + sk.name + '</strong>' +
          '<span>' + sk.desc + '</span>' +
        '</div>' +
        (owned
          ? '<span class="skill-state">✓ ACTIVE</span>'
          : '<button class="btn small ' + (canUnlock ? "primary" : "") + '" data-skill="' + sk.id + '"' + (canUnlock ? "" : " disabled") + '>Unlock · 1 SP</button>');
      node.querySelector("button")?.addEventListener("click", () => unlockSkill(sk.id));
      nodesHost.appendChild(node);
    }
    branchHost.appendChild(brEl);
  }

  const buildList = $("build-list");
  buildList.innerHTML = "";
  for (const id of BUILDING_ORDER) {
    const def = BUILDING_DEFS[id];
    const lv = ws.buildings[id] || 0;
    const cost = buildingCost(id, lv);
    const capped = lv >= rank.maxBuildingLv && lv < def.maxLevel;
    const canAfford = cost != null && !capped && ws.gold >= cost;

    const card = document.createElement("div");
    card.className = "build-card" + (canAfford ? " can-afford" : "");
    const pips = Array.from({ length: 5 }, (_, i) => '<span class="pip' + (i < lv ? " on" : "") + '"></span>').join("");
    const effectLine = lv > 0 ? def.effectAt(lv) : "Not built yet · Next: " + def.shortEffect;

    card.innerHTML =
      '<div class="build-top">' +
        '<span class="build-title">' + def.icon + ' ' + def.name + ' <span class="muted">Lv ' + lv + '/5</span></span>' +
        '<span class="pips">' + pips + '</span>' +
      '</div>' +
      '<div class="build-effect">' + effectLine + '</div>' +
      '<div class="build-foot">' +
        '<span class="build-role">' + def.role + '</span>' +
        '<button class="btn small ' + (canAfford ? "gold" : "") + '" data-build="' + id + '"' + (cost == null || capped || !canAfford ? " disabled" : "") + '>' +
          (cost == null ? "MAX LV" : capped ? "Need Cmd Lv " + (rank.level + 1) : (lv === 0 ? "Build · " : "Upgrade · ") + cost + "g") +
        '</button>' +
      '</div>';

    card.querySelector("button")?.addEventListener("click", () => upgradeBuilding(id));
    buildList.appendChild(card);
  }

  // Sync Commander level visual trim & Live Missions
  renderer.setCommanderLevel(rank.level);
  renderMissionsUI(ws);

  // Campaign Pane + 2-Sector Interactive Nautical Sea Chart + Endless Survival
  const chartData = getCampaignChartData(ws, stats.power, activeSector);
  const maxStars = chartData.maxStars || CAMPAIGN_STAGES.length * 3;
  $("campaign-summary").textContent = chartData.allClearedCount + " / " + CAMPAIGN_STAGES.length + " · " + chartData.allTotalStars + " / " + maxStars + " ★";
  $("campaign-fill").style.width = Math.round((chartData.allTotalStars / maxStars) * 100) + "%";

  document.querySelectorAll(".sector-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.sector) === activeSector);
  });

  if (!window.__selectedStageId || !chartData.nodes.some((s) => s.id === window.__selectedStageId)) {
    window.__selectedStageId = chartData.nextStageId;
  }
  renderSeaChart(chartData, stats.power, ws);

  const campList = $("campaign-list");
  campList.innerHTML = "";
  const sectorStages = CAMPAIGN_STAGES.filter((s) => (s.sector || 1) === activeSector);
  for (const st of sectorStages) {
    const earned = ws.campaignStars[st.id] || 0;
    const ratio = stats.power / st.recommendedPower;
    const pwrClass = ratio >= 0.92 ? "ready" : ratio >= 0.65 ? "tough" : "danger";
    const pwrLabel = ratio >= 0.92 ? "READY" : ratio >= 0.65 ? "TOUGH" : "DANGER · " + st.recommendedPower + " PWR";

    const card = document.createElement("div");
    card.className = "stage-card" + (st.isBoss ? " boss" : "") + (earned > 0 ? " cleared" : "");
    card.innerHTML =
      '<div class="stage-top">' +
        '<strong>' + st.stage + '. ' + st.name + '</strong>' +
        '<span class="stage-stars">' + "★".repeat(earned) + "☆".repeat(3 - earned) + '</span>' +
      '</div>' +
      '<div class="stage-meta">' +
        '<span class="diff-tag' + (st.isBoss ? " boss" : "") + '">' + st.difficulty + '</span>' +
        '<span class="pwr-tag ' + pwrClass + '">' + pwrLabel + '</span>' +
        '<span>HP ' + st.bossProfile.hp + '</span>' +
      '</div>' +
      '<div class="stage-foot">' +
        '<span class="stage-reward">Loot: ' + st.rewardGold + 'g · ' + st.rewardXp + ' XP</span>' +
        '<button class="btn small ' + (st.isBoss ? "danger" : "primary") + '">Launch Raid</button>' +
      '</div>';

    card.querySelector("button").addEventListener("click", () => startCampaignStage(st));
    campList.appendChild(card);
  }

  // Endless Survival Mode Card
  const bestW = ws.bestEndlessWave || 0;
  const nextW = 1;
  const preview = createEndlessWaveStage(nextW);
  if ($("endless-best-lbl")) $("endless-best-lbl").textContent = "Best Wave: " + bestW;
  if ($("endless-next-reward")) $("endless-next-reward").textContent = "Wave 1 · +" + preview.rewardGold + "g · +" + preview.rewardXp + " XP";
  if ($("endless-start-btn")) $("endless-start-btn").textContent = bestW > 0 ? "⚔ Endless Run (Best W" + bestW + ")" : "⚔ Launch Wave 1";

  // Explore & Leaderboard Pane
  renderExploreAndLeaderboard();
  updateHarborCollectBtn();
  updateObjectiveNudge();
}

function renderSeaChart(chartData, playerPower, ws) {
  const svg = $("sea-chart");
  const selCard = $("sea-chart-selected");
  if (!svg || !selCard) return;

  const W = 420;
  const H = 250;
  const selectedId = window.__selectedStageId || chartData.nextStageId;
  const selectedNode = chartData.nodes.find((n) => n.id === selectedId) || chartData.nodes[0];

  let out = "";
  // Subtle nautical graticule & depth contour rings
  out += '<g stroke="rgba(120,205,255,0.11)" stroke-width="0.8" fill="none">';
  for (let gx = 60; gx < W; gx += 60) out += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="' + H + '"/>';
  for (let gy = 50; gy < H; gy += 50) out += '<line x1="0" y1="' + gy + '" x2="' + W + '" y2="' + gy + '"/>';
  out += '<ellipse cx="215" cy="130" rx="180" ry="96" stroke-dasharray="4 6" stroke="rgba(96,232,220,0.14)"/>';
  out += '<ellipse cx="215" cy="130" rx="115" ry="60" stroke-dasharray="3 5" stroke="rgba(96,232,220,0.11)"/>';
  out += "</g>";

  // Compass Rose in top-left corner
  out += '<g transform="translate(38,40)" opacity="0.82">';
  out += '<circle r="19" fill="rgba(8,20,42,0.72)" stroke="rgba(255,214,102,0.45)" stroke-width="1"/>';
  out += '<polygon points="0,-16 3,-3 0,-5 -3,-3" fill="#ffd859"/>';
  out += '<polygon points="0,16 3,3 0,5 -3,3" fill="#8bb5dc"/>';
  out += '<polygon points="-16,0 -3,-3 -5,0 -3,3" fill="#8bb5dc"/>';
  out += '<polygon points="16,0 3,-3 5,0 3,3" fill="#8bb5dc"/>';
  out += '<text x="0" y="-21" text-anchor="middle" fill="#ffe580" font-size="8.5" font-weight="800">N</text>';
  out += "</g>";

  // Chart title banner
  const secTitle = chartData.sector === 2 ? "SECTOR II · ABYSSAL WHALE FRONTIER" : "SECTOR I · INNER ARCHIPELAGO";
  out += '<text x="68" y="24" fill="rgba(210,236,255,0.82)" font-size="9.5" font-weight="800" letter-spacing="1.1">' + secTitle + "</text>";

  // Golden dashed sea-trade routes between stages
  for (const rt of chartData.routes) {
    const x1 = (rt.x1 * W).toFixed(1);
    const y1 = (rt.y1 * H).toFixed(1);
    const x2 = (rt.x2 * W).toFixed(1);
    const y2 = (rt.y2 * H).toFixed(1);
    const mx = (((rt.x1 + rt.x2) * 0.5) * W).toFixed(1);
    const my = (((rt.y1 + rt.y2) * 0.5) * H - 14).toFixed(1);
    out += '<path d="M ' + x1 + " " + y1 + " Q " + mx + " " + my + " " + x2 + " " + y2 + '" fill="none" stroke="' +
      (rt.cleared ? "rgba(255,216,89,0.78)" : "rgba(130,200,255,0.34)") +
      '" stroke-width="' + (rt.cleared ? "2.2" : "1.6") + '" stroke-dasharray="5 4"/>';
  }

  // Animated Player Flagship marker
  const fx = (chartData.flagship.x * W).toFixed(1);
  const fy = (chartData.flagship.y * H).toFixed(1);
  out += '<g class="chart-flagship" transform="translate(' + fx + "," + fy + ')">';
  out += '<circle r="11" fill="rgba(64,232,255,0.18)" stroke="#68f3ff" stroke-width="1.2"/>';
  out += '<polygon points="-6,3 6,3 4,7 -4,7" fill="#70f5ff"/>';
  out += '<polygon points="0,-7 6,2 0,2" fill="#ffffff"/>';
  out += '<polygon points="-1,-5 -6,2 -1,2" fill="#bceeff"/>';
  out += "</g>";

  // 6 Boss Island Nodes
  for (const nd of chartData.nodes) {
    const nx = (nd.x * W).toFixed(1);
    const ny = (nd.y * H).toFixed(1);
    const isSel = nd.id === selectedNode.id;
    const fillCol = nd.isBoss ? "#3a1630" : "#11334d";
    const ringCol = isSel ? "#ffe066" : nd.cleared ? "#5ef0c2" : nd.isBoss ? "#ff5c7c" : "#62c8ff";
    const r = nd.isBoss ? 17 : 14;
    out += '<g class="chart-node" data-chart-stage="' + nd.id + '" transform="translate(' + nx + "," + ny + ')">';
    if (isSel) {
      out += '<circle r="' + (r + 7) + '" fill="rgba(255,224,102,0.16)" stroke="#ffe066" stroke-width="1.5" stroke-dasharray="3 3"/>';
    }
    // Turquoise reef glow
    out += '<circle r="' + (r + 3) + '" fill="' + (nd.isBoss ? "rgba(255,70,120,0.22)" : "rgba(56,238,218,0.22)") + '"/>';
    out += '<circle class="chart-node-ring" r="' + r + '" fill="' + fillCol + '" stroke="' + ringCol + '" stroke-width="' + (isSel ? "2.6" : "1.8") + '"/>';
    out += '<text x="0" y="4" text-anchor="middle" font-size="' + (nd.isBoss ? "13" : "11.5") + '">' + nd.icon + "</text>";
    // Stage number badge
    out += '<circle cx="' + (r - 2) + '" cy="' + (-r + 2) + '" r="7" fill="#0b1528" stroke="' + ringCol + '" stroke-width="1.1"/>';
    out += '<text x="' + (r - 2) + '" y="' + (-r + 5) + '" text-anchor="middle" fill="#eaf3ff" font-size="8.5" font-weight="800">' + nd.stage + "</text>";
    // Island short name + star badge
    const shortName = nd.name.replace(" Whale Palace", "").replace(" Titan Citadel", "").replace(" Outpost", "").replace(" Fleet", "");
    const pillW = Math.max(48, shortName.length * 5.6 + 10);
    out += '<rect x="' + (-pillW / 2).toFixed(1) + '" y="' + (r + 3) + '" width="' + pillW.toFixed(1) + '" height="12" rx="4" fill="rgba(6,14,30,0.84)" stroke="' + (isSel ? "rgba(255,224,102,0.55)" : "rgba(120,190,255,0.22)") + '" stroke-width="0.7"/>';
    out += '<text x="0" y="' + (r + 11.5) + '" text-anchor="middle" fill="' + (isSel ? "#ffe880" : "#e6f2ff") + '" font-size="8.6" font-weight="800">' + shortName + "</text>";
    out += '<text x="0" y="' + (r + 22) + '" text-anchor="middle" fill="#ffd859" font-size="8.5">' + "★".repeat(nd.stars) + "☆".repeat(3 - nd.stars) + "</text>";
    out += "</g>";
  }

  svg.innerHTML = out;
  svg.querySelectorAll("[data-chart-stage]").forEach((el) => {
    el.addEventListener("click", () => {
      window.__selectedStageId = el.getAttribute("data-chart-stage");
      renderSeaChart(chartData, playerPower, ws);
    });
  });

  // Update selected stage tactical card below the Sea Chart
  const ratio = playerPower / selectedNode.recommendedPower;
  const pwrClass = ratio >= 0.92 ? "ready" : ratio >= 0.65 ? "tough" : "danger";
  const pwrLabel = ratio >= 0.92 ? "READY" : ratio >= 0.65 ? "TOUGH" : "DANGER · " + selectedNode.recommendedPower + " PWR";
  selCard.className = "chart-selected-card" + (selectedNode.isBoss ? " boss" : "");
  selCard.innerHTML =
    '<div class="chart-sel-top">' +
      '<div><strong>' + selectedNode.icon + " Stage " + selectedNode.stage + ": " + selectedNode.name + '</strong>' +
      '<div class="chart-sel-region">' + selectedNode.region + " · " + selectedNode.subtitle + "</div></div>" +
      '<span class="stage-stars">' + "★".repeat(selectedNode.stars) + "☆".repeat(3 - selectedNode.stars) + "</span>" +
    "</div>" +
    '<div class="stage-meta">' +
      '<span class="diff-tag' + (selectedNode.isBoss ? " boss" : "") + '">' + selectedNode.difficulty + "</span>" +
      '<span class="pwr-tag ' + pwrClass + '">' + pwrLabel + "</span>" +
      "<span>HP " + selectedNode.bossProfile.hp + "</span>" +
    "</div>" +
    '<p class="chart-sel-advice">' + selectedNode.advice + "</p>" +
    '<div class="chart-sel-foot">' +
      '<span class="stage-reward">Loot: ' + selectedNode.rewardGold + "g · " + selectedNode.rewardXp + " XP</span>" +
      '<button class="btn small ' + (selectedNode.isBoss ? "danger" : "primary") + '" id="chart-launch-btn">Launch Raid</button>' +
    "</div>";

  selCard.querySelector("#chart-launch-btn")?.addEventListener("click", () => startCampaignStage(selectedNode));
}

function renderExploreAndLeaderboard() {
  if (!showcase || !Array.isArray(showcase.cities)) return;
  const exList = $("explore-list");
  exList.innerHTML = "";
  const lbRows = [];

  for (const c of showcase.cities) {
    const m = computeMetrics(c);
    const diff = raidDifficultyFor(m);
    const st = combatStats(m, null, { scaleAsRaidBoss: true });
    lbRows.push({ label: c.label, sol: m.sol, power: st.power, diff: diff.label });

    const row = document.createElement("div");
    row.className = "city-row";
    row.innerHTML =
      '<div class="city-row-info">' +
        '<strong>' + c.label + '</strong>' +
        '<small>' + m.sol.toFixed(m.sol >= 10 ? 1 : 2) + ' SOL · ' + diff.label + ' (' + st.power + ' PWR)</small>' +
      '</div>' +
      '<div class="city-row-btns">' +
        '<button class="btn small">Visit</button>' +
        '<button class="btn small ' + (diff.color === "boss" ? "danger" : "primary") + '">Raid</button>' +
      '</div>';
    const [visitBtn, raidBtn] = row.querySelectorAll("button");
    visitBtn.addEventListener("click", () => {
      setMode("island");
      openCity(c.address);
    });
    raidBtn.addEventListener("click", () => startCustomRaid(c.address));
    exList.appendChild(row);
  }

  lbRows.sort((a, b) => b.power - a.power);
  $("leaderboard").innerHTML = lbRows
    .map(
      (r, i) =>
        '<div class="lb-row"><span><strong>#' + (i + 1) + '</strong> ' + r.label + '</span><span class="muted">' + r.diff + ' · ⚔ ' + r.power + '</span></div>'
    )
    .join("");
}

// ---------- Live 3D Tactical Naval Battle Arena ----------
function stopBattleLoop() {
  if (battleTimer) {
    clearInterval(battleTimer);
    battleTimer = null;
  }
}

function scrollStageIntoView() {
  if (typeof window === "undefined") return;
  try {
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (window.innerWidth <= 1080) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  } catch {
    window.scrollTo(0, 0);
  }
}

async function startCampaignStage(stage) {
  scrollStageIntoView();
  if (!currentCity) return;
  $("loading").hidden = false;
  $("loading-text").textContent = "Scouting " + stage.name + "…";
  try {
    const enemyCity = await getOrLoadCity(stage.address);
    launchBattle(currentCity, enemyCity, { campaignStage: stage, bossProfile: stage.bossProfile });
  } catch (e) {
    toast("Could not load stage target: " + (e?.message || "RPC error"));
  } finally {
    $("loading").hidden = true;
  }
}

async function startEndlessWave(wave = 1) {
  const stage = createEndlessWaveStage(wave);
  await startCampaignStage(stage);
}

async function startCustomRaid(targetAddress) {
  scrollStageIntoView();
  if (!currentCity) return;
  if (!isValidAddress(targetAddress)) {
    toast("Paste a valid Base58 Solana public address to raid.");
    return;
  }
  $("loading").hidden = false;
  $("loading-text").textContent = "Scouting target Solana island…";
  try {
    const enemyCity = await getOrLoadCity(targetAddress.trim());
    launchBattle(currentCity, enemyCity, { scaleAsRaidBoss: true });
  } catch (e) {
    toast("Could not scout that wallet: " + (e?.message || "RPC busy"));
  } finally {
    $("loading").hidden = true;
  }
}

function launchBattle(cityA, cityB, options = {}) {
  stopBattleLoop();
  const ws = currentWalletState();
  const playerIsland = generateIsland(cityA.address, cityA.metrics, ws.buildings);
  battleCityA = { ...cityA, island: playerIsland };
  battleCityB = cityB;

  battleState = createBattleState(battleCityA, battleCityB, {
    buildingsA: ws.buildings,
    fleetA: ws.fleet,
    skillsA: ws.skills,
    xpA: ws.xp,
    campaignStage: options.campaignStage || null,
    bossProfile: options.bossProfile || null,
    scaleAsRaidBoss: !!options.scaleAsRaidBoss,
  });

  currentMode = "battle";
  setMode("battle");
  scrollStageIntoView();

  $("stage-title").hidden = true;
  $("collect-gold-btn").hidden = true;
  $("raider-alert").hidden = true;
  $("island-controls").hidden = true;
  $("battle-controls").hidden = false;
  $("battle-hud").hidden = false;
  $("battle-log-card").hidden = false;
  $("victory").hidden = true;
  $("phase2-banner").hidden = true;
  $("battle-log").innerHTML = "";

  renderer.setBattle(battleCityA, battleCityB, battleState);
  updateBattleHUD();

  battleTimer = setInterval(() => {
    if (!battleState || battleState.done) {
      stopBattleLoop();
      return;
    }
    if (autoBattle) runAutoAbility();
    const events = tickBattleExchange(battleState);
    for (const ev of events) {
      renderer.addBattleFx(ev);
      appendBattleLog(ev);
      if (ev.kind === "phase2") {
        sound.phase2();
        $("phase2-text").textContent = "⚡ PHASE 2: " + (ev.phaseName || "BOSS OVERDRIVE!");
        $("phase2-banner").hidden = false;
        setTimeout(() => { $("phase2-banner").hidden = true; }, 3200);
      } else if (ev.kind === "perfect_block") sound.perfectBlock();
      else if (ev.kind === "fleet_volley") sound.fleetShot();
      else if (ev.kind === "storm") sound.storm();
      else if (ev.kind === "salvo" || ev.kind === "volley") sound.cannon();
      else if (ev.kind === "aegis") sound.shield();
    }
    updateBattleHUD();
    if (battleState.done) finishBattle();
  }, 1450);
}

function runAutoAbility() {
  if (!battleState || battleState.done) return;
  const a = battleState.a;
  if (a.stats.canOrbital && a.ult >= 100) {
    triggerPlayerAbility("orbital");
  } else if (battleState.enemyTelegraph && a.energy >= ABILITY_DEFS.aegis.cost) {
    triggerPlayerAbility("aegis");
  } else if (a.energy >= ABILITY_DEFS.storm.cost) {
    triggerPlayerAbility("storm");
  } else if (a.energy >= ABILITY_DEFS.salvo.cost) {
    triggerPlayerAbility("salvo");
  }
}

function triggerPlayerAbility(abilityId) {
  if (!battleState || battleState.done || currentMode !== "battle") return;
  const ev = useBattleAbility(battleState, "A", abilityId);
  if (!ev) return;

  if (!progress.abilitiesUsed.includes(abilityId)) progress.abilitiesUsed.push(abilityId);
  renderer.addBattleFx(ev);
  appendBattleLog(ev);

  if (abilityId === "aegis") sound.shield();
  else if (abilityId === "storm") sound.storm();
  else if (abilityId === "orbital") sound.orbital();
  else sound.cannon();

  updateBattleHUD();
  if (battleState.done) finishBattle();
}

function appendBattleLog(ev) {
  const log = $("battle-log");
  const p = document.createElement("div");
  p.className = "log-line" + (ev.kind === "telegraph" || ev.kind === "phase2" ? " warn" : ev.kind === "perfect_block" || ev.kind === "orbital" ? " gold" : "");
  p.textContent = "R" + ev.round + " · " + ev.text;
  log.prepend(p);
  while (log.children.length > 24) log.lastChild.remove();
}

function updateBattleHUD() {
  if (!battleState) return;
  const a = battleState.a;
  const b = battleState.b;

  $("bh-name-a").textContent = a.name;
  $("bh-name-b").textContent = b.name;
  $("bh-hp-a").style.width = Math.max(0, Math.round((a.hp / a.maxHp) * 100)) + "%";
  $("bh-hp-b").style.width = Math.max(0, Math.round((b.hp / b.maxHp) * 100)) + "%";
  $("bh-hptext-a").textContent = a.hp + " / " + a.maxHp + " HP";
  $("bh-hptext-b").textContent = b.hp + " / " + b.maxHp + " HP";
  $("bh-en-a").textContent = "⚡ " + a.energy;
  $("bh-en-b").textContent = "⚡ " + b.energy;
  $("bh-ult-a").style.width = Math.min(100, a.ult) + "%";
  $("bh-ult-lbl").textContent = a.stats.canOrbital ? "ULT " + a.ult + "%" : "ULT (Lv3)";
  $("bh-boss-tag").hidden = !battleState.isBoss;
  $("bh-phase").hidden = battleState.bossPhase < 2;
  $("battle-round-lbl").textContent = "Round " + battleState.round;

  // Telegraph warning banner & pulsing Aegis button!
  const tb = $("telegraph-banner");
  const aegisBtn = $("ab-aegis");
  if (battleState.enemyTelegraph && !battleState.done) {
    $("telegraph-text").textContent = "⚠ INCOMING " + battleState.telegraphName + " — PRESS AEGIS SHIELD [2] NOW!";
    tb.hidden = false;
    aegisBtn.classList.add("telegraph-pulse");
  } else {
    tb.hidden = true;
    aegisBtn.classList.remove("telegraph-pulse");
  }

  $("ab-salvo").disabled = battleState.done || a.energy < ABILITY_DEFS.salvo.cost;
  aegisBtn.disabled = battleState.done || a.energy < ABILITY_DEFS.aegis.cost;
  $("ab-storm").disabled = battleState.done || a.energy < ABILITY_DEFS.storm.cost;

  const orbBtn = $("ab-orbital");
  const orbReady = !battleState.done && a.stats.canOrbital && a.ult >= 100;
  orbBtn.disabled = !orbReady;
  orbBtn.classList.toggle("ult-ready", orbReady);
  $("ab-orbital-cost").textContent = !a.stats.canOrbital ? "Cmd Lv 3" : a.ult >= 100 ? "READY!" : a.ult + "%";
}

function finishBattle() {
  stopBattleLoop();
  $("telegraph-banner").hidden = true;
  $("ab-aegis").classList.remove("telegraph-pulse");

  const ws = currentWalletState();
  const won = battleState.winner === "A";
  const stars = battleStarsFor(battleState);
  const st = battleState.campaignStage;

  if (battleState.perfectBlocks > 0) {
    ws.perfectBlocks = (ws.perfectBlocks || 0) + battleState.perfectBlocks;
    progress.perfectBlocks = (progress.perfectBlocks || 0) + battleState.perfectBlocks;
  }

  let lootText = "";
  let adviceText = "";

  if (won) {
    sound.win();
    renderer.triggerVictoryFireworks("A");
    progress.wins = (progress.wins || 0) + 1;

    let baseGold = 95;
    let baseXp = 55;
    if (st) {
      const prevStars = ws.campaignStars[st.id] || 0;
      const firstClear = prevStars === 0 ? st.firstClearBonus : 0;
      ws.campaignStars[st.id] = Math.max(prevStars, stars);
      baseGold = st.rewardGold + firstClear;
      baseXp = st.rewardXp;
    } else {
      const diff = raidDifficultyFor(battleCityB.metrics);
      baseGold = diff.color === "boss" ? 380 : diff.color === "hard" ? 210 : diff.color === "med" ? 130 : 85;
      baseXp = diff.color === "boss" ? 180 : diff.color === "hard" ? 105 : 65;
    }

    const r = grantRewards(baseGold, baseXp, "victory");
    lootText = "Loot Earned: +" + r.gold + "g Gold · +" + r.xp + " XP" + (battleState.perfectBlocks ? " · " + battleState.perfectBlocks + " Perfect Block!" : "");

    $("victory-kicker").textContent = st ? "Stage " + st.stage + " Conquered!" : "Naval Victory!";
    $("victory-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    $("victory-title").textContent = battleState.a.name + " Wins!";
    $("victory-sub").textContent = "Defeated " + battleState.b.name + " in " + battleState.round + " rounds with " + battleState.a.hp + " HP left.";
    $("victory-advice").hidden = true;

    pushMission("raid_win", 1);
    const nextBtn = $("victory-next-btn");
    if (st && st.isEndless) {
      ws.bestEndlessWave = Math.max(ws.bestEndlessWave || 0, st.wave);
      nextBtn.hidden = false;
      nextBtn.textContent = "Next Wave (Wave " + (st.wave + 1) + ")";
      nextBtn.onclick = () => startEndlessWave(st.wave + 1);
    } else {
      const nextStage = st ? CAMPAIGN_STAGES.find((x) => x.stage === st.stage + 1) : null;
      nextBtn.hidden = !nextStage;
      nextBtn.textContent = "Next Stage";
      nextBtn.onclick = nextStage ? () => {
        if (nextStage.sector && nextStage.sector !== activeSector) activeSector = nextStage.sector;
        startCampaignStage(nextStage);
      } : null;
    }
    $("victory-build-btn").hidden = false;
  } else {
    sound.lose();
    // Small consolation XP for trying
    const r = grantRewards(18, 15, "skirmish");
    lootText = "Salvage: +" + r.gold + "g · +" + r.xp + " XP";
    adviceText = st
      ? battleState.b.name + " overwhelmed your fleet! " + st.advice
      : battleState.b.name + " is a high-power Solana island (" + battleState.b.stats.power + " PWR vs your " + battleState.a.stats.power + " PWR). Upgrade Cannon Battery & Aegis Bastion in Build and time Aegis Shield [2]!";

    $("victory-kicker").textContent = "Fleet Overwhelmed";
    $("victory-stars").textContent = "☆☆☆";
    $("victory-title").textContent = battleState.b.name + " Held the Sea";
    $("victory-sub").textContent = "Your fleet fell in round " + battleState.round + " (Enemy had " + battleState.b.hp + " HP left).";
    $("victory-advice").textContent = adviceText;
    $("victory-advice").hidden = false;
    $("victory-next-btn").hidden = true;
    $("victory-build-btn").hidden = false;
  }

  $("victory-loot").textContent = lootText;
  $("victory").hidden = false;
  saveProgress();
  updateAllUI();
}

// ---------- Canvas Interactions (Ships, Raiders, Buildings, Pan & Zoom) ----------
let dragging = false;
let dragMoved = false;
let lastPtr = { x: 0, y: 0 };

const canvas = $("world");
canvas.addEventListener("pointerdown", (e) => {
  dragging = true;
  dragMoved = false;
  lastPtr = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", (e) => {
  if (dragging && currentMode !== "battle") {
    const dx = e.clientX - lastPtr.x;
    const dy = e.clientY - lastPtr.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    lastPtr = { x: e.clientX, y: e.clientY };
    renderer.panBy(dx, dy);
  } else if (currentMode === "battle") {
    const hit = renderer.hitTest(e.clientX, e.clientY);
    canvas.style.cursor = hit ? "crosshair" : "default";
  } else {
    const hit = renderer.hitTest(e.clientX, e.clientY);
    renderer.hoverId = hit && hit.kind === "building" ? hit.building.id : null;
    canvas.style.cursor = hit ? "pointer" : "grab";
  }
});

canvas.addEventListener("pointerup", (e) => {
  const wasDrag = dragMoved;
  dragging = false;
  if (currentMode === "battle") {
    if (!battleState || battleState.done) return;
    const hit = renderer.hitTest(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === "weak_point") {
      const cInfo = bumpCombo(1);
      const ev = triggerPrecisionStrike(battleState, "A", hit.target.label, cInfo.critMult);
      if (ev) {
        sound.precisionCrit();
        renderer.triggerPrecisionFx(hit.target, ev);
        appendBattleLog(ev);
        updateBattleHUD();
        pushMission("precision_crit", 1);
        if (battleState.done) finishBattle();
      }
      return;
    }
    if (hit.kind === "battle_drone") {
      bumpCombo(1);
      const ev = interceptBattleDrone(battleState, "A");
      if (ev) {
        sound.droneIntercept();
        renderer.triggerDroneInterceptFx(hit.drone, ev);
        appendBattleLog(ev);
        updateBattleHUD();
      }
      return;
    }
    return;
  }
  if (wasDrag) return;

  const hit = renderer.hitTest(e.clientX, e.clientY);
  if (!hit) {
    renderer.selectedId = null;
    $("inspector").hidden = true;
    return;
  }
  if (hit.kind === "leviathan") {
    const ws = currentWalletState();
    const cInfo = bumpCombo(1);
    const dmg = Math.round((28 + (ws.buildings.cannon || 0) * 14 + totalFleetLevels(ws.fleet) * 4) * cInfo.critMult);
    sound.cannon();
    renderer.clickLeviathan(dmg);
    pushMission("leviathan_hit", 1);
    return;
  }
  if (hit.kind === "chest") {
    const ws = currentWalletState();
    const rank = commanderRankFor(ws.xp);
    const cInfo = bumpCombo(1);
    const isJackpot = !!hit.chest.jackpot;
    const baseGold = (isJackpot ? 190 : 85) + rank.level * (isJackpot ? 35 : 15);
    const baseXp = (isJackpot ? 75 : 32) + rank.level * (isJackpot ? 14 : 6);
    ws.chestsCollected = (ws.chestsCollected || 0) + 1;
    sound.chest(isJackpot);
    const r = grantRewards(baseGold, baseXp, "chest");
    renderer.collectChest(hit.chest, (isJackpot ? "★ JACKPOT +" : "+") + r.gold + "g +" + r.xp + " XP");
    pushMission("chest_collected", 1);
    toast((isJackpot ? "💎 JACKPOT CHEST! +" : "🪙 Treasure Chest opened: +") + r.gold + "g +" + r.xp + " XP" + (cInfo.mult > 1 ? " (" + cInfo.label + ")" : ""));
    return;
  }
  if (hit.kind === "raider") {
    bumpCombo(1);
    sound.cannon();
    renderer.clickRaider(hit.raider);
    return;
  }
  if (hit.kind === "boat") {
    const tier = hit.boat.tier || "bronze";
    const gold = tier === "legendary" ? 160 : tier === "gold" ? 65 : 25;
    const xp = tier === "legendary" ? 40 : tier === "gold" ? 20 : 10;
    const name = tier === "legendary" ? "Legendary Galleon" : tier === "gold" ? "Golden Merchant" : "Bronze Supply Ship";
    progress.harvested = (progress.harvested || 0) + 1;
    sound.coin();
    const r = grantRewards(gold, xp, "ship");
    renderer.harvestBoat(hit.boat, "+" + r.gold + "g +" + r.xp + " XP");
    pushMission("ship_harvest", 1);
    if (tier === "legendary") toast("👑 Legendary Treasure Galleon! +" + r.gold + "g +" + r.xp + " XP!");
    else toast("⛵ " + name + " harvested: +" + r.gold + "g +" + r.xp + " XP");
    return;
  }
  if (hit.kind === "building") {
    renderer.selectedId = hit.building.id;
    $("inspector-stat").textContent = hit.building.stat || "";
    $("inspector-name").textContent = hit.building.name || "";
    $("inspector-text").textContent = hit.building.desc || "";
    $("inspector").hidden = false;
  }
});

canvas.addEventListener("wheel", (e) => {
  if (currentMode === "battle") return;
  e.preventDefault();
  renderer.setZoom(renderer.targetZoom + (e.deltaY < 0 ? 0.12 : -0.12));
}, { passive: false });

// ---------- Wire Controls & Events ----------
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

$("sound-btn").addEventListener("click", () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  progress.sound = next;
  saveProgress();
  $("sound-btn").textContent = next ? "Sound: On" : "Sound: Off";
  $("sound-btn").setAttribute("aria-pressed", String(next));
});

$("collect-gold-btn").addEventListener("click", () => {
  if (!currentCity) return;
  const ws = currentWalletState();
  const amt = Math.floor(ws.harborBank || 0);
  if (amt < 1) return;
  ws.harborBank -= amt;
  ws.gold += amt;
  sound.coin();
  saveProgress();
  toast("🪙 Collected +" + amt + "g from Trade Harbor!");
  updateAllUI();
});

$("lookup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const addr = $("addr-input").value.trim();
  if (!isValidAddress(addr)) {
    toast("Please paste a valid Base58 Solana public address.");
    return;
  }
  openCity(addr, $("rpc-input").value.trim());
});

$("rpc-toggle").addEventListener("click", () => {
  $("rpc-box").hidden = !$("rpc-box").hidden;
});

$("banner-recover").addEventListener("click", () => openCity(HELIN_ADDRESS));
$("inspector-close").addEventListener("click", () => {
  $("inspector").hidden = true;
  renderer.selectedId = null;
});

$("rot-l").addEventListener("click", () => renderer.rotate(-1));
$("rot-r").addEventListener("click", () => renderer.rotate(1));
$("zoom-out").addEventListener("click", () => renderer.setZoom(renderer.targetZoom - 0.16));
$("zoom-in").addEventListener("click", () => renderer.setZoom(renderer.targetZoom + 0.16));
$("reset-view").addEventListener("click", () => renderer.resetCamera(false));

$("postcard-btn").addEventListener("click", () => {
  if (!currentCity) return;
  const c = renderPostcardCanvas(currentCity, progress.theme, currentWalletState());
  downloadCanvasPng(c, "wallet-world-" + shortAddress(currentCity.address).replace("…", "-") + ".png");
  toast("📸 Postcard downloaded!");
});

$("share-btn").addEventListener("click", () => {
  if (!currentCity) return;
  const url = new URL(window.location.href);
  url.searchParams.set("address", currentCity.address);
  navigator.clipboard?.writeText(url.toString()).then(() => toast("🔗 Share link copied!")).catch(() => toast(url.toString()));
});

$("custom-raid-form").addEventListener("submit", (e) => {
  e.preventDefault();
  startCustomRaid($("raid-addr-input").value.trim());
});

$("ab-salvo").addEventListener("click", () => triggerPlayerAbility("salvo"));
$("ab-aegis").addEventListener("click", () => triggerPlayerAbility("aegis"));
$("ab-storm").addEventListener("click", () => triggerPlayerAbility("storm"));
$("ab-orbital").addEventListener("click", () => triggerPlayerAbility("orbital"));

$("auto-battle-btn").addEventListener("click", () => {
  autoBattle = !autoBattle;
  $("auto-battle-btn").textContent = autoBattle ? "Auto: On" : "Auto: Off";
  $("auto-battle-btn").setAttribute("aria-pressed", String(autoBattle));
});

$("retreat-btn").addEventListener("click", () => setMode("campaign"));
$("victory-close").addEventListener("click", () => setMode("campaign"));
$("victory-build-btn").addEventListener("click", () => setMode("build"));
$("victory-rematch").addEventListener("click", () => {
  if (battleCityA && battleCityB) {
    launchBattle(battleCityA, battleCityB, {
      campaignStage: battleState?.campaignStage || null,
      bossProfile: battleState?.campaignStage?.bossProfile || null,
      scaleAsRaidBoss: !battleState?.campaignStage,
    });
  }
});
$("victory-card-btn").addEventListener("click", () => {
  if (!battleState || !battleCityA || !battleCityB) return;
  const c = renderBattleCardCanvas(battleCityA, battleCityB, battleState, progress.theme, battleStarsFor(battleState));
  downloadCanvasPng(c, "wallet-world-battle.png");
  toast("⚔ Battle Card downloaded!");
});

$("reset-progress-btn").addEventListener("click", () => {
  if (!currentCity) return;
  if (!window.confirm("Reset Gold, XP, Buildings and Campaign Stars for this wallet?")) return;
  delete progress.wallets[currentCity.address];
  saveProgress();
  rebuildCurrentIslandVisuals(false);
  updateAllUI();
  toast("Wallet progress reset.");
});

window.addEventListener("keydown", (e) => {
  if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
  if (currentMode === "battle") {
    if (e.key === "1") triggerPlayerAbility("salvo");
    else if (e.key === "2") triggerPlayerAbility("aegis");
    else if (e.key === "3") triggerPlayerAbility("storm");
    else if (e.key === "4") triggerPlayerAbility("orbital");
  } else if (e.key === "r" || e.key === "R") {
    renderer.resetCamera(false);
  }
});

// Passive Harbor Income ticker (1s)
setInterval(() => {
  if (!currentCity) return;
  const ws = currentWalletState();
    const rate = passiveGoldPerSec(ws.buildings, ws.xp, ws.skills) * (livingSky ? skyEffectsNow.harbor : 1);
  if (rate > 0) {
    const cap = harborCapacity(ws.buildings);
    ws.harborBank = Math.min(cap, (ws.harborBank || 0) + rate);
    updateHarborCollectBtn();
  }
}, 1000);


// ---------- Living Skies UI & simulation ----------
const SKY_JOURNAL = [
  { id: "sunset", icon: "🌆", name: "Sunset Watcher" },
  { id: "night", icon: "🌙", name: "Night Owl" },
  { id: "rain", icon: "🌧️", name: "Rain Dancer" },
  { id: "storm", icon: "⛈️", name: "Storm Chaser" },
  { id: "fog", icon: "🌫️", name: "Fog Walker" },
];
const SKY_JOURNAL_GOLD = 30;
let skyUiTimer = 0;
let lastLightningToast = -99;

function skyJournalReward(id) {
  if (skyJournal.has(id)) return;
  const entry = SKY_JOURNAL.find((e) => e.id === id);
  if (!entry) return;
  skyJournal.add(id);
  const ws = currentWalletState();
  ws.gold += SKY_JOURNAL_GOLD;
  saveProgress();
  toast(entry.icon + " Sky Journal: " + entry.name + "! +" + SKY_JOURNAL_GOLD + "g", 3600);
  updateAllUI();
}

function stepLivingSky(dt) {
  if (!livingSky) return;
  const events = stepSky(sky, dt);
  skyEffectsNow = skyEffects(sky);
  renderer.raiderPace = skyEffectsNow.raiderPace;
  for (const ev of events) {
    if (ev === "weather:storm") toast("⛈️ Thunderstorm rolling in! Raiders attack faster — sink them for bonus bounty.", 4200);
    else if (ev === "weather:rain") toast("🌧️ Rain over the island — Trade Harbor income boosted.", 3600);
    else if (ev === "weather:fog") toast("🌫️ Sea fog creeping in — raiders sneak closer for extra bounty.", 3600);
    else if (ev === "weather:clear") toast("☀️ The skies are clearing.", 2600);
    else if (ev === "phase:sunset") { toast("🌆 Golden sunset over your island.", 2800); skyJournalReward("sunset"); }
    else if (ev === "phase:night") { toast("🌙 Night falls — lanterns lit, harbor works the night shift (+gold).", 3400); skyJournalReward("night"); }
    else if (ev === "seen:rain") skyJournalReward("rain");
    else if (ev === "seen:storm") skyJournalReward("storm");
    else if (ev === "seen:fog") skyJournalReward("fog");
    else if (ev === "lightning" && currentMode !== "battle" && sky.elapsed - lastLightningToast > 20) {
      lastLightningToast = sky.elapsed;
    }
  }
  skyUiTimer -= dt;
  if (skyUiTimer <= 0) {
    skyUiTimer = 0.5;
    updateSkyUI();
    if (Math.floor(sky.elapsed) % 10 === 0) saveProgress();
  }
}

function updateSkyUI() {
  const chip = $("sky-chip");
  if (!chip) return;
  const widget = $("sky-widget");
  widget.hidden = currentMode === "battle";
  const look = skyLook(sky);
  if (!livingSky) {
    $("sky-chip-icon").textContent = "🎨";
    $("sky-chip-clock").textContent = "Theme";
    $("sky-chip-weather").textContent = "sky locked";
  } else {
    const bad = look.storm > 0.4 || look.rain > 0.4 || look.fog > 0.4;
    $("sky-chip-icon").textContent = bad ? look.weatherIcon : look.phaseIcon;
    $("sky-chip-clock").textContent = look.clock;
    $("sky-chip-weather").textContent = look.weatherName;
  }
  const panel = $("sky-panel");
  if (panel.hidden) return;
  $("sky-now").textContent = livingSky
    ? look.phaseIcon + " " + look.phaseName + " · " + look.clock + "  |  " + look.weatherIcon + " " + look.weatherName
    : "Living Sky is off — the island uses your chosen theme's fixed sky.";
  const fx = skyEffectsNow;
  $("sky-effects").innerHTML = !livingSky
    ? ""
    : fx.notes.length
      ? fx.notes.map((n) => '<span class="sky-note">' + n + "</span>").join("")
      : '<span class="sky-note calm">Calm weather · normal income</span>';
  $("sky-pause").textContent = sky.cyclePaused ? "▶ Resume cycle" : "⏸ Pause cycle";
  $("sky-pause").setAttribute("aria-pressed", String(sky.cyclePaused));
  $("sky-live").textContent = livingSky ? "Living Sky: On" : "Living Sky: Off";
  $("sky-live").setAttribute("aria-pressed", String(livingSky));
  document.querySelectorAll("[data-sky-weather]").forEach((b) => {
    const id = b.dataset.skyWeather;
    const active = id === "auto" ? !sky.locked : sky.locked === id;
    b.classList.toggle("active", active);
  });
  $("sky-forecast").textContent = sky.locked
    ? "Weather held on " + WEATHER[sky.locked].name + ". Switch to Auto for changing fronts."
    : forecastLabel(sky) + " · Day " + (sky.daysPassed + 1);
  $("sky-journal").innerHTML =
    '<span class="sky-label">Sky Journal ' + skyJournal.size + "/" + SKY_JOURNAL.length + "</span>" +
    '<div class="sky-journal-grid">' +
    SKY_JOURNAL.map((e) => '<span class="sky-journal-item' + (skyJournal.has(e.id) ? " got" : "") + '" title="' + e.name + '">' + (skyJournal.has(e.id) ? e.icon : "❔") + "</span>").join("") +
    "</div>";
}

function setSkyPanel(open) {
  $("sky-panel").hidden = !open;
  $("sky-chip").setAttribute("aria-expanded", String(open));
  updateSkyUI();
}

function wireSkyControls() {
  $("sky-chip").addEventListener("click", () => setSkyPanel($("sky-panel").hidden));
  $("sky-close").addEventListener("click", () => setSkyPanel(false));
  document.querySelectorAll("[data-sky-time]").forEach((b) => {
    b.addEventListener("click", () => {
      if (!livingSky) setLivingSky(true);
      sky.time = Number(b.dataset.skyTime);
      skyEffectsNow = skyEffects(sky);
      saveProgress();
      updateSkyUI();
    });
  });
  document.querySelectorAll("[data-sky-weather]").forEach((b) => {
    b.addEventListener("click", () => {
      if (!livingSky) setLivingSky(true);
      lockWeather(sky, b.dataset.skyWeather);
      skyEffectsNow = skyEffects(sky);
      saveProgress();
      updateSkyUI();
    });
  });
  $("sky-pause").addEventListener("click", () => {
    sky.cyclePaused = !sky.cyclePaused;
    saveProgress();
    updateSkyUI();
  });
  $("sky-live").addEventListener("click", () => {
    setLivingSky(!livingSky);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("sky-panel").hidden) setSkyPanel(false);
  });
  updateSkyUI();
}

function setLivingSky(on) {
  livingSky = !!on;
  renderer.setSky(livingSky ? sky : null);
  if (!livingSky) renderer.raiderPace = 1;
  skyEffectsNow = livingSky ? skyEffects(sky) : { harbor: 1, bounty: 1, raiderPace: 1, notes: [] };
  saveProgress();
  updateSkyUI();
}

// Main animation loop
let lastFrame = performance.now();
function loop(now) {
  const dt = (now - lastFrame) / 1000;
  lastFrame = now;
  stepLivingSky(dt);
  stepComboAndEvents(dt);
  renderer.step(dt);
  renderer.render();
  requestAnimationFrame(loop);
}

// ---------- Boot ----------
async function boot() {
  renderer.setTheme(progress.theme || "day");
  renderer.setSky(livingSky ? sky : null);
  wireSkyControls();
  document.querySelectorAll(".sector-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSector = Number(btn.dataset.sector) === 2 ? 2 : 1;
      window.__selectedStageId = null;
      updateAllUI();
    });
  });
  $("endless-start-btn")?.addEventListener("click", () => startEndlessWave(1));
  $("summon-leviathan-btn")?.addEventListener("click", () => {
    if (renderer.leviathan || leviathanSummonCd > 0) return;
    const ws = currentWalletState();
    const rank = commanderRankFor(ws.xp);
    renderer.spawnLeviathan(rank.level);
    updateLeviathanBarUI();
  });
  try {
    const res = await fetch("./data/showcase.json");
    if (res.ok) showcase = await res.json();
  } catch {}

  const params = new URLSearchParams(window.location.search);
  const startAddr = params.get("address") && isValidAddress(params.get("address")) ? params.get("address") : HELIN_ADDRESS;
  await openCity(startAddr);
  requestAnimationFrame(loop);
}

// Expose test hook for automated verification without polluting gameplay
window.__walletWorld = {
  getState: () => ({
    mode: currentMode,
    wallet: currentWalletState(),
    raiders: renderer.raiders.length,
    battle: battleState ? { round: battleState.round, done: battleState.done, winner: battleState.winner, telegraph: battleState.enemyTelegraph } : null,
  }),
  spawnRaider: () => renderer.spawnRaider(),
  spawnChest: (jackpot = false) => { const c = renderer.spawnTreasureChest(jackpot); renderer.render(); return c; },
  spawnLeviathan: () => { const ws = currentWalletState(); const l = renderer.spawnLeviathan(commanderRankFor(ws.xp).level); renderer.render(); return l; },
  triggerLevelUpDemo: () => { grantRewards(50, 120, "mission"); renderer.render(); },
  bumpComboDemo: (n = 5) => bumpCombo(n),
  getWaterMetrics: () => ({
    horizonY: renderer._horizonY,
    originY: renderer._lastOrigin?.y,
    islandBackY: renderer._lastIslandBackY,
    boats: renderer.boats.map((b) => ({ id: b.id, angle: b.angle, screenX: b.screenX, screenY: b.screenY })),
    fleetShips: renderer.fleetShips.map((s) => ({ type: s.type, angle: s.angle, screenX: s.screenX, screenY: s.screenY })),
    raiders: renderer.raiders.map((r) => ({ id: r.id, angle: r.angle, screenX: r.screenX, screenY: r.screenY })),
    chests: renderer.chests.map((c) => ({ id: c.id, angle: c.angle, screenX: c.screenX, screenY: c.screenY })),
    leviathan: renderer.leviathan ? { angle: renderer.leviathan.angle, screenX: renderer.leviathan.screenX, screenY: renderer.leviathan.screenY, hp: renderer.leviathan.hp } : null,
  }),
  setOrbitAngle: (angle, spread = 0) => {
    renderer.boats.forEach((b, i) => { b.angle = angle + i * spread; });
    renderer.fleetShips.forEach((s, i) => { s.angle = angle + (i + 0.5) * spread; });
    renderer.raiders.forEach((r, i) => { r.angle = angle + i * spread; });
    renderer.chests.forEach((c, i) => { c.angle = angle + i * spread; });
    if (renderer.leviathan) renderer.leviathan.angle = angle;
    renderer.render();
  },
  setFleetDemo: (fleet) => {
    renderer.setFleetLevels(fleet);
    renderer.render();
  },
  setTheme: (theme) => {
    renderer.setTheme(theme);
    renderer.setSky(null);
    renderer.render();
  },
};

boot();
