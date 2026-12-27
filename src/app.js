import {
  isValidAddress, shortAddress, computeMetrics, tierFor, generateIsland, buildingExplanation,
  profileBars, THEMES, HARVEST_XP, BADGES, freshProgress, evaluateBadges, themeUnlocked,
  combatStats, COMBAT_EXPLAIN, simulateBattle, formatSol, formatInt, formatDuration, formatUtc,
} from "./core.js";
import { loadCity } from "./chain.js";
import { WorldRenderer } from "./render.js";
import { drawIslandPostcard, drawBattleCard, downloadCanvas } from "./cards.js";

const $ = (id) => document.getElementById(id);
const STORE = "wallet-world-save-v1";
const RPC_STORE = "wallet-world-rpc";

const state = {
  showcase: null,
  mode: "island",
  city: null, // { snapshot, metrics, island, label, cached }
  progress: freshProgress(),
  seen: {},
  customRpc: "",
  battle: null,
  speed: 1,
  homeAddress: null,
};

const renderer = new WorldRenderer($("world"));

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return;
    const p = JSON.parse(raw);
    state.progress = { ...freshProgress(), ...p.progress };
    state.seen = p.seen || {};
  } catch { /* ignore */ }
}
function saveProgress() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ progress: state.progress, seen: state.seen }));
  } catch { /* ignore */ }
}

let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

function banner(msg, isError = false) {
  const b = $("banner");
  if (!msg) { b.hidden = true; return; }
  b.textContent = msg;
  b.hidden = false;
  b.classList.toggle("error", isError);
}

// ---------- sound ----------
let audioCtx = null;
function chime(kind = "harvest") {
  if (!state.progress.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = kind === "harvest" ? [660, 880, 1320] : kind === "win" ? [523, 659, 784, 1046] : [300, 200];
    notes.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = kind === "hit" ? "sawtooth" : "square";
      o.frequency.value = f;
      const t0 = audioCtx.currentTime + i * 0.07;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.2);
    });
  } catch { /* ignore */ }
}

// ---------- progress / badges ----------
function addXp(n) {
  const before = state.progress.xp;
  state.progress.xp += n;
  for (const th of THEMES) {
    if (th.xp > 0 && before < th.xp && state.progress.xp >= th.xp) toast(`${th.name} theme unlocked!`);
  }
}

function refreshBadges() {
  const seenMetrics = Object.values(state.seen);
  const before = new Set(state.progress.badges || []);
  const now = evaluateBadges(state.progress, seenMetrics);
  state.progress.badges = now;
  const fresh = now.filter((id) => !before.has(id));
  if (fresh.length) {
    const names = fresh.map((id) => BADGES.find((b) => b.id === id).name);
    toast("Badge unlocked: " + names.join(", "));
  }
  saveProgress();
  renderGoals();
}

function renderGoals() {
  const p = state.progress;
  $("xp-pill").textContent = `${p.xp} XP`;
  $("xp-text").textContent = `${p.xp} XP`;
  const next = THEMES.find((t) => t.xp > p.xp);
  if (next) {
    $("xp-next").textContent = `${next.name} at ${next.xp} XP`;
    const prev = [...THEMES].reverse().find((t) => t.xp <= p.xp);
    const base = prev ? prev.xp : 0;
    $("xp-fill").style.width = `${Math.min(100, ((p.xp - base) / (next.xp - base)) * 100)}%`;
  } else {
    $("xp-next").textContent = "All themes unlocked";
    $("xp-fill").style.width = "100%";
  }
  const earned = new Set(p.badges || []);
  $("badge-count").textContent = `${earned.size} / ${BADGES.length}`;
  $("badge-list").innerHTML = BADGES.map((b) => `<li class="${earned.has(b.id) ? "earned" : ""}" data-badge="${b.id}"><b>${earned.has(b.id) ? "★ " : "☆ "}${b.name}</b><span>${b.desc}</span></li>`).join("");
  renderThemes();
}

