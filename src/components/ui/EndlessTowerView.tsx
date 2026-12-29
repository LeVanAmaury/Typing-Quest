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
import {
  CLASSES,
  TOWER_MILESTONES,
  getShopItem,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';

interface EndlessTowerViewProps {
  onStartEndless: (startFloor: number) => void;
}

export function EndlessTowerView({ onStartEndless }: EndlessTowerViewProps) {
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
    for (let f = 1; f <= maxCap; f += 5) {
      list.push(f);
    }
    return list;
  }, [maxUnlockedCheckpoint]);

  const [selectedFloor, setSelectedFloor] = useState(1);

  useEffect(() => {
    void refreshEndlessLeaderboard();
  }, [refreshEndlessLeaderboard]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-20 pb-12">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Main Tower Launch Card */}
        <div className="glass-panel rounded-2xl border border-cyan-500/30 p-6 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-300 ring-1 ring-cyan-400/35">
              <Layers className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Mode Endgame Infini' : 'Infinite Endgame Mode'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/30">
              <Trophy className="h-3.5 w-3.5" />
              {lang === 'fr'
                ? `Record : Étage ${profile.best_tower_floor}`
                : `Best: Floor ${profile.best_tower_floor}`}
            </span>
          </div>

          <h1 className="font-fantasy mt-4 text-3xl font-bold text-white">
            {lang === 'fr' ? 'La Tour Infinie' : 'The Endless Spire'}
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            {lang === 'fr'
              ? 'Grimpez d’étage en étage sans limite ! Les ennemis se renforcent à chaque palier, un Boss vous attend tous les 5 étages, et vous pouvez cumuler vos reliques (x2, x3...) ou vous reposer au feu de camp entre deux combats.'
              : 'Climb floor after floor with no limit! Enemies scale endlessly, a Boss guards every 5th floor, and you can stack relics (x2, x3...) or rest at the campfire between battles.'}
          </p>

          {/* Feature Highlights */}
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-2.5">
              <div className="font-bold text-rose-300">
                {lang === 'fr' ? 'Boss / 5 étages' : 'Boss / 5 floors'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'fr' ? '5 boss en rotation' : '5 rotating bosses'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-2.5">
              <div className="font-bold text-purple-300">
                {lang === 'fr' ? 'Reliques cumul.' : 'Stackable Relics'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'fr' ? '20 reliques uniques' : '20 unique relics'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-700/60 bg-slate-900/70 p-2.5">
              <div className="font-bold text-emerald-300">
                {lang === 'fr' ? 'Repos au feu' : 'Campfire Rest'}
              </div>
              <div className="text-[10px] text-slate-400">
                {lang === 'fr' ? '+40% PV ou Relique' : '+40% HP or Relic'}
              </div>
            </div>
          </div>

          {/* Starting Checkpoint Selector */}
          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold text-slate-300">
              {lang === 'fr'
                ? 'Point de départ (débloqué tous les 5 étages battus)'
                : 'Starting checkpoint (unlocks every 5 floors cleared)'}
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
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                        : unlocked
                        ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-cyan-500/50'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/50 text-slate-600'
                    }`}
                  >
                    {!unlocked && <Lock className="h-3 w-3" />}
                    {lang === 'fr' ? `Étage ${floor}` : `Floor ${floor}`}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onStartEndless(selectedFloor)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-sky-500 to-indigo-500 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
          >
            <Play className="h-4.5 w-4.5 fill-current" />
            {lang === 'fr'
              ? `Gravir la Tour (Étage ${selectedFloor})`
              : `Climb the Spire (Floor ${selectedFloor})`}
          </button>
        </div>

        {/* Tower Leaderboard */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-cyan-400" />
            <h2 className="font-fantasy text-lg font-bold text-white">
              {lang === 'fr' ? 'Classement de la Tour' : 'Spire Leaderboard'}
            </h2>
          </div>

          {endlessLeaderboard.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
              {lang === 'fr'
                ? 'Aucune ascension enregistrée. Soyez le premier Seigneur de la Tour !'
                : 'No climbs recorded yet. Become the first Spire Lord!'}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              {endlessLeaderboard.map((entry, idx) => {
                const floorLabel = entry.biome_or_target.startsWith('floor_')
                  ? entry.biome_or_target.replace('floor_', lang === 'fr' ? 'Ét. ' : 'Fl. ')
                  : '';
                return (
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
                          {CLASSES[entry.hero_class]?.name[lang] ?? entry.hero_class}
                          {floorLabel ? ` • ${floorLabel}` : ''} • {entry.wpm} WPM
                        </div>
                      </div>
                    </div>
                    <div className="font-mono-game text-xs font-bold text-cyan-300">
                      {entry.score.toLocaleString()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tower Milestones */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="font-fantasy mb-4 text-xl font-bold text-white">
          {lang === 'fr' ? 'Paliers de la Tour' : 'Spire Milestones'}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOWER_MILESTONES.map((ms) => {
            const pct = Math.min(100, Math.round((profile.best_tower_floor / ms.floor) * 100));
            const reached = profile.best_tower_floor >= ms.floor;
            const claimed = isTowerMilestoneClaimed(ms.floor);
            const lootItem = ms.lootItemKey ? getShopItem(ms.lootItemKey) : null;

            return (
              <div
                key={ms.floor}
                className="flex flex-col justify-between rounded-xl border border-slate-700/50 bg-slate-900/70 p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-fantasy text-base font-bold text-cyan-300">
                      {lang === 'fr' ? `Étage ${ms.floor}` : `Floor ${ms.floor}`}
                    </span>
                    {claimed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[10px] text-slate-400">
                    <span>
                      {Math.min(profile.best_tower_floor, ms.floor)} / {ms.floor}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  {lootItem && (
                    <div
                      className="mt-2 inline-flex items-center gap-1 rounded-md bg-slate-800/90 px-2 py-0.5 text-[10px] font-bold"
                      style={{ color: lootItem.color }}
                    >
                      <Gift className="h-3 w-3" /> {lootItem.name[lang]}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-700/40 pt-2.5">
                  <div className="flex items-center gap-2 text-[11px] font-bold">
                    <span className="flex items-center gap-0.5 text-amber-300">
                      <Coins className="h-3 w-3" /> {ms.rewardGold}
                    </span>
                    <span className="flex items-center gap-0.5 text-purple-300">
                      <Sparkles className="h-3 w-3" /> {ms.rewardInk}
                    </span>
                  </div>
                  {claimed ? (
                    <span className="text-[10px] font-bold text-emerald-400">
                      {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                    </span>
                  ) : (
                    <button
                      onClick={() => void claimTowerMilestone(ms.floor)}
                      disabled={!reached}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-35"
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
      </div>
    </div>
  );
}
