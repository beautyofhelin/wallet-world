import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  isValidAddress, shortAddress, computeMetrics, generateIsland, combatStats,
  TIERS, THEMES, themeUnlocked, BADGES, freshProgress, getWalletState, evaluateBadges,
  COMMANDER_RANKS, commanderRankFor, BUILDING_ORDER, BUILDING_DEFS, buildingCost,
  passiveGoldPerSec, lootMultiplier, shipTierForRoll,
  CAMPAIGN_STAGES, raidDifficultyFor,
  matchupKey, createBattleState, useBattleAbility, tickBattleExchange, simulateBattle, battleStarsFor,
  SHIP_ORDER,
  SHIP_DEFS,
  shipCost,
  totalFleetLevels,
  SKILL_ORDER,
  earnedSkillPoints,
  availableSkillPoints,
  bountyMultiplier,
  xpMultiplier,
  triggerPrecisionStrike,
  interceptBattleDrone,
  applyDroneImpact,
  CAMPAIGN_SECTORS, getCampaignChartData, createEndlessWaveStage,
  COMBO_TIERS, comboMultiplierFor, ensureActiveMissions, recordMissionProgress, claimMissionReward,
} from "../src/core.js";

const showcase = JSON.parse(fs.readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const byId = (id) => showcase.cities.find((c) => c.id === id);

test("address validation accepts real 32-byte addresses and rejects junk", () => {
  assert.equal(isValidAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), true);
  assert.equal(isValidAddress("JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"), true);
  assert.equal(isValidAddress("not-an-address"), false);
  assert.equal(isValidAddress("0OIl11111111111111111111111111111111"), false);
});

test("showcase file has Helen plus the 12 campaign wallets, all real system wallets", () => {
  assert.equal(showcase.cities.length, 13);
  for (const c of showcase.cities) {
    assert.ok(isValidAddress(c.address));
    assert.ok(c.slot > 0);
    assert.ok(c.fetchedAt.endsWith("Z"));
  }
});

test("metrics come straight from the snapshot", () => {
  const helin = byId("helin");
  const m = computeMetrics(helin);
  assert.equal(m.txCount, 100);
  assert.equal(m.ok + m.failed, 100);
  assert.ok(m.sol > 0.05 && m.sol < 1);
  assert.equal(m.accountKind, "wallet");
  assert.equal(m.archetype.id, "defi-citadel");
});

test("all 5 on-chain archetypes classify distinctly and honestly", () => {
  const walletAccount = { exists: true, owner: "11111111111111111111111111111111", executable: false, space: 0 };
  assert.equal(computeMetrics({ lamports: 10_000_000, account: walletAccount, signatures: [] }).archetype.id, "castaway-raft");
  assert.equal(computeMetrics(byId("helin")).archetype.id, "defi-citadel");
  assert.equal(computeMetrics(byId("binance3")).archetype.id, "whale-palace");
  assert.equal(computeMetrics({ lamports: 1_000_000_000, account: { exists: true, owner: "BPFLoaderUpgradeab1e11111111111111111111111", executable: true, space: 36 }, signatures: [] }).archetype.id, "program-titan");
  const villageSnap = {
    lamports: 2_500_000_000,
    account: { exists: true, owner: "11111111111111111111111111111111", executable: false, space: 0 },
    signatures: [{ slot: 100, blockTime: 1700000000, err: 0 }],
  };
  assert.equal(computeMetrics(villageSnap).archetype.id, "harbor-village");
});

test("island generation is deterministic and places player structures on valid land without overlapping", () => {
  const helin = byId("helin");
  const m = computeMetrics(helin);
  const built = { cannon: 3, bastion: 2, harbor: 2, spire: 1, vault: 1 };
  const isl1 = generateIsland(helin.address, m, built);
  const isl2 = generateIsland(helin.address, m, built);
  assert.deepEqual(isl1.buildings.map((b) => [b.id, b.x, b.y]), isl2.buildings.map((b) => [b.id, b.x, b.y]));

  const tileAt = (x, y) => isl1.tiles[y * isl1.size + x];
  const seen = new Set();
  for (const b of isl1.buildings) {
    const t = tileAt(b.x, b.y);
    assert.ok(t && t.land, "building must sit on land: " + b.id);
    const key = b.x + "," + b.y;
    assert.ok(!seen.has(key), "no overlapping buildings at " + key);
    seen.add(key);
  }
  assert.equal(isl1.playerStructures.length, 5);
  for (const br of isl1.bridges) {
    assert.equal(tileAt(br.x, br.y).canal, true);
  }
  assert.ok(isl1.piers.length >= 1);
});