function renderThemes() {
  const box = $("themes");
  box.innerHTML = "";
  for (const t of THEMES) {
    const unlocked = themeUnlocked(t.id, state.progress.xp);
    const btn = document.createElement("button");
    btn.className = "btn theme-btn" + (state.progress.theme === t.id ? " active-theme" : "") + (unlocked ? "" : " locked");
    btn.dataset.theme = t.id;
    btn.textContent = unlocked ? t.name : `${t.name} 🔒 ${t.xp} XP`;
    btn.title = unlocked ? `${t.name} theme` : `Unlocks at ${t.xp} Island XP`;
    btn.addEventListener("click", () => {
      if (!unlocked) {
        previewTheme(t);
        return;
      }
      state.progress.theme = t.id;
      renderer.theme = t.id;
      saveProgress();
      renderThemes();
    });
    box.appendChild(btn);
  }
}

let previewTimer = null;
function previewTheme(t) {
  const back = state.progress.theme;
  renderer.theme = t.id;
  toast(`${t.name} preview — unlocks at ${t.xp} XP`);
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => { renderer.theme = back; }, 4000);
}

// ---------- city loading ----------
function cityName(city) {
  if (city.label) return city.label;
  return shortAddress(city.snapshot.address);
}

function setLoading(on, text) {
  $("loading").hidden = !on;
  if (text) $("loading-text").textContent = text;
}

async function openCity(address, opts = {}) {
  address = address.trim();
  if (!isValidAddress(address)) {
    $("search-msg").textContent = "That does not look like a public Solana address. Check it and try again.";
    $("search-msg").classList.add("bad");
    return false;
  }
  $("search-msg").classList.remove("bad");
  $("search-msg").textContent = "Read-only. Only public addresses — never a seed phrase or private key.";
  setLoading(true);
  try {
    const res = await loadCity(address, state.showcase, { rpc: state.customRpc || undefined });
    const metrics = computeMetrics(res.snapshot);
    const island = generateIsland(address, metrics);
    state.city = { snapshot: res.snapshot, metrics, island, label: res.label, sub: res.sub, cached: res.cached };
    if (!state.homeAddress || opts.home) state.homeAddress = address;
    renderer.island = island;
    renderer.metrics = metrics;
    renderer.selected = null;
    $("inspector").hidden = true;
    spawnSupplies(true);
    if (res.cached) banner(`Cached snapshot — slot ${formatInt(res.snapshot.slot)} (${res.snapshot.fetchedAt.replace("T", " ").replace("Z", " UTC")}). Public RPC is busy right now.`);
    else banner("");
    // progress
    const p = state.progress;
    if (!p.visited.includes(address)) {
      p.visited.push(address);
      addXp(p.visited.length === 1 ? 10 : 8);
    }
    state.seen[address] = metrics;
    refreshBadges();
    renderCity();
    if (!opts.noUrl) updateUrl();
    const rect = $("stage").getBoundingClientRect();
    if (rect.top < 60 || rect.top > innerHeight - 160) $("stage").scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  } catch (e) {
    banner("Could not read this address from Solana mainnet right now. Try a Famous City, or set a custom RPC below.", true);
    return false;
  } finally {
    setLoading(false);
  }
}

function renderCity() {
  const c = state.city;
  if (!c) return;
  const m = c.metrics;
  const tier = tierFor(m);
  $("stage-name").textContent = cityName(c);
  $("stage-addr").textContent = shortAddress(c.snapshot.address);
  $("stage-tier").textContent = tier.name;
  $("tier-name").textContent = tier.name;
  $("tier-level").textContent = `Tier ${tier.level} of 7 · score ${tier.score}`;
  $("tier-fill").style.width = `${Math.round(tier.progress * 100)}%`;
  $("tier-next").textContent = tier.next
    ? `${Math.round(tier.progress * 100)}% of the way to ${tier.next}. Score mixes SOL balance, recent transactions and tempo.`
    : "Top tier reached.";
  const src = $("source-pill");
  if (c.cached) {
    src.textContent = `Cached snapshot — slot ${formatInt(c.snapshot.slot)}`;
    src.classList.add("cached");
  } else {
    src.textContent = `Live mainnet · slot ${formatInt(c.snapshot.slot)}`;
    src.classList.remove("cached");
  }
  const rate = m.successRate == null ? "—" : (m.successRate * 100).toFixed(1) + "%";
  const rows = [
    ["SOL balance", formatSol(m.sol) + " SOL"],
    ["Recent txs found", `${m.txCount} of up to 100`],
    ["Success rate", rate],
    ["Failed txs", String(m.failed)],
    ["Tempo", m.tempoPerDay ? `~${formatInt(m.tempoPerDay)} / day` : "—"],
    ["Window span", m.txCount > 1 ? formatDuration(m.spanSec) : "—"],
    ["Latest tx", m.newest ? formatUtc(m.newest) : "none found"],
    ["Night share (UTC)", m.txCount ? Math.round(m.nightShare * 100) + "%" : "—"],
  ];
  $("stats-list").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  const bars = profileBars(m);
  const labels = { economy: "Economy", power: "Power", defense: "Defense", speed: "Speed" };
  $("profile-bars").innerHTML = Object.entries(bars).map(([k, v]) => `<div class="brow"><span>${labels[k]}</span><div class="bar"><div class="bar-fill" style="width:${v}%"></div></div><span>${v}</span></div>`).join("");
  const known = state.showcase?.cities.find((x) => x.address === c.snapshot.address);
  $("identity-note").textContent = known ? known.identity : (m.exists ? "" : "This address has no account on mainnet right now, so its island is mostly empty.");
  document.querySelectorAll("#famous .pill").forEach((el) => el.classList.toggle("active", el.dataset.address === c.snapshot.address));
  document.title = `${cityName(c)} · Wallet World`;
}

