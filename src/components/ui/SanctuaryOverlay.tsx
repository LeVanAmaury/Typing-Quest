import { useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Calendar,
  Coins,
  Compass,
  Crown,
  Flame,
  Hammer,
  Layers,
  Sparkles,
  TowerControl,
  X,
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
  const [campOpen, setCampOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<BuildingId | null>(null);
  const daily = getDailyRunConfig();

  const hasClaimable = campPending.gold > 0 || campPending.ink > 0;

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
          onOpenWorldBoss={() => onNavigate('world_boss')}
        />
      </div>

      {/* Subtle warm editorial vignette framing edges only */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(13,12,16,0.72)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0d0c10]/90 via-[#0d0c10]/40 to-transparent" />

      {/* Minimal Top-Left Hero Cartouche */}
      <div className="pointer-events-none fixed top-20 left-4 z-20 sm:left-6">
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
          <h1 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
            {lang === 'fr' ? 'Le Sanctuaire' : 'The Sanctuary'}
          </h1>
          <div className="rpg-divider my-2.5" />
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
        </div>
      </div>

      {/* Bottom Minimal Action Dock — leaves 3D diorama wide open */}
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

          <button
            onClick={() => onNavigate('world_boss')}
            className="rpg-btn-ghost flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
          >
            <Crown className="h-3.5 w-3.5 text-[#b197fc]" />
            <span>{lang === 'fr' ? 'Titan' : 'Titan'}</span>
          </button>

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
          </div>
        </aside>
      )}
    </div>
  );
}