test("different addresses get different coastlines or layouts", () => {
  const mA = computeMetrics(byId("helin"));
  const mB = computeMetrics(byId("binance3"));
  const iA = generateIsland(byId("helin").address, mA);
  const iB = generateIsland(byId("binance3").address, mB);
  assert.notEqual(iA.seed, iB.seed);
  assert.notEqual(iA.size, iB.size);
});

test("tiers and commander ranks are ordered and progress stays within 0..1", () => {
  assert.equal(TIERS.length, 6);
  for (let i = 1; i < TIERS.length; i++) assert.ok(TIERS[i].min > TIERS[i - 1].min);
  assert.equal(COMMANDER_RANKS.length, 20);
  const r1 = commanderRankFor(0);
  assert.equal(r1.level, 1);
  assert.equal(r1.maxBuildingLv, 2);
  const r3 = commanderRankFor(300);
  assert.equal(r3.level, 3);
  assert.equal(r3.maxBuildingLv, 4);
  assert.ok(r3.progress >= 0 && r3.progress <= 1);
});

test("economy: buildings scale passive gold, loot multiplier, and rare ship chances", () => {
  assert.equal(BUILDING_ORDER.length, 5);
  assert.equal(passiveGoldPerSec({ harbor: 0, vault: 0 }, 0), 0);
  assert.ok(passiveGoldPerSec({ harbor: 3, vault: 2 }, 300) > 14);
  assert.ok(lootMultiplier({ vault: 4 }, 600) > 1.8);
  assert.equal(shipTierForRoll(0.02, { harbor: 0 }).tier, "legendary");
  assert.equal(shipTierForRoll(0.95, { harbor: 0 }).tier, "bronze");
  assert.equal(buildingCost("cannon", 5), null);
  assert.ok(buildingCost("cannon", 0) > 0);
});

test("badges unlock from gameplay and campaign progress (10 badges total)", () => {
  assert.equal(BADGES.length, 10);
  const p = freshProgress();
  p.visited.push(byId("helin").address);
  p.wins = 1;
  p.harvested = 5;
  p.abilitiesUsed = ["salvo", "aegis", "storm"];
  p.raidersSunk = 1;
  p.perfectBlocks = 1;
  const ws = getWalletState(p, byId("helin").address);
  ws.buildings.cannon = 1;
  ws.campaignStars["stage-5"] = 2;
  ws.campaignStars["stage-6"] = 3;
  const res = evaluateBadges(p, computeMetrics(byId("raj")), ws);
  assert.equal(res.badges.length, 10);
});

test("themes unlock at the listed XP", () => {
  for (const t of THEMES) {
    assert.equal(themeUnlocked(t.id, t.minXp), true);
    if (t.minXp > 0) assert.equal(themeUnlocked(t.id, t.minXp - 1), false);
  }
});

test("matchupKey normalizes order", () => {
  assert.equal(matchupKey("A", "B"), matchupKey("B", "A"));
});