function updateUrl() {
  const url = new URL(location.href);
  url.search = "";
  if (state.mode === "battle" && state.battle) {
    url.searchParams.set("battle", `${state.battle.a.snapshot.address},${state.battle.b.snapshot.address}`);
  } else if (state.city) {
    url.searchParams.set("wallet", state.city.snapshot.address);
  }
  history.replaceState(null, "", url.pathname + url.search);
}

// ---------- supplies ----------
let supplyTimer = 0;
function spawnSupplies(reset = false) {
  if (reset) renderer.supplies = [];
  const isl = renderer.island;
  if (!isl) return;
  const origin = { x: 0, y: 0 };
  // positions are in island-local coordinates relative to origin (0,0); offset later
  const hb = renderer.project(isl, isl.harbor.x, isl.harbor.y, origin);
  const n = renderer.supplies.filter((s) => !s.taken).length;
  if (n >= 4) return;
  const kind = Math.random() < 0.4 ? "buoy" : "boat";
  const side = Math.random() < 0.5 ? -1 : 1;
  renderer.supplies.push({
    kind,
    x: hb.sx + side * (150 + Math.random() * 80),
    y: hb.sy + 60 + Math.random() * 50,
    tx: hb.sx + side * 40,
    ty: hb.sy + 26,
    taken: false,
    popT: 0,
    born: renderer.time,
  });
}

// Keep supply boats and buoys inside the visible canvas, so they can always be seen and tapped.
function keepSuppliesVisible() {
  const list = renderer.supplies;
  if (!list.length || !renderer.island || !renderer.w || !renderer.h) return;
  const w = renderer.w, h = renderer.h;
  const scale = (renderer.lastScale && renderer.mode !== "battle") ? renderer.lastScale : 1;
  const o = (renderer.lastOrigin && renderer.mode !== "battle") ? renderer.lastOrigin : { x: w / 2 + renderer.panX, y: h * 0.5 + renderer.panY };
  const mx = Math.min(34, w * 0.12);
  const top = Math.min(64, h * 0.2);
  const bot = Math.min(30, h * 0.1);
  for (const s of list) {
    if (s.taken) continue;
    const sx = Math.min(Math.max(o.x + s.x * scale, mx), w - mx);
    const sy = Math.min(Math.max(o.y + s.y * scale, top), h - bot);
    s.x = (sx - o.x) / scale;
    s.y = (sy - o.y) / scale;
  }
}

function moveSupplies(dt) {
  for (const s of renderer.supplies) {
    if (s.taken || s.kind === "buoy") continue;
    const dx = s.tx - s.x;
    const dy = s.ty - s.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      s.x += (dx / d) * 14 * dt;
      s.y += (dy / d) * 14 * dt;
    }
  }
  renderer.supplies = renderer.supplies.filter((s) => !(s.taken && s.popT >= 0.5) && renderer.time - s.born < 40);
  keepSuppliesVisible();
}

function harvest(s) {
  if (s.taken) return;
  s.taken = true;
  s.popT = 0;
  state.progress.harvested += 1;
  addXp(HARVEST_XP);
  const scale = renderer.lastScale || 1;
  const o = renderer.lastOrigin || { x: 0, y: 0 };
  // floaters are drawn in island-local space
  renderer.addFloater(s.x, s.y - 20, `+${HARVEST_XP} XP`);
  void scale; void o;
  chime("harvest");
  refreshBadges();
}

