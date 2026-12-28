// Pure Solana wallet metrics, 3D naval battle progression, and deterministic island encounter logic.

export const HELIN_WALLET = "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9";

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function isValidAddress(addr) {
  return typeof addr === "string" && BASE58_RE.test(addr.trim());
}

export function shortAddress(addr) {
  if (!addr || addr.length < 10) return addr || "";
  return addr.slice(0, 4) + "…" + addr.slice(-4);
}

export function formatSol(sol) {
  const n = Number(sol) || 0;
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M SOL";
  if (n >= 10_000) return Math.round(n).toLocaleString("en-US") + " SOL";
  if (n >= 100) return n.toLocaleString("en-US", { maximumFractionDigits: 1 }) + " SOL";
  if (n >= 1) return n.toFixed(2) + " SOL";
  return n.toFixed(4) + " SOL";
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeSignatures(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x) => x && typeof x === "object")
    .map((x) => ({
      signature: x.signature,
      slot: typeof x.slot === "number" ? x.slot : null,
      blockTime: typeof x.blockTime === "number" ? x.blockTime : null,
      err: x.err ? 1 : 0,
    }));
}

export function computeMetrics(snapshot) {
  const lamports = Math.max(0, Number(snapshot?.lamports) || 0);
  const sol = lamports / 1e9;
  const sigs = normalizeSignatures(snapshot?.signatures || []);
  const txCount = sigs.length;
  const okCount = sigs.filter((s) => !s.err).length;
  const successRate = txCount > 0 ? okCount / txCount : 1;
  const times = sigs.map((s) => s.blockTime).filter((t) => typeof t === "number" && t > 0);
  let spanDays = 1;
  if (times.length >= 2) {
    const newest = Math.max(...times);
    const oldest = Math.min(...times);
    spanDays = Math.max(1 / 24, (newest - oldest) / 86400);
  }
  const txPerDay = txCount > 0 ? Math.min(5000, txCount / spanDays) : 0;
  const executable = !!snapshot?.account?.executable;
  const tokenCount = typeof snapshot?.tokenCount === "number" ? snapshot.tokenCount : null;
  return {
    lamports,
    sol,
    txCount,
    okCount,
    successRate,
    txPerDay,
    executable,
    tokenCount,
    slot: snapshot?.slot || null,
    fetchedAt: snapshot?.fetchedAt || null,
  };
}

// ---------- 20 Commander Ranks ----------
export const COMMANDER_RANKS = [
  { level: 1, title: "Deckhand", xpReq: 0, hpBonus: 0, dmgBonus: 0, goldBonus: 0 },
  { level: 2, title: "Corsair", xpReq: 120, hpBonus: 0.06, dmgBonus: 0.05, goldBonus: 0.05 },
  { level: 3, title: "Helmsman", xpReq: 280, hpBonus: 0.12, dmgBonus: 0.10, goldBonus: 0.10 },
  { level: 4, title: "Quartermaster", xpReq: 490, hpBonus: 0.18, dmgBonus: 0.16, goldBonus: 0.15 },
  { level: 5, title: "Gunner Captain", xpReq: 760, hpBonus: 0.25, dmgBonus: 0.22, goldBonus: 0.20 },
  { level: 6, title: "Privateer", xpReq: 1100, hpBonus: 0.32, dmgBonus: 0.28, goldBonus: 0.25 },
  { level: 7, title: "Frigate Master", xpReq: 1520, hpBonus: 0.40, dmgBonus: 0.35, goldBonus: 0.30 },
  { level: 8, title: "Commodore", xpReq: 2050, hpBonus: 0.48, dmgBonus: 0.42, goldBonus: 0.36 },
  { level: 9, title: "Fleet Commander", xpReq: 2700, hpBonus: 0.56, dmgBonus: 0.50, goldBonus: 0.42 },
  { level: 10, title: "Armada Admiral", xpReq: 3500, hpBonus: 0.65, dmgBonus: 0.58, goldBonus: 0.48 },
  { level: 11, title: "Abyssal Hunter", xpReq: 4450, hpBonus: 0.74, dmgBonus: 0.66, goldBonus: 0.55 },
  { level: 12, title: "Whale Slayer", xpReq: 5600, hpBonus: 0.84, dmgBonus: 0.75, goldBonus: 0.62 },
  { level: 13, title: "Iron Dreadnought", xpReq: 6950, hpBonus: 0.94, dmgBonus: 0.85, goldBonus: 0.70 },
  { level: 14, title: "Storm Sovereign", xpReq: 8550, hpBonus: 1.05, dmgBonus: 0.95, goldBonus: 0.78 },
  { level: 15, title: "Solana Warlord", xpReq: 10400, hpBonus: 1.18, dmgBonus: 1.06, goldBonus: 0.86 },
  { level: 16, title: "Tidal Emperor", xpReq: 12600, hpBonus: 1.32, dmgBonus: 1.18, goldBonus: 0.95 },
  { level: 17, title: "Epoch Vanguard", xpReq: 15200, hpBonus: 1.46, dmgBonus: 1.32, goldBonus: 1.05 },
  { level: 18, title: "Vault Breaker", xpReq: 18200, hpBonus: 1.62, dmgBonus: 1.46, goldBonus: 1.15 },
  { level: 19, title: "Genesis Admiral", xpReq: 21800, hpBonus: 1.80, dmgBonus: 1.62, goldBonus: 1.25 },
  { level: 20, title: "Ocean Legend", xpReq: 26000, hpBonus: 2.00, dmgBonus: 1.80, goldBonus: 1.40 },
];