test("whale boss scaling: fresh Lv 1 player gets crushed by Stage 5 & Stage 6 bosses, maxed Lv 5 fortress can win", () => {
  const helin = byId("helin");
  const toly = byId("binance3");
  const jup = byId("cryptocom");
  const helinCity = { address: helin.address, label: helin.label, metrics: computeMetrics(helin) };
  const tolyCity = { address: toly.address, label: toly.label, metrics: computeMetrics(toly) };
  const jupCity = { address: jup.address, label: jup.label, metrics: computeMetrics(jup) };

  const stage5 = CAMPAIGN_STAGES[4];
  const stage6 = CAMPAIGN_STAGES[5];
  assert.equal(raidDifficultyFor(tolyCity.metrics).label, "RAID BOSS");
  assert.equal(raidDifficultyFor(jupCity.metrics).label, "RAID BOSS");
  assert.equal(stage6.difficulty, "FINAL BOSS · Stage 6");

  // Fresh Lv 1 player with 0 buildings MUST lose to toly.sol Stage 5!
  const lv1Result = simulateBattle(helinCity, tolyCity, {
    buildingsA: { cannon: 0, bastion: 0, harbor: 0, spire: 0, vault: 0 },
    xpA: 0,
    campaignStage: stage5,
    bossProfile: stage5.bossProfile,
  });
  assert.equal(lv1Result.winner, "B", "Fresh Lv 1 player must not beat toly.sol Raid Boss");

  // Maxed Lv 5 fortress using abilities beats toly.sol Stage 5!
  const stMax = createBattleState(helinCity, tolyCity, {
    buildingsA: { cannon: 5, bastion: 5, harbor: 4, spire: 5, vault: 5 },
    xpA: 950,
    campaignStage: stage5,
    bossProfile: stage5.bossProfile,
  });
  while (!stMax.done) {
    if (stMax.a.stats.canOrbital && stMax.a.ult >= 100) useBattleAbility(stMax, "A", "orbital");
    else if (stMax.enemyTelegraph && stMax.a.energy >= 25) useBattleAbility(stMax, "A", "aegis");
    else if (stMax.a.energy >= 45) useBattleAbility(stMax, "A", "storm");
    else if (stMax.a.energy >= 30) useBattleAbility(stMax, "A", "salvo");
    tickBattleExchange(stMax);
  }
  assert.equal(stMax.winner, "A", "Maxed Lv 5 tactical commander should conquer toly.sol");
  assert.ok(battleStarsFor(stMax) >= 1);
  assert.ok(stage6.bossProfile.hp > stage5.bossProfile.hp);
});

test("tactical combat: telegraphing + Perfect Block refunds +25 energy and Solar Orbital Ult requires Lv 3", () => {
  const helin = byId("helin");
  const perc = byId("mert");
  const cityA = { address: helin.address, label: helin.label, metrics: computeMetrics(helin) };
  const cityB = { address: perc.address, label: perc.label, metrics: computeMetrics(perc) };

  const st = createBattleState(cityA, cityB, {
    buildingsA: { cannon: 2, bastion: 2, harbor: 1, spire: 2, vault: 1 },
    xpA: 350, // Commander Lv 3 -> unlocks orbital
    campaignStage: CAMPAIGN_STAGES[0],
    bossProfile: CAMPAIGN_STAGES[0].bossProfile,
  });

  // Trigger telegraph manually and time Aegis Shield
  st.enemyTelegraph = true;
  st.a.energy = 40;
  const shieldEv = useBattleAbility(st, "A", "aegis");
  assert.equal(shieldEv.perfectPrimed, true);
  assert.equal(st.a.perfectShield, true);

  const energyBeforeHit = st.a.energy;
  const events = tickBattleExchange(st);
  const pb = events.find((e) => e.kind === "perfect_block");
  assert.ok(pb, "Must trigger perfect_block event when shielded during telegraph");
  assert.ok(st.a.energy > energyBeforeHit + 25, "Perfect block + regen must refund +25 energy");

  // Orbital Ult fires when ult === 100
  st.a.ult = 100;
  const orb = useBattleAbility(st, "A", "orbital");
  assert.ok(orb && orb.kind === "orbital" && orb.dmg > 100);
});

test("battles are deterministic for the same pair of snapshots", () => {
  const cityA = { address: byId("helin").address, label: "A", metrics: computeMetrics(byId("helin")) };
  const cityB = { address: byId("mert").address, label: "B", metrics: computeMetrics(byId("mert")) };
  const r1 = simulateBattle(cityA, cityB);
  const r2 = simulateBattle(cityA, cityB);
  assert.equal(r1.winner, r2.winner);
  assert.equal(r1.rounds, r2.rounds);
  assert.ok(r1.log.length > 0);
});

test("combat stats use log scaling so SOL alone does not decide", () => {
  const lowSolActive = computeMetrics({
    lamports: 1_000_000_000,
    account: { exists: true, owner: "11111111111111111111111111111111", executable: false, space: 0 },
    signatures: Array.from({ length: 80 }, (_, i) => ({ slot: 1000 + i, blockTime: 1700000000 + i * 60, err: 0 })),
  });
  const highSolIdle = computeMetrics({
    lamports: 500_000_000_000,
    account: { exists: true, owner: "11111111111111111111111111111111", executable: false, space: 0 },
    signatures: [{ slot: 1000, blockTime: 1700000000, err: 0 }],
  });
  assert.ok(combatStats(lowSolActive).atk > combatStats(highSolIdle).atk);
});