// ---------- modes ----------
function setMode(mode, opts = {}) {
  state.mode = mode;
  document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
  const battle = mode === "battle";
  $("battle-card").hidden = !battle;
  $("battle-hud").hidden = !battle || !state.battle;
  $("island-controls").hidden = battle;
  $("search-card").hidden = false;
  $("stats-card").hidden = battle;
  $("panel").classList.toggle("battle-mode", battle);
  $("victory").hidden = true;
  $("inspector").hidden = true;
  renderer.mode = battle ? "battle" : "island";
  $("stage-title").hidden = battle;
  if (mode === "explore") {
    $("search-title").textContent = "Explore famous cities";
    $("hint").textContent = "Pick a famous city below, or paste any public address to visit it.";
  } else if (mode === "island") {
    $("search-title").textContent = "Find an island";
    $("hint").textContent = "Tip: click any building to see which on-chain stat built it. Catch glowing supply boats and golden buoys for +15 XP.";
    if (state.homeAddress && state.city && state.city.snapshot.address !== state.homeAddress && !opts.keep) {
      openCity(state.homeAddress);
    }
  } else {
    $("search-title").textContent = "Visit a city";
    $("hint").textContent = "Battles are deterministic: the same pair of snapshots always plays out the same way.";
  }
  if (!opts.noUrl) updateUrl();
}

// ---------- battle ----------
async function loadForBattle(address) {
  const res = await loadCity(address, state.showcase, { rpc: state.customRpc || undefined });
  const metrics = computeMetrics(res.snapshot);
  return { snapshot: res.snapshot, metrics, island: generateIsland(address, metrics), label: res.label, cached: res.cached };
}

function battleName(c) {
  return c.label || shortAddress(c.snapshot.address);
}

async function startBattle(addrA, addrB) {
  addrA = (addrA || "").trim();
  addrB = (addrB || "").trim();
  if (!isValidAddress(addrA) || !isValidAddress(addrB)) {
    $("battle-msg").textContent = "Both sides need a valid public Solana address.";
    return;
  }
  if (addrA === addrB) {
    $("battle-msg").textContent = "Pick two different addresses.";
    return;
  }
  $("battle-msg").textContent = "";
  setLoading(true, "Loading both cities from Solana mainnet…");
  try {
    const [a, b] = await Promise.all([loadForBattle(addrA), loadForBattle(addrB)]);
    const result = simulateBattle(
      { address: addrA, metrics: a.metrics, name: battleName(a) },
      { address: addrB, metrics: b.metrics, name: battleName(b) },
    );
    state.battle = {
      a, b, left: a, right: b, result,
      idx: 0,
      timer: 0,
      hp: { A: result.fighters[0].maxHp, B: result.fighters[1].maxHp },
      done: false,
      shot: null,
      flash: { A: 0, B: 0 },
      shake: { A: 0, B: 0 },
      damage: [],
      cached: a.cached || b.cached,
    };
    renderer.battle = state.battle;
    $("battle-log").innerHTML = "";
    $("victory").hidden = true;
    $("battle-card-btn").hidden = true;
    $("battle-hud").hidden = false;
    $("bh-name-a").textContent = battleName(a);
    $("bh-name-b").textContent = battleName(b);
    renderCombat();
    updateHpBars();
    if (state.battle.cached) {
      const slots = [a, b].filter((c) => c.cached).map((c) => formatInt(c.snapshot.slot)).join(", ");
      banner(`Cached snapshot — slot ${slots}. Public RPC is busy right now.`);
    } else banner("");
    for (const c of [a, b]) {
      if (!state.progress.visited.includes(c.snapshot.address)) {
        state.progress.visited.push(c.snapshot.address);
        addXp(8);
      }
      state.seen[c.snapshot.address] = c.metrics;
    }
    refreshBadges();
    setMode("battle", { noUrl: true });
    updateUrl();
  } catch (e) {
    $("battle-msg").textContent = "Could not load one of the cities from mainnet right now. Famous cities still work from saved snapshots.";
  } finally {
    setLoading(false);
  }
}

