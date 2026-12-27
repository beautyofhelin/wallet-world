// Wallet World v2 — Application Controller, Soundscape, Progression & Active Battle Arena
import {
  isValidAddress, shortAddress, computeMetrics, generateIsland, combatStats,
  THEMES, themeUnlocked, BADGES, freshProgress, evaluateBadges, matchupKey,
  ABILITY_DEFS, createBattleState, tickBattleExchange, useBattleAbility,
} from "./core.js";
import { loadCity } from "./chain.js";
import { WorldRenderer } from "./render.js";
import { renderPostcardCanvas, renderBattleCardCanvas, downloadCanvasPng } from "./cards.js";

const STORAGE_KEY = "wallet-world-progress-v2";
const HELIN_ADDRESS = "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9";

// ---------- Synthesized WebAudio Soundscape (Off by default, zero external files) ----------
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
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.enabled) {
      this._startOcean();
    } else {
      this._stopOcean();
    }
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
      data[i] = last * 2.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;
    const gain = ctx.createGain();
    gain.gain.value = 0.032;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.oceanSource = src;
    this.oceanGain = gain;
  }

  _stopOcean() {
    if (this.oceanSource) {
      try { this.oceanSource.stop(); } catch {}
      this.oceanSource = null;
    }
  }

  _tone(freq, dur, type = "sine", vol = 0.08, endFreq = null) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playInspect() { this._tone(587.3, 0.14, "triangle", 0.06, 783.9); }
  playHarvest() {
    this._tone(523.25, 0.12, "sine", 0.08);
    setTimeout(() => this._tone(659.25, 0.14, "sine", 0.08), 65);
    setTimeout(() => this._tone(1046.5, 0.22, "triangle", 0.07), 130);
  }
  playSalvo() { this._tone(150, 0.34, "sawtooth", 0.11, 42); }
  playAegis() {
    this._tone(330, 0.3, "sine", 0.08, 495);
    setTimeout(() => this._tone(660, 0.25, "triangle", 0.06), 70);
  }
  playStorm() {
    this._tone(920, 0.14, "sawtooth", 0.07, 190);
    setTimeout(() => this._tone(680, 0.22, "square", 0.06, 110), 80);
  }
  playVolley() { this._tone(210, 0.16, "triangle", 0.05, 85); }
  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => setTimeout(() => this._tone(n, 0.24, "triangle", 0.08), i * 110));
  }
}

// ---------- State ----------
const sound = new Soundscape();
let showcase = { cities: [] };
let progress = loadProgress();
let currentCity = null;
let mode = "island";
let themePreviewTimer = null;

// Battle Arena State
const cityCache = new Map();
let battleCityA = null;
let battleCityB = null;
let battlePlayerSide = "A";
let battleAuto = false;
let battleState = null;
let battleTimer = null;
let lastBattleResult = null;

// DOM refs
const $ = (id) => document.getElementById(id);
const canvas = $("world");
const renderer = new WorldRenderer(canvas);

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...freshProgress(), ...JSON.parse(raw) };
  } catch {}
  return freshProgress();
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {}
}