test("short address keeps both ends", () => {
  assert.equal(shortAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), "MfyJ…aQo9");
});

test("naval fleet warships scale combat power and fire fleet_volley in battle", () => {
  assert.deepEqual(SHIP_ORDER, ["gunboat", "destroyer", "dreadnought"]);
  assert.equal(shipCost("gunboat", 0), 70);
  assert.equal(shipCost("dreadnought", 5), null);
  assert.equal(SHIP_DEFS.dreadnought.minRank, 3);

  const helin = byId("helin");
  const perc = byId("mert");
  const mA = computeMetrics(helin);
  const mB = computeMetrics(perc);
  const baseStats = combatStats(mA, { cannon: 2, bastion: 2, harbor: 1, spire: 1, vault: 1 }, { xp: 400 });
  const fleet = { gunboat: 2, destroyer: 2, dreadnought: 1 };
  const fleetStats = combatStats(mA, { cannon: 2, bastion: 2, harbor: 1, spire: 1, vault: 1 }, { xp: 400, fleet });
  assert.equal(totalFleetLevels(fleet), 5);
  assert.ok(fleetStats.hp > baseStats.hp + 400);
  assert.ok(fleetStats.atk > baseStats.atk + 120);
  assert.ok(fleetStats.power > baseStats.power);

  const st = createBattleState(
    { address: helin.address, label: "Helin", metrics: mA },
    { address: perc.address, label: "Perc", metrics: mB },
    { buildingsA: { cannon: 2, bastion: 2, harbor: 1, spire: 1, vault: 1 }, fleetA: fleet, xpA: 400, bossProfile: CAMPAIGN_STAGES[4].bossProfile }
  );
  const evs = tickBattleExchange(st);
  const fleetEv = evs.find((e) => e.kind === "fleet_volley");
  assert.ok(fleetEv, "Built fleet must emit fleet_volley event in battle");
  assert.equal(fleetEv.shipClass, "dreadnought");
  assert.ok(fleetEv.dmg > 0);
});

test("commander skill tree earns SP from levels & stars and applies all 9 perks", () => {
  assert.equal(SKILL_ORDER.length, 9);
  const ws = {
    xp: 310, // Lv 3 -> +2 SP
    campaignStars: { "stage-1": 3, "stage-2": 3, "stage-3": 1 }, // 7 stars -> +2 SP
    skills: { ap_shells: true, reinforced_hulls: true },
  };
  assert.equal(earnedSkillPoints(ws), 4);
  assert.equal(availableSkillPoints(ws), 2);

  const helin = byId("helin");
  const mA = computeMetrics(helin);
  const b = { cannon: 3, bastion: 3, harbor: 3, spire: 3, vault: 3 };
  const noSkill = combatStats(mA, b, { xp: 400 });
  const withSkills = combatStats(mA, b, {
    xp: 400,
    skills: {
      ap_shells: true,
      crit_broadside: true,
      overcharged_orbital: true,
      reinforced_hulls: true,
    },
  });
  assert.ok(withSkills.hp > noSkill.hp * 1.15, "Reinforced Hulls gives +18% Max HP");
  assert.ok(withSkills.critBonus >= 0.18, "Critical Broadside gives +18% Crit Chance");
  assert.ok(withSkills.salvoMult > noSkill.salvoMult * 1.14, "AP Shells gives +15% Salvo DMG");
  assert.ok(withSkills.stormMult > noSkill.stormMult * 1.29, "Overcharged Orbital gives +30% Storm DMG");
  assert.ok(withSkills.orbitalMult >= 1.3, "Overcharged Orbital gives +30% Ultimate DMG");

  assert.ok(passiveGoldPerSec(b, 400, { golden_routes: true }) > passiveGoldPerSec(b, 400));
  assert.ok(bountyMultiplier(b, 400, { bounty_hunter: true }) > lootMultiplier(b, 400) * 1.29);
  assert.equal(xpMultiplier({ fast_learner: true }), 1.25);

  // Master Tactician + Auto-Repair Drones in live battle
  const toly = byId("binance3");
  const st = createBattleState(
    { address: helin.address, label: "Helin", metrics: mA },
    { address: toly.address, label: "Toly", metrics: computeMetrics(toly) },
    {
      buildingsA: b,
      xpA: 400,
      skillsA: { master_tactician: true, auto_repair: true },
      campaignStage: CAMPAIGN_STAGES[4],
      bossProfile: CAMPAIGN_STAGES[4].bossProfile,
    }
  );
  st.a.hp = Math.round(st.a.maxHp * 0.6);
  st.enemyTelegraph = true;
  st.a.energy = 40;
  useBattleAbility(st, "A", "aegis");
  const energyBefore = st.a.energy;
  const evs = tickBattleExchange(st);
  assert.ok(evs.some((e) => e.kind === "repair"), "Auto-Repair Drones must emit repair event");
  const pb = evs.find((e) => e.kind === "perfect_block");
  assert.ok(pb && pb.perfectEnergy === 35 && pb.perfectHeal > 0, "Master Tactician must grant +35 energy & heal 8% HP");
  assert.ok(st.a.energy >= energyBefore + 35);
});