export function commanderRankFor(xp = 0) {
  const n = Math.max(0, Number(xp) || 0);
  let idx = 0;
  for (let i = 0; i < COMMANDER_RANKS.length; i++) {
    if (n >= COMMANDER_RANKS[i].xpReq) idx = i;
  }
  const cur = COMMANDER_RANKS[idx];
  const next = COMMANDER_RANKS[idx + 1] || null;
  const progress = next ? Math.min(1, Math.max(0, (n - cur.xpReq) / Math.max(1, next.xpReq - cur.xpReq))) : 1;
  return { ...cur, xp: n, nextXp: next ? next.xpReq : cur.xpReq, progress };
}

// ---------- 4 Visual 3D Warship Classes ----------
export const SHIP_CLASSES = [
  {
    tier: 1,
    id: "sloop",
    name: "Corsair Sloop",
    minTotalUpgrades: 0,
    turrets: 1,
    scale: 1.0,
    hullColor: 0x3b4d66,
    trimColor: 0xd8a64e,
    desc: "Fast wooden-and-steel starter warship with a single twin-barrel deck turret.",
  },
  {
    tier: 2,
    id: "frigate",
    name: "Solana Frigate",
    minTotalUpgrades: 4,
    turrets: 2,
    scale: 1.14,
    hullColor: 0x1e4d6b,
    trimColor: 0x38e8d6,
    desc: "Sleek dual-turret warship with turquoise Solana trim and armored bow.",
  },
  {
    tier: 3,
    id: "destroyer",
    name: "Abyssal Destroyer",
    minTotalUpgrades: 10,
    turrets: 3,
    scale: 1.28,
    hullColor: 0x1f2b44,
    trimColor: 0x9945ff,
    desc: "Heavy triple-turret steel battleship built to storm whale strongholds.",
  },
  {
    tier: 4,
    id: "dreadnought",
    name: "Golden Dreadnought",
    minTotalUpgrades: 17,
    turrets: 4,
    scale: 1.42,
    hullColor: 0x262033,
    trimColor: 0xffcf56,
    desc: "Apex 4-turret gilded flagship with glowing energy keel and massive firepower.",
  },
];

// ---------- 5 Shipyard Upgrades (Lv 0 -> Lv 5) ----------
export const UPGRADE_ORDER = ["hull", "cannons", "engine", "aegis", "wingmen"];

