# Typing Quest 3D

An **Action-RPG Roguelite typing game** with an interactive **3D Sanctuary (idle-lite campement)**, **Infinite Endgame Spire**, **5 Mastery Tiers per Biome & Boss**, **Weekly World Boss**, **Daily Run with leaderboard**, **18 Story Quests across 3 Chapters**, **Forge Weapon Upgrades (+10)**, **Ascension (Prestige)**, **20 Relics**, **20 Achievements**, **Bestiary Codex**, and a **Monkeytype-style Training mode**.

> The original Flask + SQLite prototype is preserved in [`legacy-flask/`](./legacy-flask).

## Stack

- **Frontend / 3D**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js (`@react-three/fiber`, `@react-three/drei`)
- **Backend / Auth / DB**: Supabase (Auth, Postgres with RLS, Daily Run / Endless Spire / World Boss leaderboards)
- **Hosting**: Vercel (zero-config SPA deployment + `vercel.json` rewrite)

## Features

- **Interactive 3D Sanctuary**: Floating island with campfire, your equipped 3D Hero, **World Boss Portal**, and 3 evolving buildings (*Forge*, *Rune Library*, *Arcane Tower* — up to Level 10) producing passive Gold & Ink Shards.
- **Endless Spire (Tour Infinie)**: Climb Floor 1 → ∞ with scaling enemies, Boss floors every 5 floors, stackable Relics (`×2`, `×3`...), Campfire Rests (`+40% HP`), starting checkpoints every 5 floors, Tower Milestones (Floors 5–50), and Supabase leaderboard.
- **6 Biomes × 5 Mastery Tiers**: *Rune Forest*, *Punctuation Caverns*, *Volcano of Numbers*, *Code Sanctuary*, *Glacial Abyss*, and *Citadel of Ancients* across *Normal → Veteran → Epic → Mythic → Legendary*.
- **5 Animated 3D Bosses**: *Stone Golem*, *Number Lich Lord*, *Obsidian Dragon*, *Frost Archon*, and *Ink Titan* (also featured as the Weekly Community World Boss raid).
- **18 Story Quests (3 Chapters)**: Multi-room boss gauntlets scaling from Level 1 to Level 20.
- **RPG Gear, Forge (+10) & Ascension (Prestige)**: Weapons & Auras grant real combat stats (`+DMG`, `+Crit`, `+HP`, `+Shield`, `+XP`, `+Gold`). Reinforce weapons at the Forge up to `+10` and perform **Ascensions** for permanent stacking multipliers (`+20% DMG`, `+25% XP`, `+15% Gold` per star).
- **20 Relics, 20 Achievements & Codex**: Full Bestiary kill tracker and Relic Codex.
- **Training Mode**: FR/EN Monkeytype-style flow across `simple`, `punctuation`, `numbers`, `code`, `quotes`, and `long_words` in `30s`, `60s`, or `Zen (∞)`.
- **Guest Mode + Cloud Sync**: Play instantly in `localStorage` or sign up with Supabase.

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

## Build

```bash
npm run build
```

## Deploy on Vercel

1. Connect the GitHub repository to Vercel.
2. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Deploy — `vercel.json` handles SPA routing automatically.