function showToast(msg) {
  const host = $("toast-host");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function setLoading(on, text = "Reading Solana mainnet…") {
  $("loading").hidden = !on;
  $("loading-text").textContent = text;
}

function showBanner(text, { info = false, showRecover = false } = {}) {
  const b = $("banner");
  b.hidden = false;
  b.classList.toggle("info", !!info);
  $("banner-text").textContent = text;
  $("banner-recover").hidden = !showRecover;
}

function hideBanner() {
  $("banner").hidden = true;
}

function awardXp(amount, reason = "") {
  if (!amount || amount <= 0) return;
  const before = progress.xp;
  progress.xp += amount;
  saveProgress();
  renderProgressUI();
  renderThemesBar();
  if (reason) showToast("+" + amount + " XP · " + reason);
  // Announce newly unlocked themes
  for (const t of THEMES) {
    if (before < t.minXp && progress.xp >= t.minXp) {
      showToast("Theme unlocked: " + t.name + "!");
    }
  }
}

function recordVisit(city) {
  const addr = city.address;
  const isNew = !progress.visited.includes(addr);
  if (isNew) {
    progress.visited.push(addr);
    progress.xp += 10;
  }
  progress.passport[addr] = {
    address: addr,
    name: city.label || city.metrics.archetypeTitle || shortAddress(addr),
    archetype: city.metrics.archetype.shortName,
    sol: Number(city.metrics.sol.toFixed(2)),
    tier: city.metrics.tier.name,
  };
  const { badges, newly } = evaluateBadges(progress, city.metrics);
  progress.badges = badges;
  if (newly.length > 0) {
    progress.xp += newly.length * 10;
    const names = newly.map((id) => BADGES.find((b) => b.id === id)?.name || id).join(", ");
    showToast("Badge unlocked: " + names + "!");
  }
  saveProgress();
  renderProgressUI();
  renderThemesBar();
}

function buildCityObject(address, res) {
  const metrics = computeMetrics(res.snapshot);
  const island = generateIsland(address, metrics);
  const city = {
    address,
    snapshot: res.snapshot,
    cached: !!res.cached,
    reason: res.reason || null,
    label: res.label || null,
    sub: res.sub || null,
    metrics,
    island,
  };
  cityCache.set(address, city);
  return city;
}

// Clear stale island state cleanly on failed lookup (Fixes Bug #3!)
function clearStaleCityView(failedAddr, errMsg) {
  currentCity = null;
  renderer.island = null;
  renderer.metrics = null;
  $("inspector").hidden = true;
  $("stage-tier").textContent = "Error";
  $("stage-kind").textContent = "Lookup Failed";
  $("stage-name").textContent = "Address could not be loaded";
  $("stage-addr").textContent = failedAddr ? shortAddress(failedAddr) : "";
  $("city-heading").textContent = "No City Loaded";
  $("arch-badge").textContent = "—";
  $("metrics-grid").innerHTML = "";
  $("combat-bars").innerHTML = "";
  $("city-note").textContent = errMsg;
  showBanner(errMsg, { info: false, showRecover: true });
}

async function openCity(address, { updateUrl = true } = {}) {
  const trimmed = String(address || "").trim();
  $("addr-input").value = trimmed;
  if (!isValidAddress(trimmed)) {
    clearStaleCityView(trimmed, "That does not look like a valid Solana public address (Base58, 32 bytes).");
    return null;
  }

  hideBanner();
  setLoading(true, "Reading live Solana mainnet…");
  const customRpc = $("rpc-input").value.trim();

  try {
    const res = await loadCity(trimmed, showcase, {
      rpc: customRpc || undefined,
      includeTokens: true,
    });
    const city = buildCityObject(trimmed, res);
    currentCity = city;
    if (mode === "island") {
      renderer.setIsland(city.island, city.metrics);
    }
    renderCityUI(city);
    recordVisit(city);

    if (city.cached) {
      showBanner("Public RPC is busy — showing verified cached mainnet snapshot (slot " + city.snapshot.slot + ").", { info: true });
    }
    if (updateUrl && typeof history !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("wallet", trimmed);
      history.replaceState(null, "", url.toString());
    }
    return city;
  } catch (e) {
    clearStaleCityView(trimmed, "Could not load " + shortAddress(trimmed) + ": " + (e.message || "RPC unavailable"));
    return null;
  } finally {
    setLoading(false);
  }
}

function renderCityUI(city) {
  const m = city.metrics;
  const stats = combatStats(m);
  const displayName = city.label || m.archetypeTitle || shortAddress(city.address);

  $("stage-tier").textContent = m.tier.name;
  $("stage-kind").textContent = m.accountKindLabel;
  $("stage-name").textContent = displayName;
  $("stage-addr").textContent = shortAddress(city.address);

  $("city-heading").textContent = displayName;
  $("arch-badge").textContent = m.archetype.shortName;
  $("source-pill").textContent = city.cached
    ? "Cached mainnet · slot " + (city.snapshot.slot || "—")
    : "Live Solana mainnet · slot " + (city.snapshot.slot || "—");

  $("tp-cur").textContent = m.tier.name + " (" + m.score + "/100)";
  $("tp-next").textContent = m.tier.next ? "Next: " + m.tier.next.name : "Max tier";
  $("tp-fill").style.width = Math.round(m.tier.progress * 100) + "%";

  const metricsHtml = [
    { k: "SOL Balance", v: m.sol.toFixed(m.sol >= 10 ? 2 : 4) + " SOL", s: m.accountKindLabel },
    { k: "Recent Txs", v: String(m.txCount), s: m.succeeded + " ok · " + m.failed + " failed" },
    { k: "On-Chain Tempo", v: m.tempoDisplay, s: m.tempoDetail || "Measured from recent txs" },
    {
      k: m.tokenCount != null ? "SPL Tokens" : "Clean Execution",
      v: m.tokenCount != null ? String(m.tokenCount) + " active" : Math.round(m.successRate * 100) + "%",
      s: m.tokenCount != null ? Math.round(m.successRate * 100) + "% tx success" : "Drives Aegis Shield pylons",
    },
  ]
    .map(
      (item) =>
        '<div class="metric-box"><span>' + item.k + "</span><strong>" + item.v + "</strong><small>" + item.s + "</small></div>",
    )
    .join("");
  $("metrics-grid").innerHTML = metricsHtml;

  const bars = [
    ["HP", stats.hp, 450],
    ["Attack", stats.atk, 65],
    ["Defense", stats.def, 55],
    ["Speed", stats.spd, 60],
  ];
  $("combat-bars").innerHTML = bars
    .map(([label, val, max]) => {
      const pct = Math.min(100, Math.round((val / max) * 100));
      return (
        '<div class="cb-row"><span>' + label + '</span><div class="cb-track"><div class="cb-fill" style="width:' + pct + '%"></div></div><strong>' + val + "</strong></div>"
      );
    })
    .join("");

  $("city-note").textContent = city.sub || m.archetype.tagline;
}

function renderProgressUI() {
  $("xp-pill").textContent = progress.xp + " XP";
  $("xp-detail").textContent = progress.xp + " XP";
  const nextTheme = THEMES.find((t) => progress.xp < t.minXp);
  if (nextTheme) {
    $("xp-next").textContent = nextTheme.name + " at " + nextTheme.minXp + " XP";
    $("xp-fill").style.width = Math.min(100, Math.round((progress.xp / nextTheme.minXp) * 100)) + "%";
  } else {
    $("xp-next").textContent = "All themes unlocked!";
    $("xp-fill").style.width = "100%";
  }

  const earned = new Set(progress.badges || []);
  $("badge-count").textContent = earned.size + " / " + BADGES.length;
  $("badges-grid").innerHTML = BADGES.map((b) => {
    const ok = earned.has(b.id);
    return (
      '<div class="badge' + (ok ? " earned" : "") + '"><strong>' + (ok ? "★ " : "☆ ") + b.name + "</strong><span>" + b.desc + "</span></div>"
    );
  }).join("");

  // City Passport
  const entries = Object.values(progress.passport || {});
  $("passport-count").textContent = entries.length + " scouted";
  if (!entries.length) {
    $("passport-list").innerHTML = '<p class="muted small-copy">Visit islands to stamp your Passport.</p>';
  } else {
    $("passport-list").innerHTML = entries
      .slice(-8)
      .reverse()
      .map(
        (e) =>
          '<button class="passport-item" data-addr="' + e.address + '"><span><strong>' + e.name + "</strong><small>" + e.archetype + " · " + e.sol + ' SOL</small></span><span class="mono">' + shortAddress(e.address) + "</span></button>",
      )
      .join("");
    $("passport-list").querySelectorAll(".passport-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        setMode("island");
        openCity(btn.dataset.addr);
      });
    });
  }
}

