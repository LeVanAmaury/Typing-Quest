import { useState } from 'react';
import { Coins, Lock, Play, Skull, Sparkles, Star } from 'lucide-react';
import { BIOME_ORDER, BIOMES, CLASSES, ENEMIES, MASTERY_TIERS } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { BiomeId } from '../../types/game';

interface ExpeditionsViewProps {
  onStartBiome: (biomeId: BiomeId, tier: number) => void;
}

export function ExpeditionsView({ onStartBiome }: ExpeditionsViewProps) {
  const { profile, getMasteryCleared } = useGameStore();
  const lang = profile.preferred_lang;
  const heroClass = CLASSES[profile.hero_class];
  const [selectedTiers, setSelectedTiers] = useState<Partial<Record<BiomeId, number>>>({});

  return (
    <div className="mx-auto max-w-6xl px-4 pt-20 pb-12">
      <div className="mb-6">
        <h1 className="font-fantasy text-3xl font-bold text-white">
          {lang === 'fr' ? 'Expéditions Roguelite' : 'Roguelite Expeditions'}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          {lang === 'fr'
            ? '6 Biomes × 5 Tiers de Maîtrise (Normal → Légendaire). Enchaînez 3 vagues + 1 Boss 3D et choisissez vos reliques !'
            : '6 Biomes × 5 Mastery Tiers (Normal → Legendary). Clear 3 waves + 1 3D Boss and draft relics!'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {BIOME_ORDER.map((id) => {
          const biome = BIOMES[id];
          const reqFocus = Math.max(0, biome.focusRequired - heroClass.focusDiscount);
          const unlocked = profile.stat_focus >= reqFocus;
          const boss = ENEMIES[biome.bossId];
          const clearedTier = getMasteryCleared(`biome_${id}`);
          const selectedTier = selectedTiers[id] ?? Math.min(5, Math.max(1, clearedTier));
          const tierDef = MASTERY_TIERS[selectedTier - 1] ?? MASTERY_TIERS[0];

          return (
            <div
              key={id}
              className="glass-panel flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/60"
            >
              <div
                className="h-2 w-full"
                style={{
                  background: `linear-gradient(90deg, ${biome.accentColor}, transparent)`,
                }}
              />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="text-xs font-bold tracking-wider uppercase"
                      style={{ color: biome.accentColor }}
                    >
                      {biome.subtitle[lang]}
                    </div>
                    <h2 className="font-fantasy mt-1 text-2xl font-bold text-white">
                      {biome.name[lang]}
                    </h2>
                  </div>
                  {!unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-300">
                      <Lock className="h-3 w-3" />
                      Focus {reqFocus}
                    </span>
                  ) : (
                    <div className="flex items-center gap-0.5" title={lang === 'fr' ? 'Maîtrise' : 'Mastery'}>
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
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-300">{biome.desc[lang]}</p>

                {/* Mastery Tier Selector */}
                {unlocked && (
                  <div className="mt-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase text-slate-400">
                      <span>{lang === 'fr' ? 'Difficulté' : 'Mastery Tier'}</span>
                      <span style={{ color: tierDef.color }}>
                        {tierDef.name[lang]} (×{tierDef.rewardMult.toFixed(1)})
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      {MASTERY_TIERS.map((t) => {
                        const tierUnlocked = t.tier <= clearedTier + 1;
                        const active = selectedTier === t.tier;
                        return (
                          <button
                            key={t.tier}
                            disabled={!tierUnlocked}
                            onClick={() =>
                              setSelectedTiers((prev) => ({ ...prev, [id]: t.tier }))
                            }
                            className={`flex-1 rounded-lg border py-1 text-[10px] font-bold transition ${
                              active
                                ? 'bg-slate-800 text-white'
                                : tierUnlocked
                                ? 'border-slate-700/60 bg-slate-900/60 text-slate-400 hover:text-white'
                                : 'cursor-not-allowed border-slate-800/60 bg-slate-950/40 text-slate-700'
                            }`}
                            style={
                              active ? { borderColor: t.color, color: t.color } : undefined
                            }
                          >
                            T{t.tier}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-rose-300">
                    <Skull className="h-3 w-3" /> Boss : {boss.name[lang]}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-amber-300">
                    <Coins className="h-3 w-3" /> +{Math.round(biome.rewardGold * tierDef.rewardMult)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-purple-300">
                    <Sparkles className="h-3 w-3" /> +{Math.round(biome.rewardInk * tierDef.rewardMult)}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-700/40 bg-slate-950/35 px-5 py-3.5">
                <button
                  onClick={() => onStartBiome(id, selectedTier)}
                  disabled={!unlocked}
                  className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                  style={
                    unlocked
                      ? { backgroundColor: biome.accentColor, color: '#090b12' }
                      : undefined
                  }
                >
                  {unlocked ? (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      {lang === 'fr'
                        ? `Entrer (${tierDef.name[lang]})`
                        : `Enter (${tierDef.name[lang]})`}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      {lang === 'fr'
                        ? `Requiert ${reqFocus} Focus (actuel : ${profile.stat_focus})`
                        : `Requires ${reqFocus} Focus (current: ${profile.stat_focus})`}
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
