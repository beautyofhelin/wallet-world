import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CAMPAIGN_SECTORS,
  CAMPAIGN_STAGES,
  COMMANDER_RANKS,
  HELIN_WALLET,
  SHIP_CLASSES,
  SHIPYARD_UPGRADES,
  UPGRADE_ORDER,
  buildStageEncounter,
  calculateBallisticArc,
  checkCircleHit,
  commanderRankFor,
  computeMetrics,
  computePlayerShipStats,
  computeStarRating,
  createCustomStage,
  defaultSaveState,
  emptyUpgrades,
  formatSol,
  isValidAddress,
  normalizeSaveState,
  shipClassForUpgrades,
  shortAddress,
  upgradeCost,
} from "../src/core.js";

const showcase = JSON.parse(readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const byAddress = (addr) => showcase.cities.find((c) => c.address === addr);

test("all 12 campaign stages map to verified real Solana wallets in showcase.json", () => {
  assert.equal(CAMPAIGN_SECTORS.length, 2);
  assert.equal(CAMPAIGN_STAGES.length, 12);
  assert.ok(byAddress(HELIN_WALLET), "Helin's wallet must be in showcase.json");

  for (let i = 0; i < CAMPAIGN_STAGES.length; i++) {
    const st = CAMPAIGN_STAGES[i];
    assert.equal(st.stage, i + 1);
    assert.ok(isValidAddress(st.address), "valid base58 address for " + st.name);
    const snap = byAddress(st.address);
    assert.ok(snap, "showcase snapshot exists for " + st.name);
    assert.ok(snap.lamports > 0, "positive SOL balance for " + st.name);
  }

  const binance = byAddress(CAMPAIGN_STAGES[11].address);
  assert.equal(CAMPAIGN_STAGES[11].name, "Binance 3");
  assert.ok(binance.lamports / 1e9 > 8_000_000, "Binance 3 holds > 8M SOL");
});

test("wallet metrics and formatting work cleanly", () => {
  const m = computeMetrics(byAddress(HELIN_WALLET));
  assert.ok(m.sol > 0);
  assert.equal(m.txCount, 100);
  assert.ok(m.successRate >= 0 && m.successRate <= 1);
  assert.equal(formatSol(9000003.44), "9.00M SOL");
  assert.equal(shortAddress(HELIN_WALLET), "MfyJ…aQo9");
  assert.equal(isValidAddress("not-a-solana-address"), false);
});

test("shipyard upgrades transform warship across all 4 3D ship classes and scale stats", () => {
  assert.equal(SHIP_CLASSES.length, 4);
  assert.equal(UPGRADE_ORDER.length, 5);

  const starter = computePlayerShipStats(emptyUpgrades(), 0);
  assert.equal(starter.shipClass.id, "sloop");
  assert.equal(starter.wingmanCount, 0);

  const frigate = computePlayerShipStats({ hull: 2, cannons: 2, engine: 0, aegis: 0, wingmen: 0 }, 300);
  assert.equal(frigate.shipClass.id, "frigate");
  assert.ok(frigate.maxHp > starter.maxHp);
  assert.ok(frigate.powerScore > starter.powerScore);

  const destroyer = computePlayerShipStats({ hull: 3, cannons: 3, engine: 2, aegis: 1, wingmen: 2 }, 1500);
  assert.equal(destroyer.shipClass.id, "destroyer");
  assert.equal(destroyer.wingmanCount, 2);

  const dread = computePlayerShipStats({ hull: 5, cannons: 5, engine: 3, aegis: 3, wingmen: 4 }, 10400);
  assert.equal(dread.shipClass.id, "dreadnought");
  assert.equal(dread.wingmanCount, 3);
  assert.equal(upgradeCost("hull", 5), null);
  assert.ok(upgradeCost("hull", 0) > 0);
  assert.equal(shipClassForUpgrades({ hull: 5, cannons: 5, engine: 4, aegis: 3, wingmen: 0 }).tier, 4);
});

test("commander ranks are ordered and progress stays within 0..1", () => {
  assert.equal(COMMANDER_RANKS.length, 20);
  for (let i = 1; i < COMMANDER_RANKS.length; i++) {
    assert.ok(COMMANDER_RANKS[i].xpReq > COMMANDER_RANKS[i - 1].xpReq);
  }
  const r = commanderRankFor(500);
  assert.equal(r.level, 4);
  assert.ok(r.progress >= 0 && r.progress <= 1);
});

test("stage encounter generation is deterministic and scales heavily to Binance 3", () => {
  const s1 = CAMPAIGN_STAGES[0];
  const s12 = CAMPAIGN_STAGES[11];
  const e1a = buildStageEncounter(s1, byAddress(s1.address));
  const e1b = buildStageEncounter(s1, byAddress(s1.address));
  assert.deepEqual(e1a.turrets, e1b.turrets);

  const e12 = buildStageEncounter(s12, byAddress(s12.address));
  assert.ok(e12.citadelHp > e1a.citadelHp * 20);
  assert.ok(e12.turrets.length > e1a.turrets.length);
  assert.equal(e12.palaceTier, 4);
  assert.ok(e12.phase2At > 0);
});

test("custom wallet stage builder converts any snapshot into a playable encounter", () => {
  const snap = byAddress(HELIN_WALLET);
  const st = createCustomStage(snap, "Helin's Harbor", "beautyofhelin");
  assert.equal(st.isCustom, true);
  assert.equal(st.address, HELIN_WALLET);
  const enc = buildStageEncounter(st, snap);
  assert.ok(enc.turrets.length >= 3);
  assert.ok(enc.citadelHp > 100);
});

test("ballistic arcs, circle collision, star ratings, and save normalization", () => {
  const mid = calculateBallisticArc({ x: 0, y: 2, z: 0 }, { x: 10, y: 0, z: 0 }, 8, 0.5);
  assert.equal(mid.x, 5);
  assert.equal(mid.y, 9);
  assert.equal(checkCircleHit(0, 0, 3, 4, 0, 2), true);
  assert.equal(checkCircleHit(0, 0, 2, 10, 0, 2), false);
  assert.equal(computeStarRating(0.8, 90), 3);
  assert.equal(computeStarRating(0.4, 200), 2);
  assert.equal(computeStarRating(0.1, 200), 1);

  const def = defaultSaveState();
  const norm = normalizeSaveState({ gold: 500, xp: 300, upgrades: { hull: 99, cannons: -2 }, stageStars: { "stage-1": 3 } });
  assert.equal(norm.gold, 500);
  assert.equal(norm.upgrades.hull, 5);
  assert.equal(norm.upgrades.cannons, 0);
  assert.equal(norm.stageStars["stage-1"], 3);
  assert.equal(def.gold, 160);
});
