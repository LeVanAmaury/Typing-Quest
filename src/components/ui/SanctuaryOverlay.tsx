import { useCallback, useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  BookOpen,
  Calendar,
  Check,
  Coins,
  Compass,
  Crown,
  Flame,
  Gift,
  Hammer,
  HelpCircle,
  Layers,
  ScrollText,
  Sparkles,
  Swords,
  TowerControl,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  CONSUMABLE_ORDER,
  CONSUMABLES,
  DAILY_CHECKIN_REWARDS,
  BUILDINGS,
  MAIN_QUEST_STEPS,
  RELICS,
  getBuildingUpgradeCost,
  getDailyRunConfig,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { BuildingId, MainQuestActionTarget, RelicEffectKey, ViewId } from '../../types/game';
import { SanctuaryScene } from '../three/SanctuaryScene';
import { SegmentedBar } from './RpgPrimitives';

interface SanctuaryOverlayProps {
  onNavigate: (view: ViewId) => void;
  onStartDaily: () => void;
  onStartTutorial: () => void;
  onOpenGuide: () => void;
  onMainQuestAction: (target: MainQuestActionTarget) => void;
}

export function SanctuaryOverlay({
  onNavigate,
  onStartDaily,
  onStartTutorial,
  onOpenGuide,
  onMainQuestAction,
}: SanctuaryOverlayProps) {
  const {
    profile,
    unlocks,
    currentMainQuestStep,
    canClaimMainQuest,
    getMainQuestProgress,
    claimMainQuestStep,
    campPending,
    canClaimDailyCheckin,
    claimCampResources,
    claimDailyCheckin,
    upgradeBuilding,
    consumables,
    talismanArmed,
    toggleTalismanArmed,
    buyConsumable,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const [campOpen, setCampOpen] = useState(false);
  const [campTab, setCampTab] = useState<'buildings' | 'alchemy'>('buildings');
  const [ritualOpen, setRitualOpen] = useState(false);
  const [lastUnlockedRelic, setLastUnlockedRelic] = useState<RelicEffectKey | null>(null);
  const [highlighted, setHighlighted] = useState<BuildingId | null>(null);
  const daily = getDailyRunConfig();

  const hasClaimable = campPending.gold > 0 || campPending.ink > 0;
  const nextCheckinDay = profile.checkin_day >= 7 ? 1 : profile.checkin_day + 1;

  const handleClaimRitual = async () => {
    const res = await claimDailyCheckin();
    if (res?.unlockedRelic) {
      setLastUnlockedRelic(res.unlockedRelic);
    }
  };

  const buildingLevel = (id: BuildingId) =>
    id === 'forge'
      ? profile.camp_forge_level
      : id === 'library'
      ? profile.camp_library_level
      : profile.camp_tower_level;

  const buildingIcon = (id: BuildingId) =>
    id === 'forge' ? Hammer : id === 'library' ? BookOpen : TowerControl;

  const handleSelectBuilding3D = useCallback((id: BuildingId) => {
    setCampOpen(true);
    setHighlighted(id);
    window.setTimeout(() => setHighlighted(null), 1600);
  }, []);

  const handleOpenWorldBoss = useCallback(() => {
    onNavigate('world_boss');
  }, [onNavigate]);

  return (
    <div className="relative h-screen w-full overflow-hidden">
      {/* Full-bleed Interactive 3D Sanctuary — center completely open */}
      <div className="absolute inset-0">
        <SanctuaryScene
          heroClass={profile.hero_class}
          weaponKey={profile.equipped_weapon}
          auraKey={profile.equipped_aura}
          biomeTheme={profile.equipped_biome_theme}
          forgeLevel={profile.camp_forge_level}
          libraryLevel={profile.camp_library_level}
          towerLevel={profile.camp_tower_level}
          lang={lang}
          onSelectBuilding={handleSelectBuilding3D}
          onOpenWorldBoss={handleOpenWorldBoss}
        />
      </div>

      {/* Subtle warm editorial vignette framing edges only */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(13,12,16,0.72)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0d0c10]/90 via-[#0d0c10]/40 to-transparent" />

      {/* Minimal Top-Left Hero Cartouche + Compact Main Quest Tracker */}
      <div className="pointer-events-none fixed top-20 left-4 z-20 flex flex-col gap-2.5 sm:left-6">
        <div className="rpg-frame rpg-frame-ornate pointer-events-auto max-w-[260px] px-4 py-3">
          <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
            <Flame className="h-3 w-3 text-[#d98441]" />
            <span>
              {lang === 'fr' ? `Série : ${profile.streak_days} j` : `Streak: ${profile.streak_days} d`}
            </span>
            {profile.equipped_title && (
              <>
                <span className="opacity-40">•</span>
                <span className="truncate italic">{profile.equipped_title}</span>
              </>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <h1 className="font-fantasy text-xl font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Le Sanctuaire' : 'The Sanctuary'}
            </h1>
            <button
              onClick={onOpenGuide}
              title={lang === 'fr' ? 'Guide & Initiation' : 'Guide & Initiation'}
              aria-label={lang === 'fr' ? 'Guide & Initiation' : 'Guide & Initiation'}
              className="flex h-6 w-6 items-center justify-center rounded-full border border-[#d9a441]/35 bg-[#191621] text-[#d9a441] transition hover:border-[#f0c869] hover:text-[#f0c869]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="rpg-divider my-2.5" />
          {unlocks.daily ? (
            <button
              onClick={onStartDaily}
              className="rpg-btn-gold flex w-full items-center justify-between gap-3 px-3 py-2 text-xs font-bold"
            >
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Donjon du Jour' : 'Daily Run'}
              </span>
              <span className="text-[10px] font-semibold opacity-80">
                {daily.biome.name[lang].split(' ')[0]}
              </span>
            </button>
          ) : !unlocks.tutorialDone ? (
            <button
              onClick={onStartTutorial}
              className="rpg-btn-gold flex w-full items-center justify-between gap-2 px-3 py-2 text-xs font-bold"
            >
              <span className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Lancer l’Initiation' : 'Start Initiation'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              onClick={() => onNavigate('expeditions')}
              className="rpg-btn-gold flex w-full items-center justify-between gap-2 px-3 py-2 text-xs font-bold"
            >
              <span className="flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Forêt des Runes' : 'Rune Forest'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            onClick={() => setRitualOpen(true)}
            className="rpg-btn-ghost mt-2 flex w-full items-center justify-between gap-2 px-3 py-1.5 text-[11px] font-semibold"
          >
            <span className="flex items-center gap-1.5">
              <Gift className="h-3.5 w-3.5 text-[#d9a441]" />
              {lang === 'fr' ? 'Rituel 7 jours' : '7-Day Ritual'}
            </span>
            {canClaimDailyCheckin ? (
              <span className="rounded-[3px] bg-[#d9a441] px-1.5 py-0.5 font-mono-game text-[9px] font-bold text-[#141008]">
                J{nextCheckinDay}
              </span>
            ) : (
              <span className="font-mono-game text-[10px] text-[#5bc496]">
                {profile.checkin_day}/7
              </span>
            )}
          </button>
        </div>

        {/* Main Quest Tracker */}
        {currentMainQuestStep && (() => {
          const cur = Math.min(
            getMainQuestProgress(currentMainQuestStep.id),
            currentMainQuestStep.target
          );
          return (
            <div className="rpg-frame pointer-events-auto max-w-[260px] px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-[9px] font-bold tracking-[0.18em] text-[#d9a441] uppercase">
                <span className="flex items-center gap-1">
                  <ScrollText className="h-3 w-3" />
                  {lang === 'fr' ? 'Quête Principale' : 'Main Quest'}
                </span>
                <span className="font-mono-game text-[#efe9dc]">
                  {currentMainQuestStep.order}/{MAIN_QUEST_STEPS.length}
                </span>
              </div>
              <div className="font-fantasy mt-1 text-sm font-bold text-[#efe9dc]">
                {currentMainQuestStep.title[lang]}
              </div>
              <p className="mt-0.5 text-[10px] leading-snug text-[#9d95a8]">
                {currentMainQuestStep.desc[lang]}
              </p>
              <div className="mt-2">
                <div className="mb-1 flex items-center justify-between text-[9px] font-semibold">
                  <span className="truncate text-[#f0c869]">
                    {currentMainQuestStep.unlockLabel[lang]}
                  </span>
                  <span className="ml-1 shrink-0 font-mono-game text-[#efe9dc]">
                    {cur}/{currentMainQuestStep.target}
                  </span>
                </div>
                <SegmentedBar
                  value={cur}
                  max={currentMainQuestStep.target}
                  fillClass={
                    canClaimMainQuest
                      ? 'bg-gradient-to-r from-[#2e8562] to-[#5bc496]'
                      : 'bg-gradient-to-r from-[#c68e2d] to-[#f0c869]'
                  }
                  heightClass="h-1.5"
                />
              </div>
              {canClaimMainQuest ? (
                <button
                  onClick={() => void claimMainQuestStep(currentMainQuestStep.id)}
                  className="rpg-btn-gold mt-2 flex w-full items-center justify-center gap-1 py-1.5 text-[10px] font-bold uppercase tracking-wider"
                >
                  <Gift className="h-3 w-3" />
                  {lang === 'fr' ? 'Réclamer' : 'Claim'} (+{currentMainQuestStep.rewardGold}g)
                </button>
              ) : (
                <button
                  onClick={() => onMainQuestAction(currentMainQuestStep.actionTarget)}
                  className="rpg-btn-ghost mt-2 flex w-full items-center justify-center gap-1 py-1.5 text-[10px] font-bold"
                >
                  <span>{currentMainQuestStep.actionLabel[lang]}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Bottom Minimal Action Dock — shows only unlocked modes */}
      <div className="pointer-events-none fixed right-4 bottom-20 left-4 z-20 flex justify-center md:bottom-7">
        <div className="rpg-frame pointer-events-auto flex flex-wrap items-center justify-center gap-2 p-2">
          <button
            onClick={() => onNavigate('expeditions')}
            className="rpg-btn-gold flex items-center gap-2 px-5 py-2.5 text-xs font-bold tracking-wide"
          >
            <Compass className="h-4 w-4" />
            <span className="font-fantasy uppercase">
              {lang === 'fr' ? 'Partir à l’Aventure' : 'Embark'}
            </span>
          </button>

          {unlocks.pvp && (
            <button
              onClick={() => onNavigate('pvp')}
              className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <Swords className="h-3.5 w-3.5 text-[#c9444c]" />
              <span>{lang === 'fr' ? 'Duel 1v1' : '1v1 Duel'}</span>
            </button>
          )}

          {unlocks.coop && (
            <button
              onClick={() => onNavigate('coop')}
              className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <Users className="h-3.5 w-3.5 text-[#5bc496]" />
              <span>Co-op</span>
            </button>
          )}

          {unlocks.tower && (
            <button
              onClick={() => onNavigate('tower')}
              className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <Layers className="h-3.5 w-3.5 text-[#d9a441]" />
              <span>
                {lang === 'fr' ? 'Tour' : 'Spire'}{' '}
                <span className="font-mono-game text-[#d9a441]">{profile.best_tower_floor}</span>
              </span>
            </button>
          )}

          {unlocks.worldBoss && (
            <button
              onClick={() => onNavigate('world_boss')}
              className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <Crown className="h-3.5 w-3.5 text-[#b197fc]" />
              <span>{lang === 'fr' ? 'Titan' : 'Titan'}</span>
            </button>
          )}

          {unlocks.leaderboard && (
            <button
              onClick={() => onNavigate('leaderboard')}
              className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <Trophy className="h-3.5 w-3.5 text-[#f0c869]" />
              <span>{lang === 'fr' ? 'Panthéon' : 'Pantheon'}</span>
            </button>
          )}

          <button
            onClick={() => setCampOpen((v) => !v)}
            className={`relative flex items-center gap-2 rounded-[5px] border px-4 py-2.5 text-xs font-semibold transition ${
              campOpen
                ? 'border-[#f0c869] bg-[#2a2216] text-[#f0c869]'
                : 'border-[#d9a441]/30 bg-[#191621]/90 text-[#efe9dc] hover:border-[#f0c869]/60'
            }`}
          >
            <Hammer className="h-3.5 w-3.5 text-[#d9a441]" />
            <span>{lang === 'fr' ? 'Campement' : 'Camp'}</span>
            {hasClaimable && (
              <span className="ml-0.5 rounded-[3px] bg-[#d9a441] px-1.5 py-0.5 font-mono-game text-[10px] font-bold text-[#141008]">
                +{campPending.gold}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Right-Side Campement Drawer */}
      {campOpen && (
        <aside className="animate-drawer-in fixed top-20 right-4 z-30 w-[calc(100%-2rem)] max-w-xs sm:right-6">
          <div className="rpg-frame rpg-frame-ornate p-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                {lang === 'fr' ? 'Production Idle' : 'Idle Production'}
              </div>
              <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Campement' : 'Sanctuary Camp'}
              </h2>
            </div>
            <button
              onClick={() => setCampOpen(false)}
              className="rounded-[4px] p-1 text-[#9d95a8] hover:bg-[#242030] hover:text-[#efe9dc]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rpg-divider my-3" />

          {/* Camp Tabs: Buildings / Alchemy */}
          <div className="mb-3 grid grid-cols-2 gap-1 rounded-[4px] border border-[#ebe2d0]/10 bg-[#121017] p-0.5 text-[11px] font-bold">
            <button
              onClick={() => setCampTab('buildings')}
              className={`rounded-[3px] py-1.5 transition ${
                campTab === 'buildings'
                  ? 'bg-[#2f2618] text-[#f0c869]'
                  : 'text-[#9d95a8] hover:text-[#efe9dc]'
              }`}
            >
              {lang === 'fr' ? 'Bâtiments' : 'Buildings'}
            </button>
            <button
              onClick={() => setCampTab('alchemy')}
              className={`rounded-[3px] py-1.5 transition ${
                campTab === 'alchemy'
                  ? 'bg-[#2f2618] text-[#f0c869]'
                  : 'text-[#9d95a8] hover:text-[#efe9dc]'
              }`}
            >
              {lang === 'fr' ? 'Alchimie' : 'Alchemy'}
            </button>
          </div>

          {campTab === 'buildings' ? (
            <>
          {/* Claim Resources */}
          <div className="rpg-card flex items-center justify-between p-3">
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1 font-mono-game text-[#f0c869]">
                <Coins className="h-3.5 w-3.5" /> +{campPending.gold}
              </span>
              <span className="flex items-center gap-1 font-mono-game text-[#b197fc]">
                <Sparkles className="h-3.5 w-3.5" /> +{campPending.ink}
              </span>
            </div>
            <button
              onClick={() => void claimCampResources()}
              disabled={!hasClaimable}
              className="rpg-btn-gold px-3 py-1.5 text-[11px] font-bold"
            >
              {lang === 'fr' ? 'Récolter' : 'Claim'}
            </button>
          </div>

          {/* 3 Buildings */}
          <div className="mt-3 space-y-2">
            {BUILDINGS.map((b) => {
              const lvl = buildingLevel(b.id);
              const isMax = lvl >= b.maxLevel;
              const cost = getBuildingUpgradeCost(b, lvl);
              const canAfford = profile.gold >= cost.gold && profile.ink_shards >= cost.ink;
              const Icon = buildingIcon(b.id);

              return (
                <div
                  key={b.id}
                  className={`rpg-card p-2.5 transition ${
                    highlighted === b.id ? 'border-[#f0c869] bg-[#2a2218]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[#d9a441]/30 bg-[#121017] text-[#d9a441]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#efe9dc]">
                          {b.name[lang]}{' '}
                          <span className="font-mono-game text-[#d9a441]">
                            {lvl}/{b.maxLevel}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#9d95a8]">{b.bonusDesc[lang]}</div>
                      </div>
                    </div>

                    {isMax ? (
                      <span className="rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/15 px-2 py-0.5 text-[10px] font-bold text-[#79d4ac]">
                        MAX
                      </span>
                    ) : (
                      <button
                        onClick={() => void upgradeBuilding(b.id)}
                        disabled={!canAfford}
                        className="rpg-btn-ghost flex flex-col items-end px-2 py-1 text-[10px] font-bold"
                      >
                        <span className="flex items-center gap-1 text-[#f0c869]">
                          <ArrowUpCircle className="h-3 w-3" /> {lang === 'fr' ? 'Niv.+' : 'Up'}
                        </span>
                        <span className="font-mono-game text-[9px] text-[#9d95a8]">
                          {cost.gold}g · {cost.ink}i
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-center text-[10px] text-[#9d95a8]/80">
            {lang === 'fr'
              ? 'Cliquez sur un bâtiment 3D pour le sélectionner.'
              : 'Click any 3D building to inspect it.'}
          </p>
            </>
          ) : (
            <div className="space-y-2">
              {CONSUMABLE_ORDER.map((cid) => {
                const c = CONSUMABLES[cid];
                const stock = consumables[cid] ?? 0;
                const canAfford = profile.gold >= c.costGold && profile.ink_shards >= c.costInk;
                return (
                  <div key={cid} className="rpg-card space-y-2 p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold" style={{ color: c.color }}>
                          {c.name[lang]}{' '}
                          <span className="font-mono-game text-[#efe9dc]">×{stock}</span>
                        </div>
                        <div className="mt-0.5 text-[10px] leading-snug text-[#9d95a8]">
                          {c.desc[lang]}
                        </div>
                      </div>
                      <button
                        onClick={() => void buyConsumable(cid)}
                        disabled={!canAfford}
                        className="rpg-btn-gold shrink-0 px-2.5 py-1 text-[10px] font-bold"
                      >
                        {c.costGold}g{c.costInk > 0 ? ` · ${c.costInk}i` : ''}
                      </button>
                    </div>
                    {cid === 'talisman_loot' && (
                      <button
                        onClick={toggleTalismanArmed}
                        disabled={stock <= 0}
                        className={`w-full rounded-[3px] border py-1 text-[10px] font-bold transition ${
                          talismanArmed && stock > 0
                            ? 'border-[#3fa37a]/55 bg-[#3fa37a]/20 text-[#79d4ac]'
                            : 'border-[#d9a441]/35 bg-[#121017] text-[#f0c869] disabled:opacity-40'
                        }`}
                      >
                        {talismanArmed && stock > 0
                          ? lang === 'fr'
                            ? 'Armé pour la prochaine victoire (+25% drop)'
                            : 'Armed for next victory (+25% drop)'
                          : lang === 'fr'
                          ? 'Armer (+25% drop cosmétique)'
                          : 'Arm (+25% cosmetic drop)'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </aside>
      )}

      {/* 7-Day Daily Check-In Ritual Modal */}
      {ritualOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/82 p-4 backdrop-blur-sm">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
                  {lang === 'fr' ? 'Calendrier de Connexion' : 'Daily Check-In'}
                </div>
                <h2 className="font-fantasy mt-0.5 text-2xl font-bold text-[#efe9dc]">
                  {lang === 'fr' ? 'Rituel des 7 Jours' : '7-Day Ritual'}
                </h2>
              </div>
              <button
                onClick={() => setRitualOpen(false)}
                className="rounded-[4px] p-1 text-[#9d95a8] hover:bg-[#242030] hover:text-[#efe9dc]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rpg-divider my-4" />

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {DAILY_CHECKIN_REWARDS.map((r) => {
                const claimed = r.day <= profile.checkin_day;
                const isToday = canClaimDailyCheckin && r.day === nextCheckinDay;
                return (
                  <div
                    key={r.day}
                    className={`rpg-card relative flex flex-col justify-between p-3 text-center ${
                      r.guaranteedRelic ? 'col-span-2 sm:col-span-2 border-[#d9a441]/55 bg-[#231d14]' : ''
                    } ${isToday ? 'ring-1 ring-[#f0c869] bg-[#2a2216]' : ''} ${
                      claimed ? 'opacity-75' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                      <span className={r.guaranteedRelic ? 'text-[#f0c869]' : 'text-[#9d95a8]'}>
                        {lang === 'fr' ? `Jour ${r.day}` : `Day ${r.day}`}
                      </span>
                      {claimed && <Check className="h-3.5 w-3.5 text-[#5bc496]" />}
                    </div>
                    <div className="my-2">
                      {r.guaranteedRelic ? (
                        <Sparkles className="mx-auto h-6 w-6 text-[#f0c869]" />
                      ) : (
                        <Gift className="mx-auto h-5 w-5 text-[#d9a441]" />
                      )}
                      <div className="mt-1 text-[11px] font-bold text-[#efe9dc]">
                        {r.label[lang]}
                      </div>
                    </div>
                    <div className="space-y-0.5 font-mono-game text-[10px]">
                      <div className="text-[#f0c869]">+{r.gold}g · +{r.ink}i</div>
                      {r.xp > 0 && <div className="text-[#7cb8e8]">+{r.xp} XP</div>}
                      {r.guaranteedRelic && (
                        <div className="font-sans text-[10px] font-bold text-[#b197fc]">
                          {lang === 'fr' ? '1 Relique garantie' : '1 Guaranteed Relic'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {lastUnlockedRelic && (
              <div className="mt-4 rounded-[4px] border border-[#8b6fd6]/55 bg-[#1f1930] p-3 text-center text-xs">
                <div className="text-[10px] font-bold tracking-[0.18em] text-[#b197fc] uppercase">
                  {lang === 'fr' ? 'Coffre ouvert !' : 'Chest Opened!'}
                </div>
                <div
                  className="font-fantasy mt-0.5 text-base font-bold"
                  style={{ color: RELICS[lastUnlockedRelic].color }}
                >
                  {RELICS[lastUnlockedRelic].name[lang]}
                </div>
              </div>
            )}

            <button
              onClick={() => void handleClaimRitual()}
              disabled={!canClaimDailyCheckin}
              className="rpg-btn-gold mt-5 flex w-full items-center justify-center gap-2 py-3 text-xs font-bold tracking-wider uppercase"
            >
              <Gift className="h-4 w-4" />
              {canClaimDailyCheckin
                ? lang === 'fr'
                  ? `Réclamer le Jour ${nextCheckinDay}`
                  : `Claim Day ${nextCheckinDay}`
                : lang === 'fr'
                ? 'Récompense déjà réclamée aujourd’hui'
                : 'Already claimed today'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
