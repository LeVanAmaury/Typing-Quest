import { useState } from 'react';
import { BIOMES, ENEMIES, getDailyRunConfig, getEndlessFloorEnemy, getWeeklyWorldBoss } from './data/gameData';
import { GameStoreProvider, useGameStore } from './hooks/useGameStore';
import { AuthModal } from './components/ui/AuthModal';
import { BossesView } from './components/ui/BossesView';
import { CombatView } from './components/ui/CombatView';
import { DailyRunView } from './components/ui/DailyRunView';
import { EndlessTowerView } from './components/ui/EndlessTowerView';
import { ExpeditionsView } from './components/ui/ExpeditionsView';
import { HeroProfileView } from './components/ui/HeroProfileView';
import { QuestsView } from './components/ui/QuestsView';
import { SanctuaryOverlay } from './components/ui/SanctuaryOverlay';
import { TopBar } from './components/ui/TopBar';
import { TrainingView } from './components/ui/TrainingView';
import { WorldBossView } from './components/ui/WorldBossView';
import type { ActiveCombatConfig, BiomeId, EnemyId, QuestDef, ViewId } from './types/game';

function TypingQuestApp() {
  const { profile, toast, isLoading } = useGameStore();
  const lang = profile.preferred_lang;
  const [view, setView] = useState<ViewId>('sanctuary');
  const [authOpen, setAuthOpen] = useState(false);
  const [combatConfig, setCombatConfig] = useState<ActiveCombatConfig | null>(null);
  const [combatKey, setCombatKey] = useState(1);

  const launchCombat = (cfg: ActiveCombatConfig) => {
    setCombatConfig(cfg);
    setCombatKey((k) => k + 1);
    setView('combat');
  };

  const handleStartDaily = () => {
    const daily = getDailyRunConfig();
    launchCombat({
      mode: 'daily',
      biome: daily.biome.id,
      title: lang === 'fr' ? 'Donjon du Jour' : 'Daily Run',
      rooms: [...daily.enemies, daily.bossId],
      wordPool: daily.biome.wordPool,
      modifiers: daily.modifiers,
      dateKey: daily.dateKey,
    });
  };

  const handleStartBiome = (biomeId: BiomeId, tier = 1) => {
    const biome = BIOMES[biomeId];
    launchCombat({
      mode: 'dungeon',
      biome: biomeId,
      title: biome.name[lang],
      rooms: [...biome.enemies, biome.bossId],
      wordPool: biome.wordPool,
      masteryTier: tier,
      masteryKey: `biome_${biomeId}`,
    });
  };

  const handleStartBoss = (bossId: EnemyId, tier = 1) => {
    const boss = ENEMIES[bossId];
    const biome = BIOMES[boss.biome];
    launchCombat({
      mode: 'boss',
      biome: boss.biome,
      title: boss.name[lang],
      rooms: [bossId],
      wordPool: biome.wordPool,
      bossId,
      masteryTier: tier,
      masteryKey: `boss_${bossId}`,
    });
  };

  const handleStartQuest = (quest: QuestDef) => {
    const biome = BIOMES[quest.biome];
    launchCombat({
      mode: 'quest',
      biome: quest.biome,
      title: quest.name[lang],
      rooms: quest.rooms && quest.rooms.length > 0 ? quest.rooms : [quest.enemyId],
      wordPool: biome.wordPool,
      customWords: quest.words[lang],
      questId: quest.id,
    });
  };

  const handleStartEndless = (startFloor: number) => {
    const info = getEndlessFloorEnemy(startFloor);
    launchCombat({
      mode: 'endless',
      biome: info.biomeId,
      title: lang === 'fr' ? 'Tour Infinie' : 'Endless Spire',
      rooms: [info.enemyId],
      wordPool: BIOMES[info.biomeId].wordPool,
      isEndless: true,
      startFloor,
    });
  };

  const handleStartWorldBoss = () => {
    const wb = getWeeklyWorldBoss();
    const boss = ENEMIES[wb.bossId];
    launchCombat({
      mode: 'world_boss',
      biome: wb.biomeId,
      title: boss.name[lang],
      rooms: [wb.bossId],
      wordPool: BIOMES[wb.biomeId].wordPool,
      modifiers: wb.modifiers,
      isWorldBoss: true,
      weekKey: wb.weekKey,
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#090b12] text-amber-300">
        <div className="font-fantasy text-2xl font-bold tracking-widest">TYPING QUEST 3D</div>
        <div className="mt-2 text-xs text-slate-400">
          {lang === 'fr' ? 'Chargement du Sanctuaire...' : 'Loading Sanctuary...'}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#090b12] text-slate-100">
      {view !== 'combat' && (
        <TopBar
          activeView={view}
          onNavigate={setView}
          onOpenAuth={() => setAuthOpen(true)}
        />
      )}

      {view === 'sanctuary' && (
        <SanctuaryOverlay onNavigate={setView} onStartDaily={handleStartDaily} />
      )}
      {view === 'daily' && <DailyRunView onStartDaily={handleStartDaily} />}
      {view === 'tower' && <EndlessTowerView onStartEndless={handleStartEndless} />}
      {view === 'world_boss' && <WorldBossView onStartWorldBoss={handleStartWorldBoss} />}
      {view === 'expeditions' && <ExpeditionsView onStartBiome={handleStartBiome} />}
      {view === 'bosses' && <BossesView onStartBoss={handleStartBoss} />}
      {view === 'quests' && <QuestsView onStartQuest={handleStartQuest} />}
      {view === 'training' && <TrainingView />}
      {view === 'hero' && <HeroProfileView />}
      {view === 'combat' && combatConfig && (
        <CombatView
          key={combatKey}
          config={combatConfig}
          onExit={() => setView('sanctuary')}
          onReplay={() => setCombatKey((k) => k + 1)}
        />
      )}

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}

      {toast && (
        <div className="animate-pop-in fixed right-4 bottom-20 z-50 rounded-xl border border-amber-400/40 bg-slate-900/95 px-4 py-2.5 text-xs font-bold text-amber-200 shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <GameStoreProvider>
      <TypingQuestApp />
    </GameStoreProvider>
  );
}
