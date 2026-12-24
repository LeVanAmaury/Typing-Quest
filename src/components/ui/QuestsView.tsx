import { CheckCircle2, Coins, Gift, Lock, Play, Sparkles } from 'lucide-react';
import { BIOMES, STORY_QUESTS, getDailyQuests } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { getTodayDateKey } from '../../lib/seededRandom';
import type { QuestDef } from '../../types/game';

interface QuestsViewProps {
  onStartQuest: (quest: QuestDef) => void;
}

export function QuestsView({ onStartQuest }: QuestsViewProps) {
  const {
    profile,
    todayWordsTyped,
    runHistory,
    isQuestCompleted,
    isDailyQuestClaimed,
    claimDailyQuest,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const today = getTodayDateKey();
  const dailyQuests = getDailyQuests(today);

  const todayRuns = runHistory.filter((r) => r.run_date === today);
  const todayBestWpm = todayRuns.reduce((max, r) => Math.max(max, r.wpm), 0);
  const todayCombatClear = todayRuns.some(
    (r) => r.victory && (r.mode === 'daily' || r.mode === 'dungeon' || r.mode === 'boss')
  );

  const getDailyProgress = (kind: string) => {
    if (kind === 'words') return todayWordsTyped;
    if (kind === 'wpm') return todayBestWpm;
    if (kind === 'combat') return todayCombatClear ? 1 : 0;
    return 0;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pt-20 pb-12">
      {/* Daily Quests */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="font-fantasy text-3xl font-bold text-white">
              {lang === 'fr' ? 'Quêtes du Jour' : 'Daily Quests'}
            </h1>
            <p className="text-xs text-slate-400">{today}</p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {dailyQuests.map((dq) => {
            const current = getDailyProgress(dq.kind);
            const pct = Math.min(100, Math.round((current / dq.target) * 100));
            const done = current >= dq.target;
            const claimed = isDailyQuestClaimed(dq.id);

            return (
              <div
                key={dq.id}
                className="glass-panel flex flex-col justify-between rounded-2xl border border-slate-700/60 p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-fantasy text-base font-bold text-amber-300">
                      {dq.name[lang]}
                    </h3>
                    {claimed && <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">{dq.desc[lang]}</p>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-400">
                        {lang === 'fr' ? 'Progression' : 'Progress'}
                      </span>
                      <span className="font-mono-game text-white">
                        {Math.min(current, dq.target)} / {dq.target}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-700/40 pt-3">
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <Coins className="h-3 w-3" /> {dq.rewardGold}
                    </span>
                    <span className="flex items-center gap-0.5 text-purple-300">
                      <Sparkles className="h-3 w-3" /> {dq.rewardInk}
                    </span>
                  </div>
                  {claimed ? (
                    <span className="text-[11px] font-bold text-emerald-400">
                      {lang === 'fr' ? 'Réclamée' : 'Claimed'}
                    </span>
                  ) : (
                    <button
                      onClick={() => void claimDailyQuest(dq.id)}
                      disabled={!done}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-35"
                    >
                      <Gift className="h-3.5 w-3.5" />
                      {lang === 'fr' ? 'Réclamer' : 'Claim'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Story Quests */}
      <section>
        <h2 className="font-fantasy mb-4 text-2xl font-bold text-white">
          {lang === 'fr' ? 'Quêtes de l’Histoire' : 'Story Quests'}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {STORY_QUESTS.map((q) => {
            const completed = isQuestCompleted(q.id);
            const unlocked = profile.level >= q.minLevel;
            const biome = BIOMES[q.biome];
            return (
              <div
                key={q.id}
                className="glass-panel flex flex-col justify-between rounded-2xl border border-slate-700/60 p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider"
                      style={{ color: biome.accentColor }}
                    >
                      {biome.name[lang]} • {lang === 'fr' ? 'Niv.' : 'Lvl'} {q.minLevel}
                    </span>
                    {completed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        {lang === 'fr' ? 'Terminée' : 'Completed'}
                      </span>
                    )}
                  </div>
                  <h3 className="font-fantasy mt-1.5 text-xl font-bold text-white">
                    {q.name[lang]}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300">{q.desc[lang]}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-700/40 pt-3">
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="text-sky-300">+{q.rewardXp} XP</span>
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <Coins className="h-3.5 w-3.5" /> {q.rewardGold}
                    </span>
                    <span className="flex items-center gap-0.5 text-purple-300">
                      <Sparkles className="h-3.5 w-3.5" /> {q.rewardInk}
                    </span>
                  </div>

                  {unlocked ? (
                    <button
                      onClick={() => onStartQuest(q)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-110"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {completed
                        ? lang === 'fr'
                          ? 'Rejouer'
                          : 'Replay'
                        : lang === 'fr'
                        ? 'Commencer'
                        : 'Start'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400">
                      <Lock className="h-3 w-3" /> {lang === 'fr' ? 'Niv.' : 'Lvl'} {q.minLevel}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
