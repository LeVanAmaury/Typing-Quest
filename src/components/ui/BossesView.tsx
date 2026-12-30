import { useState } from 'react';
import { Check, Coins, Gift, Heart, Play, Sparkles, Star } from 'lucide-react';
import {
  BIOMES,
  BOSS_LIST,
  BOSS_SIGNATURE_DROPS,
  ENEMIES,
  MASTERY_TIERS,
  getShopItem,
} from '../../data/gameData';
import { getWordDifficultyLabel, type WordDifficultyLevel } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import type { EnemyId } from '../../types/game';
import { PageHeader } from './RpgPrimitives';

interface BossesViewProps {
  onStartBoss: (bossId: EnemyId, tier: number) => void;
  embedded?: boolean;
}

export function BossesView({ onStartBoss, embedded }: BossesViewProps) {
  const { profile, inventory, getMasteryCleared, getEnemyKills } = useGameStore();
  const lang = profile.preferred_lang;
  const [selectedTiers, setSelectedTiers] = useState<Partial<Record<EnemyId, number>>>({});

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? '5 Souverains · 5 Tiers' : '5 Sovereigns · 5 Tiers'}
        title={lang === 'fr' ? 'Antre des Boss' : 'Boss Lair'}
        subtitle={
          lang === 'fr'
            ? 'Défiez en duel singulier chaque souverain 3D et gravez votre maîtrise jusqu’au Tier Légendaire.'
            : 'Duel every 3D sovereign and forge your mastery up to Legendary Tier.'
        }
      />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {BOSS_LIST.map((bossId) => {
          const boss = ENEMIES[bossId];
          const biome = BIOMES[boss.biome];
          const clearedTier = getMasteryCleared(`boss_${bossId}`);
          const kills = getEnemyKills(bossId);
          const selectedTier = selectedTiers[bossId] ?? Math.min(5, Math.max(1, clearedTier));
          const tierDef = MASTERY_TIERS[selectedTier - 1] ?? MASTERY_TIERS[0];

          return (
            <div key={bossId} className="rpg-frame flex flex-col justify-between overflow-hidden">
              <div className="h-[2px] w-full" style={{ backgroundColor: '#c9444c' }} />
              <div className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
                    {boss.title?.[lang] ?? 'Boss'}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {MASTERY_TIERS.map((t) => (
                      <Star
                        key={t.tier}
                        className={`h-3 w-3 ${
                          t.tier <= clearedTier
                            ? 'fill-[#d9a441] text-[#d9a441]'
                            : 'text-[#353042]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <h2 className="font-fantasy mt-2 text-xl font-bold text-[#efe9dc]">
                  {boss.name[lang]}
                </h2>
                <div className="mt-0.5 text-[11px] text-[#9d95a8]">
                  {biome.name[lang]} · {kills} {lang === 'fr' ? 'victoire(s)' : 'kill(s)'}
                </div>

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
                        className={`flex-1 rounded-[4px] border py-1 font-mono-game text-[10px] font-bold transition ${
                          active
                            ? 'bg-[#2a2319] text-[#f0c869]'
                            : tierUnlocked
                            ? 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                            : 'cursor-not-allowed border-[#ebe2d0]/5 bg-[#0e0c12] text-[#453f52]'
                        }`}
                        style={active ? { borderColor: t.color, color: t.color } : undefined}
                      >
                        T{t.tier}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="rpg-card flex items-center justify-between px-3 py-2">
                    <span className="flex items-center gap-1.5 text-[#e06c75]">
                      <Heart className="h-3.5 w-3.5" /> PV
                    </span>
                    <span className="font-mono-game font-bold text-[#efe9dc]">
                      {Math.round(boss.baseHp * tierDef.hpMult).toLocaleString()}
                    </span>
                  </div>
                  <div className="rpg-card flex items-center justify-between gap-2 px-3 py-2">
                    <span className="shrink-0 text-[#9d95a8]">
                      {lang === 'fr' ? 'Mots' : 'Words'}
                    </span>
                    <span
                      className="truncate text-[11px] font-bold"
                      style={{ color: tierDef.color }}
                    >
                      {getWordDifficultyLabel(selectedTier as WordDifficultyLevel, lang)}
                    </span>
                  </div>
                  <div className="rpg-card flex items-center justify-between px-3 py-2">
                    <span className="text-[#9d95a8]">
                      {lang === 'fr' ? 'Butin' : 'Reward'}
                    </span>
                    <span className="flex items-center gap-2 font-mono-game font-bold">
                      <span className="flex items-center gap-0.5 text-[#f0c869]">
                        <Coins className="h-3 w-3" /> {Math.round(boss.rewardGold * tierDef.rewardMult)}
                      </span>
                      <span className="flex items-center gap-0.5 text-[#b197fc]">
                        <Sparkles className="h-3 w-3" /> {Math.round(boss.rewardInk * tierDef.rewardMult)}
                      </span>
                    </span>
                  </div>
                  {(BOSS_SIGNATURE_DROPS[bossId] ?? []).length > 0 && (
                    <div className="rpg-card space-y-1.5 px-3 py-2">
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-[#9d95a8] uppercase">
                        <Gift className="h-3 w-3 text-[#d9a441]" />
                        {lang === 'fr' ? 'Cosmétiques' : 'Cosmetic drops'}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(BOSS_SIGNATURE_DROPS[bossId] ?? []).map((key) => {
                          const item = getShopItem(key);
                          if (!item) return null;
                          const owned = inventory.includes(key);
                          return (
                            <span
                              key={key}
                              className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold ${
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
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-[#d9a441]/15 bg-[#100e15] px-5 py-3">
                <button
                  onClick={() => onStartBoss(bossId, selectedTier)}
                  className="rpg-btn-crimson flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {clearedTier >= selectedTier
                    ? lang === 'fr'
                      ? `Recombattre · ${tierDef.name[lang]}`
                      : `Rematch · ${tierDef.name[lang]}`
                    : lang === 'fr'
                    ? `Combattre · ${tierDef.name[lang]}`
                    : `Fight · ${tierDef.name[lang]}`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