function renderThemesBar() {
  const bar = $("theme-bar");
  bar.innerHTML = THEMES.map((t) => {
    const unlocked = themeUnlocked(t.id, progress.xp);
    const active = renderer.theme === t.id;
    return (
      '<button class="btn small theme-btn' + (active ? " active" : "") + '" data-theme="' + t.id + '">' +
      t.name + (unlocked ? "" : " 🔒 " + t.minXp + " XP") + "</button>"
    );
  }).join("");

  bar.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.theme;
      const t = THEMES.find((x) => x.id === id);
      if (themeUnlocked(id, progress.xp)) {
        clearTimeout(themePreviewTimer);
        renderer.setTheme(id);
        progress.theme = id;
        saveProgress();
        renderThemesBar();
      } else {
        // 8-second live preview for locked themes
        clearTimeout(themePreviewTimer);
        const prev = progress.theme;
        renderer.setTheme(id);
        renderThemesBar();
        showToast("Previewing " + t.name + " (8s) — earn " + t.minXp + " XP to unlock permanently!");
        themePreviewTimer = setTimeout(() => {
          renderer.setTheme(themeUnlocked(prev, progress.xp) ? prev : "day");
          renderThemesBar();
        }, 8000);
      }
    });
  });
}

function renderExploreAndLeaderboard() {
  const cities = showcase.cities || [];
  const enriched = cities.map((c) => {
    const m = computeMetrics(c);
    const s = combatStats(m);
    return { c, m, s };
  });

  $("explore-list").innerHTML = enriched
    .map(
      ({ c, m }) =>
        '<div class="city-item"><div><strong>' + c.label + "</strong><small>" + m.archetype.shortName + " · " + m.sol.toFixed(m.sol >= 10 ? 1 : 3) + " SOL · " + m.tempoDisplay + '</small></div><button class="btn small primary" data-visit="' + c.address + '">Visit</button></div>',
    )
    .join("");

  $("explore-list").querySelectorAll("[data-visit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode("island");
      openCity(btn.dataset.visit);
    });
  });

  const ranked = [...enriched].sort((a, b) => b.s.power - a.s.power);
  $("leaderboard").innerHTML = ranked
    .map(
      ({ c, m, s }, idx) =>
        '<div class="lb-row"><span class="lb-rank">#' + (idx + 1) + '</span><span style="flex:1"><strong>' + c.label + "</strong> <small class='muted'>" + m.archetype.shortName + "</small></span><strong>" + s.power + " PWR</strong></div>",
    )
    .join("");

  // Populate explicit Battle Arena City A & City B dropdowns
  const opts = cities
    .map((c) => '<option value="' + c.address + '">' + c.label + " (" + shortAddress(c.address) + ")</option>")
    .join("");
  $("select-a").innerHTML = opts;
  $("select-b").innerHTML = opts;
  if (cities.length >= 2) {
    $("select-a").value = cities[0].address;
    $("select-b").value = cities[1].address;
  }
}

