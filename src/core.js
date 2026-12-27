// Pure game logic for Wallet World v2. Zero external dependencies, deterministic, testable.

const BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const BASE58_MAP = new Map([...BASE58_ALPHABET].map((c, i) => [c, i]));
const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

export function isValidAddress(str) {
  if (typeof str !== "string") return false;
  const s = str.trim();
  if (s.length < 32 || s.length > 44) return false;
  const bytes = [0];
  for (let i = 0; i < s.length; i++) {
    const val = BASE58_MAP.get(s[i]);
    if (val === undefined) return false;
    let carry = val;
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
  let leadingZeros = 0;
  for (let i = 0; i < s.length && s[i] === "1"; i++) leadingZeros++;
  const totalBytes = leadingZeros + bytes.length - (bytes.length === 1 && bytes[0] === 0 ? 1 : 0);
  return totalBytes === 32;
}

export function shortAddress(addr) {
  if (!addr || typeof addr !== "string") return "";
  const s = addr.trim();
  if (s.length <= 12) return s;
  return s.slice(0, 4) + "…" + s.slice(-4);
}

export function hashAddress(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeSignatures(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 100).map((s) => ({
    slot: typeof s.slot === "number" ? s.slot : 0,
    blockTime: typeof s.blockTime === "number" ? s.blockTime : null,
    err: s.err ? 1 : 0,
  }));
}

export const TIERS = [
  { id: "raft", name: "Castaway Raft", minScore: 0 },
  { id: "cove", name: "Quiet Cove", minScore: 15 },
  { id: "outpost", name: "Harbor Outpost", minScore: 30 },
  { id: "town", name: "Trading Town", minScore: 46 },
  { id: "port", name: "Bustling Port", minScore: 62 },
  { id: "metropolis", name: "Neon Metropolis", minScore: 76 },
  { id: "citadel", name: "Whale Citadel", minScore: 90 },
];

export const ARCHETYPES = {
  "program-titan": {
    id: "program-titan",
    name: "On-Chain Program Titan",
    shortName: "Program Titan",
    badge: "On-Chain Program",
    tagline: "Executable Solana protocol core with orbital relay spires",
    paletteHint: "obsidian-cyan",
  },
  "whale-palace": {
    id: "whale-palace",
    name: "Whale Palace",
    shortName: "Whale Palace",
    badge: "Treasury Fortress",
    tagline: "Terraced golden dome acropolis guarded by twin lighthouses",
    paletteHint: "marble-gold",
  },
  "defi-citadel": {
    id: "defi-citadel",
    name: "DeFi Citadel",
    shortName: "DeFi Citadel",
    badge: "Active Metropolis",
    tagline: "Canal-cut skyline of bevelled towers, arched bridges and shipping cranes",
    paletteHint: "glass-azure",
  },
  "harbor-outpost": {
    id: "harbor-outpost",
    name: "Trader Cove",
    shortName: "Trader Cove",
    badge: "Coastal Harbor",
    tagline: "Terraced stone quay, terracotta roofs, striped markets and moored skiffs",
    paletteHint: "terracotta-teal",
  },
  "castaway-raft": {
    id: "castaway-raft",
    name: "Castaway Raft",
    shortName: "Castaway Raft",
    badge: "Empty Lagoon",
    tagline: "Weathered driftwood raft, glowing ship lantern and a calm turquoise lagoon",
    paletteHint: "driftwood-lagoon",
  },
};

export function tierFor(score) {
  let idx = 0;
  for (let i = 0; i < TIERS.length; i++) {
    if (score >= TIERS[i].minScore) idx = i;
  }
  const current = TIERS[idx];
  const next = TIERS[idx + 1] || null;
  const progress = next
    ? Math.max(0, Math.min(1, (score - current.minScore) / (next.minScore - current.minScore)))
    : 1;
  return { ...current, index: idx, next, progress };
}

export function detectAccountKind(account) {
  if (!account) return { kind: "wallet", label: "Wallet" };
  if (account.executable) return { kind: "program", label: "On-Chain Program" };
  if (account.owner === TOKEN_PROGRAM_ID && account.space === 82) {
    return { kind: "mint", label: "Token Mint" };
  }
  if (account.owner === TOKEN_PROGRAM_ID && account.space === 165) {
    return { kind: "vault", label: "Token Vault" };
  }
  if (account.owner && account.owner !== "11111111111111111111111111111111" && account.exists) {
    return { kind: "pda", label: "Program Account" };
  }
  return { kind: "wallet", label: "Wallet" };
}

export function classifyArchetype({ sol, txCount, accountKind }) {
  if (accountKind === "program") return ARCHETYPES["program-titan"];
  if (sol < 0.01 && txCount < 3) return ARCHETYPES["castaway-raft"];
  if (sol >= 500) return ARCHETYPES["whale-palace"];
  if (txCount >= 40 && (sol >= 5 || accountKind === "mint")) return ARCHETYPES["defi-citadel"];
  return ARCHETYPES["harbor-outpost"];
}

function buildArchetypeTitle({ archetype, accountKind, sol, txCount, successRate, tempoUnit }) {
  if (accountKind === "program") {
    return tempoUnit === "min" ? "High-Frequency Program" : "On-Chain Program Titan";
  }
  if (accountKind === "mint") return "Token Mint Metropolis";
  if (accountKind === "vault") return sol >= 100 ? "Fortified Token Vault" : "Token Vault Outpost";
  if (archetype.id === "castaway-raft") return "Drifting Castaway";
  if (archetype.id === "whale-palace") return txCount >= 40 ? "Active Whale Citadel" : "Whale Treasury Palace";
  if (archetype.id === "defi-citadel") return successRate >= 0.94 ? "Precision DeFi Citadel" : "High-Tempo DeFi Hub";
  if (txCount >= 20) return "Active Trader Cove";
  return "Coastal Harbor Outpost";
}

function formatCompactRate(n) {
  if (n >= 10000) return Math.round(n / 1000) + "k";
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return Math.round(n).toLocaleString("en-US");
}

export function computeMetrics(snapshot) {
  const lamports = Math.max(0, Number(snapshot?.lamports) || 0);
  const sol = lamports / 1e9;
  const sigs = normalizeSignatures(snapshot?.signatures || []);
  const txCount = sigs.length;
  let failed = 0;
  const times = [];
  for (const s of sigs) {
    if (s.err) failed++;
    if (typeof s.blockTime === "number" && s.blockTime > 0) times.push(s.blockTime);
  }
  const succeeded = txCount - failed;
  const successRate = txCount > 0 ? succeeded / txCount : 1;

  // Honest tempo calculation — never artificially cap burst programs at ~2,376/day
  let spanSeconds = 0;
  let tempoPerDay = 0;
  let tempoRate = 0;
  let tempoUnit = "day";
  let tempoDisplay = "Quiet";
  let tempoDetail = txCount === 0 ? "No recent transactions" : txCount === 1 ? "1 recent transaction" : "";

  if (times.length >= 2) {
    const newest = Math.max(...times);
    const oldest = Math.min(...times);
    spanSeconds = Math.max(1, newest - oldest);
    const txPerSec = txCount / spanSeconds;
    tempoPerDay = txPerSec * 86400;

    if (spanSeconds < 60) {
      tempoUnit = "min";
      tempoRate = Math.round(txPerSec * 60);
      tempoDisplay = "~" + formatCompactRate(tempoRate) + " / min";
      tempoDetail = txCount + " txs in " + spanSeconds + "s";
    } else if (spanSeconds < 3600) {
      tempoUnit = "hr";
      tempoRate = Math.round(txPerSec * 3600);
      tempoDisplay = "~" + formatCompactRate(tempoRate) + " / hr";
      const mins = Math.max(1, Math.round(spanSeconds / 60));
      tempoDetail = txCount + " txs in " + mins + "m";
    } else {
      tempoUnit = "day";
      tempoRate = Math.round(tempoPerDay);
      if (tempoPerDay < 1) {
        tempoDisplay = "< 1 / day";
      } else {
        tempoDisplay = "~" + formatCompactRate(tempoPerDay) + " / day";
      }
      const days = spanSeconds / 86400;
      tempoDetail = days >= 2
        ? txCount + " txs over " + Math.round(days) + "d"
        : txCount + " txs in " + Math.max(1, Math.round(spanSeconds / 3600)) + "h";
    }
  } else if (txCount === 1) {
    tempoPerDay = 0.2;
    tempoDisplay = "1 recent tx";
  }

  const lastActivityTime = times.length > 0 ? Math.max(...times) : null;
  const { kind: accountKind, label: accountKindLabel } = detectAccountKind(snapshot?.account);
  const executable = accountKind === "program";
  const tokenCount = typeof snapshot?.tokenCount === "number" ? snapshot.tokenCount : null;

  // Score (0..100) from real on-chain balance, activity, tempo, and execution cleanliness
  const solScore = Math.min(40, Math.log10(sol + 1) * 12.2);
  const txScore = Math.min(28, (txCount / 100) * 28);
  const tempoScore = tempoPerDay > 0 ? Math.min(18, Math.log10(tempoPerDay + 1) * 4.5) : 0;
  const cleanScore = txCount > 0 ? successRate * 14 : 6;
  const score = Math.round(Math.max(0, Math.min(100, solScore + txScore + tempoScore + cleanScore)));

  const tier = tierFor(score);
  const archetype = classifyArchetype({ sol, txCount, accountKind });
  const archetypeTitle = buildArchetypeTitle({ archetype, accountKind, sol, txCount, successRate, tempoUnit });

  return {
    lamports,
    sol,
    txCount,
    succeeded,
    failed,
    successRate,
    spanSeconds,
    tempoPerDay,
    tempoRate,
    tempoUnit,
    tempoDisplay,
    tempoDetail,
    lastActivityTime,
    executable,
    accountKind,
    accountKindLabel,
    tokenCount,
    score,
    tier,
    archetype,
    archetypeTitle,
  };
}

export function combatStats(metrics) {
  const solFactor = Math.log10(metrics.sol + 1);
  const hp = Math.round(140 + solFactor * 62 + metrics.txCount * 0.55);
  const atk = Math.round(16 + (metrics.txCount / 100) * 22 + Math.min(18, Math.log10(metrics.tempoPerDay + 1) * 4.2));
  const def = Math.round(10 + metrics.successRate * 24 + Math.min(14, solFactor * 3.4));
  const spd = Math.round(14 + Math.min(34, Math.log10(metrics.tempoPerDay + 1) * 8.2) + (metrics.executable ? 8 : 0));
  const eco = Math.round(Math.min(99, solFactor * 22 + (metrics.tokenCount ? Math.min(15, metrics.tokenCount) : 0)));
  const power = Math.round(hp * 0.25 + atk * 1.8 + def * 1.5 + spd * 1.4);
  return { hp, atk, def, spd, eco, power };
}

export function generateIsland(address, metrics) {
  const seed = hashAddress(address || "wallet-world");
  const rng = mulberry32(seed);
  const size = 11;
  const cx = 5;
  const cy = 5;
  const archId = metrics.archetype?.id || "harbor-outpost";

  // Build sculpted terrain grid with elevation & archetype-specific silhouette
  const tiles = [];
  const radiusBase =
    archId === "castaway-raft" ? 1.85 :
    archId === "program-titan" ? 4.25 :
    archId === "whale-palace" ? 4.55 :
    archId === "defi-citadel" ? 4.45 :
    Math.max(3.3, Math.min(4.35, 3.2 + metrics.score * 0.012));

  // Precompute angular noise harmonics for organic coastline
  const phase1 = rng() * Math.PI * 2;
  const phase2 = rng() * Math.PI * 2;
  const phase3 = rng() * Math.PI * 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      let land = false;
      let kind = "water";
      let elevation = 0;

      if (archId === "castaway-raft") {
        // Compact 3x3 driftwood raft deck centered at (5,5)
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
          land = true;
          kind = "raft";
          elevation = 0.65;
        } else if (dist <= 2.9) {
          kind = "shallows";
        }
      } else if (archId === "program-titan") {
        // Crisp octagonal/hexagonal obsidian protocol platform
        const octDist = Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.72);
        if (octDist <= 3.6) {
          land = true;
          elevation = octDist <= 1.55 ? 2.4 : octDist <= 2.75 ? 1.5 : 0.9;
          kind = octDist <= 1.55 ? "core-pad" : octDist <= 2.75 ? "circuit" : "obsidian";
        } else if (octDist <= 4.35) {
          kind = "shallows";
        }
      } else if (archId === "whale-palace") {
        // Grand symmetrical terraced marble fortress with subtle natural cove
        const wobble = Math.sin(angle * 4 + phase1) * 0.24 + Math.cos(angle * 2 + phase2) * 0.18;
        const limit = radiusBase + wobble;
        if (dist <= limit) {
          land = true;
          if (dist <= 1.75) {
            elevation = 2.6;
            kind = "marble";
          } else if (dist <= 3.25) {
            elevation = 1.6;
            kind = "terrace";
          } else {
            elevation = 0.85;
            kind = "sand";
          }
        } else if (dist <= limit + 0.9) {
          kind = "shallows";
        }
      } else {
        // Organic coastal island for DeFi Citadel & Trader Cove
        const wobble =
          Math.sin(angle * 2 + phase1) * 0.42 +
          Math.cos(angle * 3 + phase2) * 0.32 +
          Math.sin(angle * 5 + phase3) * 0.18;
        const limit = radiusBase + wobble;
        if (dist <= limit) {
          land = true;
          if (dist <= 1.85) {
            elevation = 2.25;
            kind = archId === "defi-citadel" ? "marble" : "grass";
          } else if (dist <= limit - 0.9) {
            elevation = 1.35;
            kind = "grass";
          } else {
            elevation = 0.78;
            kind = "sand";
          }
        } else if (dist <= limit + 0.95) {
          kind = "shallows";
        }
      }
      tiles.push({ x, y, land, kind, elevation, canal: false });
    }
  }

  const tileAt = (x, y) => (x >= 0 && y >= 0 && x < size && y < size ? tiles[y * size + x] : null);

  // Carve a genuine inland canal for DeFi Citadel (cutting through lower terrace, leaving center intact)
  const canalTiles = [];
  if (archId === "defi-citadel") {
    const canalRow = rng() > 0.5 ? 7 : 3;
    for (let x = 1; x < size - 1; x++) {
      const t = tileAt(x, canalRow);
      if (t && t.land && !(x === cx && canalRow === cy)) {
        // Keep canal inside island & connected to sea
        t.land = false;
        t.kind = "canal";
        t.elevation = 0.15;
        t.canal = true;
        canalTiles.push({ x, y: canalRow });
      }
    }
  }

  // Ensure center tile is always land
  const center = tileAt(cx, cy);
  if (center && !center.land) {
    center.land = true;
    center.kind = "plaza";
    center.elevation = 2;
  }

  const occupied = new Set();
  const buildings = [];
  const mark = (x, y) => occupied.add(y * size + x);
  const isFreeLand = (x, y) => {
    const t = tileAt(x, y);
    return !!(t && t.land && !occupied.has(y * size + x));
  };

  const landTiles = tiles.filter((t) => t.land);
  const coastTiles = landTiles.filter((t) => {
    return (
      !tileAt(t.x + 1, t.y)?.land ||
      !tileAt(t.x - 1, t.y)?.land ||
      !tileAt(t.x, t.y + 1)?.land ||
      !tileAt(t.x, t.y - 1)?.land
    );
  });

  // 1. Primary Landmark Citadel at center
  const citadelLevel = Math.max(1, Math.min(6, Math.floor(Math.log10(metrics.sol + 1) * 1.45) + 1));
  const citadelTitle =
    archId === "program-titan" ? "Protocol Reactor Core" :
    archId === "whale-palace" ? "Golden Treasury Dome" :
    archId === "castaway-raft" ? "Castaway Lantern Mast" :
    archId === "defi-citadel" ? "Apex Spire Citadel" :
    "Harbor Citadel";
  const citadelStat =
    archId === "program-titan"
      ? "Executable On-Chain Program"
      : metrics.sol.toFixed(metrics.sol >= 10 ? 1 : 3) + " SOL balance";
  const citadelDesc =
    archId === "program-titan"
      ? "An executable Solana program on mainnet — its pulsing orbital monolith reflects live protocol execution rather than a personal wallet."
      : archId === "castaway-raft"
      ? "This address holds minimal SOL right now, keeping it as a peaceful driftwood raft floating in the lagoon."
      : "Scaled directly from this address's " + metrics.sol.toFixed(2) + " SOL balance (Level " + citadelLevel + "/6).";

  buildings.push({
    id: "citadel",
    type: "citadel",
    style: archId,
    x: cx,
    y: cy,
    level: citadelLevel,
    name: citadelTitle,
    stat: citadelStat,
    desc: citadelDesc,
  });
  mark(cx, cy);

  // 2. Lighthouse(s) on outer coast
  const pickCoast = (preferFarFrom = null) => {
    const candidates = coastTiles.filter((t) => isFreeLand(t.x, t.y));
    if (!candidates.length) return null;
    candidates.sort((a, b) => {
      const da = preferFarFrom ? Math.hypot(a.x - preferFarFrom.x, a.y - preferFarFrom.y) : Math.hypot(a.x - cx, a.y - cy);
      const db = preferFarFrom ? Math.hypot(b.x - preferFarFrom.x, b.y - preferFarFrom.y) : Math.hypot(b.x - cx, b.y - cy);
      return db - da;
    });
    return candidates[0];
  };

  const lh1 = pickCoast();
  if (lh1) {
    buildings.push({
      id: "lighthouse-1",
      type: "lighthouse",
      style: archId,
      x: lh1.x,
      y: lh1.y,
      level: 1,
      name: archId === "program-titan" ? "Telemetry Beacon" : "Coastal Lighthouse",
      stat: metrics.tempoDisplay + (metrics.tempoDetail ? " · " + metrics.tempoDetail : ""),
      desc: "Sweeps the sea faster as on-chain transaction tempo rises.",
    });
    mark(lh1.x, lh1.y);
  }

  // Twin lighthouse for Whale Palace
  if (archId === "whale-palace") {
    const lh2 = pickCoast(lh1);
    if (lh2) {
      buildings.push({
        id: "lighthouse-2",
        type: "lighthouse",
        style: archId,
        x: lh2.x,
        y: lh2.y,
        level: 2,
        name: "Twin Sovereign Beacon",
        stat: "500+ SOL Whale Fortress",
        desc: "A second marble beacon unlocked by Whale Palace treasury reserves.",
      });
      mark(lh2.x, lh2.y);
    }
  }

  // Helper to place buildings by distance preference
  const freeLandSorted = (preferInner) => {
    const list = landTiles.filter((t) => isFreeLand(t.x, t.y));
    list.sort((a, b) => {
      const da = Math.hypot(a.x - cx, a.y - cy) + (rng() - 0.5) * 0.9;
      const db = Math.hypot(b.x - cx, b.y - cy) + (rng() - 0.5) * 0.9;
      return preferInner ? da - db : db - da;
    });
    return list;
  };

  // 3. Towers / Relay Spires driven by recent txCount
  const towerCount = archId === "castaway-raft" ? 0 : Math.min(12, Math.floor(metrics.txCount / 9));
  for (let i = 0; i < towerCount; i++) {
    const spot = freeLandSorted(true)[0];
    if (!spot) break;
    const lvl = 1 + Math.floor(rng() * 3) + (metrics.txCount >= 80 ? 1 : 0);
    buildings.push({
      id: "tower-" + i,
      type: "tower",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: lvl,
      name: archId === "program-titan" ? "Orbital Relay Spire" : archId === "whale-palace" ? "Marble Treasury Tower" : "Glass Skyline Tower",
      stat: metrics.txCount + " recent mainnet txs",
      desc: "Built from recent transaction volume (up to 100 latest signatures).",
    });
    mark(spot.x, spot.y);
  }

  // 4. Markets / Houses / Trade Stalls (also boosted by real SPL token count if available)
  const tokenBonus = metrics.tokenCount ? Math.min(4, Math.ceil(metrics.tokenCount / 5)) : 0;
  const marketCount = archId === "castaway-raft"
    ? 1
    : Math.min(8, Math.max(1, Math.floor(metrics.txCount / 16) + tokenBonus));
  for (let i = 0; i < marketCount; i++) {
    const spot = freeLandSorted(false)[0];
    if (!spot) break;
    const isMarket = i % 2 === 0;
    buildings.push({
      id: (isMarket ? "market-" : "house-") + i,
      type: isMarket ? "market" : "house",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: 1 + (i % 2),
      name: archId === "castaway-raft"
        ? "Driftwood Supply Crate"
        : archId === "program-titan"
        ? "Liquidity Routing Node"
        : isMarket
        ? "Harbor Trade Market"
        : "Terracotta Villa",
      stat: metrics.tokenCount != null
        ? metrics.tokenCount + " SPL tokens · " + metrics.txCount + " txs"
        : metrics.txCount + " recent transactions",
      desc: metrics.tokenCount != null
        ? "Expanded by " + metrics.tokenCount + " active SPL token holdings and recent trade flow."
        : "Grows from recurring swaps, transfers, and harbor traffic.",
    });
    mark(spot.x, spot.y);
  }

  // 5. Shield Pylons vs Repair Workshops driven by real success rate
  const shieldCount =
    archId === "castaway-raft"
      ? 0
      : metrics.successRate >= 0.95
      ? 4
      : metrics.successRate >= 0.85
      ? 2
      : metrics.successRate >= 0.7
      ? 1
      : 0;
  for (let i = 0; i < shieldCount; i++) {
    const spot = freeLandSorted(false)[0];
    if (!spot) break;
    buildings.push({
      id: "shield-" + i,
      type: "shield",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: 1,
      name: "Aegis Shield Pylon",
      stat: Math.round(metrics.successRate * 100) + "% tx success rate",
      desc: "Clean execution raises glowing Aegis pylons that harden city defense in Battle Arena.",
    });
    mark(spot.x, spot.y);
  }

  const repairCount =
    archId === "castaway-raft"
      ? 0
      : metrics.failed > 0 && metrics.successRate < 0.95
      ? Math.min(3, Math.ceil((1 - metrics.successRate) * 6))
      : 0;
  for (let i = 0; i < repairCount; i++) {
    const spot = freeLandSorted(false)[0];
    if (!spot) break;
    buildings.push({
      id: "repair-" + i,
      type: "repair",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: 1,
      name: "Harbor Repair Yard",
      stat: metrics.failed + " failed of " + metrics.txCount + " recent txs",
      desc: "Failed transactions spawn busy repair crews patching the city grid.",
    });
    mark(spot.x, spot.y);
  }

  // 6. Arched Stone Bridges — ONLY across actual inland canal tiles (never floating on grass!)
  const bridges = [];
  if (canalTiles.length >= 2) {
    const midIdx = Math.floor(canalTiles.length / 2);
    const bTile = canalTiles[midIdx];
    bridges.push({
      id: "bridge-0",
      type: "bridge",
      x: bTile.x,
      y: bTile.y,
      name: "Arched Canal Bridge",
      stat: "Inland DeFi Waterway",
      desc: "Spans the citadel's inland canal, linking the harbor district to the central spires.",
    });
  }

  // 7. Swaying Palm Trees / Pines on remaining scenic land tiles
  const trees = [];
  if (archId !== "castaway-raft" && archId !== "program-titan") {
    const freeForTrees = landTiles.filter((t) => isFreeLand(t.x, t.y));
    const maxTrees = Math.min(10, Math.floor(freeForTrees.length * 0.45));
    for (let i = 0; i < maxTrees; i++) {
      const idx = Math.floor(rng() * freeForTrees.length);
      const t = freeForTrees.splice(idx, 1)[0];
      if (!t) break;
      trees.push({ x: t.x, y: t.y, variant: i % 3, swayOffset: rng() * Math.PI * 2 });
    }
  }

  // 8. Clickable Harbor Piers extending into water from coastal tiles
  const pierCount = archId === "castaway-raft" ? 1 : Math.min(4, Math.max(1, Math.floor(Math.log10(metrics.sol + 1)) + 1));
  const piers = [];
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: -1 },
  ];
  const usedPierKeys = new Set();
  for (const ct of coastTiles) {
    if (piers.length >= pierCount) break;
    for (const d of dirs) {
      const wx = ct.x + d.dx;
      const wy = ct.y + d.dy;
      const wt = tileAt(wx, wy);
      const key = wx + "," + wy;
      if (wt && !wt.land && !wt.canal && !usedPierKeys.has(key)) {
        usedPierKeys.add(key);
        piers.push({
          id: "pier-" + piers.length,
          type: "pier",
          style: archId,
          x: wx,
          y: wy,
          fromX: ct.x,
          fromY: ct.y,
          dx: d.dx,
          dy: d.dy,
          name: archId === "program-titan" ? "Docking Uplink Pier" : archId === "castaway-raft" ? "Moored Rowboat" : "Harbor Pier",
          stat: metrics.sol.toFixed(metrics.sol >= 10 ? 1 : 3) + " SOL · " + pierCount + " dock" + (pierCount > 1 ? "s" : ""),
          desc: "Built along the coastline from this address's SOL treasury; welcomes cargo ships and traders.",
        });
        break;
      }
    }
  }

  return {
    seed,
    size,
    archetype: archId,
    tiles,
    buildings,
    bridges,
    piers,
    trees,
    citadelLevel,
    towerCount,
    marketCount,
    shieldCount,
    repairCount,
    pierCount: piers.length,
  };
}

