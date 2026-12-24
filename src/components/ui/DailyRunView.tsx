import { useEffect } from 'react';
import { Calendar, Flame, Play, ShieldAlert, Trophy } from 'lucide-react';
import { CLASSES, ENEMIES, getDailyRunConfig } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';

interface DailyRunViewProps {
  onStartDaily: () => void;
}

export function DailyRunView({ onStartDaily }: DailyRunViewProps) {
  const { profile, dailyLeaderboard, refreshDailyLeaderboard } = useGameStore();
  const lang = profile.preferred_lang;
  const daily = getDailyRunConfig();
  const boss = ENEMIES[daily.bossId];

  useEffect(() => {
    void refreshDailyLeaderboard();
  }, [refreshDailyLeaderboard]);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-20 pb-12">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Daily Card */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
              <Calendar className="h-3.5 w-3.5" />
              {daily.dateKey}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-300">
              <Flame className="h-3.5 w-3.5" />
              {lang === 'fr'
                ? `Série : ${profile.streak_days} jour(s)`
                : `Streak: ${profile.streak_days} day(s)`}
            </span>
          </div>

          <h1 className="font-fantasy mt-4 text-3xl font-bold text-white">
            {lang === 'fr' ? 'Donjon du Jour' : 'Daily Run'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {lang === 'fr'
              ? 'Même biome, mêmes vagues et mêmes modificateurs pour tous les joueurs aujourd’hui. Grimpez dans le classement !'
              : 'Same biome, enemies, and modifiers for every player today. Climb the global leaderboard!'}
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-3.5">
              <div className="text-[11px] font-semibold text-slate-400 uppercase">
                {lang === 'fr' ? 'Biome du jour' : 'Today’s Biome'}
              </div>
              <div
                className="mt-1 font-fantasy text-lg font-bold"
                style={{ color: daily.biome.accentColor }}
              >
                {daily.biome.name[lang]}
              </div>
              <div className="text-xs text-slate-400">{daily.biome.subtitle[lang]}</div>
            </div>

            <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-3.5">
              <div className="text-[11px] font-semibold text-slate-400 uppercase">
                {lang === 'fr' ? 'Boss final' : 'Final Boss'}
              </div>
              <div className="mt-1 font-fantasy text-lg font-bold text-rose-300">
                {boss.name[lang]}
              </div>
              <div className="text-xs text-slate-400">
                {lang === 'fr' ? '4 salles (3 vagues + Boss)' : '4 rooms (3 waves + Boss)'}
              </div>
            </div>
          </div>

          {/* Modifiers */}
          <div className="mt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              {lang === 'fr' ? 'Modificateurs actifs' : 'Active Modifiers'}
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {daily.modifiers.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-xl border border-slate-700/50 bg-slate-900/60 p-3"
                >
                  <div className="text-xs font-bold" style={{ color: mod.color }}>
                    {mod.name[lang]}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{mod.desc[lang]}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={onStartDaily}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
          >
            <Play className="h-4.5 w-4.5 fill-current" />
            {lang === 'fr' ? 'Lancer le Donjon du Jour' : 'Launch Daily Run'}
          </button>
        </div>

        {/* Leaderboard */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="font-fantasy text-lg font-bold text-white">
              {lang === 'fr' ? 'Classement du Jour' : 'Daily Leaderboard'}
            </h2>
          </div>

          {dailyLeaderboard.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
              {lang === 'fr'
                ? 'Aucun score enregistré aujourd’hui. Soyez le premier champion !'
                : 'No runs recorded yet today. Be the first champion!'}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {dailyLeaderboard.map((entry, idx) => (
                <div
                  key={`${entry.user_id}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-700/50 bg-slate-900/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                          ? 'bg-orange-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white">{entry.username}</div>
                      <div className="text-[10px] text-slate-400">
                        {CLASSES[entry.hero_class]?.name[lang] ?? entry.hero_class} • {entry.wpm} WPM
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-game text-xs font-bold text-amber-300">
                      {entry.score}
                    </div>
                    <div className="text-[10px] text-slate-400">{Math.round(entry.accuracy)}%</div>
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
