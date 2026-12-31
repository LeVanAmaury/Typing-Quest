import { Suspense, lazy, useEffect, useState } from 'react';
import {
  BIOMES,
  ENEMIES,
  getDailyRunConfig,
  getEndlessFloorEnemy,
  getWeeklyWorldBoss,
} from './data/gameData';
import { GameStoreProvider, useGameStore } from './hooks/useGameStore';
import type { AdventureSubView } from './components/ui/AdventureHubView';
import { AuthModal } from './components/ui/AuthModal';
import { SanctuaryOverlay } from './components/ui/SanctuaryOverlay';
import { TopBar } from './components/ui/TopBar';
import { TutorialModal } from './components/ui/TutorialModal';
import type {
  ActiveCombatConfig,
  BiomeId,
  CoopMatchConfig,
  EnemyId,
  MainQuestActionTarget,
  PvpMatchConfig,
  QuestDef,
  ViewId,
} from './types/game';

const AdventureHubView = lazy(() =>
  import('./components/ui/AdventureHubView').then((m) => ({ default: m.AdventureHubView }))
);
const CombatView = lazy(() =>
  import('./components/ui/CombatView').then((m) => ({ default: m.CombatView }))
);
const PvpCombatView = lazy(() =>
  import('./components/ui/PvpCombatView').then((m) => ({ default: m.PvpCombatView }))
);
const CoopCombatView = lazy(() =>
  import('./components/ui/CoopCombatView').then((m) => ({ default: m.CoopCombatView }))
);
const HeroProfileView = lazy(() =>
  import('./components/ui/HeroProfileView').then((m) => ({ default: m.HeroProfileView }))
);
const QuestsView = lazy(() =>
  import('./components/ui/QuestsView').then((m) => ({ default: m.QuestsView }))
);
const TrainingView = lazy(() =>
  import('./components/ui/TrainingView').then((m) => ({ default: m.TrainingView }))
);

const ADVENTURE_SUB_VIEWS: AdventureSubView[] = [
  'daily',
  'pvp',
  'coop',
  'expeditions',
  'bosses',
  'tower',
  'world_boss',
  'leaderboard',
];

