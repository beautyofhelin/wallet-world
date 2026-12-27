# Wallet World

Paste any public Solana address and it turns into a living isometric island city, built only from real mainnet data. Visit famous cities, collect supply boats for XP, unlock themes, and start a City vs City battle.

![Wallet World island](screenshot.png)

**Play:** https://beautyofhelin.github.io/wallet-world/

## What it does

- **Island cities from on-chain data.** SOL balance sets the citadel height, treasury glow and harbor piers. Recent transactions (up to the latest 100) set how many towers, houses, markets and bridges appear. The success rate decides between glowing shield pylons and smoky repair workshops. Activity tempo drives speed spires, boats and how fast the lighthouse beam turns. The address itself decides the coastline, trees, rocks and accent color, so every address gets its own island.
- **Click any building** to see which on-chain stat built it.
- **Rotate** with the buttons or Q / E, **zoom** with + / - or the mouse wheel, and drag to pan.
- **City tiers:** Castaway Raft, Fishing Village, Harbor Town, Trade Port, Neon Metropolis, Solana Citadel and Whale Empire, with a progress bar to the next tier.
- **Goals and badges:** 8 badges, saved in your browser. Some come from the wallet data you visit (SOL Vault, Whale Sighting, Clean Execution...), others from playing (Scout 3 Cities, Win Your First Clash, Harvest 5 Supply Boats).
- **Supply boats and golden buoys** sail in every few seconds. Click them for +15 XP. Sound is off by default.
- **4 themes:** Daylight, Sunset (50 XP), Neon Night (120 XP), Arctic Frost (200 XP). Locked themes show a short preview when clicked.
- **Explore Cities:** one click to visit famous public addresses, including Helin's Harbor, toly.sol, the Wrapped SOL mint, Jupiter Aggregator v6, the Pump.fun program and the Percolator vault.
- **Battle Arena:** pit any two public addresses against each other. Each city gets HP, ATK, DEF and SPD from its real data, explained in the panel. Watch cannon volleys, critical hits and HP bars, then download a 1200x630 battle card. Battles are deterministic: the same pair of snapshots always plays out the same way. SOL uses a log scale, so a busy smaller account can beat a quiet whale.
- **Share:** download a 1200x630 island postcard or copy a link (`?wallet=<address>` or `?battle=<addressA>,<addressB>`).

## Data

The page only reads public data with three JSON-RPC calls: `getBalance`, `getAccountInfo` and `getSignaturesForAddress` (limit 100). It never asks for a seed phrase, private key or wallet signature, and it never sends a transaction.

It uses public Solana RPC endpoints that allow browser requests without a key. `getTokenAccountsByOwner` is not used, because the free public endpoint blocks it.

If the public RPC is busy, the famous cities fall back to a saved snapshot in [`data/showcase.json`](data/showcase.json). The page then shows a banner like `Cached snapshot — slot 486552505` with the time it was read. You can also set your own RPC endpoint under "Custom RPC endpoint".

Tempo is measured across the fetched window of recent transactions. If that window is shorter than an hour, it is scaled from one hour, so a short burst does not turn into an absurd rate.

## Run locally

No dependencies and no build step.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests

```bash
node --test test/*.test.mjs
```

The tests cover address checks, deterministic island generation, tier and badge logic, battle determinism and balance, and RPC parsing with the cached fallback.

## License

MIT