// ---------- Themes & Progression ----------
export const THEMES = [
  { id: "day", name: "Daylight", minXp: 0 },
  { id: "sunset", name: "Sunset", minXp: 40 },
  { id: "neon", name: "Neon Night", minXp: 100 },
  { id: "frost", name: "Arctic Frost", minXp: 180 },
];

export function themeUnlocked(themeId, xp) {
  const t = THEMES.find((x) => x.id === themeId);
  return t ? xp >= t.minXp : false;
}

export const BADGES = [
  { id: "first-landfall", name: "First Landfall", desc: "Open any Solana island." },
  { id: "sol-vault", name: "SOL Vault", desc: "Visit a city holding at least 10 SOL." },
  { id: "active-harbor", name: "Active Harbor", desc: "Visit a city with 50+ recent transactions." },
  { id: "clean-exec", name: "Clean Execution", desc: "Visit a city with 10+ txs and 95%+ success." },
  { id: "whale-watch", name: "Whale Sighting", desc: "Visit a Whale Palace holding 1,000+ SOL." },
  { id: "program-scout", name: "Protocol Architect", desc: "Scout an executable On-Chain Program." },
  { id: "scout-5", name: "World Traveler", desc: "Collect 5 unique cities in your Passport." },
  { id: "tactician", name: "Tactical Commander", desc: "Use all 3 Battle Abilities in combat." },
  { id: "first-win", name: "First Victory", desc: "Win a City vs City battle." },
  { id: "harbor-master", name: "Harbor Master", desc: "Harvest 5 glowing cargo ships." },
];