function TypingQuestApp() {
  const { profile, unlocks, completeTutorial, toast, isLoading } = useGameStore();
  const lang = profile.preferred_lang;
  const [view, setView] = useState<ViewId>('sanctuary');
  const [authOpen, setAuthOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [dismissedAutoTutorial, setDismissedAutoTutorial] = useState(false);
  const [heroInitialTab, setHeroInitialTab] = useState<'stats' | 'gear' | 'ascension' | 'codex'>('stats');
  const [pendingInvite, setPendingInvite] = useState<{ mode: 'pvp' | 'coop'; code: string } | null>(null);
  const [combatConfig, setCombatConfig] = useState<ActiveCombatConfig | null>(null);
  const [combatKey, setCombatKey] = useState(1);
  const [pvpConfig, setPvpConfig] = useState<PvpMatchConfig | null>(null);
  const [pvpKey, setPvpKey] = useState(1);
  const [coopConfig, setCoopConfig] = useState<CoopMatchConfig | null>(null);
  const [coopKey, setCoopKey] = useState(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const coopCode = params.get('coop')?.trim().toUpperCase();
    const pvpCode = params.get('pvp')?.trim().toUpperCase();
    if (coopCode && coopCode.length === 6) {
      setPendingInvite({ mode: 'coop', code: coopCode });
      setView('coop');
      window.history.replaceState({}, '', window.location.pathname);
    } else if (pvpCode && pvpCode.length === 6) {
      setPendingInvite({ mode: 'pvp', code: pvpCode });
      setView('pvp');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.scrollTop = 0;
  }, [view]);

  const launchCombat = (cfg: ActiveCombatConfig) => {
    setCombatConfig(cfg);
    setCombatKey((k) => k + 1);
    setView('combat');
  };

  const handleStartTutorial = () => {
    setTutorialOpen(false);
    setDismissedAutoTutorial(true);
    launchCombat({
      mode: 'quest',
      biome: 'forest',
      title: lang === 'fr' ? 'Combat d’Initiation' : 'Initiation Trial',
      rooms: ['goblin', 'skeleton'],
      wordPool: 'simple',
      customWords:
        lang === 'fr'
          ? ['feu', 'lame', 'rune', 'vent', 'or', 'sort', 'coup', 'force', 'garde', 'acier', 'brise', 'victoire']
          : ['fire', 'blade', 'rune', 'wind', 'gold', 'spell', 'strike', 'force', 'guard', 'steel', 'spark', 'victory'],
      isTutorial: true,
    });
  };

  const handleMainQuestAction = (target: MainQuestActionTarget) => {
    switch (target) {
      case 'tutorial':
        handleStartTutorial();
        break;
      case 'expeditions':
        setView('expeditions');
        break;
      case 'bosses':
        setView('bosses');
        break;
      case 'coop':
        setView('coop');
        break;
      case 'world_boss':
        setView('world_boss');
        break;
      case 'tower':
        setView('tower');
        break;
      case 'ascension':
        setHeroInitialTab('ascension');
        setView('hero');
        break;
      case 'hero':
      default:
        setHeroInitialTab('stats');
        setView('hero');
        break;
    }
  };

  const handleStartPvpMatch = (cfg: PvpMatchConfig) => {
    setPvpConfig(cfg);
    setPvpKey((k) => k + 1);
    setView('pvp_combat');
  };

  const handleStartCoopRaid = (cfg: CoopMatchConfig) => {
    setCoopConfig(cfg);
    setCoopKey((k) => k + 1);
    setView('coop_combat');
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
      <div className="grimoire-bg flex h-screen w-full flex-col items-center justify-center text-[#f0c869]">
        <div className="font-fantasy text-2xl font-bold tracking-[0.2em]">TYPING QUEST</div>
        <div className="rpg-divider my-3 w-40" />
        <div className="text-xs tracking-widest text-[#9d95a8] uppercase">
          {lang === 'fr' ? 'Ouverture du Sanctuaire...' : 'Entering Sanctuary...'}
        </div>
      </div>
    );
  }

  const isAdventureView = ADVENTURE_SUB_VIEWS.includes(view as AdventureSubView);

  return (
    <div className="grimoire-bg min-h-screen w-full text-[#efe9dc]">
      {view !== 'combat' && view !== 'pvp_combat' && view !== 'coop_combat' && (
        <TopBar
          activeView={view}
          onNavigate={setView}
          onOpenAuth={() => setAuthOpen(true)}
        />
      )}

      {view === 'sanctuary' && (
        <SanctuaryOverlay
          onNavigate={setView}
          onStartDaily={handleStartDaily}
          onStartTutorial={handleStartTutorial}
          onOpenGuide={() => setTutorialOpen(true)}
          onMainQuestAction={handleMainQuestAction}
        />
      )}
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#0d0c10]">
            <div className="text-xs font-semibold tracking-[0.22em] text-[#d9a441] uppercase">
              {lang === 'fr' ? 'Chargement...' : 'Loading...'}
            </div>
          </div>
        }
      >
        {isAdventureView && (
          <AdventureHubView
            activeSubView={view as AdventureSubView}
            onSelectSubView={setView}
            onStartDaily={handleStartDaily}
            onStartBiome={handleStartBiome}
            onStartBoss={handleStartBoss}
            onStartEndless={handleStartEndless}
            onStartWorldBoss={handleStartWorldBoss}
            onStartPvpMatch={handleStartPvpMatch}
            onStartCoopRaid={handleStartCoopRaid}
            onOpenAuth={() => setAuthOpen(true)}
            onOpenAscension={() => {
              setHeroInitialTab('ascension');
              setView('hero');
            }}
            pendingInvite={pendingInvite}
            onConsumeInvite={() => setPendingInvite(null)}
          />
        )}
        {view === 'quests' && (
          <QuestsView
            onStartQuest={handleStartQuest}
            onMainQuestAction={handleMainQuestAction}
          />
        )}
        {view === 'training' && <TrainingView />}
        {view === 'hero' && <HeroProfileView initialTab={heroInitialTab} />}
        {view === 'combat' && combatConfig && (
          <CombatView
            key={combatKey}
            config={combatConfig}
            onExit={() => setView('sanctuary')}
            onReplay={() => setCombatKey((k) => k + 1)}
          />
        )}
        {view === 'pvp_combat' && pvpConfig && (
          <PvpCombatView
            key={pvpKey}
            config={pvpConfig}
            onExit={() => {
              setPvpConfig(null);
              setView('pvp');
            }}
            onRematchBot={
              pvpConfig.isBot
                ? () => {
                    setPvpConfig((prev) =>
                      prev
                        ? {
                            ...prev,
                            seed: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
                          }
                        : null
                    );
                    setPvpKey((k) => k + 1);
                  }
                : undefined
            }
            onRematchRoom={(roomCode) => {
              setPvpConfig(null);
              setPendingInvite({ mode: 'pvp', code: roomCode });
              setView('pvp');
            }}
          />
        )}
        {view === 'coop_combat' && coopConfig && (
          <CoopCombatView
            key={coopKey}
            config={coopConfig}
            onExit={() => {
              setCoopConfig(null);
              setView('coop');
            }}
            onRematchRoom={(roomCode) => {
              setCoopConfig(null);
              setPendingInvite({ mode: 'coop', code: roomCode });
              setView('coop');
            }}
          />
        )}
      </Suspense>

      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}

      {view === 'sanctuary' &&
        (tutorialOpen || (!unlocks.tutorialDone && !dismissedAutoTutorial)) && (
          <TutorialModal
            onClose={() => {
              setTutorialOpen(false);
              setDismissedAutoTutorial(true);
            }}
            onStartTutorial={handleStartTutorial}
            onSkip={() => {
              setTutorialOpen(false);
              setDismissedAutoTutorial(true);
              void completeTutorial();
            }}
          />
        )}

      {toast && (
        <div className="animate-pop-in rpg-frame fixed right-4 bottom-24 z-50 px-4 py-2.5 text-xs font-semibold text-[#f0c869] md:bottom-6">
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
