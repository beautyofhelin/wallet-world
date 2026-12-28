// Wallet World v3 — Core Deterministic Engine, Economy, Buildings, Campaign & Tactical Naval Combat
// Pure logic, zero DOM/network dependencies.

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const SYSTEM_PROGRAM_ID = "11111111111111111111111111111111";
export const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM_ID = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export function isValidAddress(str) {
  return typeof str === "string" && BASE58_RE.test(str.trim());
}

export function shortAddress(addr) {
  if (!addr || addr.length < 10) return addr || "";
  return addr.slice(0, 4) + "…" + addr.slice(-4);
}

export function hashAddress(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeSignatures(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) => ({
      slot: Number(s.slot) || 0,
      blockTime: s.blockTime != null ? Number(s.blockTime) : null,
      err: s.err ? 1 : 0,
    }))
    .filter((s) => s.slot > 0);
}

export const TIERS = [
  { id: 0, name: "Castaway Raft", min: 0 },
  { id: 1, name: "Fishing Village", min: 15 },
  { id: 2, name: "Coastal Town", min: 38 },
  { id: 3, name: "Bustling Port", min: 60 },
  { id: 4, name: "Neon Metropolis", min: 78 },
  { id: 5, name: "Solana Citadel", min: 90 },
];

export const ARCHETYPES = {
  "castaway-raft": {
    id: "castaway-raft",
    name: "Castaway Raft",
    tagline: "Weathered timber dock drifting on quiet seas",
    gridSize: 7,
  },
  "harbor-village": {
    id: "harbor-village",
    name: "Harbor Village",
    tagline: "Sunlit terracotta roofs, wooden docks & palm coves",
    gridSize: 8,
  },
  "defi-citadel": {
    id: "defi-citadel",
    name: "DeFi Citadel",
    tagline: "Marble trading spires, inland canals & golden roofs",
    gridSize: 9,
  },
  "whale-palace": {
    id: "whale-palace",
    name: "Whale Palace",
    tagline: "Colossal stepped golden treasury with royal courtyards",
    gridSize: 10,
  },
  "program-titan": {
    id: "program-titan",
    name: "Program Titan",
    tagline: "Obsidian monolith with glowing cyan circuit relays",
    gridSize: 9,
  },
};

export function tierFor(score) {
  let cur = TIERS[0];
  for (const t of TIERS) {
    if (score >= t.min) cur = t;
  }
  const next = TIERS[cur.id + 1] || null;
  const progress = next ? Math.max(0, Math.min(1, (score - cur.min) / (next.min - cur.min))) : 1;
  return { ...cur, next, progress };
}

export function detectAccountKind(account) {
  if (!account || !account.exists) return { kind: "empty", label: "Unfunded" };
  if (account.executable) return { kind: "program", label: "Program" };
  if (account.owner === TOKEN_PROGRAM_ID || account.owner === TOKEN_2022_PROGRAM_ID) {
    if (account.space === 82) return { kind: "mint", label: "Token Mint" };
    return { kind: "token-account", label: "Token Vault" };
  }
  if (account.owner && account.owner !== SYSTEM_PROGRAM_ID) {
    return { kind: "pda", label: "Program Vault" };
  }
  return { kind: "wallet", label: "Wallet" };
}

export function classifyArchetype({ sol, txCount, accountKind }) {
  if (accountKind === "program") return ARCHETYPES["program-titan"];
  if (sol >= 1000) return ARCHETYPES["whale-palace"];
  if (sol >= 20 || txCount >= 40) return ARCHETYPES["defi-citadel"];
  if (sol < 0.05 && txCount < 10) return ARCHETYPES["castaway-raft"];
  return ARCHETYPES["harbor-village"];
}

export function computeMetrics(snapshot) {
  const lamports = Math.max(0, Number(snapshot.lamports) || 0);
  const sol = lamports / 1e9;
  const sigs = normalizeSignatures(snapshot.signatures);
  const txCount = sigs.length;
  const failed = sigs.filter((s) => s.err).length;
  const ok = txCount - failed;
  const successRate = txCount > 0 ? ok / txCount : 1;

  const times = sigs.map((s) => s.blockTime).filter((t) => t != null && t > 0);
  let spanHours = null;
  let txPerDay = 0;
  if (times.length >= 2) {
    const spanSec = Math.max(60, Math.max(...times) - Math.min(...times));
    spanHours = spanSec / 3600;
    txPerDay = (times.length / spanSec) * 86400;
  } else if (times.length === 1) {
    spanHours = 24;
    txPerDay = 1;
  }

  const acct = detectAccountKind(snapshot.account);
  const executable = acct.kind === "program";
  const tokenCount = snapshot.tokenCount != null ? Math.max(0, Number(snapshot.tokenCount)) : null;

  const solScore = Math.min(48, Math.log10(sol + 1) * 14.5);
  const txScore = Math.min(28, (txCount / 100) * 24 + (txPerDay > 0 ? Math.min(4, Math.log10(txPerDay + 1) * 2) : 0));
  const cleanScore = txCount > 0 ? successRate * 14 : 6;
  const kindBonus = executable ? 10 : acct.kind === "mint" ? 6 : tokenCount ? Math.min(8, Math.log2(tokenCount + 1) * 2.2) : 0;
  const score = Math.round(Math.max(0, Math.min(100, solScore + txScore + cleanScore + kindBonus)));
  const tier = tierFor(score);
  const archetype = classifyArchetype({ sol, txCount, accountKind: acct.kind });

  return {
    sol,
    lamports,
    txCount,
    ok,
    failed,
    successRate,
    spanHours,
    txPerDay,
    tokenCount,
    accountKind: acct.kind,
    accountLabel: acct.label,
    executable,
    score,
    tier,
    archetype,
    slot: Number(snapshot.slot) || 0,
    fetchedAt: snapshot.fetchedAt || null,
    source: snapshot.source || "live",
  };
}

// ---------- Commander Ranks (XP Progression) ----------
export const COMMANDER_RANKS = [
  { level: 1,  name: "Castaway",               minXp: 0,     maxBuildingLv: 2, goldBonus: 0.00, lootBonus: 0.00, powerBonus: 0.00, critBonus: 0.00, fleetTier: 0, perk: "Unlock Building Lv 2" },
  { level: 2,  name: "Deckhand Scout",         minXp: 90,    maxBuildingLv: 3, goldBonus: 0.08, lootBonus: 0.06, powerBonus: 0.04, critBonus: 0.02, fleetTier: 0, perk: "Building Lv 3 + 8% Gold" },
  { level: 3,  name: "Harbor Captain",         minXp: 240,   maxBuildingLv: 4, goldBonus: 0.14, lootBonus: 0.12, powerBonus: 0.09, critBonus: 0.04, fleetTier: 0, perk: "Unlocks Solar Orbital Ult [4] + Lv 4 Buildings" },
  { level: 4,  name: "Coastal Commander",      minXp: 440,   maxBuildingLv: 5, goldBonus: 0.20, lootBonus: 0.18, powerBonus: 0.14, critBonus: 0.06, fleetTier: 0, perk: "Max Lv 5 Buildings + 18% Loot" },
  { level: 5,  name: "Corsair Captain",        minXp: 680,   maxBuildingLv: 5, goldBonus: 0.26, lootBonus: 0.22, powerBonus: 0.19, critBonus: 0.08, fleetTier: 1, perk: "✨ Warships gain Bronze-Gold Trim & +8% Crit" },
  { level: 6,  name: "Reef Navigator",         minXp: 980,   maxBuildingLv: 5, goldBonus: 0.31, lootBonus: 0.27, powerBonus: 0.23, critBonus: 0.10, fleetTier: 1, perk: "+31% Harbor Gold & +23% Fleet Power" },
  { level: 7,  name: "Privateer Commodore",    minXp: 1340,  maxBuildingLv: 5, goldBonus: 0.36, lootBonus: 0.32, powerBonus: 0.27, critBonus: 0.12, fleetTier: 1, perk: "+32% Bounty Loot & +12% Crit" },
  { level: 8,  name: "Stormbreaker",           minXp: 1760,  maxBuildingLv: 5, goldBonus: 0.42, lootBonus: 0.36, powerBonus: 0.32, critBonus: 0.14, fleetTier: 1, perk: "Storm Mastery (+32% Power & +42% Gold)" },
  { level: 9,  name: "Whale Hunter",           minXp: 2260,  maxBuildingLv: 5, goldBonus: 0.47, lootBonus: 0.41, powerBonus: 0.36, critBonus: 0.16, fleetTier: 1, perk: "+41% Boss Bounty & +36% Power" },
  { level: 10, name: "Armada Admiral",         minXp: 2840,  maxBuildingLv: 5, goldBonus: 0.53, lootBonus: 0.46, powerBonus: 0.41, critBonus: 0.18, fleetTier: 2, perk: "✨ Warships gain Royal Gold Trim & Aura" },
  { level: 11, name: "Validator Tactician",    minXp: 3520,  maxBuildingLv: 5, goldBonus: 0.58, lootBonus: 0.50, powerBonus: 0.45, critBonus: 0.20, fleetTier: 2, perk: "+45% Fleet Power & +20% Crit" },
  { level: 12, name: "Abyssal Marauder",       minXp: 4300,  maxBuildingLv: 5, goldBonus: 0.64, lootBonus: 0.55, powerBonus: 0.50, critBonus: 0.22, fleetTier: 2, perk: "Frontier Ready (+50% Power & +55% Loot)" },
  { level: 13, name: "Epoch Conqueror",        minXp: 5180,  maxBuildingLv: 5, goldBonus: 0.69, lootBonus: 0.59, powerBonus: 0.54, critBonus: 0.24, fleetTier: 2, perk: "+69% Harbor Gold & +54% Power" },
  { level: 14, name: "Citadel Overlord",       minXp: 6180,  maxBuildingLv: 5, goldBonus: 0.74, lootBonus: 0.64, powerBonus: 0.58, critBonus: 0.26, fleetTier: 2, perk: "+64% Loot & +58% Fleet Power" },
  { level: 15, name: "Solana Warlord",         minXp: 7320,  maxBuildingLv: 5, goldBonus: 0.80, lootBonus: 0.68, powerBonus: 0.63, critBonus: 0.28, fleetTier: 3, perk: "✨ Warships gain Mythic Solar Trim & Radiant Aura" },
  { level: 16, name: "Blockspace Emperor",     minXp: 8600,  maxBuildingLv: 5, goldBonus: 0.85, lootBonus: 0.72, powerBonus: 0.67, critBonus: 0.30, fleetTier: 3, perk: "+85% Gold & +67% Fleet Power" },
  { level: 17, name: "Mainnet Leviathan",      minXp: 10040, maxBuildingLv: 5, goldBonus: 0.90, lootBonus: 0.76, powerBonus: 0.71, critBonus: 0.32, fleetTier: 3, perk: "+76% Loot & +32% Crit" },
  { level: 18, name: "Genesis Vanguard",       minXp: 11640, maxBuildingLv: 5, goldBonus: 0.94, lootBonus: 0.80, powerBonus: 0.74, critBonus: 0.34, fleetTier: 3, perk: "+94% Gold & +74% Power" },
  { level: 19, name: "Eternal Sea Sovereign",  minXp: 13420, maxBuildingLv: 5, goldBonus: 0.97, lootBonus: 0.83, powerBonus: 0.77, critBonus: 0.36, fleetTier: 3, perk: "+83% Loot & +77% Power" },
  { level: 20, name: "Sovereign of the Chain", minXp: 15400, maxBuildingLv: 5, goldBonus: 1.00, lootBonus: 0.85, powerBonus: 0.80, critBonus: 0.40, fleetTier: 3, perk: "👑 Supreme Fleet (+80% Power, +100% Gold, +40% Crit)" },
];