export function freshProgress() {
  return {
    xp: 0,
    visited: [],
    passport: {},
    badges: [],
    harvested: 0,
    wins: 0,
    battledMatchups: [],
    abilitiesUsed: [],
    theme: "day",
    sound: false,
  };
}

export function matchupKey(addrA, addrB) {
  return [String(addrA || ""), String(addrB || "")].sort().join("|");
}

export function evaluateBadges(progress, metrics) {
  const have = new Set(progress.badges || []);
  const newly = [];
  const grant = (id) => {
    if (!have.has(id)) {
      have.add(id);
      newly.push(id);
    }
  };
  if ((progress.visited || []).length >= 1) grant("first-landfall");
  if (metrics) {
    if (metrics.sol >= 10) grant("sol-vault");
    if (metrics.txCount >= 50) grant("active-harbor");
    if (metrics.txCount >= 10 && metrics.successRate >= 0.95) grant("clean-exec");
    if (metrics.sol >= 1000) grant("whale-watch");
    if (metrics.executable) grant("program-scout");
  }
  if ((progress.visited || []).length >= 5) grant("scout-5");
  if ((progress.abilitiesUsed || []).length >= 3) grant("tactician");
  if ((progress.wins || 0) >= 1) grant("first-win");
  if ((progress.harvested || 0) >= 5) grant("harbor-master");
  return { badges: [...have], newly };
}

