// Wallet World core: address checks, on-chain metrics, island layout, tiers, badges and battles.
// Everything here is deterministic and works in the browser and in Node.

export const LAMPORTS_PER_SOL = 1_000_000_000;
export const SIG_LIMIT = 100;

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function decodeBase58(str) {
  if (typeof str !== "string" || str.length === 0) return null;
  const bytes = [0];
  for (const ch of str) {
    const v = B58.indexOf(ch);
    if (v < 0) return null;
    let carry = v;
    for (let j = 0; j < bytes.length; j++) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (let k = 0; k < str.length - 1 && str[k] === "1"; k++) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}

export function isValidAddress(str) {
  if (typeof str !== "string") return false;
  const s = str.trim();
  if (s.length < 32 || s.length > 44) return false;
  const d = decodeBase58(s);
  return !!d && d.length === 32;
}

export function shortAddress(a) {
  if (!a) return "";
  return a.length <= 12 ? a : a.slice(0, 4) + "…" + a.slice(-4);
}

export function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatSol(sol) {
  if (!isFinite(sol)) return "0";
  if (sol === 0) return "0";
  if (sol >= 1000) return sol.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (sol >= 1) return sol.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return sol.toLocaleString("en-US", { maximumFractionDigits: 6 });
}

export function formatInt(n) {
  return Math.round(n).toLocaleString("en-US");
}

export function formatDuration(sec) {
  if (sec == null || !isFinite(sec)) return "—";
  if (sec < 60) return Math.round(sec) + "s";
  if (sec < 3600) return Math.round(sec / 60) + " min";
  if (sec < 86400) return (sec / 3600).toFixed(1) + " h";
  return (sec / 86400).toFixed(1) + " days";
}

export function formatUtc(sec) {
  if (sec == null) return "—";
  return new Date(sec * 1000).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
}

export function normalizeSignatures(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, SIG_LIMIT).map((s) => ({
    slot: typeof s.slot === "number" ? s.slot : null,
    blockTime: typeof s.blockTime === "number" ? s.blockTime : null,
    err: s.err ? 1 : 0,
  }));
}

export function computeMetrics(snapshot) {
  const sigs = normalizeSignatures(snapshot.signatures);
  const txCount = sigs.length;
  const failed = sigs.filter((s) => s.err).length;
  const succeeded = txCount - failed;
  const times = sigs.map((s) => s.blockTime).filter((t) => typeof t === "number").sort((a, b) => a - b);
  const oldest = times.length ? times[0] : null;
  const newest = times.length ? times[times.length - 1] : null;
  const spanSec = oldest != null && newest != null ? newest - oldest : 0;
  // Tempo: transactions per day across the fetched window. Windows shorter than an hour
  // are scaled from one hour so a burst of activity does not explode to absurd rates.
  const tempoPerDay = txCount > 1 ? (txCount - 1) / (Math.max(spanSec, 3600) / 86400) : 0;
  const fetchedSec = snapshot.fetchedAt ? Math.floor(Date.parse(snapshot.fetchedAt) / 1000) : null;
  const ageSec = newest != null && fetchedSec != null ? Math.max(0, fetchedSec - newest) : null;
  let night = 0;
  let day = 0;
  for (const t of times) {
    const h = new Date(t * 1000).getUTCHours();
    if (h >= 20 || h < 6) night++;
    else day++;
  }
  const lamports = Number(snapshot.lamports) || 0;
  const acct = snapshot.account || { exists: lamports > 0 };
  return {
    address: snapshot.address,
    lamports,
    sol: lamports / LAMPORTS_PER_SOL,
    exists: acct.exists !== false,
    executable: !!acct.executable,
    owner: acct.owner || null,
    txCount,
    succeeded,
    failed,
    successRate: txCount ? succeeded / txCount : null,
    oldest,
    newest,
    spanSec,
    tempoPerDay,
    ageSec,
    night,
    day,
    nightShare: times.length ? night / times.length : 0,
    slot: snapshot.slot ?? null,
    fetchedAt: snapshot.fetchedAt ?? null,
  };
}