export function commanderRankFor(xp) {
  const val = Math.max(0, Number(xp) || 0);
  let cur = COMMANDER_RANKS[0];
  for (const r of COMMANDER_RANKS) {
    if (val >= r.minXp) cur = r;
  }
  const next = COMMANDER_RANKS.find((r) => r.level === cur.level + 1) || null;
  const progress = next ? Math.max(0, Math.min(1, (val - cur.minXp) / (next.minXp - cur.minXp))) : 1;
  return { ...cur, xp: val, next, progress };
}

// ---------- 5 Buildable & Upgradeable Island Structures (Lv 0 -> Lv 5) ----------
export const BUILDING_ORDER = ["cannon", "bastion", "harbor", "spire", "vault"];

export const BUILDING_DEFS = {
  cannon: {
    id: "cannon",
    name: "Cannon Battery",
    icon: "💣",
    maxLevel: 5,
    costs: [55, 125, 240, 410, 650],
    role: "Offense & Auto-Defense",
    shortEffect: "+24 ATK · Auto-fires at raiders",
    effectAt(lv) {
      return "+" + lv * 24 + " ATK · +" + lv * 14 + "% Salvo · " + lv + " auto-turret" + (lv === 1 ? "" : "s");
    },
  },
  bastion: {
    id: "bastion",
    name: "Aegis Bastion",
    icon: "🛡️",
    maxLevel: 5,
    costs: [50, 115, 220, 380, 600],
    role: "Armor & Shield Wall",
    shortEffect: "+95 HP · +15 DEF · Stronger Shield",
    effectAt(lv) {
      return "+" + lv * 95 + " HP · +" + lv * 15 + " DEF · +" + lv * 4 + "% Shield block";
    },
  },
  harbor: {
    id: "harbor",
    name: "Trade Harbor",
    icon: "⚓",
    maxLevel: 5,
    costs: [45, 105, 195, 330, 520],
    role: "Gold Economy",
    shortEffect: "+3.5g/sec · More Golden Ships",
    effectAt(lv) {
      return "+" + (lv * 3.5).toFixed(1) + "g/sec · +" + lv * 8 + "% rare ship chance";
    },
  },
  spire: {
    id: "spire",
    name: "Storm Spire",
    icon: "⚡",
    maxLevel: 5,
    costs: [70, 150, 275, 450, 700],
    role: "Energy & Lightning",
    shortEffect: "+4 Energy/turn · +18% Storm DMG",
    effectAt(lv) {
      return "+" + lv * 4 + " Energy/turn · +" + lv * 18 + "% Storm DMG";
    },
  },
  vault: {
    id: "vault",
    name: "Vault Monument",
    icon: "🏛️",
    maxLevel: 5,
    costs: [85, 180, 325, 520, 790],
    role: "Treasury & Power",
    shortEffect: "+16% Loot · +50 HP · +16 ATK",
    effectAt(lv) {
      return "+" + lv * 16 + "% Loot · +" + lv * 50 + " HP · +" + lv * 16 + " ATK";
    },
  },
};

export function emptyBuildings() {
  return { cannon: 0, bastion: 0, harbor: 0, spire: 0, vault: 0 };
}

export function normalizeBuildings(raw) {
  const b = emptyBuildings();
  if (!raw || typeof raw !== "object") return b;
  for (const id of BUILDING_ORDER) {
    b[id] = Math.max(0, Math.min(5, Math.floor(Number(raw[id]) || 0)));
  }
  return b;
}

export function buildingCost(id, currentLevel) {
  const def = BUILDING_DEFS[id];
  if (!def) return null;
  const lv = Math.max(0, Math.floor(Number(currentLevel) || 0));
  if (lv >= def.maxLevel) return null;
  return def.costs[lv];
}

export function totalBuildingLevels(buildings) {
  const b = normalizeBuildings(buildings);
  return BUILDING_ORDER.reduce((sum, id) => sum + b[id], 0);
}

export function passiveGoldPerSec(buildings, xp = 0, skills = null) {
  const b = normalizeBuildings(buildings);
  const s = normalizeSkills(skills);
  const rank = commanderRankFor(xp);
  const base = b.harbor * 3.5 + b.vault * 1.8;
  const tradeMult = s.golden_routes ? 1.25 : 1;
  return Math.round(base * (1 + rank.goldBonus) * tradeMult * 10) / 10;
}

export function harborCapacity(buildings) {
  const b = normalizeBuildings(buildings);
  return 120 + b.harbor * 140 + b.vault * 180;
}

export function lootMultiplier(buildings, xp = 0, skills = null) {
  const b = normalizeBuildings(buildings);
  const s = normalizeSkills(skills);
  const rank = commanderRankFor(xp);
  return (1 + b.vault * 0.16 + rank.lootBonus) * (s.golden_routes ? 1.25 : 1);
}

export function shipTierForRoll(roll, buildings) {
  const b = normalizeBuildings(buildings);
  const rareBoost = b.harbor * 0.05;
  if (roll < Math.min(0.28, 0.08 + rareBoost * 0.7)) {
    return { tier: "legendary", name: "Legendary Treasure Galleon", gold: 160, xp: 40 };
  }
  if (roll < Math.min(0.62, 0.34 + rareBoost * 1.3)) {
    return { tier: "gold", name: "Golden Merchant", gold: 65, xp: 20 };
  }
  return { tier: "bronze", name: "Bronze Supply Ship", gold: 25, xp: 10 };
}

// ---------- 3D Naval Fleet & Shipyard (3 Warship Classes, Lv 0 -> Lv 5) ----------
export const SHIP_ORDER = ["gunboat", "destroyer", "dreadnought"];

export const SHIP_DEFS = {
  gunboat: {
    id: "gunboat",
    name: "Corsair Gunboat",
    icon: "🚤",
    minRank: 1,
    maxLevel: 5,
    costs: [70, 150, 275, 440, 680],
    role: "Fast Patrol & Raider Hunter",
    shortEffect: "+16 ATK · +35 HP · Rapid patrol tracers",
    effectAt(lv) {
      return "+" + lv * 16 + " ATK · +" + lv * 35 + " HP · +" + lv * 4 + " SPD · Rapid tracer volleys";
    },
  },
  destroyer: {
    id: "destroyer",
    name: "Solana Destroyer",
    icon: "🚢",
    minRank: 2,
    maxLevel: 5,
    costs: [140, 260, 430, 660, 960],
    role: "Armored Twin-Turret Warship",
    shortEffect: "+30 ATK · +110 HP · +14 DEF · Twin broadside",
    effectAt(lv) {
      return "+" + lv * 30 + " ATK · +" + lv * 110 + " HP · +" + lv * 14 + " DEF · Twin broadsides";
    },
  },
  dreadnought: {
    id: "dreadnought",
    name: "Titan Dreadnought",
    icon: "🛳️",
    minRank: 3,
    maxLevel: 5,
    costs: [260, 440, 690, 1020, 1480],
    role: "Flagship Capital Ship · Plasma Beam",
    shortEffect: "+55 ATK · +210 HP · +22 DEF · Plasma beam barrage",
    effectAt(lv) {
      return "+" + lv * 55 + " ATK · +" + lv * 210 + " HP · +" + lv * 22 + " DEF · +" + lv * 3 + " ⚡/turn";
    },
  },
};

export function emptyFleet() {
  return { gunboat: 0, destroyer: 0, dreadnought: 0 };
}

export function normalizeFleet(raw) {
  const f = emptyFleet();
  if (!raw || typeof raw !== "object") return f;
  for (const id of SHIP_ORDER) {
    f[id] = Math.max(0, Math.min(5, Math.floor(Number(raw[id]) || 0)));
  }
  return f;
}

export function shipCost(id, currentLevel) {
  const def = SHIP_DEFS[id];
  if (!def) return null;
  const lv = Math.max(0, Math.floor(Number(currentLevel) || 0));
  if (lv >= def.maxLevel) return null;
  return def.costs[lv];
}

export function totalFleetLevels(fleet) {
  const f = normalizeFleet(fleet);
  return SHIP_ORDER.reduce((sum, id) => sum + f[id], 0);
}

// ---------- Commander Skill Tree (3 Branches × 3 Perks = 9 Tactical Upgrades) ----------
export const SKILL_BRANCHES = [
  { id: "offense", name: "Warlord", subtitle: "Offense & Critical Firepower", icon: "⚔️", color: "#ff7a6b" },
  { id: "defense", name: "Fortress", subtitle: "Armor, Perfect Blocks & Repair", icon: "🛡️", color: "#58e0c5" },
  { id: "economy", name: "Tycoon", subtitle: "Trade Gold, Bounties & XP", icon: "🪙", color: "#ffd85e" },
];

export const SKILL_DEFS = {
  ap_shells: {
    id: "ap_shells",
    branch: "offense",
    tier: 1,
    name: "Armor-Piercing Shells",
    icon: "💥",
    desc: "+15% Salvo Cannon & Naval Fleet damage.",
  },
  crit_broadside: {
    id: "crit_broadside",
    branch: "offense",
    tier: 2,
    name: "Critical Broadside",
    icon: "🎯",
    desc: "+18% Critical Hit chance on all attacks.",
  },
  overcharged_orbital: {
    id: "overcharged_orbital",
    branch: "offense",
    tier: 3,
    name: "Overcharged Orbital",
    icon: "⚡",
    desc: "+30% Solana Storm & Solar Orbital Ultimate damage.",
  },
  reinforced_hulls: {
    id: "reinforced_hulls",
    branch: "defense",
    tier: 1,
    name: "Reinforced Hulls",
    icon: "🧱",
    desc: "+18% Maximum Island & Fleet HP.",
  },
  master_tactician: {
    id: "master_tactician",
    branch: "defense",
    tier: 2,
    name: "Master Tactician",
    icon: "✨",
    desc: "Wider Perfect Block window + Perfect Block grants +35⚡ and heals 8% HP.",
  },
  auto_repair: {
    id: "auto_repair",
    branch: "defense",
    tier: 3,
    name: "Auto-Repair Drones",
    icon: "🔧",
    desc: "Regenerate 4% Max HP every round in naval battles.",
  },
  golden_routes: {
    id: "golden_routes",
    branch: "economy",
    tier: 1,
    name: "Golden Trade Routes",
    icon: "⚓",
    desc: "+25% Passive Harbor & Supply Ship Gold.",
  },
  bounty_hunter: {
    id: "bounty_hunter",
    branch: "economy",
    tier: 2,
    name: "Bounty Hunter",
    icon: "☠️",
    desc: "+30% Raid Victory & Pirate Raider bounty Gold.",
  },
  fast_learner: {
    id: "fast_learner",
    branch: "economy",
    tier: 3,
    name: "Fast Learner",
    icon: "📘",
    desc: "+25% Commander XP gained from every action.",
  },
};