// ---------- Active Tactical Battle Arena ----------
export const ABILITY_DEFS = {
  salvo: {
    id: "salvo",
    key: "1",
    name: "Salvo Cannon",
    cost: 35,
    desc: "Heavy fiery artillery barrage scaled by ATK.",
  },
  aegis: {
    id: "aegis",
    key: "2",
    name: "Aegis Shield",
    cost: 30,
    desc: "Raises a hexagonal dome for 2 turns, blocking 55% damage.",
  },
  storm: {
    id: "storm",
    key: "3",
    name: "Solana Storm",
    cost: 50,
    desc: "Chain-lightning strike scaled by success rate + drains enemy energy.",
  },
};

export function createBattleState(cityA, cityB, options = {}) {
  const statsA = combatStats(cityA.metrics);
  const statsB = combatStats(cityB.metrics);
  const seed = hashAddress((cityA.address || "a") + ":" + (cityB.address || "b"));
  return {
    seed,
    rng: mulberry32(seed),
    round: 0,
    playerSide: options.playerSide === "B" ? "B" : "A",
    autoBattle: !!options.autoBattle,
    over: false,
    winner: null,
    a: {
      name: cityA.label || cityA.metrics.archetypeTitle || shortAddress(cityA.address),
      address: cityA.address,
      metrics: cityA.metrics,
      stats: statsA,
      hp: statsA.hp,
      maxHp: statsA.hp,
      energy: 25,
      shieldTurns: 0,
    },
    b: {
      name: cityB.label || cityB.metrics.archetypeTitle || shortAddress(cityB.address),
      address: cityB.address,
      metrics: cityB.metrics,
      stats: statsB,
      hp: statsB.hp,
      maxHp: statsB.hp,
      energy: 25,
      shieldTurns: 0,
    },
    log: [],
  };
}

