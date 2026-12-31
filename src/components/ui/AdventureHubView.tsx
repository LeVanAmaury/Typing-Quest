import {
  ArrowRight,
  Calendar,
  Compass,
  Crown,
  Layers,
  Lock,
  Skull,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { PRESTIGE_PERKS } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { BiomeId, CoopMatchConfig, EnemyId, PvpMatchConfig, ViewId } from '../../types/game';
import { BossesView } from './BossesView';
import { CoopLobbyView } from './CoopLobbyView';
import { DailyRunView } from './DailyRunView';
import { EndlessTowerView } from './EndlessTowerView';
import { ExpeditionsView } from './ExpeditionsView';
import { LeaderboardView } from './LeaderboardView';
import { PvpLobbyView } from './PvpLobbyView';
import { SegmentedBar } from './RpgPrimitives';
import { WorldBossView } from './WorldBossView';

export type AdventureSubView =
  | 'daily'
  | 'pvp'
  | 'coop'
  | 'expeditions'
  | 'bosses'
  | 'tower'
  | 'world_boss'
  | 'leaderboard';

interface AdventureHubViewProps {
  activeSubView: AdventureSubView;
  onSelectSubView: (view: ViewId) => void;
  onStartDaily: () => void;
  onStartBiome: (biomeId: BiomeId, tier: number) => void;
  onStartBoss: (bossId: EnemyId, tier: number) => void;
  onStartEndless: (startFloor: number) => void;
  onStartWorldBoss: () => void;
  onStartPvpMatch: (cfg: PvpMatchConfig) => void;
  onStartCoopRaid: (cfg: CoopMatchConfig) => void;
  onOpenAuth?: () => void;
  onOpenAscension?: () => void;
  pendingInvite?: { mode: 'pvp' | 'coop'; code: string } | null;
  onConsumeInvite?: () => void;
}

export function AdventureHubView({
  activeSubView,
  onSelectSubView,
  onStartDaily,
  onStartBiome,
  onStartBoss,
  onStartEndless,
  onStartWorldBoss,
  onStartPvpMatch,
  onStartCoopRaid,
  onOpenAuth,
  onOpenAscension,
  pendingInvite,
  onConsumeInvite,
}: AdventureHubViewProps) {
  const { profile, unlocks } = useGameStore();
  const lang = profile.preferred_lang;

  const isTabUnlocked = (id: AdventureSubView): boolean => {
    switch (id) {
      case 'expeditions':
        return unlocks.expeditions;
      case 'bosses':
        return unlocks.bosses;
      case 'daily':
        return unlocks.daily;
      case 'pvp':
        return unlocks.pvp;
      case 'coop':
        return unlocks.coop;
      case 'world_boss':
        return unlocks.worldBoss;
      case 'tower':
        return unlocks.tower;
      case 'leaderboard':
        return unlocks.leaderboard;
    }
  };

  const tabs: { id: AdventureSubView; label: string; icon: typeof Calendar }[] = [
    { id: 'expeditions', label: lang === 'fr' ? 'Expéditions' : 'Expeditions', icon: Compass },
    { id: 'bosses', label: lang === 'fr' ? 'Antre des Boss' : 'Boss Lair', icon: Skull },
    { id: 'daily', label: lang === 'fr' ? 'Donjon du Jour' : 'Daily Run', icon: Calendar },
    { id: 'pvp', label: lang === 'fr' ? 'Duel 1v1' : '1v1 Duel', icon: Swords },
    { id: 'coop', label: lang === 'fr' ? 'Raid Co-op' : 'Co-op Raid', icon: Users },
    { id: 'world_boss', label: lang === 'fr' ? 'Titan Mondial' : 'World Boss', icon: Crown },
    { id: 'tower', label: lang === 'fr' ? 'Tour Infinie' : 'Endless Spire', icon: Layers },
    { id: 'leaderboard', label: lang === 'fr' ? 'Panthéon' : 'Pantheon', icon: Trophy },
  ];

  const renderLockedGate = (id: AdventureSubView) => {
    const p1 = PRESTIGE_PERKS[0];
    if (id === 'tower') {
      return (
        <div className="rpg-frame rpg-frame-ornate mx-auto max-w-2xl p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d9a441]/45 bg-[#2a2216] text-[#f0c869]">
            <Star className="h-6 w-6 fill-[#d9a441]" />
          </div>
          <div className="mt-3 text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
            {lang === 'fr' ? 'Endgame Prestige ★1' : 'Prestige ★1 Endgame'}
          </div>
          <h2 className="font-fantasy mt-1 text-2xl font-bold text-[#efe9dc]">
            {lang === 'fr' ? 'La Tour Infinie' : 'The Endless Spire'}
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[#9d95a8]">
            {lang === 'fr'
              ? 'Atteignez le Niveau 15 et effectuez votre première Ascension (Prestige ★1) dans la Feuille de Héros pour déverrouiller la Tour Infinie et les défis mythiques.'
              : 'Reach Level 15 and perform your first Ascension (Prestige ★1) in your Hero Sheet to unlock the Endless Spire and mythic challenges.'}
          </p>
          <div className="mx-auto mt-4 max-w-sm">
            <div className="mb-1 flex justify-between font-mono-game text-[10px] font-semibold">
              <span className="text-[#9d95a8]">
                {lang === 'fr' ? 'Progression Niveau' : 'Level Progress'}
              </span>
              <span className="text-[#f0c869]">{Math.min(profile.level, 15)} / 15</span>
            </div>
            <SegmentedBar
              value={Math.min(profile.level, 15)}
              max={15}
              fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
              heightClass="h-2"
            />
          </div>
          <div className="rpg-card mx-auto mt-5 max-w-lg space-y-2 p-4 text-left">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.16em] text-[#f0c869] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {p1.title[lang]}
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#efe9dc]/90">
              {p1.unlocks[lang].map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Star className="mt-0.5 h-3 w-3 shrink-0 text-[#d9a441]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            onClick={() => (onOpenAscension ? onOpenAscension() : onSelectSubView('hero'))}
            className="rpg-btn-gold mt-6 inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            <span>{lang === 'fr' ? 'Voir l’Ascension ★1' : 'View Ascension ★1'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      );
    }

    const metaMap: Record<
      Exclude<AdventureSubView, 'expeditions' | 'tower'>,
      {
        title: string;
        desc: string;
        current: number;
        target: number;
        ctaLabel: string;
        ctaTarget: ViewId;
      }
    > = {
      bosses: {
        title: lang === 'fr' ? 'Antre des Boss' : 'Boss Lair',
        desc:
          lang === 'fr'
            ? 'Terminez votre première Expédition (ex. Forêt des Runes) pour débloquer le combat singulier contre son Boss.'
            : 'Clear your first Expedition (e.g. Rune Forest) to unlock single combat against its Boss.',
        current: unlocks.clearedBiomesCount,
        target: 1,
        ctaLabel: lang === 'fr' ? 'Aller aux Expéditions' : 'Go to Expeditions',
        ctaTarget: 'expeditions',
      },
      daily: {
        title: lang === 'fr' ? 'Donjon du Jour' : 'Daily Run',
        desc:
          lang === 'fr'
            ? 'Terminez 1 Expédition pour débloquer le Donjon du Jour et ses modificateurs quotidiens.'
            : 'Clear 1 Expedition to unlock the Daily Run and its daily modifiers.',
        current: unlocks.clearedBiomesCount,
        target: 1,
        ctaLabel: lang === 'fr' ? 'Aller aux Expéditions' : 'Go to Expeditions',
        ctaTarget: 'expeditions',
      },
      pvp: {
        title: lang === 'fr' ? 'Duel 1v1' : '1v1 Duel',
        desc:
          lang === 'fr'
            ? 'Vainquez votre premier Boss dans l’Antre des Boss (ou atteignez le Niveau 4) pour entrer dans l’Arène 1v1.'
            : 'Defeat your first Boss in the Boss Lair (or reach Level 4) to enter the 1v1 Arena.',
        current: unlocks.bossesDefeatedCount,
        target: 1,
        ctaLabel: lang === 'fr' ? 'Aller à l’Antre des Boss' : 'Go to Boss Lair',
        ctaTarget: unlocks.bosses ? 'bosses' : 'expeditions',
      },
      leaderboard: {
        title: lang === 'fr' ? 'Panthéon Mondial' : 'Global Pantheon',
        desc:
          lang === 'fr'
            ? 'Vainquez votre premier Boss (ou atteignez le Niveau 4) pour consulter les classements mondiaux.'
            : 'Defeat your first Boss (or reach Level 4) to view the global leaderboards.',
        current: unlocks.bossesDefeatedCount,
        target: 1,
        ctaLabel: lang === 'fr' ? 'Aller à l’Antre des Boss' : 'Go to Boss Lair',
        ctaTarget: unlocks.bosses ? 'bosses' : 'expeditions',
      },
      coop: {
        title: lang === 'fr' ? 'Raids Co-op (2–4 joueurs)' : 'Co-op Raids (2–4 players)',
        desc:
          lang === 'fr'
            ? 'Terminez 2 biomes d’Expédition distincts (ou atteignez le Niveau 6) pour rejoindre des Raids en escouade.'
            : 'Clear 2 distinct Expedition biomes (or reach Level 6) to join squad Boss Raids.',
        current: unlocks.clearedBiomesCount,
        target: 2,
        ctaLabel: lang === 'fr' ? 'Continuer les Expéditions' : 'Continue Expeditions',
        ctaTarget: 'expeditions',
      },
      world_boss: {
        title: lang === 'fr' ? 'Titan Mondial Hebdomadaire' : 'Weekly World Titan',
        desc:
          lang === 'fr'
            ? 'Vainquez 2 Boss distincts (ou atteignez le Niveau 8) pour affronter le Titan communautaire.'
            : 'Defeat 2 distinct Bosses (or reach Level 8) to battle the community Titan.',
        current: unlocks.bossesDefeatedCount,
        target: 2,
        ctaLabel: lang === 'fr' ? 'Aller à l’Antre des Boss' : 'Go to Boss Lair',
        ctaTarget: unlocks.bosses ? 'bosses' : 'expeditions',
      },
    };

    const meta = metaMap[id as Exclude<AdventureSubView, 'expeditions' | 'tower'>];
    return (
      <div className="rpg-frame rpg-frame-ornate mx-auto max-w-xl p-7 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d9a441]/35 bg-[#191621] text-[#d9a441]">
          <Lock className="h-5 w-5" />
        </div>
        <div className="mt-3 text-[10px] font-bold tracking-[0.22em] text-[#9d95a8] uppercase">
          {lang === 'fr' ? 'Mode Verrouillé' : 'Locked Mode'}
        </div>
        <h2 className="font-fantasy mt-1 text-2xl font-bold text-[#efe9dc]">{meta.title}</h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#9d95a8]">{meta.desc}</p>
        <div className="mx-auto mt-4 max-w-xs">
          <div className="mb-1 flex justify-between font-mono-game text-[10px] font-semibold">
            <span className="text-[#9d95a8]">{lang === 'fr' ? 'Condition' : 'Requirement'}</span>
            <span className="text-[#f0c869]">
              {Math.min(meta.current, meta.target)} / {meta.target}
            </span>
          </div>
          <SegmentedBar
            value={Math.min(meta.current, meta.target)}
            max={meta.target}
            fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
            heightClass="h-2"
          />
        </div>
        <button
          onClick={() => onSelectSubView(meta.ctaTarget)}
          className="rpg-btn-gold mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
        >
          <span>{meta.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  const activeUnlocked =
    isTabUnlocked(activeSubView) ||
    Boolean(pendingInvite && pendingInvite.mode === activeSubView);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14">
      {/* Sub-navigation bar — ordered along the progression journey */}
      <div className="mb-7 flex flex-wrap items-center justify-center gap-1.5 rounded-[6px] border border-[#d9a441]/20 bg-[#15131b]/90 p-1.5 shadow-[inset_0_1px_0_rgba(240,200,105,0.08)]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubView === tab.id;
          const unlocked = isTabUnlocked(tab.id);
          return (
            <button
              key={tab.id}
              onClick={() => onSelectSubView(tab.id)}
              className={`flex items-center gap-1.5 rounded-[4px] px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border border-[#f0c869]/55 bg-gradient-to-b from-[#2f2618] to-[#1e1810] text-[#f0c869] shadow-[inset_0_1px_0_rgba(240,200,105,0.2)]'
                  : unlocked
                  ? 'border border-transparent text-[#9d95a8] hover:bg-[#1e1b29] hover:text-[#efe9dc]'
                  : 'border border-transparent text-[#6f687c] opacity-75 hover:bg-[#181520] hover:text-[#b4acbe]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="font-fantasy tracking-[0.05em]">{tab.label}</span>
              {!unlocked && <Lock className="h-3 w-3 opacity-75" />}
            </button>
          );
        })}
      </div>

      {!activeUnlocked ? (
        renderLockedGate(activeSubView)
      ) : (
        <>
          {activeSubView === 'daily' && <DailyRunView onStartDaily={onStartDaily} embedded />}
          {activeSubView === 'pvp' && (
            <PvpLobbyView
              embedded
              onStartMatch={onStartPvpMatch}
              onOpenAuth={onOpenAuth}
              autoJoinCode={pendingInvite?.mode === 'pvp' ? pendingInvite.code : null}
              onConsumeAutoJoin={onConsumeInvite}
            />
          )}
          {activeSubView === 'coop' && (
            <CoopLobbyView
              embedded
              onStartRaid={onStartCoopRaid}
              autoJoinCode={pendingInvite?.mode === 'coop' ? pendingInvite.code : null}
              onConsumeAutoJoin={onConsumeInvite}
            />
          )}
          {activeSubView === 'expeditions' && (
            <ExpeditionsView onStartBiome={onStartBiome} embedded />
          )}
          {activeSubView === 'bosses' && (
            <BossesView
              onStartBoss={onStartBoss}
              onGoExpeditions={() => onSelectSubView('expeditions')}
              embedded
            />
          )}
          {activeSubView === 'tower' && (
            <EndlessTowerView onStartEndless={onStartEndless} embedded />
          )}
          {activeSubView === 'world_boss' && (
            <WorldBossView onStartWorldBoss={onStartWorldBoss} embedded />
          )}
          {activeSubView === 'leaderboard' && (
            <LeaderboardView embedded onOpenAuth={onOpenAuth} />
          )}
        </>
      )}
    </div>
  );
}