export const SKILL_ORDER = Object.keys(SKILL_DEFS);

export function emptySkills() {
  const s = {};
  for (const id of SKILL_ORDER) s[id] = false;
  return s;
}

export function normalizeSkills(raw) {
  const s = emptySkills();
  if (!raw || typeof raw !== "object") return s;
  for (const id of SKILL_ORDER) s[id] = !!raw[id];
  return s;
}

export function totalCampaignStars(walletState) {
  if (!walletState || !walletState.campaignStars) return 0;
  return Object.values(walletState.campaignStars).reduce((sum, n) => sum + Math.max(0, Math.min(3, Number(n) || 0)), 0);
}

export function earnedSkillPoints(walletState) {
  if (!walletState) return 0;
  const rank = commanderRankFor(walletState.xp || 0);
  const fromLevels = Math.max(0, rank.level - 1);
  const fromStars = Math.floor(totalCampaignStars(walletState) / 3);
  return fromLevels + fromStars;
}

export function spentSkillPoints(walletState) {
  const s = normalizeSkills(walletState?.skills);
  return SKILL_ORDER.reduce((sum, id) => sum + (s[id] ? 1 : 0), 0);
}

export function availableSkillPoints(walletState) {
  return Math.max(0, earnedSkillPoints(walletState) - spentSkillPoints(walletState));
}

export function xpMultiplier(skills = null) {
  const s = normalizeSkills(skills);
  return s.fast_learner ? 1.25 : 1;
}

export function bountyMultiplier(buildings, xp = 0, skills = null) {
  const s = normalizeSkills(skills);
  return lootMultiplier(buildings, xp, s) * (s.bounty_hunter ? 1.3 : 1);
}

// ---------- Combat Stats & Whale Boss Scaling ----------
export function raidDifficultyFor(metrics) {
  const sol = metrics?.sol || 0;
  const tx = metrics?.txCount || 0;
  const exec = !!metrics?.executable;
  if (exec && tx >= 80) {
    return { label: "FINAL BOSS", color: "boss", hpMult: 5.2, atkMult: 3.1, defMult: 2.2, multiPhase: true, phaseName: "PROTOCOL OVERCLOCK" };
  }
  if (sol >= 1000) {
    return { label: "RAID BOSS", color: "boss", hpMult: 4.1, atkMult: 2.65, defMult: 1.9, multiPhase: true, phaseName: "WHALE TIDE ENRAGE" };
  }
  if (sol >= 100 || (exec && tx >= 20)) {
    return { label: "FORTRESS", color: "hard", hpMult: 2.35, atkMult: 1.75, defMult: 1.45, multiPhase: false, phaseName: null };
  }
  if (sol >= 5 || tx >= 30) {
    return { label: "SKIRMISH", color: "med", hpMult: 1.35, atkMult: 1.2, defMult: 1.1, multiPhase: false, phaseName: null };
  }
  return { label: "OUTPOST", color: "easy", hpMult: 0.92, atkMult: 0.85, defMult: 0.85, multiPhase: false, phaseName: null };
}

export function combatStats(metrics, buildings = null, options = {}) {
  const b = buildings ? normalizeBuildings(buildings) : null;
  const f = options.fleet ? normalizeFleet(options.fleet) : null;
  const s = options.skills ? normalizeSkills(options.skills) : null;
  const xp = Number(options.xp) || 0;
  const rank = commanderRankFor(xp);

  const baseHp = Math.round(180 + Math.log10(metrics.sol + 1) * 58 + (metrics.executable ? 45 : 0));
  const baseAtk = Math.round(20 + Math.min(34, metrics.txCount * 0.28) + Math.min(18, Math.log10(metrics.txPerDay + 1) * 7.5));
  const baseDef = Math.round(14 + metrics.successRate * 24 + (metrics.tokenCount ? Math.min(12, Math.log2(metrics.tokenCount + 1) * 2.5) : 3));
  const baseSpd = Math.round(16 + Math.min(28, Math.log10(metrics.txPerDay + 1) * 11) + (metrics.executable ? 8 : 0));

  let hp = baseHp;
  let atk = baseAtk;
  let def = baseDef;
  let spd = baseSpd;
  let energyRegen = 18;
  let salvoMult = 1;
  let stormMult = 1;
  let orbitalMult = 1;
  let fleetMult = 1;
  let critBonus = 0;
  let shieldBonus = 0;
  let fleetPower = 0;

  if (b) {
    hp += b.bastion * 95 + b.vault * 50;
    atk += b.cannon * 24 + b.vault * 16;
    def += b.bastion * 15 + b.cannon * 3;
    spd += b.spire * 4 + b.harbor * 2;
    energyRegen += b.spire * 4;
    salvoMult += b.cannon * 0.14;
    stormMult += b.spire * 0.18;
    shieldBonus += b.bastion * 0.04;
  }

  if (f) {
    hp += f.gunboat * 35 + f.destroyer * 110 + f.dreadnought * 210;
    atk += f.gunboat * 16 + f.destroyer * 30 + f.dreadnought * 55;
    def += f.destroyer * 14 + f.dreadnought * 22;
    spd += f.gunboat * 4 + f.destroyer * 2;
    energyRegen += f.dreadnought * 3;
    fleetPower = f.gunboat * 18 + f.destroyer * 42 + f.dreadnought * 85;
  }

  if (b || f) {
    const pMult = 1 + rank.powerBonus;
    hp = Math.round(hp * pMult);
    atk = Math.round(atk * pMult);
    def = Math.round(def * pMult);
  }

  if (s) {
    if (s.reinforced_hulls) hp = Math.round(hp * 1.18);
    if (s.ap_shells) {
      salvoMult *= 1.15;
      fleetMult *= 1.15;
    }
    if (s.crit_broadside) critBonus += 0.18;
    if (s.overcharged_orbital) {
      stormMult *= 1.3;
      orbitalMult *= 1.3;
    }
  }

  // Boss / Campaign / Whale Raid scaling for enemy side
  if (options.bossProfile) {
    const bp = options.bossProfile;
    hp = bp.hp;
    atk = bp.atk;
    def = bp.def;
    spd = bp.spd;
  } else if (options.scaleAsRaidBoss) {
    const diff = raidDifficultyFor(metrics);
    hp = Math.round(baseHp * diff.hpMult);
    atk = Math.round(baseAtk * diff.atkMult);
    def = Math.round(baseDef * diff.defMult);
    spd = Math.round(baseSpd * (diff.multiPhase ? 1.25 : 1.05));
  }

  const power = Math.round(hp * 0.36 + atk * 4.2 + def * 2.6 + spd * 1.4 + fleetPower);
  return {
    hp,
    atk,
    def,
    spd,
    power,
    energyRegen,
    salvoMult,
    stormMult,
    orbitalMult,
    fleetMult,
    critBonus,
    shieldBonus,
    fleetPower,
    canOrbital: rank.level >= 3,
    buildings: b,
    fleet: f,
    skills: s,
    rankLevel: rank.level,
  };
}

// ---------- 12-Stage "Conquer the Solana Sea" Campaign ----------
export const CAMPAIGN_SECTORS = [
  { id: 1, name: "Sector I: Inner Archipelago", subtitle: "Stages 1–6 · Famous Solana people to exchange wallets" },
  { id: 2, name: "Sector II: Abyssal Whale Frontier", subtitle: "Stages 7–12 · Giant exchange whale vaults" },
];

