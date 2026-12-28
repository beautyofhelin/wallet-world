// Pure multi-phase whale boss logic: real on-chain balance tiers, phase thresholds, attack patterns.
// Everything here is deterministic given a seed so boss behaviour can be unit-tested without WebGL.

// ---------- Real On-Chain SOL Balance Tiers ----------
// Tier boundaries are balance thresholds only; the SOL value itself always comes from live RPC data.
export const WHALE_TIERS = [
  { tier: 1, minSol: 0, label: "Harbor Whale" },
  { tier: 2, minSol: 10000, label: "Exchange Whale" },
  { tier: 3, minSol: 50000, label: "Vault Whale" },
  { tier: 4, minSol: 250000, label: "Leviathan Whale" },
  { tier: 5, minSol: 1000000, label: "Apex Whale" },
];

export function whaleTierForSol(sol) {
  const s = Math.max(0, Number(sol) || 0);
  let chosen = WHALE_TIERS[0];
  for (const t of WHALE_TIERS) {
    if (s >= t.minSol) chosen = t;
  }
  return chosen;
}

// Campaign exchange-whale stages (MEXC ... Binance 3) always end in a flagship battle.
// Custom lookups qualify only when the live balance read from RPC reaches the Exchange Whale tier.
export const WHALE_BOSS_FIRST_STAGE = 6;
export const CUSTOM_WHALE_BOSS_MIN_SOL = 10000;

export function isWhaleBossStage(stage, sol) {
  if (!stage) return false;
  if (stage.isCustom) return (Number(sol) || 0) >= CUSTOM_WHALE_BOSS_MIN_SOL;
  return !!stage.isBoss && (Number(stage.stage) || 0) >= WHALE_BOSS_FIRST_STAGE;
}

// ---------- Phases ----------
export const BOSS_PHASE_THRESHOLDS = [2 / 3, 1 / 3];

export const BOSS_PHASES = {
  1: {
    phase: 1,
    roman: "I",
    name: "Broadside Barrage",
    attacks: ["broadside", "aimed"],
    hint: "Slip between the red broadside lanes",
  },
  2: {
    phase: 2,
    roman: "II",
    name: "Torpedo Hunt",
    attacks: ["torpedo", "summon", "broadside"],
    hint: "Out-turn the homing torpedoes · sink the escorts",
  },
  3: {
    phase: 3,
    roman: "III",
    name: "Enraged Vault",
    attacks: ["spiral", "torpedo", "broadside", "summon"],
    hint: "Destroy the shield generators to break the vault shield",
  },
};

export function bossPhaseForRatio(ratio) {
  const r = Math.max(0, Math.min(1, Number(ratio) || 0));
  if (r > BOSS_PHASE_THRESHOLDS[0]) return 1;
  if (r > BOSS_PHASE_THRESHOLDS[1]) return 2;
  return 3;
}

// Phase changes advance one step at a time so a huge hit never skips a phase cinematic.
export function nextBossPhase(currentPhase, hpRatio) {
  const target = bossPhaseForRatio(hpRatio);
  if (target > currentPhase) return currentPhase + 1;
  return currentPhase;
}

const BOSS_TITLES = {
  6: "MEXC Exchange Flagship",
  7: "Bybit Hot Wallet Dreadnought",
  8: "Coinbase Vault Fortress",
  9: "Bitget Siege Flagship",
  10: "OKX Storm Dreadnought",
  11: "Crypto.com Abyssal Fortress",
  12: "Binance 3 Leviathan Fortress",
};

export function bossTitleFor(stage) {
  if (!stage) return "Whale Flagship";
  if (!stage.isCustom && BOSS_TITLES[stage.stage]) return BOSS_TITLES[stage.stage];
  return (stage.name || "Whale") + " Whale Flagship";
}

// ---------- Boss Profile (scaled by stage and real balance tier) ----------
export function buildBossProfile(stage, encounter) {
  const sol = encounter?.metrics ? encounter.metrics.sol : 0;
  if (!isWhaleBossStage(stage, sol)) return null;
  const tierInfo = whaleTierForSol(sol);
  const tier = tierInfo.tier;
  const stageIdx = Math.max(1, Math.min(12, Number(stage.stage) || 1));
  const citadelHp = Math.max(200, Number(encounter?.citadelHp) || 2000);
  const isFinal = !stage.isCustom && stageIdx >= 12;

  // HP grows with the island citadel (already stage-scaled) and with the real balance tier.
  const maxHp = Math.round(citadelHp * (2.3 + tier * 0.42) * (isFinal ? 1.18 : 1));
  const baseDmg = Math.max(12, Number(encounter?.barrageDamage) || 60);
  const dmgScale = 0.9 + tier * 0.07 + (isFinal ? 0.08 : 0);

  const generatorCount = Math.min(4, 2 + Math.floor(tier / 2) + (isFinal ? 1 : 0));
  const generatorHp = Math.round(maxHp * 0.055);

  return {
    title: bossTitleFor(stage),
    stageIdx,
    isFinal,
    sol,
    tier,
    tierLabel: tierInfo.label,
    maxHp,
    scale: 2.05 + tier * 0.09 + (isFinal ? 0.25 : 0),
    hitRadius: 11 + tier * 0.6 + (isFinal ? 1.5 : 0),
    orbitRadius: (Number(encounter?.islandRadius) || 36) + 30,
    orbitSpeed: 3.2 + tier * 0.25,
    damage: Math.round(baseDmg * dmgScale),
    broadsideDamage: Math.round(baseDmg * dmgScale * 0.82),
    torpedoDamage: Math.round(baseDmg * dmgScale * 1.05),
    spiralDamage: Math.round(baseDmg * dmgScale * 0.7),
    broadsideLanes: Math.min(9, 5 + Math.floor(tier / 2) + (isFinal ? 1 : 0)),
    broadsideTelegraph: Math.max(1.25, 1.75 - tier * 0.07),
    torpedoCount: Math.min(6, 2 + Math.floor(tier / 2) + (stageIdx >= 10 ? 1 : 0) + (isFinal ? 1 : 0)),
    torpedoSpeed: 25 + tier * 1.6 + (isFinal ? 2 : 0),
    torpedoTurn: 1.05 + tier * 0.09,
    escortCount: Math.min(5, 2 + Math.floor(tier / 2) + (isFinal ? 1 : 0)),
    generatorCount,
    generatorHp,
    attackInterval: [0, 5.0 - tier * 0.22, 4.6 - tier * 0.2, 3.9 - tier * 0.18].map((v) => Math.max(2.6, v)),
    enrageRegen: isFinal ? 0.004 : 0.0025,
  };
}

