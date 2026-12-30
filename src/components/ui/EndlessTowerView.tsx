import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  Layers,
  Lock,
  Play,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { CLASSES, TOWER_MILESTONES, getShopItem } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import { PageHeader, SegmentedBar } from './RpgPrimitives';

interface EndlessTowerViewProps {
  onStartEndless: (startFloor: number) => void;
  embedded?: boolean;
}

export function EndlessTowerView({ onStartEndless, embedded }: EndlessTowerViewProps) {
  const {
    profile,
    endlessLeaderboard,
    refreshEndlessLeaderboard,
    claimTowerMilestone,
    isTowerMilestoneClaimed,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const maxUnlockedCheckpoint = Math.floor(profile.best_tower_floor / 5) * 5 + 1;

  const checkpoints = useMemo(() => {
    const maxCap = Math.max(11, Math.min(51, maxUnlockedCheckpoint + 5));
    const list: number[] = [];
    for (let f = 1; f <= maxCap; f += 5) list.push(f);
    return list;
  }, [maxUnlockedCheckpoint]);

  const [selectedFloor, setSelectedFloor] = useState(1);

  useEffect(() => {
    void refreshEndlessLeaderboard();
  }, [refreshEndlessLeaderboard]);

  return (
    <div className={embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14'}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? 'Endgame sans limite' : 'Infinite Endgame'}
        title={lang === 'fr' ? 'La Tour Infinie' : 'The Endless Spire'}
        subtitle={
          lang === 'fr'
            ? 'Un Boss tous les 5 étages, des reliques cumulables et des points de contrôle débloqués en progressant.'
            : 'A Boss every 5 floors, stackable relics, and checkpoints unlocked as you climb.'
        }
        right={
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#d9a441]/40 bg-[#d9a441]/10 px-3 py-1.5 text-xs font-bold text-[#f0c869]">
            <Trophy className="h-3.5 w-3.5" />
            {lang === 'fr'
              ? `Record : Étage ${profile.best_tower_floor}`
              : `Best: Floor ${profile.best_tower_floor}`}
          </span>
        }
      />

      <div className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="rpg-frame rpg-frame-ornate flex flex-col justify-between p-6 lg:col-span-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                <Layers className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Ascension étage par étage' : 'Floor-by-Floor Ascent'}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="rpg-card p-3">
                  <div className="font-bold text-[#e06c75]">
                    {lang === 'fr' ? 'Boss / 5 ét.' : 'Boss / 5 fl.'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#9d95a8]">
                    {lang === 'fr' ? '5 boss en cycle' : '5 rotating bosses'}
                  </div>
                </div>
                <div className="rpg-card p-3">
                  <div className="font-bold text-[#b197fc]">
                    {lang === 'fr' ? 'Reliques ×N' : 'Relics ×N'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#9d95a8]">
                    {lang === 'fr' ? '20 reliques' : '20 relics'}
                  </div>
                </div>
                <div className="rpg-card p-3">
                  <div className="font-bold text-[#5bc496]">
                    {lang === 'fr' ? 'Repos au feu' : 'Campfire Rest'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#9d95a8]">+40% PV</div>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-2 text-[11px] font-semibold text-[#9d95a8]">
                  {lang === 'fr' ? 'Point de départ' : 'Starting checkpoint'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {checkpoints.map((floor) => {
                    const unlocked = floor <= maxUnlockedCheckpoint;
                    const active = selectedFloor === floor;
                    return (
                      <button
                        key={floor}
                        disabled={!unlocked}
                        onClick={() => setSelectedFloor(floor)}
                        className={`inline-flex items-center gap-1 rounded-[4px] border px-3 py-1.5 font-mono-game text-xs font-bold transition ${
                          active
                            ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                            : unlocked
                            ? 'border-[#ebe2d0]/12 bg-[#121017] text-[#efe9dc] hover:border-[#d9a441]/45'
                            : 'cursor-not-allowed border-[#ebe2d0]/5 bg-[#0e0c12] text-[#453f52]'
                        }`}
                      >
                        {!unlocked && <Lock className="h-3 w-3" />}
                        {lang === 'fr' ? `Ét. ${floor}` : `Fl. ${floor}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              onClick={() => onStartEndless(selectedFloor)}
              className="rpg-btn-gold mt-6 flex w-full items-center justify-center gap-2 py-3.5 text-xs font-bold tracking-[0.12em] uppercase"
            >
              <Play className="h-4 w-4 fill-current" />
              {lang === 'fr'
                ? `Gravir la Tour — Étage ${selectedFloor}`
                : `Climb the Spire — Floor ${selectedFloor}`}
            </button>
          </div>

          <div className="rpg-frame p-6 lg:col-span-2">
            <div className="flex items-center gap-2">
              <Flame className="h-4.5 w-4.5 text-[#d9a441]" />
              <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Classement de la Tour' : 'Spire Leaderboard'}
              </h2>
            </div>
            <div className="rpg-divider my-3" />

            {endlessLeaderboard.length === 0 ? (
              <div className="rpg-card border-dashed border-[#d9a441]/25 p-6 text-center text-xs text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Aucune ascension enregistrée pour l’instant.'
                  : 'No climbs recorded yet.'}
              </div>
            ) : (
              <div className="space-y-2">
                {endlessLeaderboard.map((entry, idx) => {
                  const floorLabel = entry.biome_or_target.startsWith('floor_')
                    ? entry.biome_or_target.replace('floor_', lang === 'fr' ? 'Ét. ' : 'Fl. ')
                    : '';
                  return (
                    <div
                      key={`${entry.user_id}-${idx}`}
                      className="rpg-card flex items-center justify-between px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#242030] font-mono-game text-xs font-bold text-[#f0c869]">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-[#efe9dc]">{entry.username}</div>
                          <div className="text-[10px] text-[#9d95a8]">
                            {CLASSES[entry.hero_class]?.name[lang] ?? entry.hero_class}
                            {floorLabel ? ` · ${floorLabel}` : ''} · {entry.wpm} WPM
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-game text-xs font-bold text-[#f0c869]">
                        {entry.score.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="rpg-frame p-6">
          <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
            {lang === 'fr' ? 'Paliers de la Tour' : 'Spire Milestones'}
          </h2>
          <div className="rpg-divider my-3" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOWER_MILESTONES.map((ms) => {
              const reached = profile.best_tower_floor >= ms.floor;
              const claimed = isTowerMilestoneClaimed(ms.floor);
              const lootItem = ms.lootItemKey ? getShopItem(ms.lootItemKey) : null;

              return (
                <div key={ms.floor} className="rpg-card flex flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-fantasy text-sm font-bold text-[#f0c869]">
                        {lang === 'fr' ? `Étage ${ms.floor}` : `Floor ${ms.floor}`}
                      </span>
                      {claimed && <CheckCircle2 className="h-4 w-4 text-[#5bc496]" />}
                    </div>
                    <div className="mt-2">
                      <SegmentedBar
                        value={Math.min(profile.best_tower_floor, ms.floor)}
                        max={ms.floor}
                        fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
                        heightClass="h-1.5"
                      />
                    </div>
                    <div className="mt-1 font-mono-game text-[10px] text-[#9d95a8]">
                      {Math.min(profile.best_tower_floor, ms.floor)} / {ms.floor}
                    </div>
                    {lootItem && (
                      <div
                        className="mt-2 inline-flex items-center gap-1 rounded-[3px] border border-[#d9a441]/30 bg-[#121017] px-2 py-0.5 text-[10px] font-bold"
                        style={{ color: lootItem.color }}
                      >
                        <Gift className="h-3 w-3" /> {lootItem.name[lang]}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#ebe2d0]/10 pt-2.5">
                    <div className="flex items-center gap-2 font-mono-game text-[11px] font-bold">
                      <span className="flex items-center gap-0.5 text-[#f0c869]">
                        <Coins className="h-3 w-3" /> {ms.rewardGold}
                      </span>
                      <span className="flex items-center gap-0.5 text-[#b197fc]">
                        <Sparkles className="h-3 w-3" /> {ms.rewardInk}
                      </span>
                    </div>
                    {claimed ? (
                      <span className="text-[10px] font-bold text-[#5bc496]">
                        {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                      </span>
                    ) : (
                      <button
                        onClick={() => void claimTowerMilestone(ms.floor)}
                        disabled={!reached}
                        className="rpg-btn-gold px-2.5 py-1 text-[10px] font-bold"
                      >
                        {lang === 'fr' ? 'Réclamer' : 'Claim'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
