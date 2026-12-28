# Wallet World — 3D Solana Naval Battle

Steer your own 3D warship across a live WebGL open ocean and battle **12 verified Solana founders, market makers, and giant exchange whale wallets** — or paste any public Solana mainnet address to sail straight into its procedurally generated 3D island fortress.

**Play live:** https://beautyofhelin.github.io/wallet-world/

## What You Can Do
- **Direct 3D Ship Combat:** Steer with `WASD` / Arrow keys (or the on-screen thumbstick on mobile), aim your rotating turrets across the water with your mouse, and fire staggered broadside cannon volleys.
- **Tactical Abilities:** Launch spread **Torpedo Salvos** (`Q` / Right-Click), dodge telegraphed red boss danger rings with **Turbo Boost** (`Shift`), activate your 3D **Aegis Shield Dome** (`F`), and run **Field Repairs** (`R`).
- **4 Visual 3D Warship Classes & AI Escorts:** Earn Gold & Commander XP from sinking patrol ships, scooping up floating gold crates, and destroying island turrets. Upgrade in the **Shipyard** to evolve from a *Corsair Sloop* → *Solana Frigate* → *Abyssal Destroyer* → *Golden Dreadnought* and deploy **3D AI Wingman Gunboats**.
- **12 Real Solana Wallets Across 2 Sectors:**
  - **Sector I (Stages 1–6):** Kyle Samani, Mert Mumtaz, Anatoly Yakovenko, Raj Gokal, Wintermute Bot, MEXC
  - **Sector II (Stages 7–12):** Bybit Hot Wallet, Coinbase 1, Bitget Exchange, OKX Hot Wallet 1, Crypto.com Hot Wallet 1, Binance 3 (9M+ SOL Apex Boss)
- **Multi-Phase Whale Boss Battles:** On the exchange whale stages (MEXC through the final Binance 3), and on custom wallet lookups whose live balance reaches 10,000 SOL, breaking the island citadel does not end the battle. A huge 3D whale flagship rises from the sea in a cinematic arrival, with its own large health bar split into three phases:
  - **Phase I · Broadside Barrage:** bullet-hell cannon broadsides paint red warning lanes across the water with one safe gap to slip through.
  - **Phase II · Torpedo Hunt:** homing torpedo salvos with warning beacons chase your ship (turn hard or use Turbo), and the flagship summons escort warship waves.
  - **Phase III · Enraged Vault:** a vault shield makes the flagship immune until you destroy its shield generators, while spiral strike patterns ripple outward with a moving safe gap.
  - Each phase shift gets a cinematic camera sweep, letterbox titles, screen shake and sound. Boss strength scales with the stage and with the wallet's real on-chain SOL balance tier read from Solana RPC. Boss victories and defeats show a result screen with battle time, hull left, damage taken, boss phase reached, torpedoes dodged and generators destroyed.
- **Live Read-Only Solana RPC Lookup:** Paste any base58 Solana mainnet address to read its balance and recent activity and generate its 3D island fortress in real time. No wallet connection, no signing, no private keys.

## Running Locally
```bash
npm test
npm run serve
```
Open `http://localhost:8000`.

## Contact
beautyofhelin@gmail.com