// ---------- Attack Pattern Geometry ----------
// Broadside bullet-hell: parallel lanes laid across the water around the player's predicted spot.
// Lanes alternate sides of a safe corridor so there is always a readable gap to steer into.
export function broadsideLanes(originX, originZ, targetX, targetZ, laneCount, rng, phase = 1) {
  const dx = targetX - originX;
  const dz = targetZ - originZ;
  const len = Math.max(0.001, Math.hypot(dx, dz));
  const fx = dx / len;
  const fz = dz / len;
  // Perpendicular axis across the firing line
  const px = -fz;
  const pz = fx;
  const lanes = [];
  const n = Math.max(3, Math.floor(laneCount));
  const spacing = phase >= 3 ? 12.5 : 14;
  const safeIndex = Math.floor(rng() * n);
  const halfLen = 46;
  for (let i = 0; i < n; i++) {
    if (i === safeIndex) continue;
    const off = (i - (n - 1) / 2) * spacing;
    lanes.push({
      cx: targetX + px * off,
      cz: targetZ + pz * off,
      angle: Math.atan2(fx, fz),
      halfWidth: spacing * 0.36,
      halfLength: halfLen,
      safe: false,
    });
  }
  return { lanes, safeIndex, perp: { x: px, z: pz }, forward: { x: fx, z: fz } };
}

export function pointInLane(x, z, lane, pad = 0) {
  const fx = Math.sin(lane.angle);
  const fz = Math.sin(lane.angle) === 0 && Math.cos(lane.angle) === 0 ? 1 : Math.cos(lane.angle);
  const dx = x - lane.cx;
  const dz = z - lane.cz;
  const along = dx * fx + dz * fz;
  const across = dx * fz - dz * fx;
  return Math.abs(along) <= lane.halfLength + pad && Math.abs(across) <= lane.halfWidth + pad;
}

// Spiral bullet-hell: rings of strike circles expanding from the boss, each ring rotated,
// with one gap per ring that drifts so the safe path curves.
export function spiralSalvo(bossX, bossZ, ringIndex, shotsPerRing, rng, gapAngle) {
  const shots = [];
  const radius = 22 + ringIndex * 15;
  const n = Math.max(6, Math.floor(shotsPerRing));
  const gap = Math.floor(((gapAngle / (Math.PI * 2)) * n + n) % n);
  for (let i = 0; i < n; i++) {
    const d = Math.min(Math.abs(i - gap), n - Math.abs(i - gap));
    if (d < 1) continue;
    const a = gapAngle + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.04;
    shots.push({ x: bossX + Math.cos(a) * radius, z: bossZ + Math.sin(a) * radius, radius: 6.2 });
  }
  return shots;
}

// Homing torpedo steering with a limited turn rate, so a sharp turn or turbo breaks the lock.
export function steerHoming(heading, x, z, tx, tz, maxTurn, dt) {
  const desired = Math.atan2(tx - x, tz - z);
  let diff = ((desired - heading + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-maxTurn * dt, Math.min(maxTurn * dt, diff));
  return heading + step;
}

// ---------- Boss Battle Statistics ----------
export function createBossStats() {
  return {
    bossFought: false,
    bossDefeated: false,
    bossDamage: 0,
    torpedoesDodged: 0,
    generatorsDestroyed: 0,
    escortsSunk: 0,
    damageTaken: 0,
    phaseReached: 0,
    bossTime: 0,
  };
}

export function computeBossStarRating(hpRatio, elapsedSec, bossFought) {
  const hp = Math.max(0, Math.min(1, Number(hpRatio) || 0));
  const t = Math.max(0, Number(elapsedSec) || 0);
  const timeLimit = bossFought ? 330 : 150;
  if (hp >= 0.6 && t <= timeLimit) return 3;
  if (hp >= 0.28) return 2;
  return 1;
}