function renderCombat() {
  const bt = state.battle;
  if (!bt) return;
  const box = $("combat-stats");
  box.hidden = false;
  box.innerHTML = bt.result.fighters.map((f) => `<div class="cside"><b>${f.name}</b>${["hp", "atk", "def", "spd"].map((k) => `<div class="crow"><span>${k.toUpperCase()}</span><span>${f.stats[k]}</span></div>`).join("")}</div>`).join("");
}

function updateHpBars() {
  const bt = state.battle;
  if (!bt) return;
  for (const side of ["A", "B"]) {
    const f = bt.result.fighters[side === "A" ? 0 : 1];
    const hp = bt.hp[side];
    const pct = Math.max(0, (hp / f.maxHp) * 100);
    const el = $("bh-hp-" + side.toLowerCase());
    el.style.width = pct + "%";
    el.classList.toggle("low", pct < 30);
    $("bh-hptext-" + side.toLowerCase()).textContent = `${hp} / ${f.maxHp} HP`;
  }
}

function stepBattle(dt) {
  const bt = state.battle;
  if (!bt || state.mode !== "battle") return;
  const sp = state.speed;
  for (const k of ["A", "B"]) {
    bt.flash[k] = Math.max(0, bt.flash[k] - dt * 2.2 * sp);
    bt.shake[k] = Math.max(0, bt.shake[k] - dt * 2.5 * sp);
  }
  for (const d of bt.damage) d.life += dt * 0.9 * sp;
  bt.damage = bt.damage.filter((d) => d.life < 1);
  if (bt.shot) {
    if (bt.shot.p < 1) {
      bt.shot.p += dt * 1.6 * sp;
      if (bt.shot.p >= 1) {
        bt.shot.p = 1;
        bt.shot.boom = 0;
        applyHit(bt.shot.event);
      }
    } else if (bt.shot.boom < 1) {
      bt.shot.boom += dt * 2.5 * sp;
    }
  }
  if (bt.done) return;
  bt.timer += dt * sp;
  const ready = !bt.shot || (bt.shot.p >= 1 && bt.shot.boom >= 1);
  if (ready && bt.timer > 0.35) {
    bt.timer = 0;
    if (bt.idx < bt.result.log.length) {
      const ev = bt.result.log[bt.idx++];
      bt.shot = { from: ev.from, p: 0, boom: 0, crit: ev.crit, event: ev };
    } else {
      finishBattle();
    }
  }
}

function applyHit(ev) {
  const bt = state.battle;
  bt.hp[ev.to] = ev.hpLeft;
  bt.flash[ev.to] = 1;
  bt.shake[ev.to] = 1;
  bt.damage.push({ side: ev.to, dmg: ev.dmg, crit: ev.crit, life: 0 });
  const fromName = battleName(ev.from === "A" ? bt.a : bt.b);
  const toName = battleName(ev.to === "A" ? bt.a : bt.b);
  const li = document.createElement("li");
  li.textContent = `R${ev.round}: ${fromName} hits ${toName} for ${ev.dmg}${ev.crit ? " (critical!)" : ""}. ${toName} has ${ev.hpLeft} HP.`;
  if (ev.crit) li.className = "crit";
  $("battle-log").appendChild(li);
  $("battle-log").scrollTop = $("battle-log").scrollHeight;
  chime("hit");
  updateHpBars();
}

function finishBattle() {
  const bt = state.battle;
  bt.done = true;
  const w = bt.result.winner;
  const nameA = battleName(bt.a);
  const nameB = battleName(bt.b);
  const title = w === "draw" ? "It's a draw!" : `${w === "A" ? nameA : nameB} wins!`;
  $("victory-title").textContent = title;
  $("victory-sub").textContent = `${bt.result.rounds} rounds${bt.result.decidedByHp ? ", decided by remaining HP" : ""}. ${nameA} ${bt.hp.A}/${bt.result.fighters[0].maxHp} HP · ${nameB} ${bt.hp.B}/${bt.result.fighters[1].maxHp} HP.`;
  $("victory").hidden = false;
  $("battle-card-btn").hidden = false;
  state.progress.battles += 1;
  if (w !== "draw") {
    state.progress.wins += 1;
    addXp(25);
    chime("win");
  } else addXp(8);
  refreshBadges();
}

function rematch() {
  const bt = state.battle;
  if (!bt) return;
  bt.idx = 0;
  bt.timer = 0;
  bt.done = false;
  bt.shot = null;
  bt.damage = [];
  bt.hp = { A: bt.result.fighters[0].maxHp, B: bt.result.fighters[1].maxHp };
  $("battle-log").innerHTML = "";
  $("victory").hidden = true;
  $("battle-card-btn").hidden = true;
  updateHpBars();
}