export const TIERS = [
  { name: "Castaway Raft", min: 0 },
  { name: "Fishing Village", min: 14 },
  { name: "Harbor Town", min: 28 },
  { name: "Trade Port", min: 42 },
  { name: "Neon Metropolis", min: 56 },
  { name: "Solana Citadel", min: 70 },
  { name: "Whale Empire", min: 84 },
];

export function prosperity(m) {
  const wealth = Math.min(1, Math.log10(m.sol + 1) / 4);
  const activity = Math.min(1, m.txCount / SIG_LIMIT);
  const tempo = Math.min(1, Math.log10(m.tempoPerDay + 1) / 5);
  return Math.round((0.5 * wealth + 0.32 * activity + 0.18 * tempo) * 1000) / 10;
}

export function tierFor(m) {
  const score = prosperity(m);
  let idx = 0;
  for (let i = 0; i < TIERS.length; i++) if (score >= TIERS[i].min) idx = i;
  const next = TIERS[idx + 1] || null;
  const progress = next ? Math.max(0, Math.min(1, (score - TIERS[idx].min) / (next.min - TIERS[idx].min))) : 1;
  return { index: idx, level: idx + 1, name: TIERS[idx].name, score, next: next ? next.name : null, nextMin: next ? next.min : null, progress };
}

export const GRID = 15;

export const BUILDING_INFO = {
  citadel: { name: "Citadel & Treasury", stat: "SOL balance" },
  pier: { name: "Harbor Pier", stat: "SOL balance" },
  tower: { name: "City Tower", stat: "Recent transactions" },
  house: { name: "House", stat: "Recent transactions" },
  market: { name: "Market Stall", stat: "Recent transactions" },
  bridge: { name: "Bridge", stat: "Recent transactions" },
  shield: { name: "Shield Pylon", stat: "Transaction success rate" },
  workshop: { name: "Repair Workshop", stat: "Transaction success rate" },
  crane: { name: "Repair Crane", stat: "Transaction success rate" },
  spire: { name: "Speed Spire", stat: "Activity tempo" },
  lighthouse: { name: "Lighthouse", stat: "Activity tempo" },
  tree: { name: "Palm Tree", stat: "Address seed" },
  pine: { name: "Pine Tree", stat: "Address seed" },
  rock: { name: "Rocks", stat: "Address seed" },
  raft: { name: "Castaway Raft", stat: "Recent transactions" },
};

