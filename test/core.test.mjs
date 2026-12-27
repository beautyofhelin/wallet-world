import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  isValidAddress, computeMetrics, generateIsland, tierFor, TIERS, THEMES, BADGES,
  evaluateBadges, freshProgress, simulateBattle, combatStats, themeUnlocked,
  shortAddress, matchupKey, createBattleState, useBattleAbility, tickBattleExchange,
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

test("ultra-active burst windows compute honest uncapped per-minute tempo", () => {
  const now = 1766800000;
  const sigs = Array.from({ length: 100 }, (_, i) => ({ slot: 1000 + i, blockTime: now - Math.floor(i / 25), err: 0 }));
  const m = computeMetrics({
    lamports: 10_000_000_000,
    account: { exists: true, owner: "BPFLoaderUpgradeab1e11111111111111111111111", executable: true, space: 36 },
    signatures: sigs,
  });
  assert.equal(m.tempoUnit, "min");
  assert.ok(m.tempoRate >= 1000, "expected >=1000/min, got " + m.tempoRate);
  assert.match(m.tempoDisplay, /\/ min$/);
  assert.equal(m.executable, true);
  assert.equal(m.accountKind, "program");
  assert.equal(m.accountKindLabel, "On-Chain Program");
  assert.equal(m.archetype.id, "program-titan");
});

test("all 5 on-chain archetypes classify distinctly and honestly", () => {
  const jup = computeMetrics(city("jupiter"));
  assert.equal(jup.archetype.id, "program-titan");

  const toly = computeMetrics(city("toly"));
  assert.equal(toly.archetype.id, "whale-palace");

  const helin = computeMetrics(city("helin"));
  assert.equal(helin.archetype.id, "defi-citadel");

  const perc = computeMetrics(city("percolator"));
  assert.equal(perc.archetype.id, "harbor-outpost");

  const empty = computeMetrics({ lamports: 0, account: { exists: false, owner: null, executable: false, space: 0 }, signatures: [] });
  assert.equal(empty.archetype.id, "castaway-raft");
  assert.equal(empty.archetypeTitle, "Drifting Castaway");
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

test("buildings stay on land, never overlap, bridges span canal water, and piers are inspectable", () => {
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
    for (const br of isl.bridges) {
      const t = isl.tiles[br.y * isl.size + br.x];
      assert.ok(t && t.canal && !t.land, "bridge must span actual canal water");
    }
    assert.ok(isl.piers.length >= 1, c.label + " has clickable piers");
    for (const p of isl.piers) {
      assert.ok(p.name && p.stat && p.desc);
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
  assert.ok(busy.repairCount > 0);
  assert.ok(quiet.shieldCount >= 4);
});

test("tiers are ordered and progress stays within 0..1", () => {
  assert.equal(TIERS.length, 7);
  assert.equal(TIERS[0].name, "Castaway Raft");
  assert.equal(TIERS[6].name, "Whale Citadel");
  for (let s = 0; s <= 100; s += 7) {
    const t = tierFor(s);
    assert.ok(t.progress >= 0 && t.progress <= 1);
  }
});

test("badges unlock from real data and play actions (10 badges total)", () => {
  assert.equal(BADGES.length, 10);
  const p = freshProgress();
  assert.deepEqual(evaluateBadges(p, null), { badges: [], newly: [] });

  p.visited = ["a", "b", "c", "d", "e"];
  p.wins = 1;
  p.harvested = 5;
  p.abilitiesUsed = ["salvo", "aegis", "storm"];
  const m = computeMetrics(city("jupiter"));
  const res = evaluateBadges(p, m);
  assert.ok(res.badges.includes("first-landfall"));
  assert.ok(res.badges.includes("program-scout"));
  assert.ok(res.badges.includes("scout-5"));
  assert.ok(res.badges.includes("tactician"));
  assert.ok(res.badges.includes("first-win"));
  assert.ok(res.badges.includes("harbor-master"));
});

test("themes unlock at the listed XP", () => {
  assert.equal(THEMES.length, 4);
  assert.equal(themeUnlocked("day", 0), true);
  assert.equal(themeUnlocked("sunset", 39), false);
  assert.equal(themeUnlocked("sunset", 40), true);
  assert.equal(themeUnlocked("neon", 99), false);
  assert.equal(themeUnlocked("neon", 100), true);
  assert.equal(themeUnlocked("frost", 179), false);
  assert.equal(themeUnlocked("frost", 180), true);
});

test("matchupKey normalizes order to prevent rematch XP farming", () => {
  assert.equal(matchupKey("addrA", "addrB"), matchupKey("addrB", "addrA"));
  assert.notEqual(matchupKey("addrA", "addrB"), matchupKey("addrA", "addrC"));
});

test("active tactical abilities spend energy and apply shield/storm/salvo effects", () => {
  const ca = { address: city("helin").address, label: "Helin's Harbor", metrics: computeMetrics(city("helin")) };
  const cb = { address: city("toly").address, label: "toly.sol", metrics: computeMetrics(city("toly")) };
  const st = createBattleState(ca, cb, { playerSide: "A", autoBattle: false });

  // Not enough energy for Salvo (35) initially (starts at 25)
  assert.equal(useBattleAbility(st, "A", "salvo"), null);

  // Tick once to regenerate energy
  tickBattleExchange(st);
  st.a.energy = 100;
  const aegis = useBattleAbility(st, "A", "aegis");
  assert.ok(aegis && aegis.kind === "aegis");
  assert.equal(st.a.shieldTurns, 2);

  const salvo = useBattleAbility(st, "A", "salvo");
  assert.ok(salvo && salvo.kind === "salvo" && salvo.dmg > 0);

  st.a.energy = 60;
  const storm = useBattleAbility(st, "A", "storm");
  assert.ok(storm && storm.kind === "storm" && storm.dmg > 0);
});

test("battles are deterministic for the same pair of snapshots", () => {
  const ca = { address: city("helin").address, label: "Helin's Harbor", metrics: computeMetrics(city("helin")) };
  const cb = { address: city("toly").address, label: "toly.sol", metrics: computeMetrics(city("toly")) };
  const r1 = simulateBattle(ca, cb);
  const r2 = simulateBattle(ca, cb);
  assert.deepEqual(r1, r2);
  assert.ok(r1.rounds.length > 0);
  assert.ok(r1.winner === "A" || r1.winner === "B");
});

test("combat stats use log scaling so SOL alone does not decide", () => {
  const s1 = combatStats(computeMetrics(city("helin")));
  const s2 = combatStats(computeMetrics(city("toly")));
  assert.ok(s1.atk > s2.atk);
  assert.ok(s2.hp > s1.hp);
});

test("short address keeps both ends", () => {
  assert.equal(shortAddress("MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9"), "MfyJ…aQo9");
});
