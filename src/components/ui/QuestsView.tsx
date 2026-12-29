import { useState } from 'react';
import { CheckCircle2, Coins, Gift, Layers, Lock, Play, Sparkles } from 'lucide-react';
import { BIOMES, STORY_QUESTS, getDailyQuests, getShopItem } from '../../data/gameData';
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
  const [chapter, setChapter] = useState<1 | 2 | 3>(1);

  const todayRuns = runHistory.filter((r) => r.run_date === today);
  const todayBestWpm = todayRuns.reduce((max, r) => Math.max(max, r.wpm), 0);
  const todayCombatClear = todayRuns.some(
    (r) =>
      r.victory &&
      (r.mode === 'daily' || r.mode === 'dungeon' || r.mode === 'boss' || r.mode === 'endless')
  );

  const getDailyProgress = (kind: string) => {
    if (kind === 'words') return todayWordsTyped;
    if (kind === 'wpm') return todayBestWpm;
    if (kind === 'combat') return todayCombatClear ? 1 : 0;
    return 0;
  };

  const chapterMeta: { id: 1 | 2 | 3; label: string; range: string }[] = [
    {
      id: 1,
      label: lang === 'fr' ? 'Chapitre I — Éveil' : 'Chapter I — Awakening',
      range: 'Niv. 1–6',
    },
    {
      id: 2,
      label: lang === 'fr' ? 'Chapitre II — Éléments' : 'Chapter II — Elements',
      range: 'Niv. 7–12',
    },
    {
      id: 3,
      label: lang === 'fr' ? 'Chapitre III — Citadelle' : 'Chapter III — Citadel',
      range: 'Niv. 13–20',
    },
  ];

  const chapterQuests = STORY_QUESTS.filter((q) => q.chapter === chapter);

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

      {/* Story Quests (3 Chapters, 18 Quests) */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-fantasy text-2xl font-bold text-white">
              {lang === 'fr' ? 'Campagne (18 Quêtes)' : 'Story Campaign (18 Quests)'}
            </h2>
            <p className="text-xs text-slate-400">
              {STORY_QUESTS.filter((q) => isQuestCompleted(q.id)).length} / {STORY_QUESTS.length}{' '}
              {lang === 'fr' ? 'terminées' : 'completed'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-900/90 p-1">
            {chapterMeta.map((ch) => {
              const allInCh = STORY_QUESTS.filter((q) => q.chapter === ch.id);
              const doneInCh = allInCh.filter((q) => isQuestCompleted(q.id)).length;
              const active = chapter === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => setChapter(ch.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {ch.label}{' '}
                  <span className={active ? 'opacity-75' : 'text-slate-500'}>
                    ({doneInCh}/{allInCh.length})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {chapterQuests.map((q) => {
            const completed = isQuestCompleted(q.id);
            const unlocked = profile.level >= q.minLevel || profile.ascension_level > 0;
            const biome = BIOMES[q.biome];
            const lootItem = q.lootItemKey ? getShopItem(q.lootItemKey) : null;
            const roomCount = q.rooms?.length ?? 1;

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
                    <div className="flex items-center gap-1.5">
                      {roomCount > 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                          <Layers className="h-3 w-3" /> {roomCount}{' '}
                          {lang === 'fr' ? 'salles' : 'rooms'}
                        </span>
                      )}
                      {completed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          {lang === 'fr' ? 'Terminée' : 'Completed'}
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-fantasy mt-1.5 text-xl font-bold text-white">
                    {q.name[lang]}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-300">{q.desc[lang]}</p>
                  {lootItem && (
                    <div
                      className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-slate-900/90 px-2 py-0.5 text-[10px] font-bold"
                      style={{ color: lootItem.color }}
                    >
                      <Gift className="h-3 w-3" /> {lootItem.name[lang]}
                    </div>
                  )}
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