export const CAMPAIGN_STAGES = [
  {
    id: "stage-1",
    sector: 1,
    chart: { x: 0.14, y: 0.72, region: "Western Shallows", icon: "⚓" },
    stage: 1,
    address: "4yhXa4iERFGma3T1HMMjH8nJ8EdFqbahCV5Yomm8Z3do",
    name: "Kyle Samani",
    subtitle: "Multicoin Capital co-founder · Labeled public wallet",
    difficulty: "Easy · Stage 1",
    isBoss: false,
    recommendedPower: 170,
    bossProfile: { hp: 255, atk: 24, def: 16, spd: 18 },
    telegraphEvery: 3,
    telegraphName: "MULTICOIN BROADSIDE",
    phase2At: 0,
    phase2Name: null,
    rewardGold: 115,
    rewardXp: 65,
    firstClearBonus: 55,
    advice: "Build a Cannon Battery Lv 1 or time Aegis Shield [2] on the red warning!",
  },
  {
    id: "stage-2",
    sector: 1,
    chart: { x: 0.30, y: 0.42, region: "Trade Strait", icon: "⛵" },
    stage: 2,
    address: "GsHcxDPu5SKejRrpsdfPqNz5b8x3Fgxz3rv1QYXnz1h3",
    name: "Mert Mumtaz",
    subtitle: "Helius CEO · Public wallet shown in his own demo",
    difficulty: "Skirmish · Stage 2",
    isBoss: false,
    recommendedPower: 340,
    bossProfile: { hp: 440, atk: 44, def: 28, spd: 25 },
    telegraphEvery: 3,
    telegraphName: "RPC CANNON SALVO",
    phase2At: 0,
    phase2Name: null,
    rewardGold: 195,
    rewardXp: 105,
    firstClearBonus: 85,
    advice: "Upgrade Cannon Battery & Aegis Bastion to Lv 2 and block the Heavy Salvo!",
  },
  {
    id: "stage-3",
    sector: 1,
    chart: { x: 0.49, y: 0.72, region: "Foundry Ridge", icon: "🔥" },
    stage: 3,
    address: "Fdv3EQykFyxFpDf6SFB9TuaWdVFtmZeav3hrhrvQzZbM",
    name: "Anatoly Yakovenko",
    subtitle: "Solana co-founder · Public wallet he posted himself",
    difficulty: "Hard · Stage 3",
    isBoss: false,
    recommendedPower: 540,
    bossProfile: { hp: 710, atk: 68, def: 44, spd: 34 },
    telegraphEvery: 2,
    telegraphName: "PROOF OF HISTORY BARRAGE",
    phase2At: 0.45,
    phase2Name: "TOLY'S OVERDRIVE!",
    rewardGold: 320,
    rewardXp: 155,
    firstClearBonus: 130,
    advice: "Build Storm Spire Lv 2+ for faster energy & hit Perfect Blocks when it charges!",
  },
  {
    id: "stage-4",
    sector: 1,
    chart: { x: 0.63, y: 0.34, region: "Liquidity Atoll", icon: "💎" },
    stage: 4,
    address: "E645TckHQnDcavVv92Etc6xSWQaq8zzPtPRGBheviRAk",
    name: "Raj Gokal",
    subtitle: "Solana co-founder · His own Public wallet",
    difficulty: "Brutal · Stage 4",
    isBoss: true,
    recommendedPower: 820,
    bossProfile: { hp: 1380, atk: 96, def: 68, spd: 40 },
    telegraphEvery: 2,
    telegraphName: "GIGA TIDAL CANNON",
    phase2At: 0.5,
    phase2Name: "RAJ'S ACCELERATION SURGE!",
    rewardGold: 500,
    rewardXp: 225,
    firstClearBonus: 200,
    advice: "Reach Commander Lv 3 (Solar Orbital Ult [4]) and push Cannon & Bastion to Lv 3+!",
  },
  {
    id: "stage-5",
    sector: 1,
    chart: { x: 0.79, y: 0.65, region: "Royal Trench", icon: "👑" },
    stage: 5,
    address: "MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa",
    name: "Wintermute Bot",
    subtitle: "Market-maker bot wallet · Multi-Phase",
    difficulty: "RAID BOSS · Stage 5",
    isBoss: true,
    recommendedPower: 1180,
    bossProfile: { hp: 2150, atk: 136, def: 92, spd: 44 },
    telegraphEvery: 2,
    telegraphName: "MARKET MAKER TSUNAMI",
    phase2At: 0.5,
    phase2Name: "WINTERMUTE QUOTE OVERDRIVE!",
    rewardGold: 820,
    rewardXp: 340,
    firstClearBonus: 350,
    advice: "Wintermute's bot wallet is a true Raid Boss! Build Cannon Battery Lv 4+, Aegis Bastion Lv 4+, Storm Spire Lv 3+ and nail Perfect Blocks!",
  },
  {
    id: "stage-6",
    sector: 1,
    chart: { x: 0.87, y: 0.22, region: "Exchange Spire", icon: "☠" },
    stage: 6,
    address: "ASTyfSima4LLAdDgoFGkgqoKowG1LZFDr9fAQrg7iaJZ",
    name: "MEXC",
    subtitle: "Sector I Final Boss · Exchange whale wallet",
    difficulty: "FINAL BOSS · Stage 6",
    isBoss: true,
    recommendedPower: 1580,
    bossProfile: { hp: 2850, atk: 174, def: 116, spd: 52 },
    telegraphEvery: 2,
    telegraphName: "EXCHANGE ORBITAL BEAM",
    phase2At: 0.5,
    phase2Name: "MEXC ORDER BOOK STORM!",
    rewardGold: 1450,
    rewardXp: 520,
    firstClearBonus: 600,
    advice: "MEXC is the Sector I Final Boss! Max your island to Lv 5 structures, unlock Solar Orbital Ult [4], and counter every Orbital Beam with Perfect Block!",
  },
  // ---------- Sector II: Abyssal Whale Frontier (Stages 7–12) ----------
  {
    id: "stage-7",
    sector: 2,
    chart: { x: 0.14, y: 0.70, region: "Exchange Breaker Reef", icon: "🌊" },
    stage: 7,
    address: "AC5RDfQFmDS1deWZos921JfqscXdByf8BKHs5ACWjtW2",
    name: "Bybit Hot Wallet",
    subtitle: "Exchange whale wallet · Drone swarm escort",
    difficulty: "Frontier · Stage 7",
    isBoss: false,
    recommendedPower: 1850,
    bossProfile: { hp: 3400, atk: 198, def: 132, spd: 56 },
    telegraphEvery: 2,
    telegraphName: "BYBIT SWEEP VOLLEY",
    phase2At: 0.48,
    phase2Name: "BYBIT HOT WALLET STORM!",
    rewardGold: 1850,
    rewardXp: 680,
    firstClearBonus: 750,
    advice: "Deploy Destroyers & Dreadnoughts in Build & Fleet and click TARGET LOCK weak points for 1.75× crits!",
  },
  {
    id: "stage-8",
    sector: 2,
    chart: { x: 0.30, y: 0.36, region: "Relic Bastion", icon: "🏛" },
    stage: 8,
    address: "H8sMJSCQxfKiFTCfDR3DUMLPwcRbM61LGFJ8N4dK3WjS",
    name: "Coinbase 1",
    subtitle: "Coinbase whale wallet · Heavy armor",
    difficulty: "Frontier · Stage 8",
    isBoss: false,
    recommendedPower: 2180,
    bossProfile: { hp: 4100, atk: 224, def: 148, spd: 60 },
    telegraphEvery: 2,
    telegraphName: "COINBASE VAULT TSUNAMI",
    phase2At: 0.5,
    phase2Name: "COINBASE TIDE OVERLOAD!",
    rewardGold: 2350,
    rewardXp: 840,
    firstClearBonus: 920,
    advice: "Intercept incoming Boss Drones for +12 energy and invest Skill Points in Combat & Defense branches!",
  },
  {
    id: "stage-9",
    sector: 2,
    chart: { x: 0.48, y: 0.72, region: "Staked Deep", icon: "⚓" },
    stage: 9,
    address: "A77HErqtfN1hLLpvZ9pCtu66FEtM8BveoaKbbMoZ4RiR",
    name: "Bitget Exchange",
    subtitle: "Exchange whale wallet · Heavy armor",
    difficulty: "Brutal · Stage 9",
    isBoss: true,
    recommendedPower: 2560,
    bossProfile: { hp: 4950, atk: 254, def: 168, spd: 62 },
    telegraphEvery: 2,
    telegraphName: "BITGET VAULT TSUNAMI",
    phase2At: 0.5,
    phase2Name: "BITGET VAULT OVERLOAD!",
    rewardGold: 2950,
    rewardXp: 1020,
    firstClearBonus: 1150,
    advice: "Push Commander Rank to Lv 10+ (Armada Admiral) and time Aegis Shield [2] on every Bitget Exchange Beam!",
  },
  {
    id: "stage-10",
    sector: 2,
    chart: { x: 0.64, y: 0.34, region: "Perps Maelstrom", icon: "⚡" },
    stage: 10,
    address: "is6MTRHEgyFLNTfYcuV4QBWLjrZBfmhVNYR6ccgr8KV",
    name: "OKX Hot Wallet 1",
    subtitle: "Exchange whale wallet · Relentless crits",
    difficulty: "RAID BOSS · Stage 10",
    isBoss: true,
    recommendedPower: 3020,
    bossProfile: { hp: 5850, atk: 288, def: 186, spd: 68 },
    telegraphEvery: 2,
    telegraphName: "OKX LIGHTNING SALVO",
    phase2At: 0.5,
    phase2Name: "OKX MAELSTROM!",
    rewardGold: 3650,
    rewardXp: 1240,
    firstClearBonus: 1450,
    advice: "Stack Combo hits on weak points and chain Storm Strike [3] with Solar Orbital Ult [4]!",
  },
  {
    id: "stage-11",
    sector: 2,
    chart: { x: 0.77, y: 0.66, region: "Whale Horizon", icon: "🛰" },
    stage: 11,
    address: "6FEVkH17P9y8Q9aCkDdPcMDjvj7SVxrTETaYEm8f51Jy",
    name: "Crypto.com Hot Wallet 1",
    subtitle: "Huge exchange whale wallet · Precision beams",
    difficulty: "RAID BOSS · Stage 11",
    isBoss: true,
    recommendedPower: 3540,
    bossProfile: { hp: 6900, atk: 326, def: 208, spd: 74 },
    telegraphEvery: 2,
    telegraphName: "CRYPTO.COM ORBITAL LASER",
    phase2At: 0.5,
    phase2Name: "CRYPTO.COM DEEP FREEZE OVERCLOCK!",
    rewardGold: 4500,
    rewardXp: 1520,
    firstClearBonus: 1800,
    advice: "Upgrade Dreadnoughts to Lv 4+ and unlock all Defense & Combat skills before challenging this vault!",
  },
  {
    id: "stage-12",
    sector: 2,
    chart: { x: 0.79, y: 0.23, region: "Genesis Abyss", icon: "👑" },
    stage: 12,
    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    name: "Binance 3",
    subtitle: "Giant Binance whale vault · Ultimate Naval Boss",
    difficulty: "APEX BOSS · Stage 12",
    isBoss: true,
    recommendedPower: 4150,
    bossProfile: { hp: 8400, atk: 372, def: 234, spd: 80 },
    telegraphEvery: 2,
    telegraphName: "BINANCE MEGA-VAULT SUPER-NOVA",
    phase2At: 0.55,
    phase2Name: "BINANCE FINALITY OVERDRIVE!",
    rewardGold: 6200,
    rewardXp: 2100,
    firstClearBonus: 2600,
    advice: "Reach Solana Warlord (Lv 15+), max your Warship Armada, nail every Perfect Block and weak-point crit!",
  },
];

export function getCampaignChartData(walletState = null, playerPower = 0, sector = 1) {
  const secId = sector === 2 ? 2 : 1;
  const starsMap = walletState?.campaignStars || {};
  const allClearedCount = CAMPAIGN_STAGES.filter((s) => (starsMap[s.id] || 0) > 0).length;
  const allTotalStars = CAMPAIGN_STAGES.reduce((sum, s) => sum + Math.max(0, Math.min(3, Number(starsMap[s.id]) || 0)), 0);

  const sectorStages = CAMPAIGN_STAGES.filter((s) => (s.sector || 1) === secId);
  const nodes = sectorStages.map((st) => {
    const globalIdx = CAMPAIGN_STAGES.findIndex((x) => x.id === st.id);
    const stars = starsMap[st.id] || 0;
    const prevCleared = globalIdx === 0 || (starsMap[CAMPAIGN_STAGES[globalIdx - 1].id] || 0) > 0;
    const ratio = st.recommendedPower > 0 ? playerPower / st.recommendedPower : 1;
    const readiness = ratio >= 0.92 ? "ready" : ratio >= 0.65 ? "tough" : "danger";
    return {
      ...st,
      stars,
      cleared: stars > 0,
      unlocked: prevCleared || stars > 0,
      readiness,
      x: st.chart.x,
      y: st.chart.y,
      region: st.chart.region,
      icon: st.chart.icon,
    };
  });
  const routes = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    routes.push({
      from: nodes[i].id,
      to: nodes[i + 1].id,
      x1: nodes[i].x,
      y1: nodes[i].y,
      x2: nodes[i + 1].x,
      y2: nodes[i + 1].y,
      cleared: nodes[i].cleared,
    });
  }
  const nextTarget = nodes.find((n) => !n.cleared) || nodes[nodes.length - 1];
  const lastCleared = [...nodes].reverse().find((n) => n.cleared);
  const flagship = lastCleared
    ? { x: (lastCleared.x + nextTarget.x) * 0.5, y: (lastCleared.y + nextTarget.y) * 0.5, stageId: nextTarget.id }
    : { x: Math.max(0.06, nodes[0].x - 0.06), y: Math.min(0.88, nodes[0].y + 0.08), stageId: nodes[0].id };
  return {
    sector: secId,
    nodes,
    routes,
    nextStageId: nextTarget.id,
    flagship,
    clearedCount: nodes.filter((n) => n.cleared).length,
    totalStars: nodes.reduce((sum, n) => sum + n.stars, 0),
    allClearedCount,
    allTotalStars,
    maxStars: CAMPAIGN_STAGES.length * 3,
  };
}

