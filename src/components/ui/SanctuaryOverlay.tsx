import { useState } from 'react';
import {
  ArrowUpCircle,
  Calendar,
  Coins,
  Compass,
  Crown,
  Flame,
  Hammer,
  Keyboard,
  Layers,
  ScrollText,
  Skull,
  Sparkles,
  TowerControl,
  BookOpen,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { BUILDINGS, getBuildingUpgradeCost, getDailyRunConfig } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { BuildingId, ViewId } from '../../types/game';
import { SanctuaryScene } from '../three/SanctuaryScene';

interface SanctuaryOverlayProps {
  onNavigate: (view: ViewId) => void;
  onStartDaily: () => void;
}

export function SanctuaryOverlay({ onNavigate, onStartDaily }: SanctuaryOverlayProps) {
  const { profile, campPending, claimCampResources, upgradeBuilding } = useGameStore();
  const lang = profile.preferred_lang;
  const [campOpen, setCampOpen] = useState(true);
  const [highlighted, setHighlighted] = useState<BuildingId | null>(null);
  const daily = getDailyRunConfig();

  const buildingLevel = (id: BuildingId) =>
    id === 'forge'
      ? profile.camp_forge_level
      : id === 'library'
      ? profile.camp_library_level
      : profile.camp_tower_level;

  const buildingIcon = (id: BuildingId) =>
    id === 'forge' ? Hammer : id === 'library' ? BookOpen : TowerControl;

  const handleSelectBuilding3D = (id: BuildingId) => {
    setCampOpen(true);
    setHighlighted(id);
    window.setTimeout(() => setHighlighted(null), 1600);
  };

  return (
    <div className="relative h-screen w-full overflow-hidden">
      {/* Live Interactive 3D Sanctuary */}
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
          onOpenWorldBoss={() => onNavigate('world_boss')}
        />
      </div>

      {/* Subtle Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b12]/80 via-transparent to-[#090b12]/55" />

      {/* Hero Overlay Top-Left */}
      <div className="pointer-events-none absolute top-20 left-4 right-4 z-20 mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="pointer-events-auto max-w-md space-y-3">
          <div className="glass-panel rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/20 px-2.5 py-0.5 text-[11px] font-bold text-orange-300 ring-1 ring-orange-400/30">
                <Flame className="h-3.5 w-3.5" />
                {lang === 'fr'
                  ? `Série : ${profile.streak_days} jour(s)`
                  : `Streak: ${profile.streak_days} day(s)`}
              </span>
              {profile.equipped_title && (
                <span className="text-xs font-semibold text-amber-300 italic">
                  « {profile.equipped_title} »
                </span>
              )}
            </div>

            <h1 className="font-fantasy mt-2.5 text-2xl font-bold text-white sm:text-3xl">
              {lang === 'fr' ? 'Le Sanctuaire' : 'The Sanctuary'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {lang === 'fr'
                ? 'Faites tourner la caméra 3D, cliquez sur vos bâtiments pour les améliorer et lancez votre Donjon du Jour.'
                : 'Orbit the 3D island, click your buildings to upgrade them, and conquer today’s Daily Run.'}
            </p>

            {/* Daily Run Quick Banner */}
            <div className="mt-4 space-y-2">
              <button
                onClick={onStartDaily}
                className="flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 text-left text-slate-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                    <Calendar className="h-3.5 w-3.5" />
                    {lang === 'fr' ? 'Donjon du Jour' : 'Daily Run'}
                  </div>
                  <div className="text-xs font-semibold opacity-85">
                    {daily.biome.name[lang]} • {daily.modifiers.map((m) => m.name[lang]).join(' + ')}
                  </div>
                </div>
                <span className="rounded-lg bg-slate-950/20 px-2.5 py-1 text-xs font-bold">
                  {lang === 'fr' ? 'Lancer' : 'Play'}
                </span>
              </button>

              <button
                onClick={() => onNavigate('tower')}
                className="flex w-full items-center justify-between rounded-xl border border-cyan-400/40 bg-cyan-950/60 px-4 py-2.5 text-left text-cyan-200 transition hover:bg-cyan-900/60"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-cyan-300" />
                  <div>
                    <div className="text-xs font-bold text-white">
                      {lang === 'fr' ? 'Tour Infinie (Endgame)' : 'Endless Spire (Endgame)'}
                    </div>
                    <div className="text-[10px] text-cyan-300/90">
                      {lang === 'fr'
                        ? `Record : Étage ${profile.best_tower_floor} • Reliques cumulables`
                        : `Best: Floor ${profile.best_tower_floor} • Stackable relics`}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-cyan-300">→</span>
              </button>

              <button
                onClick={() => onNavigate('world_boss')}
                className="flex w-full items-center justify-between rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/60 px-4 py-2.5 text-left text-fuchsia-200 transition hover:bg-fuchsia-900/60"
              >
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-fuchsia-300" />
                  <div>
                    <div className="text-xs font-bold text-white">
                      {lang === 'fr' ? 'Boss Mondial : Titan d’Encre' : 'World Boss: Ink Titan'}
                    </div>
                    <div className="text-[10px] text-fuchsia-300/90">
                      {lang === 'fr' ? 'Assaut hebdo 60s • Paliers & butin' : 'Weekly 60s raid • Milestones'}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-fuchsia-300">→</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Collapsible Idle Campement Panel */}
        <div className="pointer-events-auto w-full max-w-sm">
          <div className="glass-panel overflow-hidden rounded-2xl">
            <button
              onClick={() => setCampOpen((v) => !v)}
              className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-800/40"
            >
              <div>
                <div className="font-fantasy text-sm font-bold text-amber-300">
                  {lang === 'fr' ? 'Campement Idle 3D' : 'Idle 3D Camp'}
                </div>
                <div className="text-[11px] text-slate-400">
                  {campPending.gold > 0 || campPending.ink > 0
                    ? `+${campPending.gold} Or • +${campPending.ink} Encre`
                    : lang === 'fr'
                    ? 'Production en cours...'
                    : 'Generating resources...'}
                </div>
              </div>
              {campOpen ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>

            {campOpen && (
              <div className="space-y-3 border-t border-slate-700/40 p-4">
                {/* Claim Idle Resources */}
                <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Coins className="h-4 w-4" /> +{campPending.gold}
                    </span>
                    <span className="flex items-center gap-1 text-purple-300">
                      <Sparkles className="h-4 w-4" /> +{campPending.ink}
                    </span>
                  </div>
                  <button
                    onClick={() => void claimCampResources()}
                    disabled={campPending.gold === 0 && campPending.ink === 0}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
                  >
                    {lang === 'fr' ? 'Récolter' : 'Claim'}
                  </button>
                </div>

                {/* Buildings */}
                <div className="space-y-2">
                  {BUILDINGS.map((b) => {
                    const lvl = buildingLevel(b.id);
                    const isMax = lvl >= b.maxLevel;
                    const cost = getBuildingUpgradeCost(b, lvl);
                    const canAfford = profile.gold >= cost.gold && profile.ink_shards >= cost.ink;
                    const Icon = buildingIcon(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`rounded-xl border p-2.5 transition ${
                          highlighted === b.id
                            ? 'border-amber-400 bg-amber-500/15'
                            : 'border-slate-700/50 bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div
                              className="flex h-8 w-8 items-center justify-center rounded-lg"
                              style={{ backgroundColor: `${b.color}25`, color: b.color }}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white">
                                {b.name[lang]}{' '}
                                <span className="text-amber-300">
                                  {lvl}/{b.maxLevel}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400">{b.bonusDesc[lang]}</div>
                            </div>
                          </div>

                          {isMax ? (
                            <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-300">
                              MAX
                            </span>
                          ) : (
                            <button
                              onClick={() => void upgradeBuilding(b.id)}
                              disabled={!canAfford}
                              className="flex flex-col items-end rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500 hover:text-slate-950 disabled:opacity-40"
                            >
                              <span className="flex items-center gap-1">
                                <ArrowUpCircle className="h-3 w-3" /> {lang === 'fr' ? 'Niv.+' : 'Up'}
                              </span>
                              <span className="opacity-80">
                                {cost.gold}g • {cost.ink}i
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Quick-Mode Cards */}
      <div className="pointer-events-none fixed bottom-4 left-4 right-4 z-20 mx-auto max-w-5xl">
        <div className="pointer-events-auto grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            {
              view: 'expeditions' as ViewId,
              title: lang === 'fr' ? 'Expéditions' : 'Expeditions',
              sub: lang === 'fr' ? '6 biomes • 5 Tiers' : '6 biomes • 5 Tiers',
              icon: Compass,
              color: 'text-emerald-300',
            },
            {
              view: 'bosses' as ViewId,
              title: lang === 'fr' ? 'Antre des Boss' : 'Boss Lair',
              sub: lang === 'fr' ? '5 Boss 3D • T1–T5' : '5 3D Bosses • T1–T5',
              icon: Skull,
              color: 'text-rose-300',
            },
            {
              view: 'quests' as ViewId,
              title: lang === 'fr' ? 'Quêtes' : 'Quests',
              sub: lang === 'fr' ? '3 Chapitres • 18 quêtes' : '3 Chapters • 18 quests',
              icon: ScrollText,
              color: 'text-amber-300',
            },
            {
              view: 'training' as ViewId,
              title: lang === 'fr' ? 'Pratique' : 'Training',
              sub: lang === 'fr' ? 'Style Monkeytype' : 'Monkeytype style',
              icon: Keyboard,
              color: 'text-cyan-300',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.view}
                onClick={() => onNavigate(card.view)}
                className="glass-card glass-card-hover flex items-center gap-3 rounded-xl px-3.5 py-3 text-left"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800/90">
                  <Icon className={`h-4.5 w-4.5 ${card.color}`} />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">{card.title}</div>
                  <div className="truncate text-[10px] text-slate-400">{card.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