// ---------- Mode Switching ----------
function setMode(nextMode) {
  mode = nextMode;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
  $("pane-island").hidden = mode !== "island";
  $("pane-explore").hidden = mode !== "explore";
  $("pane-battle").hidden = mode !== "battle";

  const isBattle = mode === "battle";
  $("island-controls").hidden = isBattle;
  $("battle-controls").hidden = !isBattle;
  $("stage-title").hidden = isBattle;
  $("battle-hud").hidden = !isBattle;
  $("inspector").hidden = true;
  $("victory").hidden = true;

  if (isBattle) {
    $("stage-tip").innerHTML = "Battle tip: pick <strong>Fight as A</strong> or <strong>B</strong>, press <strong>Start Battle</strong>, then trigger abilities with buttons or keys <strong>1 / 2 / 3</strong>!";
    prepareBattlePreview();
  } else {
    stopBattleLoop();
    $("stage-tip").innerHTML = "Tip: click any building, pier or bridge to inspect its on-chain stat. Catch golden glowing cargo ships for +15 XP. Press <strong>R</strong> to reset view.";
    if (currentCity) renderer.setIsland(currentCity.island, currentCity.metrics);
  }
}

// ---------- Active Tactical Battle Arena ----------
async function resolveCityForBattle(address) {
  if (cityCache.has(address)) return cityCache.get(address);
  const res = await loadCity(address, showcase, { rpc: $("rpc-input").value.trim() || undefined });
  return buildCityObject(address, res);
}