test("boss Phase 2 enrage triggers below 50% HP and unleashes telegraphed double-barrages", () => {
  const helin = byId("helin");
  const toly = byId("binance3");
  const stage5 = CAMPAIGN_STAGES[4];
  assert.equal(stage5.phase2Name, "WINTERMUTE QUOTE OVERDRIVE!");
  assert.equal(CAMPAIGN_STAGES[5].phase2Name, "MEXC ORDER BOOK STORM!");

  const st = createBattleState(
    { address: helin.address, label: "Helin", metrics: computeMetrics(helin) },
    { address: toly.address, label: "toly.sol", metrics: computeMetrics(toly) },
    {
      buildingsA: { cannon: 4, bastion: 4, harbor: 3, spire: 4, vault: 4 },
      fleetA: { gunboat: 3, destroyer: 3, dreadnought: 2 },
      xpA: 700,
      campaignStage: stage5,
      bossProfile: stage5.bossProfile,
    }
  );
  st.b.maxHp = 4000;
  st.b.hp = 1900;
  st.enemyTelegraph = true;
  const evs = tickBattleExchange(st);
  const p2 = evs.find((e) => e.kind === "phase2");
  assert.ok(p2, "Phase 2 enrage must trigger below 50% HP");
  assert.equal(st.bossPhase, 2);
  const doubleHits = evs.filter((e) => e.doubleBarrage);
  assert.equal(doubleHits.length, 2, "Phase 2 telegraphed attack must fire a 2-hit double barrage");
});

