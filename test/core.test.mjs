import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  isValidAddress, computeMetrics, generateIsland, tierFor, TIERS, evaluateBadges, freshProgress,
  simulateBattle, combatStats, themeUnlocked, shortAddress,
} from "../src/core.js";

const showcase = JSON.parse(fs.readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const city = (id) => showcase.cities.find((c) => c.id === id);

test("address validation accepts real 32-byte addresses and rejects junk", () => {
  assert.equal(isValidAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), true);
  assert.equal(isValidAddress("So11111111111111111111111111111111111111112"), true);
  assert.equal(isValidAddress("hello"), false);
  assert.equal(isValidAddress("0OIl11111111111111111111111111111111"), false);
  assert.equal(isValidAddress(""), false);
  assert.equal(isValidAddress(null), false);
});

test("showcase file has six verified cities with slots and timestamps", () => {
  assert.equal(showcase.cities.length, 6);
  assert.ok(showcase.cities.some((c) => c.address === "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"));
  for (const c of showcase.cities) {
    assert.equal(isValidAddress(c.address), true, c.label);
    assert.ok(c.slot > 0);
    assert.match(c.fetchedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    assert.ok(Array.isArray(c.signatures));
    assert.ok(c.signatures.length <= 100);
  }
});

test("metrics come straight from the snapshot", () => {
  const c = city("helin");
  const m = computeMetrics(c);
  assert.equal(m.lamports, c.lamports);
  assert.equal(m.txCount, c.signatures.length);
  assert.equal(m.failed, c.signatures.filter((s) => s.err).length);
  assert.equal(m.succeeded + m.failed, m.txCount);
  assert.ok(m.successRate >= 0 && m.successRate <= 1);
});

test("burst windows still get a tempo instead of zero", () => {
  const m = computeMetrics(city("wsol"));
  assert.ok(m.txCount > 1);
  assert.ok(m.tempoPerDay > 0);
});

test("island generation is deterministic for the same address and data", () => {
  const c = city("jupiter");
  const m = computeMetrics(c);
  const a = generateIsland(c.address, m);
  const b = generateIsland(c.address, m);
  assert.deepEqual(a, b);
});

test("different addresses get different coastlines or layouts", () => {
  const a = city("helin");
  const b = city("toly");
  const ia = generateIsland(a.address, computeMetrics(a));
  const ib = generateIsland(b.address, computeMetrics(b));
  const coastA = ia.tiles.map((t) => t.kind).join(",");
  const coastB = ib.tiles.map((t) => t.kind).join(",");
  assert.notEqual(ia.seed, ib.seed);
  assert.notEqual(coastA, coastB);
});

test("buildings stay on land and never share a tile", () => {
  for (const c of showcase.cities) {
    const isl = generateIsland(c.address, computeMetrics(c));
    const seen = new Set();
    for (const b of isl.buildings) {
      const t = isl.tiles[b.y * isl.size + b.x];
      assert.ok(t && t.land, c.label + " " + b.type);
      const k = b.y * isl.size + b.x;
      assert.equal(seen.has(k), false, "overlap " + b.type);
      seen.add(k);
    }
    assert.ok(isl.buildings.some((b) => b.type === "citadel"));
    assert.ok(isl.buildings.some((b) => b.type === "lighthouse"));
  }
});

test("on-chain stats drive buildings", () => {
  const rich = generateIsland(city("wsol").address, computeMetrics(city("wsol")));
  const poor = generateIsland(city("percolator").address, computeMetrics(city("percolator")));
  assert.ok(rich.citadelLevel > poor.citadelLevel);
  assert.ok(rich.pierCount >= poor.pierCount);
  const busy = generateIsland(city("pumpfun").address, computeMetrics(city("pumpfun")));
  const quiet = generateIsland(city("toly").address, computeMetrics(city("toly")));
  assert.ok(busy.towerCount > quiet.towerCount);
  // low success rate brings repair crews
  assert.ok(busy.repairCount > 0);
  // high success rate brings shields
  assert.ok(quiet.shieldCount >= 4);
});

test("tiers are ordered and progress stays within 0..1", () => {
  assert.equal(TIERS.length, 7);
  assert.equal(TIERS[0].name, "Castaway Raft");
  assert.equal(TIERS[6].name, "Whale Empire");
  for (const c of showcase.cities) {
    const t = tierFor(computeMetrics(c));
    assert.ok(t.level >= 1 && t.level <= 7);
    assert.ok(t.progress >= 0 && t.progress <= 1);
  }
  const empty = tierFor(computeMetrics({ address: "x", lamports: 0, signatures: [], fetchedAt: "2026-01-01T00:00:00Z" }));
  assert.equal(empty.name, "Castaway Raft");
});

test("badges unlock from real data and play actions", () => {
  const p = freshProgress();
  assert.deepEqual(evaluateBadges(p, []), []);
  p.visited = ["a"];
  let got = evaluateBadges(p, [computeMetrics(city("helin"))]);
  assert.ok(got.includes("landfall"));
  assert.ok(got.includes("vault"));
  assert.ok(got.includes("harbor"));
  assert.ok(got.includes("clean"));
  assert.ok(!got.includes("scout"));
  p.visited = ["a", "b", "c"];
  p.harvested = 5;
  p.wins = 1;
  got = evaluateBadges({ ...p, badges: got }, [computeMetrics(city("toly"))]);
  for (const id of ["scout", "harvest", "clash", "whale"]) assert.ok(got.includes(id), id);
});

test("themes unlock at the listed XP", () => {
  assert.equal(themeUnlocked("day", 0), true);
  assert.equal(themeUnlocked("sunset", 49), false);
  assert.equal(themeUnlocked("sunset", 50), true);
  assert.equal(themeUnlocked("neon", 120), true);
  assert.equal(themeUnlocked("frost", 199), false);
});

test("battles are deterministic for the same pair of snapshots", () => {
  const a = city("helin");
  const b = city("toly");
  const fa = { address: a.address, metrics: computeMetrics(a), name: a.label };
  const fb = { address: b.address, metrics: computeMetrics(b), name: b.label };
  const r1 = simulateBattle(fa, fb);
  const r2 = simulateBattle(fa, fb);
  assert.deepEqual(r1, r2);
  assert.ok(r1.log.length > 0);
  assert.ok(["A", "B", "draw"].includes(r1.winner));
});

test("combat stats use log scaling so SOL alone does not decide", () => {
  const whale = combatStats(computeMetrics(city("toly")));
  const active = combatStats(computeMetrics(city("jupiter")));
  assert.ok(whale.hp > active.hp);
  assert.ok(active.atk > whale.atk);
  assert.ok(active.spd > whale.spd);
  const a = city("jupiter");
  const b = city("toly");
  const r = simulateBattle(
    { address: a.address, metrics: computeMetrics(a), name: "j" },
    { address: b.address, metrics: computeMetrics(b), name: "t" },
  );
  assert.equal(r.winner, "A");
});

test("short address keeps both ends", () => {
  assert.equal(shortAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), "MfyJ…aQo9");
});