function calcDamage(attacker, defender, mult, rng, pierce = false) {
  const variance = 0.88 + rng() * 0.24;
  const critChance = 0.1 + attacker.metrics.successRate * 0.12;
  const crit = rng() < critChance;
  const raw = attacker.stats.atk * mult * variance * (crit ? 1.35 : 1);
  const mitigation = pierce ? defender.stats.def * 0.16 : defender.stats.def * 0.36;
  let dmg = Math.max(8, Math.round(raw - mitigation));
  let shielded = false;
  if (defender.shieldTurns > 0) {
    dmg = Math.max(4, Math.round(dmg * 0.45));
    shielded = true;
  }
  return { dmg, crit, shielded };
}

export function useBattleAbility(state, side, abilityId) {
  if (state.over) return null;
  const def = ABILITY_DEFS[abilityId];
  if (!def) return null;
  const actor = side === "A" ? state.a : state.b;
  const target = side === "A" ? state.b : state.a;
  if (actor.energy < def.cost) return null;

  actor.energy = Math.max(0, actor.energy - def.cost);
  state.round++;
  let event = null;

  if (abilityId === "salvo") {
    const { dmg, crit, shielded } = calcDamage(actor, target, 1.65, state.rng, false);
    target.hp = Math.max(0, target.hp - dmg);
    event = {
      round: state.round,
      kind: "salvo",
      from: side,
      to: side === "A" ? "B" : "A",
      dmg,
      crit,
      shielded,
      text: actor.name + " fires Salvo Cannon for " + dmg + (crit ? " CRIT" : "") + (shielded ? " (shielded)" : "") + "!",
    };
  } else if (abilityId === "aegis") {
    actor.shieldTurns = 2;
    const heal = Math.round(actor.maxHp * 0.06);
    actor.hp = Math.min(actor.maxHp, actor.hp + heal);
    event = {
      round: state.round,
      kind: "aegis",
      from: side,
      to: side,
      dmg: 0,
      heal,
      text: actor.name + " raises Aegis Shield (2 turns) and repairs +" + heal + " HP!",
    };
  } else if (abilityId === "storm") {
    const mult = 1.35 + actor.metrics.successRate * 0.45;
    const { dmg, crit, shielded } = calcDamage(actor, target, mult, state.rng, true);
    target.hp = Math.max(0, target.hp - dmg);
    target.energy = Math.max(0, target.energy - 18);
    event = {
      round: state.round,
      kind: "storm",
      from: side,
      to: side === "A" ? "B" : "A",
      dmg,
      crit,
      shielded,
      text: actor.name + " calls Solana Storm for " + dmg + " piercing damage" + (crit ? " CRIT" : "") + "!",
    };
  }

  if (event) state.log.push(event);
  if (target.hp <= 0) {
    state.over = true;
    state.winner = side;
  }
  return event;
}