test("v5 precision targeting: weak-point strike deals 1.75x CRIT, disrupts enemy DEF, and grants energy", () => {
  const player = { address: "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9", label: "Player", metrics: computeMetrics({ sol: 76, recentTxCount: 36, successRate: 0.94 }) };
  const boss = { address: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4", label: "Jupiter", metrics: computeMetrics({ sol: 500, recentTxCount: 40, successRate: 0.98 }) };
  const st = createBattleState(player, boss, {
    buildingsA: { cannon: 3, bastion: 3, harbor: 2, spire: 2, vault: 2 },
    campaignStage: CAMPAIGN_STAGES[5],
    bossProfile: CAMPAIGN_STAGES[5].bossProfile,
  });
  const hpBefore = st.b.hp;
  const enBefore = st.a.energy;
  const ev = triggerPrecisionStrike(st, "A", "Citadel Core");
  assert.ok(ev && ev.kind === "precision_crit");
  assert.equal(ev.crit, true);
  assert.ok(ev.dmg > 0);
  assert.equal(st.b.hp, hpBefore - ev.dmg);
  assert.equal(st.precisionStrikes, 1);
  assert.equal(st.enemyDisruptTurns, 1);
  assert.equal(st.a.energy, Math.min(st.a.maxEnergy, enBefore + 8));
});

test("v5 drone interception grants +12 energy and unintercepted drone deals hull damage", () => {
  const player = { address: "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9", label: "Player", metrics: computeMetrics({ sol: 76, recentTxCount: 36, successRate: 0.94 }) };
  const boss = { address: "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY", label: "Toly", metrics: computeMetrics({ sol: 1732, recentTxCount: 40, successRate: 0.98 }) };
  const st = createBattleState(player, boss, {
    buildingsA: { cannon: 3, bastion: 3, harbor: 2, spire: 2, vault: 2 },
    campaignStage: CAMPAIGN_STAGES[4],
    bossProfile: CAMPAIGN_STAGES[4].bossProfile,
  });
  const enBefore = st.a.energy;
  const ic = interceptBattleDrone(st, "A");
  assert.ok(ic && ic.kind === "drone_intercept");
  assert.equal(st.a.energy, Math.min(st.a.maxEnergy, enBefore + 12));
  assert.equal(st.dronesIntercepted, 1);

  const hpBefore = st.a.hp;
  const hit = applyDroneImpact(st, "A");
  assert.ok(hit && hit.kind === "drone_hit");
  assert.ok(hit.dmg > 0);
  assert.equal(st.a.hp, hpBefore - hit.dmg);
});

test("v5 nautical sea chart data lays out all 6 Solana boss islands with routes and flagship", () => {
  const ws = { campaignStars: { "stage-1": 3, "stage-2": 2 } };
  const chart = getCampaignChartData(ws, 600);
  assert.equal(chart.nodes.length, 6);
  assert.equal(chart.routes.length, 5);
  assert.equal(chart.clearedCount, 2);
  assert.equal(chart.totalStars, 5);
  assert.equal(chart.nextStageId, "stage-3");
  for (const n of chart.nodes) {
    assert.ok(n.x > 0 && n.x < 1);
    assert.ok(n.y > 0 && n.y < 1);
    assert.ok(["ready", "tough", "danger"].includes(n.readiness));
  }
  assert.ok(chart.flagship.x > 0 && chart.flagship.y > 0);
});

test("v6 20-level commander progression scales smoothly with milestone fleet tiers and skill points", () => {
  assert.equal(COMMANDER_RANKS.length, 20);
  assert.equal(COMMANDER_RANKS[0].name, "Castaway");
  assert.equal(COMMANDER_RANKS[4].name, "Corsair Captain");
  assert.equal(COMMANDER_RANKS[9].name, "Armada Admiral");
  assert.equal(COMMANDER_RANKS[14].name, "Solana Warlord");
  assert.equal(COMMANDER_RANKS[19].name, "Sovereign of the Chain");
  for (let i = 1; i < COMMANDER_RANKS.length; i++) {
    assert.ok(COMMANDER_RANKS[i].minXp > COMMANDER_RANKS[i - 1].minXp, "XP curve must strictly increase");
    assert.ok(COMMANDER_RANKS[i].powerBonus >= COMMANDER_RANKS[i - 1].powerBonus);
  }
  assert.equal(commanderRankFor(COMMANDER_RANKS[4].minXp).fleetTier, 1);
  assert.equal(commanderRankFor(COMMANDER_RANKS[9].minXp).fleetTier, 2);
  assert.equal(commanderRankFor(COMMANDER_RANKS[14].minXp).fleetTier, 3);
  const ws = { xp: COMMANDER_RANKS[9].minXp, campaignStars: {}, skills: {} };
  assert.equal(earnedSkillPoints(ws), 9);
});

test("v6 12-stage campaign spans 2 sea sectors with valid Solana addresses and chart data", () => {
  assert.equal(CAMPAIGN_SECTORS.length, 2);
  assert.equal(CAMPAIGN_STAGES.length, 12);
  for (const st of CAMPAIGN_STAGES) {
    assert.equal(isValidAddress(st.address), true, "Valid Base58 address for " + st.name);
    assert.ok(st.sector === 1 || st.sector === 2);
  }
  const ws = { campaignStars: { "stage-1": 3, "stage-7": 2 } };
  const s1 = getCampaignChartData(ws, 1200, 1);
  const s2 = getCampaignChartData(ws, 2600, 2);
  assert.equal(s1.nodes.length, 6);
  assert.equal(s2.nodes.length, 6);
  assert.equal(s2.nodes[0].name, "Bybit Hot Wallet");
  assert.equal(s2.nodes[5].name, "Binance 3");
  assert.equal(s2.allTotalStars, 5);
  assert.equal(s2.maxStars, 36);
});

test("v6 combo multiplier tiers scale from x1 to x5 and boost battle precision strikes", () => {
  assert.equal(COMBO_TIERS.length, 4);
  assert.equal(comboMultiplierFor(0).mult, 1);
  assert.equal(comboMultiplierFor(2).mult, 2);
  assert.equal(comboMultiplierFor(5).mult, 3);
  assert.equal(comboMultiplierFor(10).mult, 5);
  assert.ok(comboMultiplierFor(10).critMult > comboMultiplierFor(0).critMult);

  const player = { address: "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9", label: "Player", metrics: computeMetrics({ sol: 76, recentTxCount: 36, successRate: 0.94 }) };
  const boss = { address: "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY", label: "Toly", metrics: computeMetrics({ sol: 1732, recentTxCount: 40, successRate: 0.98 }) };
  const stBase = createBattleState(player, boss, { buildingsA: { cannon: 3, bastion: 2, harbor: 1, spire: 1, vault: 1 } });
  const stCombo = createBattleState(player, boss, { buildingsA: { cannon: 3, bastion: 2, harbor: 1, spire: 1, vault: 1 } });
  const ev1 = triggerPrecisionStrike(stBase, "A", "Reactor", 1);
  const ev2 = triggerPrecisionStrike(stCombo, "A", "Reactor", comboMultiplierFor(10).critMult);
  assert.ok(ev2.dmg > ev1.dmg, "x5 combo crit multiplier must deal more damage");
});

test("v6 rotating live missions track progress, claim rewards, and cycle in fresh missions", () => {
  const ws = getWalletState(freshProgress(), "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9");
  assert.equal(ws.missions.length, 3);
  const first = ws.missions[0];
  assert.equal(claimMissionReward(ws, first.id), null, "Cannot claim incomplete mission");
  const done = recordMissionProgress(ws, first.type, first.target);
  assert.equal(done.length, 1);
  assert.equal(done[0].id, first.id);
  const claimed = claimMissionReward(ws, first.id);
  assert.ok(claimed && claimed.gold > 0 && claimed.xp > 0);
  assert.equal(ws.missions.length, 3);
  assert.ok(!ws.missions.some((m) => m.id === first.id), "Claimed mission must be replaced");
});

test("v6 endless survival mode scales enemy HP, power, and boss phases every 3rd wave", () => {
  const w1 = createEndlessWaveStage(1);
  const w3 = createEndlessWaveStage(3);
  const w6 = createEndlessWaveStage(6);
  assert.equal(w1.isEndless, true);
  assert.equal(w1.isBoss, false);
  assert.equal(w3.isBoss, true);
  assert.equal(w3.phase2At, 0.5);
  assert.ok(w3.bossProfile.hp > w1.bossProfile.hp);
  assert.ok(w6.bossProfile.hp > w3.bossProfile.hp);
  assert.ok(w6.rewardGold > w3.rewardGold);
  assert.equal(isValidAddress(w6.address), true);
});

test("every campaign stage is a cached real system-program wallet, never a program or token account", () => {
  const banned = [
    "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
    "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8",
    "6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P",
    "So11111111111111111111111111111111111111112",
    "Vote111111111111111111111111111111111111111",
    "M2mx93ekt1fmXSVkTrUL9xVFHkmME8HTUi5Cyc5aF7K",
    "MarBmsSgKXdrN1egZf5sqe1TMai9K1rChYNDJgjq7aD",
    "dRiftyHA39MWEi3m9aunc5MzRF1JYuBsbn6VPcn33UH",
    "He1iusvp5azq2282d7z6w7g4r8t9y2u3i4o5p6a7s8d9",
  ];
  const seen = new Set();
  for (const st of CAMPAIGN_STAGES) {
    assert.equal(banned.includes(st.address), false, st.name + " must not be a program/mint/vote account");
    assert.equal(seen.has(st.address), false, "duplicate stage address " + st.address);
    seen.add(st.address);
    const cached = showcase.cities.find((c) => c.address === st.address);
    assert.ok(cached, "showcase snapshot missing for " + st.name);
    assert.equal(cached.account.owner, "11111111111111111111111111111111", st.name + " must be owned by the System Program");
    assert.equal(cached.account.executable, false, st.name + " must not be executable");
    assert.equal(cached.label, st.name === "Wintermute Bot" ? "Wintermute" : st.name);
  }
  for (const c of showcase.cities) {
    assert.equal(c.account.owner, "11111111111111111111111111111111", c.label + " showcase entry must be a wallet");
    assert.equal(c.account.executable, false);
  }
});