// ---------- share ----------
function shareUrl() {
  const url = new URL(location.href);
  url.search = "";
  if (state.mode === "battle" && state.battle) url.searchParams.set("battle", `${state.battle.a.snapshot.address},${state.battle.b.snapshot.address}`);
  else if (state.city) url.searchParams.set("wallet", state.city.snapshot.address);
  return url.toString();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Link copied");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("Link copied"); } catch { toast("Copy failed"); }
    ta.remove();
  }
}

// ---------- input ----------
function bindCanvas() {
  const cv = $("world");
  let down = null;
  let moved = false;
  cv.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY, panX: renderer.panX, panY: renderer.panY };
    moved = false;
    cv.setPointerCapture?.(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    if (!down || state.mode === "battle") return;
    const dx = e.clientX - down.x;
    const dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 5) {
      moved = true;
      cv.classList.add("grabbing");
      renderer.panX = down.panX + dx;
      renderer.panY = down.panY + dy;
    }
  });
  const up = (e) => {
    cv.classList.remove("grabbing");
    if (!down) return;
    const wasDrag = moved;
    down = null;
    if (wasDrag || state.mode === "battle") return;
    const rect = cv.getBoundingClientRect();
    const hit = renderer.pick(e.clientX - rect.left, e.clientY - rect.top);
    if (!hit) {
      $("inspector").hidden = true;
      renderer.selected = null;
      return;
    }
    if (hit.kind === "supply") {
      harvest(hit.supply);
      return;
    }
    const info = buildingExplanation(hit.b, state.city.metrics);
    renderer.selected = hit.b;
    $("inspector-stat").textContent = info.stat;
    $("inspector-name").textContent = info.name;
    $("inspector-text").textContent = info.text;
    $("inspector").hidden = false;
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", () => { down = null; cv.classList.remove("grabbing"); });
  cv.addEventListener("wheel", (e) => {
    if (state.mode === "battle") return;
    e.preventDefault();
    setZoom(renderer.zoom * (e.deltaY < 0 ? 1.1 : 0.9));
  }, { passive: false });
}

function setZoom(z) {
  renderer.zoom = Math.max(0.55, Math.min(2.4, z));
}

function rotate(dir) {
  renderer.rot = (renderer.rot + dir + 4) % 4;
  renderer.supplies = [];
}

// ---------- boot ----------
function renderFamous() {
  const cities = state.showcase?.cities || [];
  const mk = (container, onPick) => {
    container.innerHTML = "";
    for (const c of cities) {
      const b = document.createElement("button");
      b.className = "pill";
      b.type = "button";
      b.dataset.address = c.address;
      b.textContent = c.label;
      b.title = c.address;
      b.addEventListener("click", () => onPick(c));
      container.appendChild(b);
    }
  };
  mk($("famous"), (c) => {
    if (state.mode === "battle") {
      $("battle-b").value = c.address;
      return;
    }
    openCity(c.address);
  });
  mk($("famous-a"), (c) => { $("battle-a").value = c.address; });
  mk($("famous-b"), (c) => { $("battle-b").value = c.address; });
}

