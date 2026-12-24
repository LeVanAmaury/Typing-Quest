# Typing Quest 3D

An **Action-RPG Roguelite typing game** with an interactive **3D Sanctuary (idle-lite campement)**, **Daily Run with global leaderboard**, **4 Roguelite biomes**, **3 animated 3D bosses** (including the original *Stone Golem*), **Daily & Story quests**, and a **Monkeytype-style Training mode**.

> The original Flask + SQLite prototype is preserved in [`legacy-flask/`](./legacy-flask).

## Stack

- **Frontend / 3D**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js (`@react-three/fiber`, `@react-three/drei`)
- **Backend / Auth / DB**: Supabase (Auth, Postgres with RLS, Daily Run leaderboards)
- **Hosting**: Vercel (zero-config SPA deployment + `vercel.json` rewrite)

## Features

- **Interactive 3D Sanctuary**: Low-poly floating island with crackling campfire, your equipped 3D Hero, and 3 evolving buildings (*Forge*, *Rune Library*, *Arcane Tower*) that generate passive Gold & Ink Shards while you are away.
- **3 Playable Classes**:
  - **Berserker** — Burst damage & +25% XP (*Blood Fury* spell)
  - **Guardian (Tank)** — Extra HP & shield regeneration (*Steel Aegis* spell)
  - **Arcanist (Mage)** — Reduced biome Focus requirements & faster spell charge (*Time Warp* freezes enemy timers)
- **Daily Run & Leaderboard**: Deterministic daily biome, waves, and modifiers shared by all players, streak counter, and live Supabase leaderboard.
- **Roguelite Expeditions & 12 Relics**: 4 biomes (*Rune Forest*, *Punctuation Caverns*, *Volcano of Numbers*, *Code Sanctuary*). Pick 1 of 3 relics between each room to build your run.
- **3D Boss Lair**: Fight the *Stone Golem*, *Number Lich Lord*, and *Obsidian Dragon*.
- **Training Mode**: FR/EN Monkeytype-style flow across `simple`, `punctuation`, `numbers`, and `code` word pools with live WPM, accuracy, and progression chart.
- **Hero Profile & 3D Cosmetics**: Allocate skill points (`Precision`, `Speed`, `Endurance`, `Focus`), unlock weapons, orbiting auras, sanctuary themes, and titles reflected live in 3D.
- **Guest Mode + Cloud Sync**: Play immediately as a Guest (`localStorage`), or sign up with Supabase to sync progress across devices and rank on the leaderboard.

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