// ---------- Endless Survival Wave Generator ----------
const ENDLESS_NAMES = [
  { name: "Corsair Skiff Pack", addr: "4yhXa4iERFGma3T1HMMjH8nJ8EdFqbahCV5Yomm8Z3do", tele: "CORSAIR VOLLEY" },
  { name: "Reef Raider Flotilla", addr: "MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa", tele: "BROADSIDE SURGE" },
  { name: "Abyssal Whale Dreadnought", addr: "AC5RDfQFmDS1deWZos921JfqscXdByf8BKHs5ACWjtW2", tele: "ABYSSAL TSUNAMI" },
  { name: "Stormfront Privateers", addr: "H8sMJSCQxfKiFTCfDR3DUMLPwcRbM61LGFJ8N4dK3WjS", tele: "LIGHTNING SALVO" },
  { name: "Shadow Validator Armada", addr: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM", tele: "FINALITY BEAM" },
];

export function createEndlessWaveStage(wave = 1) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  const tpl = ENDLESS_NAMES[(w - 1) % ENDLESS_NAMES.length];
  const isBoss = w % 3 === 0;
  const scale = Math.pow(1.24, w - 1) * (isBoss ? 1.22 : 1);
  const hp = Math.round(280 * scale);
  const atk = Math.round(28 * Math.pow(1.17, w - 1) * (isBoss ? 1.15 : 1));
  const def = Math.round(18 * Math.pow(1.15, w - 1) * (isBoss ? 1.12 : 1));
  const spd = Math.min(92, Math.round(20 + w * 4.5));
  return {
    id: "endless-" + w,
    isEndless: true,
    wave: w,
    stage: w,
    address: tpl.addr,
    name: "Wave " + w + " · " + tpl.name,
    subtitle: isBoss ? "Endless Boss Wave · Phase 2 Enrage" : "Endless Survival Wave " + w,
    difficulty: isBoss ? "ENDLESS BOSS · W" + w : "ENDLESS · Wave " + w,
    isBoss,
    recommendedPower: Math.round(190 * Math.pow(1.21, w - 1)),
    bossProfile: { hp, atk, def, spd },
    telegraphEvery: isBoss ? 2 : 3,
    telegraphName: tpl.tele,
    phase2At: isBoss ? 0.5 : 0,
    phase2Name: isBoss ? "WAVE " + w + " OVERDRIVE!" : null,
    rewardGold: Math.round((110 + w * 48) * (isBoss ? 1.45 : 1)),
    rewardXp: Math.round((60 + w * 26) * (isBoss ? 1.4 : 1)),
    firstClearBonus: 0,
    advice: "Chain Perfect Blocks [2] and Weak-Point Crits to survive deeper Endless waves!",
  };
}

// ---------- Live Combo Multiplier System ----------
export const COMBO_TIERS = [
  { min: 0,  mult: 1, critMult: 1.00, label: "x1",               tier: 0 },
  { min: 2,  mult: 2, critMult: 1.12, label: "x2 COMBO",         tier: 1 },
  { min: 5,  mult: 3, critMult: 1.24, label: "x3 HOT STREAK",    tier: 2 },
  { min: 10, mult: 5, critMult: 1.40, label: "x5 UNSTOPPABLE!",  tier: 3 },
];

export function comboMultiplierFor(streak = 0) {
  const s = Math.max(0, Math.floor(Number(streak) || 0));
  let cur = COMBO_TIERS[0];
  for (const t of COMBO_TIERS) {
    if (s >= t.min) cur = t;
  }
  return { ...cur, streak: s };
}

// ---------- 3 Rotating Live Missions ----------
export const MISSION_POOL = [
  { type: "raider_sunk",     title: "Sink Pirate Raiders",       target: 2, baseGold: 130, baseXp: 75,  icon: "☠" },
  { type: "chest_collected", title: "Collect Treasure Chests",   target: 1, baseGold: 110, baseXp: 65,  icon: "💎" },
  { type: "leviathan_hit",   title: "Strike the Sea Leviathan",  target: 5, baseGold: 140, baseXp: 85,  icon: "🐉" },
  { type: "leviathan_slain", title: "Slay a Sea Leviathan",      target: 1, baseGold: 260, baseXp: 150, icon: "⚔" },
  { type: "precision_crit",  title: "Land Battle Precision Crits", target: 2, baseGold: 165, baseXp: 95, icon: "🎯" },
  { type: "upgrade",         title: "Upgrade Island or Warship", target: 1, baseGold: 120, baseXp: 70,  icon: "🔨" },
  { type: "raid_win",        title: "Win a Campaign or Endless Raid", target: 1, baseGold: 190, baseXp: 110, icon: "🏆" },
  { type: "ship_harvest",    title: "Harvest Supply Ships",      target: 2, baseGold: 100, baseXp: 55,  icon: "⛵" },
];

function buildMissionInstance(tpl, seq, cmdLevel = 1) {
  const scale = 1 + Math.max(0, cmdLevel - 1) * 0.14;
  return {
    id: "m-" + seq + "-" + tpl.type,
    type: tpl.type,
    title: tpl.title,
    icon: tpl.icon,
    target: tpl.target,
    progress: 0,
    rewardGold: Math.round(tpl.baseGold * scale),
    rewardXp: Math.round(tpl.baseXp * scale),
  };
}

export function ensureActiveMissions(walletState) {
  if (!walletState) return [];
  if (!Array.isArray(walletState.missions)) walletState.missions = [];
  if (typeof walletState.missionSeq !== "number") walletState.missionSeq = 1;
  const cmdLv = commanderRankFor(walletState.xp || 0).level;
  const activeTypes = new Set(walletState.missions.map((m) => m.type));
  // Starter set prioritizes immediately fun home-ocean actions
  const preferredOrder = [
    "chest_collected", "raider_sunk", "leviathan_hit",
    "upgrade", "raid_win", "precision_crit", "ship_harvest", "leviathan_slain",
  ];
  while (walletState.missions.length < 3) {
    const startIdx = (walletState.missionSeq - 1) % preferredOrder.length;
    let picked = null;
    for (let offset = 0; offset < preferredOrder.length; offset++) {
      const t = preferredOrder[(startIdx + offset) % preferredOrder.length];
      if (!activeTypes.has(t)) {
        picked = MISSION_POOL.find((x) => x.type === t);
        break;
      }
    }
    if (!picked) picked = MISSION_POOL[walletState.missionSeq % MISSION_POOL.length];
    const inst = buildMissionInstance(picked, walletState.missionSeq++, cmdLv);
    walletState.missions.push(inst);
    activeTypes.add(inst.type);
  }
  return walletState.missions;
}

export function recordMissionProgress(walletState, eventType, amount = 1) {
  if (!walletState || !eventType || amount <= 0) return [];
  const list = ensureActiveMissions(walletState);
  const newlyCompleted = [];
  for (const m of list) {
    if (m.type !== eventType) continue;
    const wasDone = m.progress >= m.target;
    m.progress = Math.min(m.target, m.progress + amount);
    if (!wasDone && m.progress >= m.target) {
      newlyCompleted.push(m);
    }
  }
  return newlyCompleted;
}

export function claimMissionReward(walletState, missionId) {
  if (!walletState) return null;
  const list = ensureActiveMissions(walletState);
  const idx = list.findIndex((m) => m.id === missionId);
  if (idx === -1) return null;
  const m = list[idx];
  if (m.progress < m.target) return null;
  list.splice(idx, 1);
  ensureActiveMissions(walletState);
  return {
    mission: m,
    gold: m.rewardGold,
    xp: m.rewardXp,
    replacement: list[list.length - 1],
  };
}