export const SHIPYARD_UPGRADES = {
  hull: {
    id: "hull",
    name: "Armored Hull",
    icon: "🛡",
    maxLevel: 5,
    costs: [110, 260, 520, 980, 1750],
    role: "Survivability & Armor",
    effectAt(lv) {
      return "+" + lv * 140 + " Max HP · +" + lv * 8 + "% Damage Reduction";
    },
  },
  cannons: {
    id: "cannons",
    name: "Broadside Cannons",
    icon: "💥",
    maxLevel: 5,
    costs: [120, 280, 560, 1050, 1850],
    role: "Firepower & Volley Size",
    effectAt(lv) {
      const barrels = 2 + Math.min(3, Math.floor((lv + 1) / 2));
      return "+" + lv * 24 + " Shell DMG · " + barrels + "-Barrel Volley · Faster Reload";
    },
  },
  engine: {
    id: "engine",
    name: "Turbine Engines",
    icon: "⚡",
    maxLevel: 5,
    costs: [100, 240, 480, 880, 1500],
    role: "Speed, Rudder & Turbo",
    effectAt(lv) {
      return "+" + lv * 12 + "% Speed & Turn · Longer Turbo Boost";
    },
  },
  aegis: {
    id: "aegis",
    name: "Aegis & Torpedoes",
    icon: "🌀",
    maxLevel: 5,
    costs: [130, 300, 600, 1100, 1950],
    role: "Shield Dome & Torpedo Salvo",
    effectAt(lv) {
      return "+" + lv * 45 + " Torpedo DMG · +" + (lv * 0.6).toFixed(1) + "s Shield Dome";
    },
  },
  wingmen: {
    id: "wingmen",
    name: "Escort Armada",
    icon: "⚓",
    maxLevel: 5,
    costs: [180, 420, 820, 1450, 2400],
    role: "3D AI Wingman Gunboats",
    effectAt(lv) {
      if (lv === 0) return "No escorts deployed yet";
      const ships = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
      return ships + " AI Escort Gunboat" + (ships > 1 ? "s" : "") + " sailing & firing alongside you";
    },
  },
};

export function emptyUpgrades() {
  return { hull: 0, cannons: 0, engine: 0, aegis: 0, wingmen: 0 };
}

export function normalizeUpgrades(raw) {
  const u = emptyUpgrades();
  if (!raw || typeof raw !== "object") return u;
  for (const id of UPGRADE_ORDER) {
    u[id] = Math.max(0, Math.min(5, Math.floor(Number(raw[id]) || 0)));
  }
  return u;
}

export function upgradeCost(id, currentLevel) {
  const def = SHIPYARD_UPGRADES[id];
  if (!def) return null;
  const lv = Math.max(0, Math.floor(Number(currentLevel) || 0));
  if (lv >= def.maxLevel) return null;
  return def.costs[lv];
}

export function totalUpgradeLevels(upgrades) {
  const u = normalizeUpgrades(upgrades);
  return UPGRADE_ORDER.reduce((sum, id) => sum + u[id], 0);
}

export function shipClassForUpgrades(upgrades) {
  const total = totalUpgradeLevels(upgrades);
  let chosen = SHIP_CLASSES[0];
  for (const cls of SHIP_CLASSES) {
    if (total >= cls.minTotalUpgrades) chosen = cls;
  }
  return chosen;
}

export function computePlayerShipStats(upgrades, xp = 0) {
  const u = normalizeUpgrades(upgrades);
  const rank = commanderRankFor(xp);
  const shipClass = shipClassForUpgrades(u);

  const baseHp = 260 + u.hull * 140 + (shipClass.tier - 1) * 90;
  const maxHp = Math.round(baseHp * (1 + rank.hpBonus));
  const armor = Math.min(0.55, u.hull * 0.08 + (shipClass.tier - 1) * 0.04);

  const baseCannonDmg = 28 + u.cannons * 24 + (shipClass.tier - 1) * 14;
  const cannonDamage = Math.round(baseCannonDmg * (1 + rank.dmgBonus));
  const volleyCount = Math.min(5, 2 + Math.floor((u.cannons + 1) / 2) + Math.floor((shipClass.tier - 1) / 2));
  const cannonCooldown = Math.max(0.32, 0.72 - u.cannons * 0.065);

  const torpedoDamage = Math.round((85 + u.aegis * 45 + u.cannons * 12) * (1 + rank.dmgBonus));
  const torpedoCooldown = Math.max(3.8, 7.5 - u.aegis * 0.55);

  const maxSpeed = 24 * (1 + u.engine * 0.11);
  const turnSpeed = 1.95 * (1 + u.engine * 0.09);
  const boostSpeed = maxSpeed * 1.78;
  const boostDuration = 1.65 + u.engine * 0.25;
  const boostCooldown = Math.max(3.5, 6.2 - u.engine * 0.4);

  const shieldDuration = 2.6 + u.aegis * 0.6;
  const shieldCooldown = Math.max(6.5, 11.5 - u.aegis * 0.8);

  const wingmanCount = u.wingmen >= 4 ? 3 : u.wingmen >= 2 ? 2 : u.wingmen >= 1 ? 1 : 0;
  const wingmanDamage = Math.round((16 + u.wingmen * 14) * (1 + rank.dmgBonus * 0.7));

  const powerScore = Math.round(
    maxHp * 0.42 +
      cannonDamage * volleyCount * 2.2 +
      torpedoDamage * 0.7 +
      wingmanCount * wingmanDamage * 3.0 +
      u.engine * 45 +
      u.aegis * 55,
  );

  return {
    shipClass,
    rank,
    maxHp,
    armor,
    cannonDamage,
    volleyCount,
    cannonCooldown,
    torpedoDamage,
    torpedoCooldown,
    maxSpeed,
    turnSpeed,
    boostSpeed,
    boostDuration,
    boostCooldown,
    shieldDuration,
    shieldCooldown,
    wingmanCount,
    wingmanDamage,
    repairCost: 45 + (shipClass.tier - 1) * 35,
    goldBonus: rank.goldBonus,
    powerScore,
  };
}

