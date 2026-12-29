import { useState } from 'react';
import { Coins, Heart, Play, Sparkles, Star } from 'lucide-react';
import { BIOMES, BOSS_LIST, ENEMIES, MASTERY_TIERS } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { EnemyId } from '../../types/game';

interface BossesViewProps {
  onStartBoss: (bossId: EnemyId, tier: number) => void;
}

export function BossesView({ onStartBoss }: BossesViewProps) {
  const { profile, getMasteryCleared, getEnemyKills } = useGameStore();
  const lang = profile.preferred_lang;
  const [selectedTiers, setSelectedTiers] = useState<Partial<Record<EnemyId, number>>>({});

  return (
    <div className="mx-auto max-w-6xl px-4 pt-20 pb-12">
      <div className="mb-6">
        <h1 className="font-fantasy text-3xl font-bold text-white">
          {lang === 'fr' ? 'Antre des Boss 3D' : '3D Boss Lair'}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          {lang === 'fr'
            ? '5 Boss 3D animés × 5 Tiers de Maîtrise — du Golem de Pierre jusqu’au Titan d’Encre !'
            : '5 animated 3D Bosses × 5 Mastery Tiers — from the Stone Golem to the Ink Titan!'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {BOSS_LIST.map((bossId) => {
          const boss = ENEMIES[bossId];
          const biome = BIOMES[boss.biome];
          const clearedTier = getMasteryCleared(`boss_${bossId}`);
          const kills = getEnemyKills(bossId);
          const selectedTier = selectedTiers[bossId] ?? Math.min(5, Math.max(1, clearedTier));
          const tierDef = MASTERY_TIERS[selectedTier - 1] ?? MASTERY_TIERS[0];

          return (
            <div
              key={bossId}
              className="glass-panel flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/60"
            >
              <div
                className="h-2 w-full"
                style={{
                  background: `linear-gradient(90deg, ${boss.glowColor}, ${biome.accentColor})`,
                }}
              />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    {boss.title?.[lang] ?? 'Boss'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {MASTERY_TIERS.map((t) => (
                      <Star
                        key={t.tier}
                        className={`h-3.5 w-3.5 ${
                          t.tier <= clearedTier
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="font-fantasy mt-2 text-2xl font-bold text-white">
                  {boss.name[lang]}
                </h2>
                <div className="mt-1 text-[10px] font-semibold text-slate-400">
                  {biome.name[lang]} • {kills} {lang === 'fr' ? 'victoire(s)' : 'kill(s)'}
                </div>

                {/* Tier Selector */}
                <div className="mt-3.5 flex gap-1.5">
                  {MASTERY_TIERS.map((t) => {
                    const tierUnlocked = t.tier <= clearedTier + 1;
                    const active = selectedTier === t.tier;
                    return (
                      <button
                        key={t.tier}
                        disabled={!tierUnlocked}
                        onClick={() =>
                          setSelectedTiers((prev) => ({ ...prev, [bossId]: t.tier }))
                        }
                        className={`flex-1 rounded-lg border py-1 text-[10px] font-bold transition ${
                          active
                            ? 'bg-slate-800 text-white'
                            : tierUnlocked
                            ? 'border-slate-700/60 bg-slate-900/60 text-slate-400 hover:text-white'
                            : 'cursor-not-allowed border-slate-800/60 bg-slate-950/40 text-slate-700'
                        }`}
                        style={active ? { borderColor: t.color, color: t.color } : undefined}
                      >
                        T{t.tier}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2">
                    <span className="flex items-center gap-1.5 text-rose-300">
                      <Heart className="h-3.5 w-3.5" /> PV
                    </span>
                    <span className="font-mono-game font-bold text-white">
                      {Math.round(boss.baseHp * tierDef.hpMult).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2">
                    <span className="text-slate-400">
                      {lang === 'fr' ? 'Récompense' : 'Reward'}
                    </span>
                    <span className="flex items-center gap-2 font-mono-game font-bold">
                      <span className="flex items-center gap-0.5 text-amber-300">
                        <Coins className="h-3 w-3" /> {Math.round(boss.rewardGold * tierDef.rewardMult)}
                      </span>
                      <span className="flex items-center gap-0.5 text-purple-300">
                        <Sparkles className="h-3 w-3" /> {Math.round(boss.rewardInk * tierDef.rewardMult)}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-700/40 bg-slate-950/35 px-5 py-3.5">
                <button
                  onClick={() => onStartBoss(bossId, selectedTier)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {clearedTier >= selectedTier
                    ? lang === 'fr'
                      ? `Recombattre (${tierDef.name[lang]})`
                      : `Rematch (${tierDef.name[lang]})`
                    : lang === 'fr'
                    ? `Combattre (${tierDef.name[lang]})`
                    : `Fight (${tierDef.name[lang]})`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