// ---------- Deterministic Island Terrain + Base Buildings + Player Structure Slots ----------
export function generateIsland(address, metrics, builtLevels = null) {
  const seed = hashAddress(address || "solana");
  const rng = mulberry32(seed);
  const archId = metrics.archetype ? metrics.archetype.id : "harbor-village";
  const size = (ARCHETYPES[archId] && ARCHETYPES[archId].gridSize) || 8;
  const center = (size - 1) / 2;

  const tiles = [];
  const landTiles = [];
  const coastTiles = [];
  const canalTiles = [];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - center) / (size * 0.45);
      const dy = (y - center) / (size * 0.45);
      const dist = Math.hypot(dx, dy);
      const noise = (rng() - 0.5) * 0.24;

      let land = false;
      let canal = false;
      let kind = "water";
      let elev = 0;

      if (archId === "castaway-raft") {
        land = Math.abs(x - center) <= 1.25 && Math.abs(y - center) <= 1.25;
        kind = land ? "raft" : "water";
        elev = land ? 0.25 : 0;
      } else if (archId === "program-titan") {
        const cheb = Math.max(Math.abs(x - center), Math.abs(y - center));
        land = cheb <= size * 0.36;
        if (land) {
          kind = cheb <= 1.3 ? "obsidian-core" : "obsidian";
          elev = cheb <= 1.3 ? 1.35 : 0.85;
        }
      } else if (archId === "whale-palace") {
        land = dist + noise * 0.55 < 0.94;
        if (land) {
          if (dist < 0.38) {
            kind = "marble";
            elev = 1.5;
          } else if (dist < 0.66) {
            kind = "stone";
            elev = 1.0;
          } else {
            kind = "sand";
            elev = 0.5;
          }
        }
      } else if (archId === "defi-citadel") {
        land = dist + noise * 0.65 < 0.92;
        if (land) {
          const isCanalRow = Math.round(y) === Math.round(center) + 1 && Math.abs(x - center) <= 2.3;
          if (isCanalRow && dist > 0.22) {
            land = false;
            canal = true;
            kind = "canal";
            elev = 0;
          } else if (dist < 0.42) {
            kind = "stone";
            elev = 1.25;
          } else if (dist < 0.72) {
            kind = "grass";
            elev = 0.8;
          } else {
            kind = "sand";
            elev = 0.42;
          }
        }
      } else {
        land = dist + noise * 0.85 < 0.9;
        if (land) {
          if (dist < 0.42) {
            kind = "grass";
            elev = 1.0;
          } else if (dist < 0.68) {
            kind = "grass";
            elev = 0.68;
          } else {
            kind = "sand";
            elev = 0.38;
          }
        }
      }

      const tile = { x, y, land, canal, kind, elev, elevation: elev };
      tiles.push(tile);
      if (land) landTiles.push(tile);
      if (canal) canalTiles.push(tile);
    }
  }

  const tileAt = (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return null;
    return tiles[y * size + x];
  };

  for (const t of landTiles) {
    const nbrs = [tileAt(t.x + 1, t.y), tileAt(t.x - 1, t.y), tileAt(t.x, t.y + 1), tileAt(t.x, t.y - 1)];
    if (nbrs.some((n) => !n || (!n.land && !n.canal))) {
      t.coast = true;
      coastTiles.push(t);
    }
  }

  const occupied = new Set();
  const mark = (x, y) => occupied.add(x + "," + y);
  const isFreeLand = (x, y) => {
    const t = tileAt(x, y);
    return !!(t && t.land && !occupied.has(x + "," + y));
  };
  const freeLandSorted = (preferCenter = true) =>
    landTiles
      .filter((t) => !occupied.has(t.x + "," + t.y))
      .sort((a, b) => {
        const da = Math.hypot(a.x - center, a.y - center);
        const db = Math.hypot(b.x - center, b.y - center);
        return preferCenter ? da - db : db - da;
      });

  const buildings = [];

  // 1. Centerpiece Citadel
  const centerTile = freeLandSorted(true)[0] || landTiles[0];
  const citadelLevel = Math.max(1, Math.min(5, Math.floor(metrics.score / 20) + 1));
  if (centerTile) {
    const citadelNames = {
      "castaway-raft": "Timber Shelter",
      "harbor-village": "Harbor Town Hall",
      "defi-citadel": "DeFi Grand Spire",
      "whale-palace": "Golden Whale Palace",
      "program-titan": "Executable Core Monolith",
    };
    buildings.push({
      id: "citadel",
      type: "citadel",
      style: archId,
      x: centerTile.x,
      y: centerTile.y,
      level: citadelLevel,
      name: citadelNames[archId] || "City Citadel",
      stat: metrics.sol.toFixed(metrics.sol >= 10 ? 2 : 4) + " SOL · Score " + metrics.score + "/100",
      desc: "Heart of your island, forged from this address's live mainnet SOL balance and activity.",
    });
    mark(centerTile.x, centerTile.y);
  }

  // 2. Player-Built Structures (Lv 1..5) placed on prime island tiles!
  const built = builtLevels ? normalizeBuildings(builtLevels) : emptyBuildings();
  const playerStructures = [];
  const slotPref = [
    { id: "cannon", preferCoast: true },
    { id: "bastion", preferCoast: false },
    { id: "harbor", preferCoast: true },
    { id: "spire", preferCoast: false },
    { id: "vault", preferCoast: false },
  ];
  for (const sp of slotPref) {
    const lv = built[sp.id];
    if (lv <= 0) continue;
    const pool = (sp.preferCoast
      ? coastTiles.filter((t) => !occupied.has(t.x + "," + t.y))
      : landTiles.filter((t) => !occupied.has(t.x + "," + t.y)))
      .sort((a, b) => (b.x + b.y) - (a.x + a.y));
    const spot = pool[0] || freeLandSorted(true)[0];
    if (!spot) continue;
    const def = BUILDING_DEFS[sp.id];
    const obj = {
      id: "built-" + sp.id,
      type: "built_" + sp.id,
      builtId: sp.id,
      style: archId,
      x: spot.x,
      y: spot.y,
      level: lv,
      name: def.name + " Lv " + lv,
      stat: def.effectAt(lv),
      desc: "Player-constructed " + def.role + " structure. Upgrade in the Build tab to grow its 3D form and combat power.",
    };
    buildings.push(obj);
    playerStructures.push(obj);
    mark(spot.x, spot.y);
  }

  // 3. Coastal Lighthouse
  const lhSpot = coastTiles.find((t) => !occupied.has(t.x + "," + t.y)) || freeLandSorted(false)[0];
  if (lhSpot && archId !== "castaway-raft") {
    buildings.push({
      id: "lighthouse",
      type: "lighthouse",
      style: archId,
      x: lhSpot.x,
      y: lhSpot.y,
      level: Math.max(1, Math.min(3, Math.ceil(metrics.txCount / 35))),
      name: archId === "program-titan" ? "Relay Beacon" : "Harbor Lighthouse",
      stat: metrics.txPerDay >= 1 ? "~" + Math.round(metrics.txPerDay) + " txs / day" : metrics.txCount + " recent txs",
      desc: "Rotating beam speed mirrors this address's live transaction tempo on Solana.",
    });
    mark(lhSpot.x, lhSpot.y);
  }

  // 4. Activity Towers / Villas
  const towerCount =
    archId === "castaway-raft"
      ? 0
      : Math.min(archId === "whale-palace" ? 6 : 5, Math.max(1, Math.floor(metrics.txCount / 18) + (metrics.sol >= 100 ? 1 : 0)));
  for (let i = 0; i < towerCount; i++) {
    const spot = freeLandSorted(true)[0];
    if (!spot) break;
    const isVilla = archId === "harbor-village" && i >= 1;
    buildings.push({
      id: "tower-" + i,
      type: isVilla ? "villa" : "tower",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: Math.max(1, Math.min(4, Math.ceil((metrics.txCount + 12) / 28) - (i > 2 ? 1 : 0))),
      name: isVilla ? "Coastal Villa #" + (i + 1) : archId === "program-titan" ? "Compute Node #" + (i + 1) : "District Spire #" + (i + 1),
      stat: metrics.txCount + " recent txs (" + metrics.ok + " ok)",
      desc: "Each burst of mainnet transactions raises new towers across the island.",
    });
    mark(spot.x, spot.y);
  }

  // 5. Market Stalls
  const marketCount =
    archId === "castaway-raft"
      ? 0
      : metrics.tokenCount != null
      ? Math.min(4, Math.max(1, Math.ceil(Math.log2(metrics.tokenCount + 1))))
      : Math.min(3, Math.max(1, Math.floor(metrics.score / 32)));
  for (let i = 0; i < marketCount; i++) {
    const spot = freeLandSorted(false)[0];
    if (!spot) break;
    buildings.push({
      id: "market-" + i,
      type: "market",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: 1,
      name: archId === "program-titan" ? "Liquidity Router Bay" : "Harbor Market Stall",
      stat: metrics.tokenCount != null ? metrics.tokenCount + " SPL tokens" : "Active trade district",
      desc: "Colorful trade stalls representing token activity and swaps.",
    });
    mark(spot.x, spot.y);
  }

  // 6. On-chain Aegis Pylons (ambient from clean execution)
  const shieldCount =
    archId === "castaway-raft"
      ? 0
      : metrics.successRate >= 0.94 && metrics.txCount >= 10
      ? 2
      : metrics.successRate >= 0.85
      ? 1
      : 0;
  for (let i = 0; i < shieldCount; i++) {
    const spot = freeLandSorted(true)[0];
    if (!spot) break;
    buildings.push({
      id: "shield-" + i,
      type: "shield",
      style: archId,
      x: spot.x,
      y: spot.y,
      level: 1,
      name: "Clean-Exec Pylon",
      stat: Math.round(metrics.successRate * 100) + "% tx success",
      desc: "Clean on-chain execution powers ambient defense pylons.",
    });
    mark(spot.x, spot.y);
  }

  // 7. Repair Yards
  const repairCount =
    archId === "castaway-raft"
      ? 0
      : metrics.failed > 0 && metrics.successRate < 0.95
      ? Math.min(2, Math.ceil((1 - metrics.successRate) * 6))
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

  // 8. Bridges across inland canal tiles
  const bridges = [];
  if (canalTiles.length >= 2) {
    const bTile = canalTiles[Math.floor(canalTiles.length / 2)];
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

  // 9. Trees
  const trees = [];
  if (archId !== "castaway-raft" && archId !== "program-titan") {
    const freeForTrees = landTiles.filter((t) => isFreeLand(t.x, t.y));
    const maxTrees = Math.min(9, Math.floor(freeForTrees.length * 0.42));
    for (let i = 0; i < maxTrees; i++) {
      const idx = Math.floor(rng() * freeForTrees.length);
      const t = freeForTrees.splice(idx, 1)[0];
      if (!t) break;
      trees.push({ x: t.x, y: t.y, variant: i % 3, swayOffset: rng() * Math.PI * 2 });
    }
  }

  // 10. Piers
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
    playerStructures,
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

// ---------- Themes, Badges & Per-Wallet Progression ----------
export const THEMES = [
  { id: "day", name: "Daylight", minXp: 0 },
  { id: "sunset", name: "Sunset", minXp: 40 },
  { id: "neon", name: "Neon Night", minXp: 120 },
  { id: "frost", name: "Arctic Frost", minXp: 240 },
];

export function themeUnlocked(themeId, xp) {
  const t = THEMES.find((x) => x.id === themeId);
  return t ? xp >= t.minXp : false;
}

export const BADGES = [
  { id: "first-landfall", name: "First Landfall", desc: "Open any Solana island." },
  { id: "sol-vault", name: "SOL Vault", desc: "Visit a city holding at least 10 SOL." },
  { id: "first-build", name: "Master Builder", desc: "Construct your first island structure." },
  { id: "raider-slayer", name: "Coast Defender", desc: "Sink an invading pirate raider ship." },
  { id: "perfect-block", name: "Iron Timing", desc: "Trigger a Perfect Block against a telegraphed attack." },
  { id: "first-win", name: "First Conquest", desc: "Win a naval battle or campaign stage." },
  { id: "harbor-master", name: "Harbor Master", desc: "Harvest 5 supply or treasure ships." },
  { id: "tactician", name: "Tactical Commander", desc: "Use Salvo, Shield, and Storm in combat." },
  { id: "whale-slayer", name: "Whale Slayer", desc: "Defeat the Wintermute Bot wallet (Stage 5)." },
  { id: "titan-conqueror", name: "Solana Conqueror", desc: "Conquer the MEXC wallet (Stage 6)." },
];

export function freshWalletState() {
  return {
    gold: 95,
    xp: 0,
    buildings: emptyBuildings(),
    fleet: emptyFleet(),
    skills: emptySkills(),
    campaignStars: {},
    harborBank: 0,
    raidersSunk: 0,
    perfectBlocks: 0,
    bestEndlessWave: 0,
    chestsCollected: 0,
    leviathansSlain: 0,
    maxCombo: 0,
    missions: [],
    missionSeq: 1,
  };
}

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
    raidersSunk: 0,
    perfectBlocks: 0,
    theme: "day",
    sound: false,
    wallets: {},
  };
}

export function getWalletState(progress, address) {
  if (!progress.wallets || typeof progress.wallets !== "object") progress.wallets = {};
  const key = address || "default";
  if (!progress.wallets[key]) {
    progress.wallets[key] = freshWalletState();
  }
  const ws = progress.wallets[key];
  ws.buildings = normalizeBuildings(ws.buildings);
  ws.fleet = normalizeFleet(ws.fleet);
  ws.skills = normalizeSkills(ws.skills);
  ws.gold = Math.max(0, Math.round(Number(ws.gold) || 0));
  ws.xp = Math.max(0, Math.round(Number(ws.xp) || 0));
  ws.harborBank = Math.max(0, Number(ws.harborBank) || 0);
  if (!ws.campaignStars || typeof ws.campaignStars !== "object") ws.campaignStars = {};
  ws.bestEndlessWave = Math.max(0, Math.floor(Number(ws.bestEndlessWave) || 0));
  ws.chestsCollected = Math.max(0, Math.floor(Number(ws.chestsCollected) || 0));
  ws.leviathansSlain = Math.max(0, Math.floor(Number(ws.leviathansSlain) || 0));
  ws.maxCombo = Math.max(0, Math.floor(Number(ws.maxCombo) || 0));
  ensureActiveMissions(ws);
  return ws;
}

export function matchupKey(addrA, addrB) {
  return [String(addrA || ""), String(addrB || "")].sort().join("|");
}

