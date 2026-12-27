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
} from "../src/core.js";

const showcase = JSON.parse(fs.readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const byId = (id) => showcase.cities.find((c) => c.id === id);

test("address validation accepts real 32-byte addresses and rejects junk", () => {
  assert.equal(isValidAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), true);
  assert.equal(isValidAddress("JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"), true);
  assert.equal(isValidAddress("not-an-address"), false);
  assert.equal(isValidAddress("0OIl11111111111111111111111111111111"), false);
});

test("showcase file has six verified cities with slots and timestamps", () => {
  assert.equal(showcase.cities.length, 6);
  for (const c of showcase.cities) {
    assert.ok(isValidAddress(c.address));
    assert.ok(c.slot > 0);
    assert.ok(c.fetchedAt.endsWith("Z"));
  }
});

test("metrics come straight from the snapshot", () => {
  const helin = byId("helin");
  const m = computeMetrics(helin);
  assert.equal(m.txCount, 82);
  assert.equal(m.ok + m.failed, 82);
  assert.ok(m.sol > 80 && m.sol < 85);
  assert.equal(m.accountKind, "wallet");
  assert.equal(m.archetype.id, "defi-citadel");
});

test("all 5 on-chain archetypes classify distinctly and honestly", () => {
  assert.equal(computeMetrics(byId("percolator")).archetype.id, "castaway-raft");
  assert.equal(computeMetrics(byId("helin")).archetype.id, "defi-citadel");
  assert.equal(computeMetrics(byId("toly")).archetype.id, "whale-palace");
  assert.equal(computeMetrics(byId("jupiter")).archetype.id, "program-titan");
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
  const mB = computeMetrics(byId("toly"));
  const iA = generateIsland(byId("helin").address, mA);
  const iB = generateIsland(byId("toly").address, mB);
  assert.notEqual(iA.seed, iB.seed);
  assert.notEqual(iA.size, iB.size);
});

test("tiers and commander ranks are ordered and progress stays within 0..1", () => {
  assert.equal(TIERS.length, 6);
  for (let i = 1; i < TIERS.length; i++) assert.ok(TIERS[i].min > TIERS[i - 1].min);
  assert.equal(COMMANDER_RANKS.length, 5);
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
  const res = evaluateBadges(p, computeMetrics(byId("helin")), ws);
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

test("whale boss scaling: fresh Lv 1 player gets crushed by toly.sol & Jupiter v6, maxed Lv 5 fortress can win", () => {
  const helin = byId("helin");
  const toly = byId("toly");
  const jup = byId("jupiter");
  const helinCity = { address: helin.address, label: helin.label, metrics: computeMetrics(helin) };
  const tolyCity = { address: toly.address, label: toly.label, metrics: computeMetrics(toly) };
  const jupCity = { address: jup.address, label: jup.label, metrics: computeMetrics(jup) };

  const stage5 = CAMPAIGN_STAGES[4];
  const stage6 = CAMPAIGN_STAGES[5];
  assert.equal(raidDifficultyFor(tolyCity.metrics).label, "RAID BOSS");
  assert.equal(raidDifficultyFor(jupCity.metrics).label, "FINAL BOSS");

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
  const perc = byId("percolator");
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
  const cityB = { address: byId("percolator").address, label: "B", metrics: computeMetrics(byId("percolator")) };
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