async function prepareBattlePreview() {
  const addrA = $("select-a").value || HELIN_ADDRESS;
  const addrB = $("select-b").value || (showcase.cities[1]?.address || HELIN_ADDRESS);
  setLoading(true, "Preparing Battle Arena…");
  try {
    const [ca, cb] = await Promise.all([resolveCityForBattle(addrA), resolveCityForBattle(addrB)]);
    battleCityA = ca;
    battleCityB = cb;
    battleState = createBattleState(ca, cb, { playerSide: battlePlayerSide, autoBattle: battleAuto });
    renderer.setBattle(ca, cb, battleState);
    updateBattleHud();
  } catch (e) {
    showToast("Could not prepare battle: " + (e.message || "RPC error"));
  } finally {
    setLoading(false);
  }
}

function stopBattleLoop() {
  if (battleTimer) {
    clearInterval(battleTimer);
    battleTimer = null;
  }
}

function updateBattleHud() {
  if (!battleState) return;
  const { a, b, playerSide, over } = battleState;
  $("bh-name-a").textContent = a.name;
  $("bh-name-b").textContent = b.name;
  $("bh-you-a").hidden = playerSide !== "A";
  $("bh-you-b").hidden = playerSide !== "B";
  $("bh-hp-a").style.width = Math.max(0, Math.round((a.hp / a.maxHp) * 100)) + "%";
  $("bh-hp-b").style.width = Math.max(0, Math.round((b.hp / b.maxHp) * 100)) + "%";
  $("bh-hptext-a").textContent = a.hp + " / " + a.maxHp + " HP" + (a.shieldTurns > 0 ? " 🛡" : "");
  $("bh-hptext-b").textContent = b.hp + " / " + b.maxHp + " HP" + (b.shieldTurns > 0 ? " 🛡" : "");
  $("bh-en-a").textContent = "⚡ " + a.energy;
  $("bh-en-b").textContent = "⚡ " + b.energy;
  $("battle-round-lbl").textContent = over ? "Finished" : "Round " + battleState.round;

  const playerActor = playerSide === "A" ? a : b;
  const canAct = !!battleTimer && !over && !battleAuto;
  $("ab-salvo").disabled = !canAct || playerActor.energy < ABILITY_DEFS.salvo.cost;
  $("ab-aegis").disabled = !canAct || playerActor.energy < ABILITY_DEFS.aegis.cost;
  $("ab-storm").disabled = !canAct || playerActor.energy < ABILITY_DEFS.storm.cost;
}