// ---------- 12 Live-Verified Real Solana Campaign Stages ----------
export const CAMPAIGN_SECTORS = [
  { id: 1, name: "Sector I: Inner Archipelago", subtitle: "Stages 1–6 · Famous Solana founders & market makers" },
  { id: 2, name: "Sector II: Abyssal Whale Frontier", subtitle: "Stages 7–12 · Giant Solana exchange vaults" },
];

export const CAMPAIGN_STAGES = [
  {
    id: "stage-1",
    sector: 1,
    stage: 1,
    address: "4yhXa4iERFGma3T1HMMjH8nJ8EdFqbahCV5Yomm8Z3do",
    name: "Kyle Samani",
    subtitle: "Multicoin Capital co-founder · Labeled public wallet",
    difficulty: "Skirmish · Stage 1",
    isBoss: false,
    recommendedPower: 220,
    weather: "tropical",
    telegraphName: "MULTICOIN BROADSIDE",
    phase2At: 0,
    phase2Name: null,
    rewardGold: 180,
    rewardXp: 90,
    firstClearBonus: 90,
  },
  {
    id: "stage-2",
    sector: 1,
    stage: 2,
    address: "GsHcxDPu5SKejRrpsdfPqNz5b8x3Fgxz3rv1QYXnz1h3",
    name: "Mert Mumtaz",
    subtitle: "Helius CEO · Public wallet shown in his own demo",
    difficulty: "Skirmish · Stage 2",
    isBoss: false,
    recommendedPower: 380,
    weather: "tropical",
    telegraphName: "RPC CANNON SALVO",
    phase2At: 0,
    phase2Name: null,
    rewardGold: 290,
    rewardXp: 145,
    firstClearBonus: 130,
  },
  {
    id: "stage-3",
    sector: 1,
    stage: 3,
    address: "Fdv3EQykFyxFpDf6SFB9TuaWdVFtmZeav3hrhrvQzZbM",
    name: "Anatoly Yakovenko",
    subtitle: "Solana co-founder · Public wallet he posted himself",
    difficulty: "Fortress · Stage 3",
    isBoss: true,
    recommendedPower: 620,
    weather: "sunset",
    telegraphName: "PROOF OF HISTORY BARRAGE",
    phase2At: 0.5,
    phase2Name: "TOLY'S OVERDRIVE!",
    rewardGold: 460,
    rewardXp: 210,
    firstClearBonus: 190,
  },
  {
    id: "stage-4",
    sector: 1,
    stage: 4,
    address: "E645TckHQnDcavVv92Etc6xSWQaq8zzPtPRGBheviRAk",
    name: "Raj Gokal",
    subtitle: "Solana co-founder · Public wallet",
    difficulty: "Fortress · Stage 4",
    isBoss: true,
    recommendedPower: 920,
    weather: "sunset",
    telegraphName: "GIGA TIDAL CANNON",
    phase2At: 0.5,
    phase2Name: "RAJ'S ACCELERATION SURGE!",
    rewardGold: 680,
    rewardXp: 300,
    firstClearBonus: 280,
  },
  {
    id: "stage-5",
    sector: 1,
    stage: 5,
    address: "MfDuWeqSHEqTFVYZ7LoexgAK9dxk7cy4DFJWjWMGVWa",
    name: "Wintermute Bot",
    subtitle: "Market-maker bot wallet · Multi-Phase Raid Boss",
    difficulty: "RAID BOSS · Stage 5",
    isBoss: true,
    recommendedPower: 1300,
    weather: "emerald",
    telegraphName: "MARKET MAKER TSUNAMI",
    phase2At: 0.5,
    phase2Name: "WINTERMUTE QUOTE OVERDRIVE!",
    rewardGold: 1050,
    rewardXp: 440,
    firstClearBonus: 450,
  },
  {
    id: "stage-6",
    sector: 1,
    stage: 6,
    address: "ASTyfSima4LLAdDgoFGkgqoKowG1LZFDr9fAQrg7iaJZ",
    name: "MEXC",
    subtitle: "Sector I Final Boss · Exchange whale wallet",
    difficulty: "FINAL BOSS · Stage 6",
    isBoss: true,
    recommendedPower: 1750,
    weather: "storm",
    telegraphName: "EXCHANGE ORBITAL BARRAGE",
    phase2At: 0.52,
    phase2Name: "MEXC ORDER BOOK STORM!",
    rewardGold: 1650,
    rewardXp: 650,
    firstClearBonus: 700,
  },
  {
    id: "stage-7",
    sector: 2,
    stage: 7,
    address: "AC5RDfQFmDS1deWZos921JfqscXdByf8BKHs5ACWjtW2",
    name: "Bybit Hot Wallet",
    subtitle: "Exchange whale wallet · Heavy patrol armada",
    difficulty: "Frontier · Stage 7",
    isBoss: true,
    recommendedPower: 2200,
    weather: "emerald",
    telegraphName: "BYBIT SWEEP VOLLEY",
    phase2At: 0.5,
    phase2Name: "BYBIT HOT WALLET STORM!",
    rewardGold: 2150,
    rewardXp: 820,
    firstClearBonus: 880,
  },
  {
    id: "stage-8",
    sector: 2,
    stage: 8,
    address: "H8sMJSCQxfKiFTCfDR3DUMLPwcRbM61LGFJ8N4dK3WjS",
    name: "Coinbase 1",
    subtitle: "Coinbase whale wallet · Armored vault fortress",
    difficulty: "Frontier · Stage 8",
    isBoss: true,
    recommendedPower: 2700,
    weather: "sunset",
    telegraphName: "COINBASE VAULT TSUNAMI",
    phase2At: 0.5,
    phase2Name: "COINBASE TIDE OVERLOAD!",
    rewardGold: 2750,
    rewardXp: 1020,
    firstClearBonus: 1080,
  },
  {
    id: "stage-9",
    sector: 2,
    stage: 9,
    address: "A77HErqtfN1hLLpvZ9pCtu66FEtM8BveoaKbbMoZ4RiR",
    name: "Bitget Exchange",
    subtitle: "Exchange whale wallet · Relentless battery fire",
    difficulty: "Brutal · Stage 9",
    isBoss: true,
    recommendedPower: 3300,
    weather: "storm",
    telegraphName: "BITGET VAULT BARRAGE",
    phase2At: 0.5,
    phase2Name: "BITGET VAULT OVERLOAD!",
    rewardGold: 3450,
    rewardXp: 1260,
    firstClearBonus: 1350,
  },
  {
    id: "stage-10",
    sector: 2,
    stage: 10,
    address: "is6MTRHEgyFLNTfYcuV4QBWLjrZBfmhVNYR6ccgr8KV",
    name: "OKX Hot Wallet 1",
    subtitle: "Exchange whale wallet · Storm maelstrom",
    difficulty: "RAID BOSS · Stage 10",
    isBoss: true,
    recommendedPower: 4000,
    weather: "storm",
    telegraphName: "OKX LIGHTNING SALVO",
    phase2At: 0.52,
    phase2Name: "OKX MAELSTROM!",
    rewardGold: 4300,
    rewardXp: 1550,
    firstClearBonus: 1700,
  },
  {
    id: "stage-11",
    sector: 2,
    stage: 11,
    address: "6FEVkH17P9y8Q9aCkDdPcMDjvj7SVxrTETaYEm8f51Jy",
    name: "Crypto.com Hot Wallet 1",
    subtitle: "Huge exchange whale wallet · Precision siege",
    difficulty: "RAID BOSS · Stage 11",
    isBoss: true,
    recommendedPower: 4900,
    weather: "abyss",
    telegraphName: "CRYPTO.COM ORBITAL SALVO",
    phase2At: 0.52,
    phase2Name: "CRYPTO.COM DEEP FREEZE OVERCLOCK!",
    rewardGold: 5400,
    rewardXp: 1900,
    firstClearBonus: 2150,
  },
  {
    id: "stage-12",
    sector: 2,
    stage: 12,
    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
    name: "Binance 3",
    subtitle: "Giant Binance whale vault · Ultimate Naval Boss",
    difficulty: "APEX BOSS · Stage 12",
    isBoss: true,
    recommendedPower: 6000,
    weather: "abyss",
    telegraphName: "BINANCE MEGA-VAULT SUPER-NOVA",
    phase2At: 0.55,
    phase2Name: "BINANCE FINALITY OVERDRIVE!",
    rewardGold: 7500,
    rewardXp: 2600,
    firstClearBonus: 3200,
  },
];