export function evaluateBadges(progress, metrics, walletState = null) {
  const have = new Set(progress.badges || []);
  const newly = [];
  const grant = (id) => {
    if (!have.has(id)) {
      have.add(id);
      newly.push(id);
    }
  };
  if ((progress.visited || []).length >= 1) grant("first-landfall");
  if (metrics && metrics.sol >= 10) grant("sol-vault");
  if (walletState && totalBuildingLevels(walletState.buildings) >= 1) grant("first-build");
  if ((progress.raidersSunk || 0) >= 1 || (walletState && walletState.raidersSunk >= 1)) grant("raider-slayer");
  if ((progress.perfectBlocks || 0) >= 1 || (walletState && walletState.perfectBlocks >= 1)) grant("perfect-block");
  if ((progress.wins || 0) >= 1) grant("first-win");
  if ((progress.harvested || 0) >= 5) grant("harbor-master");
  if ((progress.abilitiesUsed || []).length >= 3) grant("tactician");
  if (walletState && (walletState.campaignStars?.["stage-5"] || 0) >= 1) grant("whale-slayer");
  if (walletState && (walletState.campaignStars?.["stage-6"] || 0) >= 1) grant("titan-conqueror");
  return { badges: [...have], newly };
}

// ---------- Active Tactical Naval Combat Engine (with Telegraphs, Perfect Block & 4th Ultimate) ----------
export const ABILITY_DEFS = {
  salvo: {
    id: "salvo",
    key: "1",
    name: "Salvo Cannon",
    cost: 30,
    desc: "Heavy artillery barrage scaled by ATK & Cannon Battery level.",
  },
  aegis: {
    id: "aegis",
    key: "2",
    name: "Aegis Shield",
    cost: 25,
    desc: "Raises hexagonal dome + repairs HP. Hit during red warning for PERFECT BLOCK (+25⚡)!",
  },
  storm: {
    id: "storm",
    key: "3",
    name: "Solana Storm",
    cost: 45,
    desc: "Sky lightning strike scaled by Storm Spire; drains enemy energy.",
  },
  orbital: {
    id: "orbital",
    key: "4",
    name: "Solar Orbital",
    cost: 0,
    ultCost: 100,
    requiresRank: 3,
    desc: "Commander Lv 3 Ultimate: 5-beam orbital solar barrage dealing massive damage!",
  },
};

export function createBattleState(cityA, cityB, options = {}) {
  const fleetA = options.fleetA ? normalizeFleet(options.fleetA) : emptyFleet();
  const skillsA = options.skillsA ? normalizeSkills(options.skillsA) : emptySkills();
  const statsA = options.statsA || combatStats(cityA.metrics, options.buildingsA || null, {
    xp: options.xpA || 0,
    fleet: fleetA,
    skills: skillsA,
  });
  const statsB = options.statsB || combatStats(cityB.metrics, options.buildingsB || null, {
    bossProfile: options.bossProfile || null,
    scaleAsRaidBoss: !!options.scaleAsRaidBoss,
  });
  const seed = hashAddress((cityA.address || "a") + ":" + (cityB.address || "b"));
  const rng = mulberry32(seed);
  const campaignStage = options.campaignStage || null;
  const raidDiff = !campaignStage && options.scaleAsRaidBoss ? raidDifficultyFor(cityB.metrics) : null;

  return {
    rng,
    playerSide: options.playerSide || "A",
    round: 0,
    maxRounds: 36,
    done: false,
    winner: null,
    campaignStage,
    isBoss: !!(campaignStage?.isBoss || raidDiff?.multiPhase),
    bossPhase: 1,
    phase2At: campaignStage ? campaignStage.phase2At : raidDiff?.multiPhase ? 0.52 : 0,
    phase2Name: campaignStage ? campaignStage.phase2Name : raidDiff?.phaseName || null,
    telegraphEvery: campaignStage ? campaignStage.telegraphEvery : raidDiff?.multiPhase ? 2 : 3,
    telegraphName: campaignStage ? campaignStage.telegraphName : raidDiff?.multiPhase ? "WHALE BROADSIDE" : "HEAVY BARRAGE",
    enemyTelegraph: false,
    enemyTelegraphRounds: 0,
    perfectBlockReady: false,
    perfectBlocks: 0,
    precisionStrikes: 0,
    dronesIntercepted: 0,
    enemyDisruptTurns: 0,
    a: {
      side: "A",
      name: cityA.label || shortAddress(cityA.address),
      address: cityA.address,
      stats: statsA,
      hp: statsA.hp,
      maxHp: statsA.hp,
      energy: 40,
      maxEnergy: 100,
      ult: 0,
      shieldTurns: 0,
      perfectShield: false,
      fleet: fleetA,
      skills: skillsA,
      successRate: cityA.metrics.successRate,
    },
    b: {
      side: "B",
      name: cityB.label || shortAddress(cityB.address),
      address: cityB.address,
      stats: statsB,
      hp: statsB.hp,
      maxHp: statsB.hp,
      energy: 30,
      maxEnergy: 100,
      ult: 0,
      shieldTurns: 0,
      perfectShield: false,
      fleet: emptyFleet(),
      skills: emptySkills(),
      successRate: cityB.metrics.successRate,
    },
    log: [],
  };
}

function resolveHit(state, attacker, defender, mult = 1, kind = "volley", extra = {}) {
  const roll = 0.9 + state.rng() * 0.22;
  const critChance = 0.08 + attacker.successRate * 0.14 + (attacker.stats.critBonus || 0);
  const crit = extra.forceCrit || state.rng() < critChance;
  const disrupted = !!(defender === state.b && state.enemyDisruptTurns > 0 && !extra.ignoreDisrupt);
  const effDef = disrupted ? defender.stats.def * 0.72 : defender.stats.def;
  if (disrupted && !extra.keepDisrupt) state.enemyDisruptTurns = Math.max(0, state.enemyDisruptTurns - 1);
  const critMult = extra.critMult || 1.48;
  const raw = Math.max(8, attacker.stats.atk * mult - effDef * 0.34) * roll * (crit ? critMult : 1);

  let dmg = Math.max(6, Math.round(raw));
  let shielded = false;
  let perfectBlocked = false;
  let perfectEnergy = 0;
  let perfectHeal = 0;

  if (defender.shieldTurns > 0) {
    shielded = true;
    const baseBlock = 0.56 + (defender.stats.shieldBonus || 0);
    const hasTactician = !!defender.skills?.master_tactician;
    if ((defender.perfectShield || (hasTactician && extra.isTelegraphed)) && extra.isTelegraphed) {
      perfectBlocked = true;
      dmg = Math.max(4, Math.round(dmg * 0.18));
      perfectEnergy = hasTactician ? 35 : 25;
      defender.energy = Math.min(defender.maxEnergy, defender.energy + perfectEnergy);
      defender.ult = Math.min(100, defender.ult + (hasTactician ? 32 : 28));
      if (hasTactician) {
        perfectHeal = Math.round(defender.maxHp * 0.08);
        defender.hp = Math.min(defender.maxHp, defender.hp + perfectHeal);
      }
      if (!extra.keepPerfectShield) defender.perfectShield = false;
      state.perfectBlocks = (state.perfectBlocks || 0) + 1;
    } else {
      dmg = Math.max(5, Math.round(dmg * Math.max(0.2, 1 - baseBlock)));
    }
  }

  let nextHp = Math.max(0, defender.hp - dmg);
  if (state.phase2At > 0 && state.bossPhase === 1 && defender === state.b) {
    const floorHp = Math.max(1, Math.floor(defender.maxHp * (state.phase2At - 0.03)));
    if (nextHp < floorHp) nextHp = floorHp;
  }
  defender.hp = nextHp;
  attacker.ult = Math.min(100, attacker.ult + (kind === "orbital" ? 0 : crit ? 18 : 12));
  defender.ult = Math.min(100, defender.ult + 10);

  return { dmg, crit, shielded, perfectBlocked, perfectEnergy, perfectHeal, disrupted };
}

export function useBattleAbility(state, side, abilityId) {
  if (state.done) return null;
  const actor = side === "A" ? state.a : state.b;
  const target = side === "A" ? state.b : state.a;
  const def = ABILITY_DEFS[abilityId];
  if (!def) return null;

  if (abilityId === "orbital") {
    if (!actor.stats.canOrbital || actor.ult < 100) return null;
    actor.ult = 0;
    const { dmg, crit, shielded } = resolveHit(state, actor, target, 3.05 * (actor.stats.orbitalMult || 1), "orbital", { forceCrit: true });
    const ev = {
      round: state.round,
      kind: "orbital",
      from: side,
      to: target.side,
      dmg,
      crit,
      shielded,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: actor.name + " unleashes SOLAR ORBITAL VOLLEY for " + dmg + " DMG!",
    };
    state.log.push(ev);
    checkBattleEnd(state);
    return ev;
  }

  if (actor.energy < def.cost) return null;
  actor.energy -= def.cost;

  if (abilityId === "salvo") {
    const salvoMult = 1.62 * (actor.stats.salvoMult || 1);
    const { dmg, crit, shielded } = resolveHit(state, actor, target, salvoMult, "salvo");
    const ev = {
      round: state.round,
      kind: "salvo",
      from: side,
      to: target.side,
      dmg,
      crit,
      shielded,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: actor.name + " fires Salvo Cannon for " + dmg + " DMG" + (crit ? " (CRIT!)" : "") + (shielded ? " [shielded]" : "") + ".",
    };
    state.log.push(ev);
    checkBattleEnd(state);
    return ev;
  }

  if (abilityId === "aegis") {
    const hasTactician = !!actor.skills?.master_tactician;
    actor.shieldTurns = hasTactician ? 3 : 2;
    const isPerfectWindow = side === "A" && (state.enemyTelegraph || hasTactician);
    if (isPerfectWindow) actor.perfectShield = true;
    const heal = Math.round(actor.maxHp * (0.09 + (actor.stats.shieldBonus || 0) * 0.4));
    actor.hp = Math.min(actor.maxHp, actor.hp + heal);
    const ev = {
      round: state.round,
      kind: "aegis",
      side,
      from: side,
      to: side,
      heal,
      perfectPrimed: isPerfectWindow,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: isPerfectWindow
        ? actor.name + " times AEGIS SHIELD perfectly! Ready to counter +" + heal + " HP!"
        : actor.name + " raises Aegis Shield (+" + heal + " HP, 2 turns).",
    };
    state.log.push(ev);
    return ev;
  }

  if (abilityId === "storm") {
    const stormMult = (1.3 + actor.successRate * 0.72) * (actor.stats.stormMult || 1);
    const { dmg, crit, shielded } = resolveHit(state, actor, target, stormMult, "storm");
    const drained = Math.min(target.energy, 24);
    target.energy -= drained;
    const ev = {
      round: state.round,
      kind: "storm",
      from: side,
      to: target.side,
      dmg,
      crit,
      shielded,
      drained,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: actor.name + " summons Solana Storm for " + dmg + " DMG" + (crit ? " (CRIT!)" : "") + " & drains " + drained + " ⚡!",
    };
    state.log.push(ev);
    checkBattleEnd(state);
    return ev;
  }

  return null;
}