function bindUi() {
  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => setMode(t.dataset.mode)));
  $("search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("addr-input").value;
    if (state.mode === "battle") {
      $("battle-a").value = v.trim();
      return;
    }
    openCity(v, { home: state.mode === "island" });
  });
  $("rot-left").addEventListener("click", () => rotate(-1));
  $("rot-right").addEventListener("click", () => rotate(1));
  $("zoom-in").addEventListener("click", () => setZoom(renderer.zoom * 1.15));
  $("zoom-out").addEventListener("click", () => setZoom(renderer.zoom / 1.15));
  $("inspector-close").addEventListener("click", () => { $("inspector").hidden = true; renderer.selected = null; });
  $("sound-btn").addEventListener("click", () => {
    state.progress.sound = !state.progress.sound;
    $("sound-btn").textContent = state.progress.sound ? "Sound: On" : "Sound: Off";
    $("sound-btn").setAttribute("aria-pressed", String(state.progress.sound));
    saveProgress();
    chime("harvest");
  });
  $("postcard-btn").addEventListener("click", () => {
    if (!state.city) return;
    const cv = drawIslandPostcard(state.city, renderer.theme, renderer.rot);
    downloadCanvas(cv, `wallet-world-${shortAddress(state.city.snapshot.address).replace("…", "-")}.png`);
  });
  $("share-btn").addEventListener("click", () => copyText(shareUrl()));
  $("battle-share-btn").addEventListener("click", () => copyText(shareUrl()));
  $("battle-start").addEventListener("click", () => startBattle($("battle-a").value, $("battle-b").value));
  $("battle-rematch").addEventListener("click", rematch);
  $("victory-rematch").addEventListener("click", rematch);
  $("victory-close").addEventListener("click", () => { $("victory").hidden = true; });
  $("battle-speed").addEventListener("click", () => {
    state.speed = state.speed === 1 ? 2 : 1;
    $("battle-speed").textContent = `Speed: ${state.speed}x`;
  });
  const card = () => {
    if (!state.battle) return;
    const cv = drawBattleCard(state.battle, renderer.theme);
    downloadCanvas(cv, "wallet-world-battle.png");
  };
  $("battle-card-btn").addEventListener("click", card);
  $("victory-card-btn").addEventListener("click", card);
  $("combat-explain").innerHTML = Object.values(COMBAT_EXPLAIN).map((t) => `<li>${t}</li>`).join("");
  $("rpc-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = $("rpc-input").value.trim();
    if (!/^https:\/\//.test(v)) { toast("RPC must start with https://"); return; }
    state.customRpc = v;
    try { localStorage.setItem(RPC_STORE, v); } catch { /* ignore */ }
    toast("Custom RPC saved");
    if (state.city) openCity(state.city.snapshot.address);
  });
  $("rpc-clear").addEventListener("click", () => {
    state.customRpc = "";
    $("rpc-input").value = "";
    try { localStorage.removeItem(RPC_STORE); } catch { /* ignore */ }
    toast("Using public RPC");
  });
  window.addEventListener("keydown", (e) => {
    if (e.target && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    if (state.mode === "battle") return;
    if (e.key === "q" || e.key === "Q") rotate(-1);
    if (e.key === "e" || e.key === "E") rotate(1);
    if (e.key === "+" || e.key === "=") setZoom(renderer.zoom * 1.15);
    if (e.key === "-" || e.key === "_") setZoom(renderer.zoom / 1.15);
  });
  bindCanvas();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.mode === "battle") {
    stepBattle(dt);
    renderer.renderBattleScene(dt);
  } else {
    supplyTimer += dt;
    if (supplyTimer > 3.2) {
      supplyTimer = 0;
      spawnSupplies();
    }
    moveSupplies(dt);
    renderer.renderIslandScene(dt);
  }
  requestAnimationFrame(loop);
}

async function boot() {
  loadProgress();
  try { state.customRpc = localStorage.getItem(RPC_STORE) || ""; $("rpc-input").value = state.customRpc; } catch { /* ignore */ }
  $("sound-btn").textContent = state.progress.sound ? "Sound: On" : "Sound: Off";
  if (!themeUnlocked(state.progress.theme, state.progress.xp)) state.progress.theme = "day";
  renderer.theme = state.progress.theme;
  renderGoals();
  try {
    const r = await fetch("data/showcase.json");
    state.showcase = await r.json();
  } catch {
    state.showcase = { cities: [] };
  }
  renderFamous();
  bindUi();
  const params = new URLSearchParams(location.search);
  const battle = params.get("battle");
  const wallet = params.get("wallet");
  const fallback = state.showcase.cities[0]?.address;
  if (battle && battle.includes(",")) {
    const [a, b] = battle.split(",");
    if (fallback) await openCity(fallback, { home: true, noUrl: true });
    $("battle-a").value = a;
    $("battle-b").value = b;
    setMode("battle", { noUrl: true });
    await startBattle(a, b);
  } else {
    const addr = wallet && isValidAddress(wallet) ? wallet : fallback;
    if (wallet && !isValidAddress(wallet)) banner("The wallet in the link is not a valid Solana address.", true);
    if (addr) await openCity(addr, { home: true });
    if (fallback) {
      $("battle-a").value = state.city ? state.city.snapshot.address : fallback;
      $("battle-b").value = state.showcase.cities[1]?.address || "";
    }
  }
  requestAnimationFrame(loop);
  window.__walletWorld = { state, renderer };
}

boot();