export function tickBattleExchange(state) {
  if (state.over) return [];
  state.round++;
  const events = [];

  // Energy regeneration scaled by real on-chain speed
  state.a.energy = Math.min(100, state.a.energy + Math.round(12 + state.a.stats.spd * 0.32));
  state.b.energy = Math.min(100, state.b.energy + Math.round(12 + state.b.stats.spd * 0.32));

  const first = state.a.stats.spd >= state.b.stats.spd ? "A" : "B";
  const order = first === "A" ? ["A", "B"] : ["B", "A"];

  for (const side of order) {
    if (state.over) break;
    const actor = side === "A" ? state.a : state.b;
    const target = side === "A" ? state.b : state.a;
    const isAi = state.autoBattle || side !== state.playerSide;

    // AI tactical ability choice
    if (isAi && actor.energy >= 30 && state.rng() < 0.45) {
      let chosen = null;
      if (actor.hp < actor.maxHp * 0.55 && actor.shieldTurns === 0 && actor.energy >= 30) {
        chosen = "aegis";
      } else if (actor.energy >= 50 && state.rng() < 0.5) {
        chosen = "storm";
      } else if (actor.energy >= 35) {
        chosen = "salvo";
      }
      if (chosen) {
        const ev = useBattleAbility(state, side, chosen);
        if (ev) events.push(ev);
        continue;
      }
    }

    // Standard volley
    const { dmg, crit, shielded } = calcDamage(actor, target, 0.92, state.rng, false);
    target.hp = Math.max(0, target.hp - dmg);
    const ev = {
      round: state.round,
      kind: "volley",
      from: side,
      to: side === "A" ? "B" : "A",
      dmg,
      crit,
      shielded,
      text: actor.name + " hits " + target.name + " for " + dmg + (crit ? " CRIT" : "") + (shielded ? " (shielded)" : ""),
    };
    state.log.push(ev);
    events.push(ev);

    if (target.hp <= 0) {
      state.over = true;
      state.winner = side;
      break;
    }
  }

  // Tick down shield turns at end of exchange
  if (state.a.shieldTurns > 0) state.a.shieldTurns--;
  if (state.b.shieldTurns > 0) state.b.shieldTurns--;

  // Safety cap at 28 rounds
  if (!state.over && state.round >= 28) {
    state.over = true;
    state.winner = state.a.hp / state.a.maxHp >= state.b.hp / state.b.maxHp ? "A" : "B";
  }

  return events;
}

// Deterministic full simulation (used by tests and instant battle cards)
export function simulateBattle(cityA, cityB) {
  const st = createBattleState(cityA, cityB, { autoBattle: true });
  while (!st.over) {
    tickBattleExchange(st);
  }
  return {
    winner: st.winner,
    winnerName: st.winner === "A" ? st.a.name : st.b.name,
    loserName: st.winner === "A" ? st.b.name : st.a.name,
    rounds: st.log,
    a: { name: st.a.name, hp: st.a.hp, maxHp: st.a.maxHp, stats: st.a.stats },
    b: { name: st.b.name, hp: st.b.hp, maxHp: st.b.maxHp, stats: st.b.stats },
  };
}
