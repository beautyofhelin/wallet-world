# Wallet World

Paste any public Solana address and it turns into a living isometric island. From there you build it up, defend it from pirate raiders, and fight your way through a 6-stage naval campaign. Everything is drawn from real mainnet data.

![Wallet World island with a Cannon Battery, an incoming raid wave and the Solana Sea campaign](screenshot.png)

**Play:** https://beautyofhelin.github.io/wallet-world/

## What's in the game

- **Your island comes from on-chain data.** SOL balance, recent transactions, success rate and activity tempo shape the citadel, towers, harbor and boats. The address itself sets the coastline and colors, so every address gets its own island. Click a building to see which stat built it.
- **5 structures you build and upgrade, up to Lv 5 each.** Cannon Battery (auto-fires at raiders), Aegis Bastion (armor and shields), Trade Harbor (passive gold), Storm Spire (energy and storm damage) and Vault Monument (treasury, HP and attack). Each one shows up on the 3D island.
- **Pirate raider waves.** Red warships sail in and hit your coast. Your cannons fire back, and you can click a raider to sink it for gold and XP. Supply ships and rare treasure galleons also pass by for you to harvest.
- **Live 3D naval battles.** Two islands face off with cannon volleys, shields and storms. Enemies telegraph heavy attacks with a red warning. Raise Aegis Shield during that warning for a **Perfect Block** (+25 energy). The 4th ability, **Solar Orbital**, is an ultimate that unlocks at Commander Lv 3.
- **Solana Sea Campaign, 6 stages.** Percolator Outpost, Harbor Guard Fleet, Pump.fun Foundry, Wrapped SOL Reef, then the whale bosses **toly.sol Whale Palace** and **Jupiter v6 Titan Citadel**. The bosses fight in multiple phases and will crush a fresh Lv 1 island, so you need to upgrade and time your blocks. Each stage gives up to 3 stars.
- **Commander ranks Lv 1 to 5.** Castaway, Harbor Captain, Fleet Admiral, Sea Warlord and Solana Titan. Higher ranks unlock higher building levels and bonuses. There are also 10 badges and 4 themes.
- **Raid & Explore.** Visit famous public addresses or raid any public wallet you paste.
- **Saved in your browser.** Gold, buildings, ranks, stars and badges stay put between visits. You can reset them from the island panel.
- **Share.** Download an island postcard or a battle card, or copy a link.

## Data and safety

No wallet connect. The page only reads public data with three JSON-RPC calls: `getBalance`, `getAccountInfo` and `getSignaturesForAddress` (limit 100). It never asks for a seed phrase, private key or signature, and it never sends a transaction. Gold and XP are just game points, not real SOL or tokens.

It uses public Solana RPC endpoints that allow browser requests without a key. If the public RPC is busy, the famous cities fall back to a saved snapshot in [`data/showcase.json`](data/showcase.json), and the page says so with the slot it was read at. You can set your own RPC endpoint under "Custom RPC".

## Run locally

No dependencies and no build step.

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests

```bash
npm test
```

The tests cover address checks, deterministic island generation, the 5 island archetypes, the economy and building upgrades, commander ranks and badges, campaign boss scaling (a fresh Lv 1 island loses to toly.sol and Jupiter v6, a maxed Lv 5 fortress can win), Perfect Block and the Lv 3 ultimate, battle determinism, and RPC parsing with the cached fallback.

## License

MIT