function tileNoise(seed, x, y) {
  let h = seed ^ Math.imul(x + 101, 0x27d4eb2d) ^ Math.imul(y + 37, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function generateIsland(address, m) {
  const seed = hashString(address);
  const rnd = mulberry32(seed);
  const N = GRID;
  const c = (N - 1) / 2;
  const p1 = rnd() * Math.PI * 2;
  const p2 = rnd() * Math.PI * 2;
  const p3 = rnd() * Math.PI * 2;
  const a1 = 0.08 + rnd() * 0.08;
  const a2 = 0.04 + rnd() * 0.06;
  const a3 = 0.02 + rnd() * 0.04;
  const baseR = 5.6;
  const tiles = [];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x - c;
      const dy = y - c;
      const d = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const r = baseR * (1 + a1 * Math.sin(2 * ang + p1) + a2 * Math.sin(3 * ang + p2) + a3 * Math.sin(5 * ang + p3));
      const edge = r - d + (tileNoise(seed, x, y) - 0.5) * 0.7;
      let kind = "sea";
      if (edge > 1.25) kind = "grass";
      else if (edge > 0.35) kind = "sand";
      else if (edge > -0.25) kind = "shore";
      tiles.push({ x, y, kind, land: kind === "grass" || kind === "sand", dist: d, edge });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? null : tiles[y * N + x]);
  const seen = new Set();
  const stack = [[Math.round(c), Math.round(c)]];
  while (stack.length) {
    const [x, y] = stack.pop();
    const t = at(x, y);
    if (!t || !t.land || seen.has(y * N + x)) continue;
    seen.add(y * N + x);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  for (const t of tiles) {
    if (t.land && !seen.has(t.y * N + t.x)) {
      t.land = false;
      t.kind = "shore";
    }
  }

  const occupied = new Set();
  const key = (x, y) => y * N + x;
  const buildings = [];
  const place = (type, x, y, extra = {}) => {
    occupied.add(key(x, y));
    const b = { id: type + "-" + buildings.length, type, x, y, ...extra };
    buildings.push(b);
    return b;
  };
  const free = (x, y) => {
    const t = at(x, y);
    return !!t && t.land && !occupied.has(key(x, y));
  };

  const cx = Math.round(c);
  const cy = Math.round(c);

  const sol = m.sol;
  const citadelLevel = sol <= 0 ? 0 : Math.max(1, Math.min(6, Math.floor(Math.log10(sol * 10 + 1) * 1.6)));
  place("citadel", cx, cy, { level: citadelLevel, h: 1.2 + citadelLevel * 0.75 });
  occupied.add(key(cx + 1, cy));
  occupied.add(key(cx, cy + 1));
  occupied.add(key(cx + 1, cy + 1));

  const pierCount = sol >= 1000 ? 3 : sol >= 50 ? 2 : sol >= 1 ? 1 : 0;
  const coastAt = (py) => {
    let sx = cx;
    for (let x = cx; x < N; x++) {
      const t = at(x, py);
      if (t && t.land) sx = x;
    }
    return sx;
  };
  const harbor = { x: coastAt(cy + 2), y: cy + 2 };
  const piers = [];
  const pierRows = [cy + 1, cy + 3, cy - 1];
  for (let i = 0; i < pierCount; i++) {
    const py = pierRows[i];
    const sx = coastAt(py);
    piers.push({ x: sx, y: py, len: 2 });
  }

  let lightSpot = null;
  let bestScore = -Infinity;
  for (const t of tiles) {
    if (!t.land || occupied.has(key(t.x, t.y))) continue;
    const score = -(t.x - cx) - (t.y - cy) * 0.6 + (t.kind === "sand" ? 0.3 : 0);
    if (score > bestScore) {
      bestScore = score;
      lightSpot = t;
    }
  }
  const tempo = m.tempoPerDay;
  const beamSpeed = 0.25 + Math.min(1.6, Math.log10(tempo + 1) * 0.28);
  if (lightSpot) place("lighthouse", lightSpot.x, lightSpot.y, { h: 3.2, beamSpeed });

  const spireCount = tempo <= 0 ? 0 : Math.min(4, 1 + Math.floor(Math.log10(tempo + 1)));
  const spireSpots = [[cx + 2, cy - 2], [cx - 2, cy + 2], [cx + 3, cy + 1], [cx - 1, cy + 3], [cx - 3, cy - 1], [cx + 1, cy - 3]];
  let spiresPlaced = 0;
  for (const [x, y] of spireSpots) {
    if (spiresPlaced >= spireCount) break;
    if (free(x, y)) {
      place("spire", x, y, { h: 2.6 + rnd() * 1.2 });
      spiresPlaced++;
    }
  }

  const sr = m.successRate;
  let shieldCount = 0;
  let repairCount = 0;
  if (m.txCount > 0 && sr != null) {
    if (sr >= 0.95) shieldCount = 6;
    else if (sr >= 0.85) shieldCount = 4;
    else if (sr >= 0.7) shieldCount = 3;
    else if (sr >= 0.5) {
      shieldCount = 2;
      repairCount = 2;
    } else repairCount = 4;
  }
  const ring = tiles.filter((t) => t.land && t.kind === "sand" && !occupied.has(key(t.x, t.y)));
  ring.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const pickEven = (arr, n, offset) => {
    const out = [];
    if (!arr.length || n <= 0) return out;
    for (let i = 0; i < n; i++) {
      const idx = Math.floor(((i + offset) * arr.length) / n) % arr.length;
      if (!out.includes(arr[idx])) out.push(arr[idx]);
    }
    return out;
  };
  for (const t of pickEven(ring, shieldCount, 0.2)) {
    if (free(t.x, t.y)) place("shield", t.x, t.y, { h: 1.6, intact: sr >= 0.85 });
  }
  const inner = tiles.filter((t) => t.land && t.kind === "grass" && !occupied.has(key(t.x, t.y)) && t.dist > 3.2);
  inner.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  let ri = 0;
  for (const t of pickEven(inner, repairCount, 0.5)) {
    if (!free(t.x, t.y)) continue;
    place(ri++ % 2 === 1 ? "crane" : "workshop", t.x, t.y, { h: 1.1 });
  }

  const tx = m.txCount;
  const towerCount = tx >= 90 ? 7 : tx >= 60 ? 5 : tx >= 30 ? 3 : tx >= 10 ? 1 : 0;
  const houseCount = tx === 0 ? 0 : Math.min(16, Math.ceil(tx / 6));
  const marketCount = tx >= 50 ? 3 : tx >= 15 ? 2 : tx >= 3 ? 1 : 0;
  const bridge = tx >= 40;

  const lots = tiles.filter((t) => t.land && !occupied.has(key(t.x, t.y)));
  for (let i = lots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [lots[i], lots[j]] = [lots[j], lots[i]];
  }
  const takeLot = (pred) => lots.find((t) => !occupied.has(key(t.x, t.y)) && pred(t)) || null;
  for (let i = 0; i < towerCount; i++) {
    const t = takeLot((q) => q.kind === "grass" && q.dist < 4.6) || takeLot((q) => q.kind === "grass");
    if (!t) break;
    place("tower", t.x, t.y, { h: 2.2 + rnd() * 2.6 + (tx / 100) * 1.4, variant: Math.floor(rnd() * 3) });
  }
  for (let i = 0; i < marketCount; i++) {
    const t = takeLot((q) => q.dist < 4.8);
    if (!t) break;
    place("market", t.x, t.y, { h: 0.7, variant: Math.floor(rnd() * 3) });
  }
  for (let i = 0; i < houseCount; i++) {
    const t = takeLot(() => true);
    if (!t) break;
    place("house", t.x, t.y, { h: 0.8 + rnd() * 0.5, variant: Math.floor(rnd() * 4) });
  }
  if (bridge) {
    const t = takeLot((q) => q.kind === "sand");
    if (t) place("bridge", t.x, t.y, { h: 0.4 });
  }
  if (tx === 0) {
    const t = takeLot((q) => q.kind === "sand") || takeLot(() => true);
    if (t) place("raft", t.x, t.y, { h: 0.3 });
  }

  const treeCount = 5 + Math.floor(rnd() * 6);
  const pine = rnd() < 0.35;
  for (let i = 0; i < treeCount; i++) {
    const t = takeLot(() => true);
    if (!t) break;
    place(pine && rnd() < 0.7 ? "pine" : "tree", t.x, t.y, { h: 1 + rnd() * 0.6, variant: rnd() });
  }
  const rockCount = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < rockCount; i++) {
    const t = takeLot((q) => q.kind === "sand") || takeLot(() => true);
    if (!t) break;
    place("rock", t.x, t.y, { h: 0.4 + rnd() * 0.4, variant: rnd() });
  }

  const hue = Math.floor(rnd() * 360);
  const landCount = tiles.filter((t) => t.land).length;

  return {
    address, seed, size: N, tiles, buildings, piers, harbor, hue,
    citadelLevel, pierCount, towerCount, houseCount, marketCount, shieldCount, repairCount,
    spireCount: spiresPlaced, beamSpeed, bridge, landCount,
  };
}

export function buildingExplanation(b, m) {
  const info = BUILDING_INFO[b.type] || { name: b.type, stat: "Address seed" };
  const pct = m.successRate == null ? "no data" : (m.successRate * 100).toFixed(1) + "%";
  const lines = {
    citadel: `The citadel grows with the SOL balance. This account holds ${formatSol(m.sol)} SOL, so its citadel is level ${b.level} of 6.`,
    pier: `Harbor piers grow with the SOL balance. This account holds ${formatSol(m.sol)} SOL.`,
    tower: `Towers come from recent activity: ${m.txCount} of the latest ${SIG_LIMIT} transactions were found for this address.`,
    house: `Houses come from recent activity: ${m.txCount} of the latest ${SIG_LIMIT} transactions were found for this address.`,
    market: `Market stalls come from recent activity: ${m.txCount} recent transactions were found.`,
    bridge: `Bridges appear once an address has 40 or more recent transactions. This one has ${m.txCount}.`,
    raft: `No recent transactions were found for this address, so a castaway raft sits on the beach.`,
    shield: `Shield pylons come from the success rate: ${pct} of the recent transactions succeeded (${m.failed} failed).`,
    workshop: `Repair workshops appear when many recent transactions failed. Success rate: ${pct} (${m.failed} failed).`,
    crane: `Repair cranes appear when many recent transactions failed. Success rate: ${pct} (${m.failed} failed).`,
    spire: `Speed spires come from activity tempo: about ${formatInt(m.tempoPerDay)} transactions per day across the fetched window.`,
    lighthouse: `The lighthouse beam spins faster when the address is busier: about ${formatInt(m.tempoPerDay)} transactions per day across the fetched window.`,
    tree: `Trees, rocks and the coastline shape come from the address itself, so every address gets its own island.`,
    pine: `Trees, rocks and the coastline shape come from the address itself, so every address gets its own island.`,
    rock: `Rocks and the coastline shape come from the address itself, so every address gets its own island.`,
  };
  return { name: info.name, stat: info.stat, text: lines[b.type] || info.name };
}

export function profileBars(m) {
  const wealth = Math.min(100, (Math.log10(m.sol + 1) / 4) * 100);
  const activity = Math.min(100, (m.txCount / SIG_LIMIT) * 100);
  const defense = m.successRate == null ? 0 : m.successRate * 100;
  const tempo = Math.min(100, (Math.log10(m.tempoPerDay + 1) / 5) * 100);
  return { economy: Math.round(wealth), power: Math.round(activity), defense: Math.round(defense), speed: Math.round(tempo) };
}

export const THEMES = [
  { id: "day", name: "Daylight", xp: 0 },
  { id: "sunset", name: "Sunset", xp: 50 },
  { id: "neon", name: "Neon Night", xp: 120 },
  { id: "frost", name: "Arctic Frost", xp: 200 },
];

export const HARVEST_XP = 15;

export const BADGES = [
  { id: "landfall", name: "First Landfall", desc: "Open any island.", kind: "chain" },
  { id: "vault", name: "SOL Vault", desc: "Visit a city holding at least 10 SOL.", kind: "chain" },
  { id: "harbor", name: "Active Harbor", desc: "Visit a city with 50 or more recent transactions.", kind: "chain" },
  { id: "clean", name: "Clean Execution", desc: "Visit a city with 10+ recent transactions and a 95%+ success rate.", kind: "chain" },
  { id: "whale", name: "Whale Sighting", desc: "Visit a city holding at least 1,000 SOL.", kind: "chain" },
  { id: "scout", name: "Scout 3 Cities", desc: "Visit 3 different addresses.", kind: "play" },
  { id: "clash", name: "Win Your First Clash", desc: "Win a City vs City battle.", kind: "play" },
  { id: "harvest", name: "Harvest 5 Supply Boats", desc: "Collect 5 supply boats or golden buoys.", kind: "play" },
];

export function freshProgress() {
  return { xp: 0, visited: [], harvested: 0, wins: 0, battles: 0, badges: [], sound: false, theme: "day" };
}

export function evaluateBadges(progress, seenMetrics) {
  const earned = new Set(progress.badges || []);
  const seen = seenMetrics || [];
  if ((progress.visited || []).length > 0) earned.add("landfall");
  if (seen.some((m) => m.sol >= 10)) earned.add("vault");
  if (seen.some((m) => m.txCount >= 50)) earned.add("harbor");
  if (seen.some((m) => m.txCount >= 10 && m.successRate != null && m.successRate >= 0.95)) earned.add("clean");
  if (seen.some((m) => m.sol >= 1000)) earned.add("whale");
  if ((progress.visited || []).length >= 3) earned.add("scout");
  if ((progress.wins || 0) >= 1) earned.add("clash");
  if ((progress.harvested || 0) >= 5) earned.add("harvest");
  return BADGES.filter((b) => earned.has(b.id)).map((b) => b.id);
}

export function themeUnlocked(themeId, xp) {
  const t = THEMES.find((x) => x.id === themeId);
  return !!t && xp >= t.xp;
}

export function combatStats(m) {
  const solidity = m.exists ? (m.executable ? 6 : 3) : 0;
  const hp = Math.round(70 + 36 * Math.log10(m.sol * 10 + 1) + solidity);
  const tempoBoost = Math.min(24, Math.log10(m.tempoPerDay + 1) * 5.2);
  const atk = Math.round(12 + m.txCount * 0.42 + tempoBoost);
  const rate = m.successRate == null ? 0.5 : m.successRate;
  const def = Math.round(10 + rate * 38);
  const ageH = m.ageSec == null ? 24 * 60 : m.ageSec / 3600;
  const spd = Math.round(10 + 48 / (1 + ageH / 4) + Math.min(18, Math.log10(m.tempoPerDay + 1) * 3.6));
  return { hp, atk, def, spd };
}

export const COMBAT_EXPLAIN = {
  hp: "HP (Fortress): grows with the SOL balance on a log scale, plus a little if the account exists on-chain.",
  atk: "ATK (Cannon): grows with the number of recent transactions and how fast they came in.",
  def: "DEF (Shield): grows with the share of recent transactions that succeeded.",
  spd: "SPD (Initiative): grows when the latest transaction is recent, plus a little from tempo.",
};

export function simulateBattle(a, b) {
  const sa = combatStats(a.metrics);
  const sb = combatStats(b.metrics);
  const seed = hashString([a.address, b.address, a.metrics.slot ?? "", b.metrics.slot ?? ""].join("|"));
  const rnd = mulberry32(seed);
  const fighters = [
    { side: "A", name: a.name, address: a.address, stats: sa, hp: sa.hp, maxHp: sa.hp },
    { side: "B", name: b.name, address: b.address, stats: sb, hp: sb.hp, maxHp: sb.hp },
  ];
  const log = [];
  let round = 0;
  const maxRounds = 40;
  const order = () => {
    if (fighters[0].stats.spd > fighters[1].stats.spd) return [0, 1];
    if (fighters[1].stats.spd > fighters[0].stats.spd) return [1, 0];
    return rnd() < 0.5 ? [0, 1] : [1, 0];
  };
  while (fighters[0].hp > 0 && fighters[1].hp > 0 && round < maxRounds) {
    round++;
    for (const i of order()) {
      const me = fighters[i];
      const foe = fighters[1 - i];
      if (me.hp <= 0 || foe.hp <= 0) break;
      const critChance = 0.08 + me.stats.spd / 500;
      const crit = rnd() < critChance;
      const variance = 0.85 + rnd() * 0.3;
      const raw = me.stats.atk * variance * (crit ? 1.7 : 1);
      const mitigation = foe.stats.def / (foe.stats.def + 45);
      const dmg = Math.max(1, Math.round(raw * (1 - mitigation)));
      foe.hp = Math.max(0, foe.hp - dmg);
      log.push({ round, from: me.side, to: foe.side, dmg, crit, hpLeft: foe.hp, maxHp: foe.maxHp });
    }
  }
  let winner;
  const bothUp = fighters[0].hp > 0 && fighters[1].hp > 0;
  if (fighters[0].hp <= 0 && fighters[1].hp <= 0) winner = "draw";
  else if (fighters[1].hp <= 0) winner = "A";
  else if (fighters[0].hp <= 0) winner = "B";
  else {
    const ra = fighters[0].hp / fighters[0].maxHp;
    const rb = fighters[1].hp / fighters[1].maxHp;
    winner = ra === rb ? "draw" : ra > rb ? "A" : "B";
  }
  return {
    seed,
    fighters: fighters.map((f) => ({ side: f.side, name: f.name, address: f.address, stats: f.stats, maxHp: f.maxHp, hp: f.hp })),
    log,
    rounds: round,
    winner,
    decidedByHp: bothUp,
  };
}