function appendBattleLog(ev) {
  const logEl = $("battle-log");
  const line = document.createElement("div");
  line.className = "log-line " + (ev.kind || "volley");
  line.textContent = "R" + ev.round + " · " + ev.text;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function triggerPlayerAbility(abilityId) {
  if (!battleState || !battleTimer || battleState.over || battleAuto) return;
  const ev = useBattleAbility(battleState, battlePlayerSide, abilityId);
  if (!ev) return;

  if (!progress.abilitiesUsed.includes(abilityId)) {
    progress.abilitiesUsed.push(abilityId);
    const { badges, newly } = evaluateBadges(progress, currentCity?.metrics);
    progress.badges = badges;
    if (newly.length) {
      progress.xp += newly.length * 10;
      showToast("Badge unlocked: Tactical Commander!");
    }
    saveProgress();
    renderProgressUI();
  }

  renderer.addBattleFx(ev);
  if (abilityId === "salvo") sound.playSalvo();
  else if (abilityId === "aegis") sound.playAegis();
  else if (abilityId === "storm") sound.playStorm();

  appendBattleLog(ev);
  updateBattleHud();
  if (battleState.over) finishBattle();
}

function finishBattle() {
  stopBattleLoop();
  const winnerSide = battleState.winner;
  const winnerName = winnerSide === "A" ? battleState.a.name : battleState.b.name;
  const playerWon = winnerSide === battlePlayerSide;

  lastBattleResult = {
    winner: winnerSide,
    winnerName,
    a: { name: battleState.a.name, hp: battleState.a.hp, maxHp: battleState.a.maxHp },
    b: { name: battleState.b.name, hp: battleState.b.hp, maxHp: battleState.b.maxHp },
  };
  $("battle-card-btn").disabled = false;

  // Fix Bug #4: Award battle XP only ONCE per unique opponent matchup (no rematch farming!)
  const pairKey = matchupKey(battleCityA.address, battleCityB.address);
  const alreadyBattled = (progress.battledMatchups || []).includes(pairKey);
  let xpNote = "Rematch — no extra XP (pick a new matchup to earn XP).";

  if (!alreadyBattled) {
    progress.battledMatchups.push(pairKey);
    if (playerWon) progress.wins = (progress.wins || 0) + 1;
    const earnedXp = playerWon ? 30 : 10;
    const { badges, newly } = evaluateBadges(progress, currentCity?.metrics);
    progress.badges = badges;
    if (newly.length) progress.xp += newly.length * 10;
    awardXp(earnedXp, playerWon ? "Battle Victory" : "Battle Participation");
    xpNote = playerWon
      ? "You won as " + winnerName + "! (+" + earnedXp + " XP)"
      : winnerName + " won this clash. (+" + earnedXp + " XP for first matchup)";
  }

  renderer.triggerVictoryFireworks(winnerSide);
  sound.playVictory();
  $("victory-title").textContent = winnerName + " Wins!";
  $("victory-sub").textContent = xpNote;
  $("victory").hidden = false;
  updateBattleHud();
}

async function startActiveBattle() {
  stopBattleLoop();
  $("victory").hidden = true;
  if (!battleCityA || !battleCityB) await prepareBattlePreview();
  if (!battleCityA || !battleCityB) return;

  battleState = createBattleState(battleCityA, battleCityB, {
    playerSide: battlePlayerSide,
    autoBattle: battleAuto,
  });
  renderer.setBattle(battleCityA, battleCityB, battleState);
  $("battle-log").innerHTML = "";
  updateBattleHud();

  battleTimer = setInterval(() => {
    if (!battleState || battleState.over) {
      stopBattleLoop();
      return;
    }
    const events = tickBattleExchange(battleState);
    for (const ev of events) {
      renderer.addBattleFx(ev);
      if (ev.kind === "salvo") sound.playSalvo();
      else if (ev.kind === "aegis") sound.playAegis();
      else if (ev.kind === "storm") sound.playStorm();
      else sound.playVolley();
      appendBattleLog(ev);
    }
    updateBattleHud();
    if (battleState.over) finishBattle();
  }, 1150);
}

// ---------- Canvas Pointer & Keyboard Interaction ----------
let dragging = false;
let dragMoved = false;
let lastPtrX = 0;
let lastPtrY = 0;

canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "island") return;
  dragging = true;
  dragMoved = false;
  lastPtrX = e.clientX;
  lastPtrY = e.clientY;
});

window.addEventListener("pointermove", (e) => {
  if (dragging && mode === "island") {
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    renderer.panBy(dx, dy);
  } else if (mode === "island") {
    const hit = renderer.hitTest(e.clientX, e.clientY);
    renderer.hoverId = hit && hit.kind === "building" ? hit.building.id : null;
    canvas.style.cursor = hit ? "pointer" : "grab";
  }
});

