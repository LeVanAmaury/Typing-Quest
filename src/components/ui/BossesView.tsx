import { CheckCircle2, Coins, Heart, Play, Sparkles } from 'lucide-react';
import { BIOMES, BOSS_LIST, ENEMIES } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { EnemyId } from '../../types/game';

interface BossesViewProps {
  onStartBoss: (bossId: EnemyId) => void;
}

export function BossesView({ onStartBoss }: BossesViewProps) {
  const { profile, isBossDefeated } = useGameStore();
  const lang = profile.preferred_lang;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-20 pb-12">
      <div className="mb-6">
        <h1 className="font-fantasy text-3xl font-bold text-white">
          {lang === 'fr' ? 'Antre des Boss 3D' : '3D Boss Lair'}
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          {lang === 'fr'
            ? 'Défiez le Golem de Pierre originel et les nouveaux souverains en 3D animée.'
            : 'Challenge the original Stone Golem and new 3D animated sovereigns.'}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {BOSS_LIST.map((bossId) => {
          const boss = ENEMIES[bossId];
          const biome = BIOMES[boss.biome];
          const defeated = isBossDefeated(bossId);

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
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    {boss.title?.[lang] ?? 'Boss'}
                  </span>
                  {defeated && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      {lang === 'fr' ? 'Vaincu' : 'Defeated'}
                    </span>
                  )}
                </div>

                <h2 className="font-fantasy mt-2 text-2xl font-bold text-white">
                  {boss.name[lang]}
                </h2>

                <div className="mt-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2">
                    <span className="flex items-center gap-1.5 text-rose-300">
                      <Heart className="h-3.5 w-3.5" /> PV
                    </span>
                    <span className="font-mono-game font-bold text-white">{boss.baseHp}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2">
                    <span className="text-slate-400">
                      {lang === 'fr' ? 'Récompense' : 'Reward'}
                    </span>
                    <span className="flex items-center gap-2 font-mono-game font-bold">
                      <span className="flex items-center gap-0.5 text-amber-300">
                        <Coins className="h-3 w-3" /> {boss.rewardGold}
                      </span>
                      <span className="flex items-center gap-0.5 text-purple-300">
                        <Sparkles className="h-3 w-3" /> {boss.rewardInk}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-700/40 bg-slate-950/35 px-5 py-3.5">
                <button
                  onClick={() => onStartBoss(bossId)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {defeated
                    ? lang === 'fr'
                      ? 'Recombattre'
                      : 'Rematch'
                    : lang === 'fr'
                    ? 'Combattre'
                    : 'Fight Boss'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