// ---------- Deterministic 3D Island Encounter Generator ----------
const ACCENT_PALETTE = [0x14f195, 0x38bdf8, 0xfbbf24, 0xc084fc, 0xfb7185, 0x2dd4bf, 0xf97316];

export function buildStageEncounter(stage, snapshot) {
  const metrics = computeMetrics(snapshot || { lamports: 0, signatures: [] });
  const seed = hashString(stage.address + ":" + stage.stage);
  const rng = mulberry32(seed);

  const stageIdx = Math.max(1, Number(stage.stage) || 1);
  const solLog = Math.log10(metrics.sol + 1);

  const islandRadius = Math.min(44, Math.max(24, 24 + solLog * 2.5 + (stageIdx >= 7 ? 3 : 0)));
  const cliffHeight = Math.min(18, 6.5 + solLog * 1.45);
  const palaceTier = metrics.sol >= 100000 ? 4 : metrics.sol >= 10000 ? 3 : metrics.sol >= 50 ? 2 : 1;
  const towerHeight = 10 + palaceTier * 6.5 + Math.min(10, solLog * 1.3);
  const palmCount = Math.min(18, Math.max(7, Math.round(8 + rng() * 8)));
  const accentColor = ACCENT_PALETTE[seed % ACCENT_PALETTE.length];

  // Turret count scales from 3 (Stage 1) up to 8 (Stage 12 Binance 3)
  const turretCount = Math.min(8, 3 + Math.floor((stageIdx - 1) * 0.48));
  const turretHp = Math.round(95 * Math.pow(1.36, stageIdx - 1));
  const turretDamage = Math.round(14 * Math.pow(1.25, stageIdx - 1));
  const turretCooldown = Math.max(1.85, 3.8 - stageIdx * 0.14);

  const turrets = [];
  for (let i = 0; i < turretCount; i++) {
    const angle = (i / turretCount) * Math.PI * 2 + rng() * 0.25;
    const dist = islandRadius * (0.76 + rng() * 0.08);
    turrets.push({
      id: "turret-" + i,
      angle,
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      maxHp: turretHp,
      damage: turretDamage,
      cooldown: turretCooldown + rng() * 0.8,
    });
  }

  // Central Citadel Core HP
  const citadelHp = Math.round(340 * Math.pow(1.42, stageIdx - 1) * (stage.isBoss ? 1.25 : 1));

  // Enemy AI Patrol Warships
  const patrolCount = Math.min(6, 2 + Math.floor(stageIdx / 2.5));
  const patrolHp = Math.round(80 * Math.pow(1.34, stageIdx - 1));
  const patrolDamage = Math.round(10 * Math.pow(1.22, stageIdx - 1));
  const patrolSpeed = Math.min(20, 11.5 + stageIdx * 0.65);

  // Telegraphed Boss Barrage parameters
  const barrageInterval = Math.max(4.5, 9.2 - stageIdx * 0.35);
  const barrageCount = Math.min(6, 2 + Math.floor(stageIdx / 2.6));
  const barrageDelay = Math.max(1.18, 1.55 - stageIdx * 0.025);
  const barrageRadius = Math.min(11.5, 7.2 + stageIdx * 0.32);
  const barrageDamage = Math.round(28 * Math.pow(1.26, stageIdx - 1));

  return {
    stage,
    snapshot,
    metrics,
    seed,
    islandRadius,
    cliffHeight,
    palaceTier,
    towerHeight,
    palmCount,
    accentColor,
    weather: stage.weather || (metrics.sol >= 10000 ? "storm" : metrics.sol >= 10 ? "sunset" : "tropical"),
    turrets,
    citadelHp,
    patrolCount,
    patrolHp,
    patrolDamage,
    patrolSpeed,
    barrageInterval,
    barrageCount,
    barrageDelay,
    barrageRadius,
    barrageDamage,
    phase2At: stage.phase2At || 0,
    phase2Name: stage.phase2Name || "WHALE OVERDRIVE!",
    phase2Tentacles: stage.phase2At > 0 ? Math.min(6, 3 + Math.floor(stageIdx / 3)) : 0,
  };
}

