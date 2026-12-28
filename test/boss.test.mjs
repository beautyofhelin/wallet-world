import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAMPAIGN_STAGES, buildStageEncounter, createCustomStage, mulberry32 } from "../src/core.js";
import {
  BOSS_PHASES,
  bossPhaseForRatio,
  broadsideLanes,
  buildBossProfile,
  computeBossStarRating,
  isWhaleBossStage,
  nextBossPhase,
  pointInLane,
  spiralSalvo,
  steerHoming,
  whaleTierForSol,
} from "../src/boss.js";

const showcase = JSON.parse(readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const snapFor = (addr) => showcase.cities.find((c) => c.address === addr);

test("whale tiers follow real balance thresholds", () => {
  assert.equal(whaleTierForSol(0).tier, 1);
  assert.equal(whaleTierForSol(9999).tier, 1);
  assert.equal(whaleTierForSol(10000).tier, 2);
  assert.equal(whaleTierForSol(50000).tier, 3);
  assert.equal(whaleTierForSol(250000).tier, 4);
  assert.equal(whaleTierForSol(1000000).tier, 5);
});

test("exchange whale stages 6-12 get a flagship boss, earlier stages do not", () => {
  for (const st of CAMPAIGN_STAGES) {
    const enc = buildStageEncounter(st, snapFor(st.address));
    const prof = buildBossProfile(st, enc);
    if (st.stage >= 6) {
      assert.ok(prof, "stage " + st.stage + " should have a boss");
      assert.equal(prof.sol, enc.metrics.sol);
    } else {
      assert.equal(prof, null, "stage " + st.stage + " should not have a boss");
    }
  }
});

test("custom wallets only get a boss when the live balance reaches the exchange whale tier", () => {
  const small = createCustomStage({ address: "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9", lamports: 5e9 * 1000, signatures: [] });
  assert.equal(isWhaleBossStage(small, 1000), false);
  const big = createCustomStage({ address: "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9", lamports: 25000e9, signatures: [] });
  const enc = buildStageEncounter(big, { lamports: 25000e9, signatures: [] });
  assert.ok(buildBossProfile(big, enc));
});

test("boss strength scales with stage and real balance tier", () => {
  const profiles = CAMPAIGN_STAGES.filter((s) => s.stage >= 6).map((st) => buildBossProfile(st, buildStageEncounter(st, snapFor(st.address))));
  for (let i = 1; i < profiles.length; i++) {
    assert.ok(profiles[i].maxHp > profiles[i - 1].maxHp, "hp grows");
    assert.ok(profiles[i].tier >= profiles[i - 1].tier, "tier never drops");
  }
  const final = profiles[profiles.length - 1];
  assert.equal(final.isFinal, true);
  assert.equal(final.tier, 5);
  assert.ok(final.generatorCount >= 4);
  assert.ok(final.torpedoCount >= profiles[0].torpedoCount);
});

test("phase thresholds split the health bar into thirds and never skip a phase", () => {
  assert.equal(bossPhaseForRatio(1), 1);
  assert.equal(bossPhaseForRatio(0.67), 1);
  assert.equal(bossPhaseForRatio(0.66), 2);
  assert.equal(bossPhaseForRatio(0.34), 2);
  assert.equal(bossPhaseForRatio(0.33), 3);
  assert.equal(bossPhaseForRatio(0), 3);
  assert.equal(nextBossPhase(1, 0.1), 2);
  assert.equal(nextBossPhase(2, 0.1), 3);
  assert.equal(nextBossPhase(1, 0.9), 1);
  assert.equal(nextBossPhase(3, 0.0), 3);
  assert.deepEqual(BOSS_PHASES[1].attacks.includes("broadside"), true);
  assert.deepEqual(BOSS_PHASES[2].attacks.includes("torpedo"), true);
  assert.deepEqual(BOSS_PHASES[2].attacks.includes("summon"), true);
  assert.deepEqual(BOSS_PHASES[3].attacks.includes("spiral"), true);
});

test("broadside lanes always leave a safe gap and hit detection matches lane bounds", () => {
  for (let seed = 1; seed < 30; seed++) {
    const rng = mulberry32(seed);
    const pat = broadsideLanes(-20, -70, 30, 40, 7, rng, 1);
    assert.equal(pat.lanes.length, 6);
    // The safe lane centre is not inside any damaging lane
    const off = (pat.safeIndex - 3) * 14;
    const sx = 30 + pat.perp.x * off;
    const sz = 40 + pat.perp.z * off;
    assert.equal(pat.lanes.some((l) => pointInLane(sx, sz, l)), false);
    for (const l of pat.lanes) assert.equal(pointInLane(l.cx, l.cz, l), true);
  }
});

test("spiral salvo leaves one gap per ring", () => {
  const shots = spiralSalvo(0, 0, 0, 12, mulberry32(3), 0);
  assert.equal(shots.length, 11);
});

test("homing torpedoes turn at a limited rate", () => {
  const h = steerHoming(0, 0, 0, 10, 0, 1.0, 0.1);
  assert.ok(Math.abs(h - 0.1) < 1e-9);
  const h2 = steerHoming(0, 0, 0, 0, 10, 1.0, 0.1);
  assert.ok(Math.abs(h2) < 1e-9);
});

test("boss star rating rewards surviving with hull", () => {
  assert.equal(computeBossStarRating(0.8, 200, true), 3);
  assert.equal(computeBossStarRating(0.4, 200, true), 2);
  assert.equal(computeBossStarRating(0.1, 200, true), 1);
});
