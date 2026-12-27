import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseBalance, parseAccount, parseSignatures, fetchSnapshot, loadCity, findCached } from "../src/chain.js";

const showcase = JSON.parse(fs.readFileSync(new URL("../data/showcase.json", import.meta.url), "utf8"));
const HELIN = "MfyJcDhWskpuVrJspTxcodH5EWkie1tqjCgZ3gTaQo9";

function fakeFetch(handler) {
  return async (url, init) => {
    const body = JSON.parse(init.body);
    return handler(url, body);
  };
}
const ok = (result) => ({ ok: true, status: 200, json: async () => ({ jsonrpc: "2.0", result }) });

test("parsers read balance, account and signatures", () => {
  assert.deepEqual(parseBalance({ context: { slot: 5 }, value: 123 }), { lamports: 123, slot: 5 });
  assert.deepEqual(parseAccount({ value: null }), { exists: false, owner: null, executable: false, space: 0 });
  assert.equal(parseAccount({ value: { owner: "111", executable: true, space: 9 } }).executable, true);
  const sigs = parseSignatures([{ slot: 1, blockTime: 2, err: null }, { slot: 2, blockTime: 3, err: { InstructionError: [] } }]);
  assert.deepEqual(sigs.map((s) => s.err), [0, 1]);
  assert.throws(() => parseSignatures({}));
});

test("fetchSnapshot builds a live snapshot from three read-only calls", async () => {
  const methods = [];
  const f = fakeFetch((url, body) => {
    methods.push(body.method);
    if (body.method === "getBalance") return ok({ context: { slot: 42 }, value: 2_000_000_000 });
    if (body.method === "getAccountInfo") return ok({ value: { owner: "11111111111111111111111111111111", executable: false, space: 0 } });
    return ok([{ slot: 40, blockTime: 100, err: null }]);
  });
  const snap = await fetchSnapshot(HELIN, { fetchFn: f });
  assert.deepEqual(methods, ["getBalance", "getAccountInfo", "getSignaturesForAddress"]);
  assert.equal(snap.lamports, 2_000_000_000);
  assert.equal(snap.slot, 42);
  assert.equal(snap.source, "live");
  assert.equal(snap.signatures.length, 1);
});

test("rate limits fall back to the cached showcase snapshot", async () => {
  const f = fakeFetch(() => ({ ok: false, status: 429, json: async () => ({}) }));
  const res = await loadCity(HELIN, showcase, { fetchFn: f });
  assert.equal(res.cached, true);
  assert.equal(res.snapshot.address, HELIN);
  assert.equal(res.label, "Helin's Harbor");
  assert.equal(res.reason, "rate");
});

test("unknown addresses surface the error instead of inventing data", async () => {
  const f = fakeFetch(() => ({ ok: false, status: 429, json: async () => ({}) }));
  await assert.rejects(() => loadCity("So11111111111111111111111111111111111111111", { cities: [] }, { fetchFn: f }));
  assert.equal(findCached(showcase, "nope"), null);
});

test("a custom RPC is tried alone and does not silently use the cache", async () => {
  const urls = [];
  const f = fakeFetch((url) => { urls.push(url); return { ok: false, status: 500, json: async () => ({}) }; });
  await assert.rejects(() => loadCity(HELIN, showcase, { fetchFn: f, rpc: "https://example.com/rpc" }));
  assert.deepEqual(urls, ["https://example.com/rpc"]);
});