export function createCustomStage(snapshot, label, sub) {
  const metrics = computeMetrics(snapshot);
  const sol = metrics.sol;
  const approxStage =
    sol >= 1000000 ? 12 :
    sol >= 100000 ? 11 :
    sol >= 20000 ? 8 :
    sol >= 500 ? 5 :
    sol >= 20 ? 3 :
    sol >= 1 ? 2 : 1;

  return {
    id: "custom-" + snapshot.address,
    sector: approxStage >= 7 ? 2 : 1,
    stage: approxStage,
    address: snapshot.address,
    name: label || "Wallet " + shortAddress(snapshot.address),
    subtitle: sub || "Live Solana mainnet wallet · " + formatSol(sol),
    difficulty: (approxStage >= 5 ? "CUSTOM BOSS · Tier " : "Custom Raid · Tier ") + approxStage,
    isBoss: approxStage >= 4,
    recommendedPower: Math.round(220 * Math.pow(1.38, approxStage - 1)),
    weather: approxStage >= 9 ? "abyss" : approxStage >= 6 ? "storm" : approxStage >= 3 ? "sunset" : "tropical",
    telegraphName: "ON-CHAIN BARRAGE",
    phase2At: approxStage >= 4 ? 0.5 : 0,
    phase2Name: "WALLET OVERDRIVE!",
    rewardGold: Math.round(160 * Math.pow(1.32, approxStage - 1)),
    rewardXp: Math.round(80 * Math.pow(1.28, approxStage - 1)),
    firstClearBonus: 120,
    isCustom: true,
  };
}