window.addEventListener("pointerup", (e) => {
  if (!dragging) return;
  dragging = false;
  if (dragMoved || mode !== "island") return;

  const hit = renderer.hitTest(e.clientX, e.clientY);
  if (!hit) {
    renderer.selectedId = null;
    $("inspector").hidden = true;
    return;
  }
  if (hit.kind === "boat") {
    renderer.harvestBoat(hit.boat);
    progress.harvested = (progress.harvested || 0) + 1;
    const { badges, newly } = evaluateBadges(progress, currentCity?.metrics);
    progress.badges = badges;
    if (newly.length) progress.xp += newly.length * 10;
    awardXp(15, "Cargo Ship Harvested");
    sound.playHarvest();
    return;
  }
  if (hit.kind === "building") {
    const b = hit.building;
    renderer.selectedId = b.id;
    $("inspector-stat").textContent = b.stat || "";
    $("inspector-name").textContent = b.name || "";
    $("inspector-text").textContent = b.desc || "";
    $("inspector").hidden = false;
    sound.playInspect();
  }
});

canvas.addEventListener(
  "wheel",
  (e) => {
    if (mode !== "island") return;
    e.preventDefault();
    renderer.setZoom(renderer.targetZoom + (e.deltaY < 0 ? 0.12 : -0.12));
  },
  { passive: false },
);

