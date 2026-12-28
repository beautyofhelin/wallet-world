// Read-only Solana mainnet lookups. Only public addresses are ever sent.
import { normalizeSignatures } from "./core.js?v=14";

export const PUBLIC_RPCS = [
  "https://solana-rpc.publicnode.com",
  "https://solana.publicnode.com",
];

const TOKEN_PROGRAM_ID = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const SYSTEM_PROGRAM_ID = "11111111111111111111111111111111";

export class RpcError extends Error {
  constructor(message, kind) {
    super(message);
    this.kind = kind || "error";
  }
}

async function call(url, method, params, fetchFn, timeoutMs = 12000) {
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  let res;
  try {
    res = await fetchFn(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: ctrl ? ctrl.signal : undefined,
    });
  } catch {
    throw new RpcError("Network error while reaching the RPC", "network");
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (res.status === 429) throw new RpcError("RPC is busy (rate limited)", "rate");
  if (!res.ok) throw new RpcError("RPC returned HTTP " + res.status, "http");
  let json;
  try {
    json = await res.json();
  } catch {
    throw new RpcError("RPC returned something that is not JSON", "parse");
  }
  if (json.error) {
    const msg = String(json.error.message || "RPC error");
    throw new RpcError(msg, /rate|too many/i.test(msg) ? "rate" : "rpc");
  }
  return json.result;
}

export function parseBalance(result) {
  if (!result || typeof result.value !== "number") throw new RpcError("Unexpected balance response", "parse");
  return { lamports: result.value, slot: result.context ? result.context.slot : null };
}

export function parseAccount(result) {
  if (!result || !("value" in result)) throw new RpcError("Unexpected account response", "parse");
  const v = result.value;
  if (!v) return { exists: false, owner: null, executable: false, space: 0 };
  return { exists: true, owner: v.owner || null, executable: !!v.executable, space: v.space ?? null };
}

export function parseSignatures(result) {
  if (!Array.isArray(result)) throw new RpcError("Unexpected signatures response", "parse");
  return normalizeSignatures(result);
}

export function parseTokenCount(result) {
  if (!result || !Array.isArray(result.value)) return null;
  let nonZero = 0;
  for (const item of result.value) {
    const amt = item?.account?.data?.parsed?.info?.tokenAmount?.uiAmount;
    if (typeof amt === "number" && amt > 0) nonZero++;
  }
  return { total: result.value.length, nonZero };
}

// Optional best-effort SPL token lookup. Never throws or blocks the core snapshot.
export async function fetchTokenCount(address, options = {}) {
  // The public token-account lookup is refused for browser requests, so only try it
  // when the visitor set their own RPC. Otherwise the token count stays unknown.
  if (!options.rpc) return null;
  const fetchFn = options.fetchFn || fetch;
  const urls = [options.rpc];
  for (const url of urls) {
    try {
      const res = await call(
        url,
        "getTokenAccountsByOwner",
        [address, { programId: TOKEN_PROGRAM_ID }, { encoding: "jsonParsed", commitment: "confirmed" }],
        fetchFn,
        4500,
      );
      const parsed = parseTokenCount(res);
      if (parsed) return parsed;
    } catch {
      // Degrade gracefully on rate limits or blocked methods
    }
  }
  return null;
}

export async function fetchSnapshot(address, options = {}) {
  const fetchFn = options.fetchFn || fetch;
  const urls = options.rpc ? [options.rpc] : PUBLIC_RPCS;
  let lastErr = null;
  for (const url of urls) {
    try {
      const bal = parseBalance(await call(url, "getBalance", [address, { commitment: "confirmed" }], fetchFn));
      const acct = parseAccount(await call(url, "getAccountInfo", [address, { encoding: "base64", commitment: "confirmed" }], fetchFn));
      const sigs = parseSignatures(await call(url, "getSignaturesForAddress", [address, { limit: 100, commitment: "confirmed" }], fetchFn));
      let tokenInfo = null;
      if (options.includeTokens && !acct.executable && (!acct.owner || acct.owner === SYSTEM_PROGRAM_ID)) {
        tokenInfo = await fetchTokenCount(address, options);
      }
      return {
        address,
        lamports: bal.lamports,
        slot: bal.slot,
        fetchedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
        account: acct,
        signatures: sigs,
        tokenCount: tokenInfo ? tokenInfo.nonZero : null,
        tokenAccountsTotal: tokenInfo ? tokenInfo.total : null,
        source: "live",
        rpc: options.rpc ? "custom" : "public",
      };
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new RpcError("No RPC available", "network");
}

export function findCached(showcase, address) {
  if (!showcase || !Array.isArray(showcase.cities)) return null;
  return showcase.cities.find((c) => c.address === address) || null;
}

// Try live data first. If the public RPC is busy and we have a cached snapshot for this
// address, fall back to it and mark it clearly.
export async function loadCity(address, showcase, options = {}) {
  try {
    const snap = await fetchSnapshot(address, options);
    const known = findCached(showcase, address);
    return { snapshot: snap, cached: false, label: known ? known.label : null, sub: known ? known.sub : null };
  } catch (e) {
    const known = findCached(showcase, address);
    if (known && !options.rpc) {
      return {
        snapshot: { ...known, source: "cached" },
        cached: true,
        label: known.label,
        sub: known.sub,
        reason: e.kind || "error",
      };
    }
    throw e;
  }
}