// ---------- Pure Physics & Ballistics Helpers ----------
export function calculateBallisticArc(start, target, arcHeight, t) {
  const u = Math.max(0, Math.min(1, t));
  return {
    x: start.x + (target.x - start.x) * u,
    y: start.y + (target.y - start.y) * u + 4 * arcHeight * u * (1 - u),
    z: start.z + (target.z - start.z) * u,
  };
}

export function checkCircleHit(x1, z1, r1, x2, z2, r2) {
  const dx = x1 - x2;
  const dz = z1 - z2;
  const rr = r1 + r2;
  return dx * dx + dz * dz <= rr * rr;
}

export function computeStarRating(hpRatio, elapsedSec) {
  if (hpRatio >= 0.65 && elapsedSec <= 150) return 3;
  if (hpRatio >= 0.30) return 2;
  return 1;
}

// ---------- Save State Persistence ----------
export const SAVE_KEY = "wallet-world-3d-save-v1";

export function defaultSaveState() {
  return {
    gold: 160,
    xp: 0,
    upgrades: emptyUpgrades(),
    stageStars: {},
    selectedStageId: "stage-1",
    muted: false,
    shipsSunk: 0,
    islandsConquered: 0,
  };
}

export function normalizeSaveState(raw) {
  const def = defaultSaveState();
  if (!raw || typeof raw !== "object") return def;
  const stars = {};
  if (raw.stageStars && typeof raw.stageStars === "object") {
    for (const [k, v] of Object.entries(raw.stageStars)) {
      stars[k] = Math.max(0, Math.min(3, Math.floor(Number(v) || 0)));
    }
  }
  return {
    gold: Math.max(0, Math.floor(Number(raw.gold) || 0)),
    xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
    upgrades: normalizeUpgrades(raw.upgrades),
    stageStars: stars,
    selectedStageId: typeof raw.selectedStageId === "string" ? raw.selectedStageId : "stage-1",
    muted: !!raw.muted,
    shipsSunk: Math.max(0, Math.floor(Number(raw.shipsSunk) || 0)),
    islandsConquered: Math.max(0, Math.floor(Number(raw.islandsConquered) || 0)),
  };
}
