import { Calendar, Compass, Crown, Layers, Skull, Swords, Trophy, Users } from 'lucide-react';
import { useGameStore } from '../../hooks/useGameStore';
import type { BiomeId, CoopMatchConfig, EnemyId, PvpMatchConfig, ViewId } from '../../types/game';
import { BossesView } from './BossesView';
import { CoopLobbyView } from './CoopLobbyView';
import { DailyRunView } from './DailyRunView';
import { EndlessTowerView } from './EndlessTowerView';
import { ExpeditionsView } from './ExpeditionsView';
import { LeaderboardView } from './LeaderboardView';
import { PvpLobbyView } from './PvpLobbyView';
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
}: AdventureHubViewProps) {
  const { profile } = useGameStore();
  const lang = profile.preferred_lang;

  const tabs: { id: AdventureSubView; label: string; icon: typeof Calendar }[] = [
    { id: 'daily', label: lang === 'fr' ? 'Donjon du Jour' : 'Daily Run', icon: Calendar },
    { id: 'pvp', label: lang === 'fr' ? 'Duel 1v1' : '1v1 Duel', icon: Swords },
    { id: 'coop', label: lang === 'fr' ? 'Raid Co-op' : 'Co-op Raid', icon: Users },
    { id: 'expeditions', label: lang === 'fr' ? 'Expéditions' : 'Expeditions', icon: Compass },
    { id: 'bosses', label: lang === 'fr' ? 'Antre des Boss' : 'Boss Lair', icon: Skull },
    { id: 'tower', label: lang === 'fr' ? 'Tour Infinie' : 'Endless Spire', icon: Layers },
    { id: 'world_boss', label: lang === 'fr' ? 'Titan Mondial' : 'World Boss', icon: Crown },
    { id: 'leaderboard', label: lang === 'fr' ? 'Panthéon' : 'Pantheon', icon: Trophy },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14">
      {/* Sub-navigation bar — wraps gracefully on mobile, single centered row on desktop */}
      <div className="mb-7 flex flex-wrap items-center justify-center gap-1.5 rounded-[6px] border border-[#d9a441]/20 bg-[#15131b]/90 p-1.5 shadow-[inset_0_1px_0_rgba(240,200,105,0.08)]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeSubView === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectSubView(tab.id)}
              className={`flex items-center gap-2 rounded-[4px] px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border border-[#f0c869]/55 bg-gradient-to-b from-[#2f2618] to-[#1e1810] text-[#f0c869] shadow-[inset_0_1px_0_rgba(240,200,105,0.2)]'
                  : 'border border-transparent text-[#9d95a8] hover:bg-[#1e1b29] hover:text-[#efe9dc]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="font-fantasy tracking-[0.05em]">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeSubView === 'daily' && <DailyRunView onStartDaily={onStartDaily} embedded />}
      {activeSubView === 'pvp' && (
        <PvpLobbyView embedded onStartMatch={onStartPvpMatch} onOpenAuth={onOpenAuth} />
      )}
      {activeSubView === 'coop' && (
        <CoopLobbyView embedded onStartRaid={onStartCoopRaid} />
      )}
      {activeSubView === 'expeditions' && (
        <ExpeditionsView onStartBiome={onStartBiome} embedded />
      )}
      {activeSubView === 'bosses' && <BossesView onStartBoss={onStartBoss} embedded />}
      {activeSubView === 'tower' && (
        <EndlessTowerView onStartEndless={onStartEndless} embedded />
      )}
      {activeSubView === 'world_boss' && (
        <WorldBossView onStartWorldBoss={onStartWorldBoss} embedded />
      )}
      {activeSubView === 'leaderboard' && (
        <LeaderboardView embedded onOpenAuth={onOpenAuth} />
      )}
    </div>
  );
}