window.addEventListener("keydown", (e) => {
  if (e.target && ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
  if ((e.key === "r" || e.key === "R") && mode === "island") {
    renderer.resetCamera(false);
    showToast("Camera view reset");
  }
  if (mode === "battle") {
    if (e.key === "1") triggerPlayerAbility("salvo");
    if (e.key === "2") triggerPlayerAbility("aegis");
    if (e.key === "3") triggerPlayerAbility("storm");
  }
});

// ---------- Wire DOM Events ----------
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

$("lookup-form").addEventListener("submit", (e) => {
  e.preventDefault();
  openCity($("addr-input").value);
});

$("banner-recover").addEventListener("click", () => openCity(HELIN_ADDRESS));
$("rpc-toggle").addEventListener("click", () => { $("rpc-box").hidden = !$("rpc-box").hidden; });
$("inspector-close").addEventListener("click", () => {
  $("inspector").hidden = true;
  renderer.selectedId = null;
});

$("rot-l").addEventListener("click", () => renderer.rotate(-1));
$("rot-r").addEventListener("click", () => renderer.rotate(1));
$("zoom-in").addEventListener("click", () => renderer.setZoom(renderer.targetZoom + 0.16));
$("zoom-out").addEventListener("click", () => renderer.setZoom(renderer.targetZoom - 0.16));
$("reset-view").addEventListener("click", () => renderer.resetCamera(false));

$("sound-btn").addEventListener("click", () => {
  const next = !sound.enabled;
  sound.setEnabled(next);
  progress.sound = next;
  saveProgress();
  $("sound-btn").textContent = next ? "Sound: On" : "Sound: Off";
  $("sound-btn").setAttribute("aria-pressed", String(next));
});

$("postcard-btn").addEventListener("click", () => {
  if (!currentCity) return;
  const c = renderPostcardCanvas(currentCity, renderer.theme);
  const slug = (currentCity.label || shortAddress(currentCity.address)).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  downloadCanvasPng(c, "wallet-world-" + slug + ".png");
  showToast("Island Postcard PNG downloaded!");
});

$("share-btn").addEventListener("click", async () => {
  if (!currentCity) return;
  const url = new URL(window.location.href);
  url.searchParams.set("wallet", currentCity.address);
  try {
    await navigator.clipboard.writeText(url.toString());
    showToast("Share link copied to clipboard!");
  } catch {
    showToast("Share link ready in address bar.");
  }
});

// Battle Arena Controls
$("pick-side-a").addEventListener("click", () => {
  battlePlayerSide = "A";
  $("pick-side-a").classList.add("active");
  $("pick-side-b").classList.remove("active");
  if (battleState) {
    battleState.playerSide = "A";
    updateBattleHud();
  }
});
$("pick-side-b").addEventListener("click", () => {
  battlePlayerSide = "B";
  $("pick-side-b").classList.add("active");
  $("pick-side-a").classList.remove("active");
  if (battleState) {
    battleState.playerSide = "B";
    updateBattleHud();
  }
});

$("select-a").addEventListener("change", () => prepareBattlePreview());
$("select-b").addEventListener("change", () => prepareBattlePreview());

async function loadCustomBattleSide(side) {
  const input = $(side === "A" ? "custom-a" : "custom-b");
  const addr = input.value.trim();
  if (!isValidAddress(addr)) {
    showToast("Invalid Solana address for City " + side);
    return;
  }
  setLoading(true, "Loading City " + side + "…");
  try {
    const city = await resolveCityForBattle(addr);
    const sel = $(side === "A" ? "select-a" : "select-b");
    if (![...sel.options].some((o) => o.value === addr)) {
      const opt = document.createElement("option");
      opt.value = addr;
      opt.textContent = (city.label || city.metrics.archetypeTitle) + " (" + shortAddress(addr) + ")";
      sel.appendChild(opt);
    }
    sel.value = addr;
    if (side === "A") battleCityA = city;
    else battleCityB = city;
    await prepareBattlePreview();
    showToast("City " + side + " set to " + (city.label || shortAddress(addr)));
  } catch (e) {
    showToast("Could not load City " + side + ": " + (e.message || "RPC error"));
  } finally {
    setLoading(false);
  }
}

$("load-custom-a").addEventListener("click", () => loadCustomBattleSide("A"));
$("load-custom-b").addEventListener("click", () => loadCustomBattleSide("B"));
$("start-battle-btn").addEventListener("click", () => startActiveBattle());
$("victory-rematch").addEventListener("click", () => startActiveBattle());
$("victory-close").addEventListener("click", () => { $("victory").hidden = true; });

$("auto-battle-btn").addEventListener("click", () => {
  battleAuto = !battleAuto;
  $("auto-battle-btn").textContent = battleAuto ? "Auto-Battle: On" : "Auto-Battle: Off";
  $("auto-battle-btn").setAttribute("aria-pressed", String(battleAuto));
  if (battleState) {
    battleState.autoBattle = battleAuto;
    updateBattleHud();
  }
});

["salvo", "aegis", "storm"].forEach((id) => {
  $("ab-" + id).addEventListener("click", () => triggerPlayerAbility(id));
});

const downloadBattleCard = () => {
  if (!battleCityA || !battleCityB || !lastBattleResult) return;
  const c = renderBattleCardCanvas(battleCityA, battleCityB, lastBattleResult, renderer.theme);
  downloadCanvasPng(c, "wallet-world-battle-card.png");
  showToast("Battle Card PNG downloaded!");
};
$("battle-card-btn").addEventListener("click", downloadBattleCard);
$("victory-card-btn").addEventListener("click", downloadBattleCard);

// ---------- Main Loop & Boot ----------
let lastFrame = performance.now();
function loop(now) {
  const dt = (now - lastFrame) / 1000;
  lastFrame = now;
  renderer.step(dt);
  renderer.render();
  requestAnimationFrame(loop);
}

async function boot() {
  try {
    const res = await fetch("data/showcase.json");
    showcase = await res.json();
  } catch {
    showcase = { cities: [] };
  }

  renderer.setTheme(themeUnlocked(progress.theme, progress.xp) ? progress.theme : "day");
  renderProgressUI();
  renderThemesBar();
  renderExploreAndLeaderboard();
  requestAnimationFrame(loop);

  // Fix Bug #2: Preserve ?wallet=invalid error — NEVER silently overwrite with default island!
  const params = new URLSearchParams(window.location.search);
  const urlWallet = params.get("wallet");
  if (urlWallet !== null && urlWallet.trim() !== "") {
    if (!isValidAddress(urlWallet.trim())) {
      $("addr-input").value = urlWallet.trim();
      clearStaleCityView(
        urlWallet.trim(),
        "Invalid share link: '" + urlWallet.trim().slice(0, 28) + "' is not a valid Solana public address.",
      );
      return;
    }
    await openCity(urlWallet.trim(), { updateUrl: false });
  } else {
    await openCity(HELIN_ADDRESS, { updateUrl: false });
  }
}

boot();