export function triggerPrecisionStrike(state, side = "A", targetLabel = "Weak Point", comboCritMult = 1) {
  if (!state || state.done) return null;
  const actor = side === "A" ? state.a : state.b;
  const target = side === "A" ? state.b : state.a;
  const hit = resolveHit(state, actor, target, 1.0, "precision_crit", {
    forceCrit: true,
    critMult: 1.75 * Math.max(1, Math.min(1.6, Number(comboCritMult) || 1)),
    ignoreDisrupt: true,
  });
  if (side === "A") {
    state.enemyDisruptTurns = Math.max(state.enemyDisruptTurns || 0, 1);
    state.precisionStrikes = (state.precisionStrikes || 0) + 1;
  }
  actor.energy = Math.min(actor.maxEnergy, actor.energy + 8);
  actor.ult = Math.min(100, actor.ult + 10);
  const ev = {
    round: state.round,
    kind: "precision_crit",
    from: side,
    to: target.side,
    targetLabel,
    ...hit,
    crit: true,
    disruptedEnemy: side === "A",
    energyGain: 8,
    hpA: state.a.hp,
    hpB: state.b.hp,
    text: "🎯 PRECISION CRIT on " + targetLabel + "! " + hit.dmg + " DMG (1.75×) & enemy defense disrupted!",
  };
  state.log.push(ev);
  checkBattleEnd(state);
  return ev;
}

export function interceptBattleDrone(state, side = "A") {
  if (!state || state.done) return null;
  const actor = side === "A" ? state.a : state.b;
  const energyGain = 12;
  actor.energy = Math.min(actor.maxEnergy, actor.energy + energyGain);
  actor.ult = Math.min(100, actor.ult + 6);
  if (side === "A") state.dronesIntercepted = (state.dronesIntercepted || 0) + 1;
  const ev = {
    round: state.round,
    kind: "drone_intercept",
    side,
    from: side,
    to: side,
    energyGain,
    hpA: state.a.hp,
    hpB: state.b.hp,
    text: "🛡 Boss Drone shot down mid-air! +" + energyGain + " ⚡ Energy!",
  };
  state.log.push(ev);
  return ev;
}

export function applyDroneImpact(state, targetSide = "A") {
  if (!state || state.done) return null;
  const attacker = targetSide === "A" ? state.b : state.a;
  const defender = targetSide === "A" ? state.a : state.b;
  const hit = resolveHit(state, attacker, defender, 0.56, "drone_hit", {
    ignoreDisrupt: true,
  });
  const ev = {
    round: state.round,
    kind: "drone_hit",
    from: attacker.side,
    to: defender.side,
    ...hit,
    hpA: state.a.hp,
    hpB: state.b.hp,
    text: "💥 Enemy Boss Drone struck " + defender.name + " for " + hit.dmg + " DMG" + (hit.shielded ? " [shielded]" : "") + "!",
  };
  state.log.push(ev);
  checkBattleEnd(state);
  return ev;
}

function checkBattleEnd(state) {
  if (state.a.hp <= 0 || state.b.hp <= 0) {
    state.done = true;
    state.winner = state.a.hp >= state.b.hp ? "A" : "B";
    state.enemyTelegraph = false;
  }
  return state.done;
}

export function battleStarsFor(state) {
  if (!state.done || state.winner !== state.playerSide) return 0;
  const p = state.playerSide === "A" ? state.a : state.b;
  const ratio = p.hp / Math.max(1, p.maxHp);
  if (ratio >= 0.65) return 3;
  if (ratio >= 0.35) return 2;
  return 1;
}

export function tickBattleExchange(state) {
  if (state.done) return [];
  state.round += 1;
  const events = [];

  state.a.energy = Math.min(state.a.maxEnergy, state.a.energy + (state.a.stats.energyRegen || 18));
  state.b.energy = Math.min(state.b.maxEnergy, state.b.energy + (state.b.stats.energyRegen || 18));

  // Skill: Auto-Repair Drones regenerates 4% Max HP every turn in battle
  if (state.a.skills?.auto_repair && state.a.hp > 0 && state.a.hp < state.a.maxHp) {
    const heal = Math.max(8, Math.round(state.a.maxHp * 0.04));
    state.a.hp = Math.min(state.a.maxHp, state.a.hp + heal);
    const repEv = {
      round: state.round,
      kind: "repair",
      side: "A",
      from: "A",
      to: "A",
      heal,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: "🔧 Auto-Repair Drones restore +" + heal + " HP!",
    };
    state.log.push(repEv);
    events.push(repEv);
  }

  if (state.phase2At > 0 && state.bossPhase === 1 && state.b.hp > 0 && state.b.hp / state.b.maxHp <= state.phase2At) {
    state.bossPhase = 2;
    state.b.stats = { ...state.b.stats, atk: Math.round(state.b.stats.atk * 1.22) };
    state.b.energy = Math.min(state.b.maxEnergy, state.b.energy + 35);
    const phaseEv = {
      round: state.round,
      kind: "phase2",
      side: "B",
      from: "B",
      to: "A",
      phaseName: state.phase2Name || "BOSS ENRAGE!",
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: "⚡ PHASE 2: " + (state.phase2Name || state.b.name + " ENRAGES!") + " Storm front hits & attack power surges!",
    };
    state.log.push(phaseEv);
    events.push(phaseEv);
  }

  const hitA = resolveHit(state, state.a, state.b, 0.86, "volley");
  const evA = {
    round: state.round,
    kind: "volley",
    from: "A",
    to: "B",
    ...hitA,
    hpA: state.a.hp,
    hpB: state.b.hp,
    text: state.a.name + " fires volley for " + hitA.dmg + " DMG" + (hitA.crit ? " (CRIT!)" : "") + ".",
  };
  state.log.push(evA);
  events.push(evA);
  if (checkBattleEnd(state)) return events;

  // Player 3D Naval Fleet Volley (when warships are built!)
  const fA = state.a.fleet;
  const activeShips = fA ? SHIP_ORDER.filter((id) => (fA[id] || 0) > 0) : [];
  if (activeShips.length > 0) {
    const fleetScale = (fA.gunboat * 0.08 + fA.destroyer * 0.14 + fA.dreadnought * 0.24) * (state.a.stats.fleetMult || 1);
    const shipClass = fA.dreadnought > 0 ? "dreadnought" : fA.destroyer > 0 ? "destroyer" : "gunboat";
    const hitFleet = resolveHit(state, state.a, state.b, Math.min(1.4, 0.28 + fleetScale), "fleet");
    const evFleet = {
      round: state.round,
      kind: "fleet_volley",
      from: "A",
      to: "B",
      shipClass,
      ships: activeShips,
      ...hitFleet,
      hpA: state.a.hp,
      hpB: state.b.hp,
      text: "⚓ Naval Fleet (" + activeShips.map((id) => SHIP_DEFS[id].name.split(" ")[1]).join(" + ") + ") fires for " + hitFleet.dmg + " DMG" + (hitFleet.crit ? " (CRIT!)" : "") + "!",
    };
    state.log.push(evFleet);
    events.push(evFleet);
    if (checkBattleEnd(state)) return events;
  }

  if (state.enemyTelegraph) {
    state.enemyTelegraph = false;
    const isPhase2Double = state.bossPhase === 2;
    const hitCount = isPhase2Double ? 2 : 1;
    for (let h = 0; h < hitCount; h++) {
      const heavyMult = isPhase2Double ? 1.32 : 1.85;
      const hitHeavy = resolveHit(state, state.b, state.a, heavyMult, "heavy", {
        isTelegraphed: true,
        keepPerfectShield: isPhase2Double && h === 0,
      });
      const pbNote = hitHeavy.perfectBlocked
        ? "+" + hitHeavy.perfectEnergy + "⚡" + (hitHeavy.perfectHeal ? " +" + hitHeavy.perfectHeal + " HP" : "")
        : "";
      const evHeavy = {
        round: state.round,
        kind: hitHeavy.perfectBlocked ? "perfect_block" : "salvo",
        from: "B",
        to: "A",
        ...hitHeavy,
        doubleBarrage: isPhase2Double,
        hitIndex: h,
        telegraphName: state.telegraphName,
        hpA: state.a.hp,
        hpB: state.b.hp,
        text: hitHeavy.perfectBlocked
          ? "★ PERFECT BLOCK! " + state.a.name + " counters " + state.telegraphName + (isPhase2Double ? " [" + (h + 1) + "/2]" : "") + " (" + hitHeavy.dmg + " DMG, " + pbNote + ")!"
          : "💥 " + state.b.name + " unleashes " + state.telegraphName + (isPhase2Double ? " [" + (h + 1) + "/2]" : "") + " for " + hitHeavy.dmg + " DMG" + (hitHeavy.shielded ? " [shielded]" : "!"),
      };
      state.log.push(evHeavy);
      events.push(evHeavy);
      if (checkBattleEnd(state)) return events;
    }
  } else {
    const freq = state.bossPhase === 2 ? 2 : state.telegraphEvery || 3;
    if (state.round % freq === 0 && state.round >= 2) {
      state.enemyTelegraph = true;
      const warnEv = {
        round: state.round,
        kind: "telegraph",
        from: "B",
        to: "A",
        telegraphName: state.telegraphName,
        hpA: state.a.hp,
        hpB: state.b.hp,
        text: "⚠ WARNING: " + state.b.name + " is charging " + state.telegraphName + "! Hit Aegis Shield [2]!",
      };
      state.log.push(warnEv);
      events.push(warnEv);
    } else {
      let aiUsed = false;
      if (state.b.energy >= 50 && state.round % 3 === 1) {
        const abEv = useBattleAbility(state, "B", state.b.hp < state.b.maxHp * 0.45 && state.b.shieldTurns === 0 ? "aegis" : "salvo");
        if (abEv) {
          events.push(abEv);
          aiUsed = true;
        }
      }
      if (!aiUsed && !state.done) {
        const hitB = resolveHit(state, state.b, state.a, 0.88, "volley");
        const evB = {
          round: state.round,
          kind: "volley",
          from: "B",
          to: "A",
          ...hitB,
          hpA: state.a.hp,
          hpB: state.b.hp,
          text: state.b.name + " fires back for " + hitB.dmg + " DMG" + (hitB.crit ? " (CRIT!)" : "") + (hitB.shielded ? " [shielded]" : "") + ".",
        };
        state.log.push(evB);
        events.push(evB);
      }
    }
  }

  if (state.a.shieldTurns > 0) {
    state.a.shieldTurns -= 1;
    if (state.a.shieldTurns === 0) state.a.perfectShield = false;
  }
  if (state.b.shieldTurns > 0) state.b.shieldTurns -= 1;

  if (!state.done && state.round >= state.maxRounds) {
    state.done = true;
    state.winner = state.a.hp >= state.b.hp ? "A" : "B";
  }
  return events;
}

export function simulateBattle(cityA, cityB, options = {}) {
  const st = createBattleState(cityA, cityB, options);
  while (!st.done) tickBattleExchange(st);
  return {
    winner: st.winner,
    rounds: st.round,
    a: { name: st.a.name, hp: st.a.hp, maxHp: st.a.maxHp, stats: st.a.stats },
    b: { name: st.b.name, hp: st.b.hp, maxHp: st.b.maxHp, stats: st.b.stats },
    log: st.log,
  };
}
