import { useState } from 'react';
import { Check, Coins, Gift, Lock, Play, Skull, Sparkles, Star } from 'lucide-react';
import {
  BIOME_ORDER,
  BIOME_SIGNATURE_DROPS,
  BIOMES,
  CLASSES,
  ENEMIES,
  MASTERY_TIERS,
  getShopItem,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { BiomeId } from '../../types/game';
import { PageHeader } from './RpgPrimitives';

interface ExpeditionsViewProps {
  onStartBiome: (biomeId: BiomeId, tier: number) => void;
  embedded?: boolean;
}

export function ExpeditionsView({ onStartBiome, embedded }: ExpeditionsViewProps) {
  const { profile, inventory, unlocks, getMasteryCleared } = useGameStore();
  const lang = profile.preferred_lang;
  const heroClass = CLASSES[profile.hero_class];
  const [selectedTiers, setSelectedTiers] = useState<Partial<Record<BiomeId, number>>>({});

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? '6 Biomes · 5 Tiers' : '6 Biomes · 5 Tiers'}
        title={lang === 'fr' ? 'Expéditions' : 'Expeditions'}
        subtitle={
          lang === 'fr'
            ? 'Enchaînez 3 vagues puis un Boss 3D. Choisissez une relique entre chaque salle et débloquez les tiers supérieurs.'
            : 'Clear 3 waves and a 3D Boss. Draft a relic between rooms and unlock higher mastery tiers.'
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {BIOME_ORDER.map((id, biomeIdx) => {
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
              className="rpg-frame flex flex-col justify-between overflow-hidden"
            >
              <div className="h-[2px] w-full" style={{ backgroundColor: biome.accentColor }} />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div
                      className="flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] uppercase"
                      style={{ color: biome.accentColor }}
                    >
                      <span className="rounded-[3px] border border-[#d9a441]/30 bg-[#121017] px-1.5 py-0.5 font-mono-game text-[#f0c869]">
                        {biomeIdx + 1}/{BIOME_ORDER.length}
                      </span>
                      <span>{biome.subtitle[lang]}</span>
                    </div>
                    <h2 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
                      {biome.name[lang]}
                    </h2>
                  </div>
                  {!unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#ebe2d0]/12 bg-[#121017] px-2 py-0.5 text-[10px] font-bold text-[#9d95a8]">
                      <Lock className="h-3 w-3" />
                      Focus {reqFocus}
                    </span>
                  ) : (
                    <div className="flex items-center gap-0.5">
                      {MASTERY_TIERS.map((t) => (
                        <Star
                          key={t.tier}
                          className={`h-3.5 w-3.5 ${
                            t.tier <= clearedTier
                              ? 'fill-[#d9a441] text-[#d9a441]'
                              : 'text-[#353042]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#9d95a8]">{biome.desc[lang]}</p>

                {unlocked && (
                  <div className="mt-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase text-[#9d95a8]">
                      <span>{lang === 'fr' ? 'Palier' : 'Tier'}</span>
                      <span style={{ color: tierDef.color }}>
                        {tierDef.name[lang]} (×{tierDef.rewardMult.toFixed(1)})
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      {MASTERY_TIERS.map((t) => {
                        const prestigeLocked =
                          t.tier >= 4 && !unlocks.masteryHighTiers && t.tier > clearedTier;
                        const tierUnlocked = t.tier <= clearedTier + 1 && !prestigeLocked;
                        const active = selectedTier === t.tier;
                        return (
                          <button
                            key={t.tier}
                            disabled={!tierUnlocked}
                            onClick={() =>
                              setSelectedTiers((prev) => ({ ...prev, [id]: t.tier }))
                            }
                            title={
                              prestigeLocked
                                ? lang === 'fr'
                                  ? 'Débloqué au Prestige ★1'
                                  : 'Unlocks at Prestige ★1'
                                : undefined
                            }
                            className={`flex-1 rounded-[4px] border py-1 font-mono-game text-[10px] font-bold transition ${
                              active
                                ? 'bg-[#2a2319] text-[#f0c869]'
                                : tierUnlocked
                                ? 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:border-[#d9a441]/40 hover:text-[#efe9dc]'
                                : 'cursor-not-allowed border-[#ebe2d0]/5 bg-[#0e0c12] text-[#453f52]'
                            }`}
                            style={
                              active ? { borderColor: t.color, color: t.color } : undefined
                            }
                          >
                            {prestigeLocked ? `T${t.tier} ★1` : `T${t.tier}`}
                          </button>
                        );
                      })}
                    </div>
                    {!unlocks.masteryHighTiers && (
                      <div className="mt-1 text-[9px] text-[#9d95a8]/80">
                        {lang === 'fr'
                          ? 'Tiers T4–T5 débloqués au Prestige ★1.'
                          : 'Tiers T4–T5 unlock at Prestige ★1.'}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                  <span className="rpg-card inline-flex items-center gap-1 px-2.5 py-1 text-[#e06c75]">
                    <Skull className="h-3 w-3" /> {boss.name[lang]}
                  </span>
                  <span className="rpg-card inline-flex items-center gap-1 px-2.5 py-1 font-mono-game text-[#f0c869]">
                    <Coins className="h-3 w-3" /> +{Math.round(biome.rewardGold * tierDef.rewardMult)}
                  </span>
                  <span className="rpg-card inline-flex items-center gap-1 px-2.5 py-1 font-mono-game text-[#b197fc]">
                    <Sparkles className="h-3 w-3" /> +{Math.round(biome.rewardInk * tierDef.rewardMult)}
                  </span>
                </div>

                {(BIOME_SIGNATURE_DROPS[id] ?? []).length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#9d95a8] uppercase">
                      <Gift className="h-3 w-3 text-[#d9a441]" />
                      {lang === 'fr' ? 'Butin :' : 'Drops:'}
                    </span>
                    {(BIOME_SIGNATURE_DROPS[id] ?? []).map((key) => {
                      const item = getShopItem(key);
                      if (!item) return null;
                      const owned = inventory.includes(key);
                      return (
                        <span
                          key={key}
                          className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 font-semibold ${
                            owned
                              ? 'border-[#3fa37a]/40 bg-[#3fa37a]/10 text-[#79d4ac]'
                              : 'border-[#d9a441]/30 bg-[#2a2319]/60 text-[#f0c869]'
                          }`}
                        >
                          {owned && <Check className="h-2.5 w-2.5" />}
                          {item.name[lang]}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-[#d9a441]/15 bg-[#100e15] px-5 py-3">
                <button
                  onClick={() => onStartBiome(id, selectedTier)}
                  disabled={!unlocked}
                  className={
                    unlocked
                      ? 'rpg-btn-gold flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider'
                      : 'rpg-btn-ghost flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold'
                  }
                >
                  {unlocked ? (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {lang === 'fr'
                        ? `Entrer — ${tierDef.name[lang]}`
                        : `Enter — ${tierDef.name[lang]}`}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      {lang === 'fr'
                        ? `Requiert ${reqFocus} Focus (actuel : ${profile.stat_focus})`
                        : `Requires ${reqFocus} Focus (${profile.stat_focus})`}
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
