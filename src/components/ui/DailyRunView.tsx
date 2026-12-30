import { useEffect } from 'react';
import { Calendar, Flame, Play, ShieldAlert, Trophy } from 'lucide-react';
import { CLASSES, ENEMIES, getDailyRunConfig } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { PageHeader } from './RpgPrimitives';

interface DailyRunViewProps {
  onStartDaily: () => void;
  embedded?: boolean;
}

export function DailyRunView({ onStartDaily, embedded }: DailyRunViewProps) {
  const { profile, dailyLeaderboard, refreshDailyLeaderboard } = useGameStore();
  const lang = profile.preferred_lang;
  const daily = getDailyRunConfig();
  const boss = ENEMIES[daily.bossId];

  useEffect(() => {
    void refreshDailyLeaderboard();
  }, [refreshDailyLeaderboard]);

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={daily.dateKey}
        title={lang === 'fr' ? 'Donjon du Jour' : 'Daily Run'}
        subtitle={
          lang === 'fr'
            ? 'Même biome, mêmes vagues et mêmes modificateurs pour tous les joueurs aujourd’hui.'
            : 'Same biome, waves, and modifiers for every player today.'
        }
        right={
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#d98441]/40 bg-[#d98441]/10 px-3 py-1.5 text-xs font-bold text-[#e6a465]">
            <Flame className="h-3.5 w-3.5" />
            {lang === 'fr'
              ? `Série : ${profile.streak_days} jour(s)`
              : `Streak: ${profile.streak_days} day(s)`}
          </span>
        }
      />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="rpg-frame rpg-frame-ornate flex flex-col justify-between p-6 lg:col-span-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
              <Calendar className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Expédition scellée du jour' : 'Sealed Daily Expedition'}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rpg-card p-4">
                <div className="text-[10px] font-bold tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Biome du jour' : 'Today’s Biome'}
                </div>
                <div
                  className="font-fantasy mt-1 text-xl font-bold"
                  style={{ color: daily.biome.accentColor }}
                >
                  {daily.biome.name[lang]}
                </div>
                <div className="mt-0.5 text-xs text-[#9d95a8]">{daily.biome.subtitle[lang]}</div>
              </div>

              <div className="rpg-card p-4">
                <div className="text-[10px] font-bold tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Boss final' : 'Final Boss'}
                </div>
                <div className="font-fantasy mt-1 text-xl font-bold text-[#e06c75]">
                  {boss.name[lang]}
                </div>
                <div className="mt-0.5 text-xs text-[#9d95a8]">
                  {lang === 'fr' ? '4 salles (3 vagues + Boss)' : '4 rooms (3 waves + Boss)'}
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#d9a441] uppercase">
                <ShieldAlert className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Modificateurs actifs' : 'Active Modifiers'}
              </div>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {daily.modifiers.map((mod) => (
                  <div key={mod.id} className="rpg-card border-l-2 p-3" style={{ borderLeftColor: mod.color }}>
                    <div className="text-xs font-bold text-[#efe9dc]">{mod.name[lang]}</div>
                    <div className="mt-0.5 text-[11px] text-[#9d95a8]">{mod.desc[lang]}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={onStartDaily}
            className="rpg-btn-gold mt-6 flex w-full items-center justify-center gap-2 py-3.5 text-xs font-bold tracking-[0.12em] uppercase"
          >
            <Play className="h-4 w-4 fill-current" />
            {lang === 'fr' ? 'Lancer le Donjon du Jour' : 'Launch Daily Run'}
          </button>
        </div>

        <div className="rpg-frame p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4.5 w-4.5 text-[#f0c869]" />
            <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Classement du Jour' : 'Daily Leaderboard'}
            </h2>
          </div>
          <div className="rpg-divider my-3" />

          {dailyLeaderboard.length === 0 ? (
            <div className="rpg-card border-dashed border-[#d9a441]/25 p-6 text-center text-xs text-[#9d95a8]">
              {lang === 'fr'
                ? 'Aucun score enregistré aujourd’hui. Soyez le premier champion.'
                : 'No runs recorded yet today. Claim the first spot.'}
            </div>
          ) : (
            <div className="space-y-2">
              {dailyLeaderboard.map((entry, idx) => (
                <div
                  key={`${entry.user_id}-${idx}`}
                  className="rpg-card flex items-center justify-between px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-[4px] font-mono-game text-xs font-bold ${
                        idx === 0
                          ? 'bg-[#d9a441] text-[#141008]'
                          : idx === 1
                          ? 'bg-[#c5bfb2] text-[#141008]'
                          : idx === 2
                          ? 'bg-[#a66b3c] text-[#efe9dc]'
                          : 'bg-[#242030] text-[#9d95a8]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-[#efe9dc]">{entry.username}</div>
                      <div className="text-[10px] text-[#9d95a8]">
                        {CLASSES[entry.hero_class]?.name[lang] ?? entry.hero_class} · {entry.wpm} WPM
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-game text-xs font-bold text-[#f0c869]">
                      {entry.score}
                    </div>
                    <div className="text-[10px] text-[#9d95a8]">{Math.round(entry.accuracy)}%</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
