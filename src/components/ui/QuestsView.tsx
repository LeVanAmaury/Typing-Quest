import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Gift,
  Layers,
  Lock,
  Play,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import {
  BIOMES,
  MAIN_QUEST_STEPS,
  STORY_QUESTS,
  getDailyQuests,
  getShopItem,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { getTodayDateKey } from '../../lib/seededRandom';
import type { MainQuestActionTarget, QuestDef } from '../../types/game';
import { PageHeader, SegmentedBar } from './RpgPrimitives';

interface QuestsViewProps {
  onStartQuest: (quest: QuestDef) => void;
  onMainQuestAction: (target: MainQuestActionTarget) => void;
}

export function QuestsView({ onStartQuest, onMainQuestAction }: QuestsViewProps) {
  const {
    profile,
    todayWordsTyped,
    runHistory,
    currentMainQuestStep,
    isMainQuestClaimed,
    getMainQuestProgress,
    claimMainQuestStep,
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

  const chapterMeta: { id: 1 | 2 | 3; label: string }[] = [
    { id: 1, label: lang === 'fr' ? 'Chapitre I · Éveil' : 'Chapter I · Awakening' },
    { id: 2, label: lang === 'fr' ? 'Chapitre II · Éléments' : 'Chapter II · Elements' },
    { id: 3, label: lang === 'fr' ? 'Chapitre III · Citadelle' : 'Chapter III · Citadel' },
  ];

  const chapterQuests = STORY_QUESTS.filter((q) => q.chapter === chapter);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 pt-22 pb-24 md:pb-14">
      <section>
        <PageHeader
          compact
          kicker={today}
          title={lang === 'fr' ? 'Journal des Quêtes' : 'Quest Journal'}
          subtitle={
            lang === 'fr'
              ? 'Suivez la Voie du Scribe pour débloquer chaque mode du Sanctuaire, accomplissez vos contrats du jour et explorez la campagne.'
              : 'Follow the Scribe’s Path to unlock every Sanctuary mode, complete daily contracts, and advance through the campaign.'
          }
        />

        {/* Main Quest Roadmap: La Voie du Scribe */}
        <div className="rpg-frame rpg-frame-ornate mb-8 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ScrollText className="h-5 w-5 text-[#f0c869]" />
              <div>
                <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                  {lang === 'fr' ? 'Quête Principale' : 'Main Quest'}
                </div>
                <h2 className="font-fantasy text-xl font-bold text-[#efe9dc]">
                  {lang === 'fr' ? 'La Voie du Scribe' : 'The Scribe’s Path'}
                </h2>
              </div>
            </div>
            <span className="rounded-[4px] border border-[#d9a441]/35 bg-[#121017] px-3 py-1 font-mono-game text-xs font-bold text-[#f0c869]">
              {MAIN_QUEST_STEPS.filter((s) => isMainQuestClaimed(s.id)).length} /{' '}
              {MAIN_QUEST_STEPS.length}
            </span>
          </div>

          <div className="rpg-divider my-4" />

          <div className="grid gap-3 md:grid-cols-2">
            {MAIN_QUEST_STEPS.map((step) => {
              const claimed = isMainQuestClaimed(step.id);
              const isActive = currentMainQuestStep?.id === step.id;
              const cur = Math.min(getMainQuestProgress(step.id), step.target);
              const ready = cur >= step.target && !claimed;

              return (
                <div
                  key={step.id}
                  className={`rpg-card flex flex-col justify-between p-4 transition ${
                    ready
                      ? 'border-[#5bc496]/65 bg-[#13221c]/65'
                      : isActive
                      ? 'border-[#f0c869]/65 bg-[#2a2216]/60'
                      : claimed
                      ? 'border-[#3fa37a]/35 opacity-75'
                      : 'opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-game text-[11px] font-bold ${
                            claimed
                              ? 'bg-[#3fa37a]/25 text-[#79d4ac]'
                              : isActive
                              ? 'bg-[#d9a441] text-[#141008]'
                              : 'bg-[#1f1b28] text-[#9d95a8]'
                          }`}
                        >
                          {step.order}
                        </span>
                        <h3 className="font-fantasy text-sm font-bold text-[#efe9dc]">
                          {step.title[lang]}
                        </h3>
                      </div>
                      {claimed && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5bc496]" />}
                    </div>

                    <p className="mt-1.5 text-[11px] text-[#9d95a8]">{step.desc[lang]}</p>
                    <div className="mt-1.5 text-[10px] font-semibold text-[#f0c869]">
                      {step.unlockLabel[lang]}
                    </div>

                    {!claimed && (
                      <div className="mt-2.5">
                        <div className="mb-1 flex justify-between font-mono-game text-[10px]">
                          <span className="text-[#9d95a8]">
                            {lang === 'fr' ? 'Progression' : 'Progress'}
                          </span>
                          <span className="text-[#efe9dc]">
                            {cur} / {step.target}
                          </span>
                        </div>
                        <SegmentedBar
                          value={cur}
                          max={step.target}
                          fillClass={
                            ready
                              ? 'bg-gradient-to-r from-[#2e8562] to-[#5bc496]'
                              : 'bg-gradient-to-r from-[#c68e2d] to-[#f0c869]'
                          }
                          heightClass="h-1.5"
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ebe2d0]/8 pt-2.5">
                    <div className="flex items-center gap-2 font-mono-game text-[10px] font-bold">
                      <span className="text-[#7cb8e8]">+{step.rewardXp} XP</span>
                      <span className="text-[#f0c869]">+{step.rewardGold}g</span>
                      <span className="text-[#b197fc]">+{step.rewardInk}i</span>
                    </div>

                    {claimed ? (
                      <span className="text-[10px] font-bold text-[#5bc496]">
                        {lang === 'fr' ? 'Validée' : 'Completed'}
                      </span>
                    ) : ready ? (
                      <button
                        onClick={() => void claimMainQuestStep(step.id)}
                        className="rpg-btn-gold inline-flex items-center gap-1 px-3 py-1 text-[10px] font-bold"
                      >
                        <Gift className="h-3 w-3" />
                        {lang === 'fr' ? 'Réclamer' : 'Claim'}
                      </button>
                    ) : isActive ? (
                      <button
                        onClick={() => onMainQuestAction(step.actionTarget)}
                        className="rpg-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold"
                      >
                        <span>{step.actionLabel[lang]}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {dailyQuests.map((dq) => {
            const current = getDailyProgress(dq.kind);
            const done = current >= dq.target;
            const claimed = isDailyQuestClaimed(dq.id);

            return (
              <div key={dq.id} className="rpg-frame flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-fantasy text-base font-bold text-[#f0c869]">
                      {dq.name[lang]}
                    </h3>
                    {claimed && <CheckCircle2 className="h-4 w-4 text-[#5bc496]" />}
                  </div>
                  <p className="mt-1.5 text-xs text-[#9d95a8]">{dq.desc[lang]}</p>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[11px] font-semibold">
                      <span className="text-[#9d95a8]">
                        {lang === 'fr' ? 'Avancement' : 'Progress'}
                      </span>
                      <span className="font-mono-game text-[#efe9dc]">
                        {Math.min(current, dq.target)} / {dq.target}
                      </span>
                    </div>
                    <SegmentedBar
                      value={Math.min(current, dq.target)}
                      max={dq.target}
                      fillClass="bg-gradient-to-r from-[#c68e2d] to-[#3fa37a]"
                      heightClass="h-1.5"
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#ebe2d0]/10 pt-3">
                  <div className="flex items-center gap-2 font-mono-game text-[11px] font-bold">
                    <span className="flex items-center gap-0.5 text-[#f0c869]">
                      <Coins className="h-3 w-3" /> {dq.rewardGold}
                    </span>
                    <span className="flex items-center gap-0.5 text-[#b197fc]">
                      <Sparkles className="h-3 w-3" /> {dq.rewardInk}
                    </span>
                  </div>
                  {claimed ? (
                    <span className="text-[11px] font-bold text-[#5bc496]">
                      {lang === 'fr' ? 'Réclamée' : 'Claimed'}
                    </span>
                  ) : (
                    <button
                      onClick={() => void claimDailyQuest(dq.id)}
                      disabled={!done}
                      className="rpg-btn-gold inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold"
                    >
                      <Gift className="h-3 w-3" />
                      {lang === 'fr' ? 'Réclamer' : 'Claim'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-fantasy text-2xl font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Campagne' : 'Story Campaign'}
            </h2>
            <p className="text-xs text-[#9d95a8]">
              {STORY_QUESTS.filter((q) => isQuestCompleted(q.id)).length} / {STORY_QUESTS.length}{' '}
              {lang === 'fr' ? 'quêtes accomplies' : 'quests completed'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 rounded-[5px] border border-[#d9a441]/20 bg-[#15131b] p-1">
            {chapterMeta.map((ch) => {
              const allInCh = STORY_QUESTS.filter((q) => q.chapter === ch.id);
              const doneInCh = allInCh.filter((q) => isQuestCompleted(q.id)).length;
              const active = chapter === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => setChapter(ch.id)}
                  className={`rounded-[4px] px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-[#2f2618] text-[#f0c869] ring-1 ring-[#d9a441]/55'
                      : 'text-[#9d95a8] hover:text-[#efe9dc]'
                  }`}
                >
                  {ch.label}{' '}
                  <span className="font-mono-game opacity-75">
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
              <div key={q.id} className="rpg-frame flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-bold tracking-[0.16em] uppercase"
                      style={{ color: biome.accentColor }}
                    >
                      {biome.name[lang]} · {lang === 'fr' ? 'Niv.' : 'Lvl'} {q.minLevel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {roomCount > 1 && (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#ebe2d0]/12 bg-[#121017] px-2 py-0.5 text-[10px] font-semibold text-[#9d95a8]">
                          <Layers className="h-3 w-3" /> {roomCount}{' '}
                          {lang === 'fr' ? 'salles' : 'rooms'}
                        </span>
                      )}
                      {completed && (
                        <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/15 px-2 py-0.5 text-[10px] font-bold text-[#79d4ac]">
                          <CheckCircle2 className="h-3 w-3" />
                          {lang === 'fr' ? 'Terminée' : 'Completed'}
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-fantasy mt-1.5 text-lg font-bold text-[#efe9dc]">
                    {q.name[lang]}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#9d95a8]">{q.desc[lang]}</p>
                  {lootItem && (
                    <div
                      className="mt-2.5 inline-flex items-center gap-1 rounded-[3px] border border-[#d9a441]/30 bg-[#121017] px-2 py-0.5 text-[10px] font-bold"
                      style={{ color: lootItem.color }}
                    >
                      <Gift className="h-3 w-3" /> {lootItem.name[lang]}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#ebe2d0]/10 pt-3">
                  <div className="flex items-center gap-3 font-mono-game text-xs font-bold">
                    <span className="text-[#7cb8e8]">+{q.rewardXp} XP</span>
                    <span className="flex items-center gap-0.5 text-[#f0c869]">
                      <Coins className="h-3.5 w-3.5" /> {q.rewardGold}
                    </span>
                    <span className="flex items-center gap-0.5 text-[#b197fc]">
                      <Sparkles className="h-3.5 w-3.5" /> {q.rewardInk}
                    </span>
                  </div>

                  {unlocked ? (
                    <button
                      onClick={() => onStartQuest(q)}
                      className="rpg-btn-gold inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {completed
                        ? lang === 'fr'
                          ? 'Rejouer'
                          : 'Replay'
                        : lang === 'fr'
                        ? 'Commencer'
                        : 'Start'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#ebe2d0]/10 bg-[#121017] px-3 py-1.5 text-xs font-semibold text-[#9d95a8]">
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
