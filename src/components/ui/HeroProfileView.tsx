import { memo, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Check,
  CheckCircle2,
  Coins,
  Gift,
  Hammer,
  Lock,
  Plus,
  Shield,
  Sparkles,
  Star,
  Sword,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ALL_ENEMY_IDS,
  BIOMES,
  CLASSES,
  ENEMIES,
  PRESTIGE_PERKS,
  RELIC_KEYS,
  RELIC_SETS,
  RELICS,
  SHOP_ITEMS,
  getAscensionLevelRequirement,
  getCompletedRelicSets,
  getDiscoveredRelicCount,
  getOwnedCosmeticCount,
  getShopItem,
  getTotalCosmeticCount,
  getWeaponUpgradeCost,
  getXpForNextLevel,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { HeroClass, ItemCategory } from '../../types/game';
import { HeroModel } from '../three/HeroModel';
import { PageHeader, SegmentedBar } from './RpgPrimitives';

type SheetTab = 'stats' | 'gear' | 'ascension' | 'codex';

const HeroPortrait3D = memo(function HeroPortrait3D({
  heroClass,
  weaponKey,
  auraKey,
  overdrive,
}: {
  heroClass: HeroClass;
  weaponKey: string;
  auraKey: string;
  overdrive: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      camera={{ position: [0, 1.8, 4.4], fov: 40 }}
    >
      <ambientLight intensity={0.6} color="#efe9dc" />
      <directionalLight position={[4, 6, 4]} intensity={1.5} color="#f6dc9b" />
      <directionalLight position={[-4, 3, -3]} intensity={0.65} color="#8b6fd6" />
      <HeroModel
        heroClass={heroClass}
        weaponKey={weaponKey}
        auraKey={auraKey}
        position={[0, -0.95, 0]}
        scale={1.12}
        overdrive={overdrive}
      />
      <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.0} />
    </Canvas>
  );
});

export function HeroProfileView({ initialTab }: { initialTab?: SheetTab } = {}) {
  const {
    profile,
    isGuest,
    inventory,
    talismanArmed,
    consumables,
    upgradeStat,
    respecStats,
    resetGuestSave,
    setHeroClass,
    upgradeWeapon,
    performAscension,
    buyOrEquipItem,
    equipStartingRelic,
    claimAchievement,
    isAchievementClaimed,
    getEnemyKills,
    getAchievementProgress,
  } = useGameStore();
  const [confirmResetGuest, setConfirmResetGuest] = useState(false);
  const lang = profile.preferred_lang;
  const [sheetTab, setSheetTab] = useState<SheetTab>(initialTab ?? 'stats');

  useEffect(() => {
    if (initialTab) setSheetTab(initialTab);
  }, [initialTab]);
  const [gearCategory, setGearCategory] = useState<ItemCategory>('weapon');
  const [codexTab, setCodexTab] = useState<'achievements' | 'bestiary' | 'relics'>('achievements');
  const [confirmAscend, setConfirmAscend] = useState(false);

  const xpNeeded = getXpForNextLevel(profile.level);
  const weaponUpgradeCost = getWeaponUpgradeCost(profile.weapon_upgrade_level);
  const canAffordWeaponUp =
    profile.weapon_upgrade_level < 10 &&
    profile.gold >= weaponUpgradeCost.gold &&
    profile.ink_shards >= weaponUpgradeCost.ink;

  const ascReq = getAscensionLevelRequirement(profile.ascension_level);
  const canAscend = profile.level >= ascReq;
  const discoveredCount = getDiscoveredRelicCount(profile.discovered_relics ?? {});
  const completedSets = getCompletedRelicSets(profile.discovered_relics ?? {});
  const bestiaryDiscoveredCount = ALL_ENEMY_IDS.filter((eid) => getEnemyKills(eid) > 0).length;
  const ownedCosmeticsTotal = getOwnedCosmeticCount(inventory);
  const totalCosmetics = getTotalCosmeticCount();

  const stats: {
    key: 'precision' | 'speed' | 'endurance' | 'focus';
    label: string;
    value: number;
    desc: string;
  }[] = [
    {
      key: 'precision',
      label: lang === 'fr' ? 'Précision' : 'Precision',
      value: profile.stat_precision,
      desc: lang === 'fr' ? '-8% dégâts subis / niv.' : '-8% dmg taken / lvl',
    },
    {
      key: 'speed',
      label: lang === 'fr' ? 'Vitesse' : 'Speed',
      value: profile.stat_speed,
      desc: lang === 'fr' ? '+3 dégâts / niv.' : '+3 damage / lvl',
    },
    {
      key: 'endurance',
      label: lang === 'fr' ? 'Endurance' : 'Endurance',
      value: profile.stat_endurance,
      desc: lang === 'fr' ? '+18 PV max / niv.' : '+18 Max HP / lvl',
    },
    {
      key: 'focus',
      label: 'Focus',
      value: profile.stat_focus,
      desc: lang === 'fr' ? 'Débloque les 6 biomes' : 'Unlocks all 6 biomes',
    },
  ];

  const filteredItems = SHOP_ITEMS.filter((i) => i.category === gearCategory);

  const isItemEquipped = (key: string, value: string, category: ItemCategory) => {
    if (category === 'weapon') return profile.equipped_weapon === key;
    if (category === 'aura') return profile.equipped_aura === key;
    if (category === 'theme') return profile.equipped_biome_theme === value;
    if (category === 'title') return profile.equipped_title === value;
    return false;
  };

  const getRelicSetName = (relicId: string) =>
    RELIC_SETS.find((s) => s.relics.includes(relicId as (typeof RELIC_KEYS)[number]))?.name[lang] ?? '';

  const sheetTabs: { id: SheetTab; label: string }[] = [
    { id: 'stats', label: lang === 'fr' ? 'Stats & Forge' : 'Stats & Forge' },
    { id: 'gear', label: lang === 'fr' ? 'Équipement' : 'Gear' },
    { id: 'ascension', label: 'Ascension' },
    { id: 'codex', label: lang === 'fr' ? 'Succès & Codex' : 'Achievements' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14">
      <PageHeader
        compact
        kicker={`${CLASSES[profile.hero_class].name[lang]} · ${lang === 'fr' ? 'Niv.' : 'Lvl'} ${profile.level}`}
        title={lang === 'fr' ? 'Feuille de Héros' : 'Character Sheet'}
        subtitle={
          lang === 'fr'
            ? 'Forgez votre équipement, dépensez vos points de compétence et consultez votre codex.'
            : 'Forge your gear, allocate skill points, and browse your codex.'
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Live 3D Character Portrait */}
        <div className="rpg-frame rpg-frame-ornate flex flex-col overflow-hidden lg:col-span-2">
          <div className="relative h-80 w-full bg-gradient-to-b from-[#1e1929] to-[#0d0c10]">
            <HeroPortrait3D
              heroClass={profile.hero_class}
              weaponKey={profile.equipped_weapon}
              auraKey={profile.equipped_aura}
              overdrive={profile.ascension_level > 0}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center">
              <div className="font-fantasy text-xl font-bold text-[#efe9dc]">
                {profile.username}
                {profile.ascension_level > 0 && (
                  <span className="ml-1.5 text-[#f0c869]">*{profile.ascension_level}</span>
                )}
              </div>
              {profile.equipped_title && (
                <div className="text-xs font-semibold text-[#d9a441] italic">
                  « {profile.equipped_title} »
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <div className="mb-1.5 flex justify-between text-[11px] font-semibold">
                <span className="text-[#f0c869]">
                  {lang === 'fr' ? 'Niveau' : 'Level'} {profile.level}
                </span>
                <span className="font-mono-game text-[#9d95a8]">
                  {profile.xp} / {xpNeeded} XP
                </span>
              </div>
              <SegmentedBar
                value={profile.xp}
                max={xpNeeded}
                fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
                heightClass="h-2"
              />
            </div>

            <div>
              <div className="mb-2 text-[10px] font-bold tracking-[0.2em] text-[#9d95a8] uppercase">
                {lang === 'fr' ? 'Discipline' : 'Class'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['Berserker', 'Tank', 'Mage'] as HeroClass[]).map((c) => {
                  const Icon = c === 'Berserker' ? Sword : c === 'Tank' ? Shield : Sparkles;
                  const active = profile.hero_class === c;
                  return (
                    <button
                      key={c}
                      onClick={() => void setHeroClass(c)}
                      className={`flex flex-col items-center gap-1 rounded-[4px] border p-2.5 text-xs font-bold transition ${
                        active
                          ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                          : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:border-[#d9a441]/40 hover:text-[#efe9dc]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {CLASSES[c].name[lang]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#9d95a8]">
                {CLASSES[profile.hero_class].bonusLabel[lang]}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rpg-card p-2">
                <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">Record</div>
                <div className="font-mono-game text-base font-bold text-[#f0c869]">
                  {profile.best_wpm}
                </div>
              </div>
              <div className="rpg-card p-2">
                <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Mots' : 'Words'}
                </div>
                <div className="font-mono-game text-base font-bold text-[#efe9dc]">
                  {profile.total_words_typed}
                </div>
              </div>
              <div className="rpg-card p-2">
                <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Tour' : 'Spire'}
                </div>
                <div className="font-mono-game text-base font-bold text-[#b197fc]">
                  {profile.best_tower_floor}
                </div>
              </div>
            </div>

            {isGuest && (
              <div className="border-t border-[#ebe2d0]/10 pt-3">
                {!confirmResetGuest ? (
                  <button
                    onClick={() => setConfirmResetGuest(true)}
                    className="w-full text-center text-[10px] font-semibold text-[#9d95a8] underline-offset-4 hover:text-[#e06c75] hover:underline"
                  >
                    {lang === 'fr'
                      ? 'Réinitialiser la sauvegarde invité'
                      : 'Reset guest save'}
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setConfirmResetGuest(false)}
                      className="rpg-btn-ghost flex-1 py-1.5 text-[10px] font-semibold"
                    >
                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                    </button>
                    <button
                      onClick={resetGuestSave}
                      className="rpg-btn-crimson flex-1 py-1.5 text-[10px] font-bold"
                    >
                      {lang === 'fr' ? 'Confirmer' : 'Confirm'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Tabbed Sheet */}
        <div className="rpg-frame flex flex-col p-5 lg:col-span-3">
          {/* Tab Strip */}
          <div className="mb-5 flex flex-wrap gap-1 border-b border-[#d9a441]/20 pb-3">
            {sheetTabs.map((t) => {
              const active = sheetTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSheetTab(t.id)}
                  className={`rounded-[4px] px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'border border-[#f0c869]/55 bg-[#2f2618] text-[#f0c869]'
                      : 'border border-transparent text-[#9d95a8] hover:bg-[#1e1b29] hover:text-[#efe9dc]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: Stats & Forge */}
          {sheetTab === 'stats' && (() => {
            const heroDef = CLASSES[profile.hero_class];
            const weaponDef = getShopItem(profile.equipped_weapon);
            const auraDef = getShopItem(profile.equipped_aura);
            const hasBladeSet = completedSets.includes('set_blade');
            const hasAegisSet = completedSets.includes('set_aegis');
            const effMaxHp =
              heroDef.baseHp +
              profile.stat_endurance * 18 +
              (auraDef?.bonusHp ?? 0) +
              (hasAegisSet ? 15 : 0);
            const effShield =
              (profile.hero_class === 'Tank' ? 20 : 0) +
              (auraDef?.bonusShield ?? 0) +
              (hasAegisSet ? 10 : 0);
            const effDmg = Math.round(
              (heroDef.baseDamage +
                profile.stat_speed * 3 +
                (profile.camp_forge_level - 1) * 5 +
                (weaponDef?.bonusDamage ?? 0) +
                profile.weapon_upgrade_level * 6 +
                (auraDef?.bonusDamage ?? 0)) *
                (1 + profile.ascension_level * 0.2) *
                (hasBladeSet ? 1.05 : 1)
            );
            const effCrit = (heroDef.critMultiplier + (weaponDef?.bonusCrit ?? 0)).toFixed(2);
            const effDropBonus =
              (profile.ascension_level >= 2 ? 20 : 0) +
              (talismanArmed && (consumables.talisman_loot ?? 0) > 0 ? 25 : 0);
            const totalSpent =
              profile.stat_precision +
              profile.stat_speed +
              profile.stat_endurance +
              profile.stat_focus;
            const respecCost = totalSpent <= 4 ? 0 : 100;

            return (
            <div className="space-y-6">
              {/* Effective Combat Stats Summary */}
              <div className="rpg-card grid grid-cols-2 gap-2.5 p-3.5 text-center sm:grid-cols-5">
                <div>
                  <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">PV Max</div>
                  <div className="font-mono-game text-sm font-bold text-[#5bc496]">{effMaxHp}</div>
                </div>
                <div>
                  <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">DMG / mot</div>
                  <div className="font-mono-game text-sm font-bold text-[#e06c75]">{effDmg}</div>
                </div>
                <div>
                  <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">Crit</div>
                  <div className="font-mono-game text-sm font-bold text-[#f0c869]">×{effCrit}</div>
                </div>
                <div>
                  <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">
                    {lang === 'fr' ? 'Bouclier' : 'Shield'}
                  </div>
                  <div className="font-mono-game text-sm font-bold text-[#7cb8e8]">{effShield}</div>
                </div>
                <div>
                  <div className="text-[9px] tracking-wider text-[#9d95a8] uppercase">
                    {lang === 'fr' ? 'Drop +' : 'Drop +'}
                  </div>
                  <div className="font-mono-game text-sm font-bold text-[#b197fc]">
                    +{effDropBonus}%
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
                    {lang === 'fr' ? 'Attributs' : 'Attributes'}
                  </h2>
                  <div className="flex items-center gap-2">
                    {totalSpent > 0 && (
                      <button
                        onClick={() => void respecStats()}
                        className="rpg-btn-ghost px-2.5 py-1 text-[10px] font-bold"
                      >
                        {lang === 'fr'
                          ? `Réinitialiser (${respecCost === 0 ? 'Gratuit' : `${respecCost}g`})`
                          : `Respec (${respecCost === 0 ? 'Free' : `${respecCost}g`})`}
                      </button>
                    )}
                    <span className="rounded-[3px] border border-[#d9a441]/40 bg-[#d9a441]/12 px-2.5 py-1 font-mono-game text-[11px] font-bold text-[#f0c869]">
                      {profile.skill_points} {lang === 'fr' ? 'pt(s)' : 'pt(s)'}
                    </span>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {stats.map((s) => (
                    <div
                      key={s.key}
                      className="rpg-card flex items-center justify-between p-3.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#efe9dc]">
                          {s.label}{' '}
                          <span className="ml-1 font-mono-game text-[#f0c869]">{s.value}</span>
                        </div>
                        <div className="text-[11px] text-[#9d95a8]">{s.desc}</div>
                      </div>
                      <button
                        onClick={() => void upgradeStat(s.key)}
                        disabled={profile.skill_points <= 0}
                        className="rpg-btn-gold flex h-8 w-8 items-center justify-center"
                        aria-label={`Upgrade ${s.label}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rpg-divider" />

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Hammer className="h-4 w-4 text-[#d9a441]" />
                    <h2 className="font-fantasy text-lg font-bold text-[#efe9dc]">
                      {lang === 'fr' ? 'Forge de l’Arme' : 'Weapon Forge'}
                    </h2>
                  </div>
                  <span className="font-mono-game text-sm font-bold text-[#f0c869]">
                    +{profile.weapon_upgrade_level} / 10
                  </span>
                </div>
                <div className="rpg-card p-4">
                  <div className="text-xs text-[#9d95a8]">
                    {lang === 'fr'
                      ? `Bonus actuel : +${profile.weapon_upgrade_level * 6} DMG (+6 DMG par niveau de forge).`
                      : `Current bonus: +${profile.weapon_upgrade_level * 6} DMG (+6 DMG per forge level).`}
                  </div>
                  <div className="mt-3">
                    <SegmentedBar
                      value={profile.weapon_upgrade_level}
                      max={10}
                      fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
                      heightClass="h-2"
                    />
                  </div>
                  {profile.weapon_upgrade_level < 10 ? (
                    <button
                      onClick={() => void upgradeWeapon()}
                      disabled={!canAffordWeaponUp}
                      className="rpg-btn-gold mt-4 flex w-full items-center justify-between px-4 py-2.5 text-xs font-bold"
                    >
                      <span>{lang === 'fr' ? 'Renforcer (+6 DMG)' : 'Upgrade (+6 DMG)'}</span>
                      <span className="font-mono-game">
                        {weaponUpgradeCost.gold}g · {weaponUpgradeCost.ink}i
                      </span>
                    </button>
                  ) : (
                    <div className="mt-4 rounded-[4px] border border-[#3fa37a]/40 bg-[#3fa37a]/15 py-2 text-center text-xs font-bold text-[#79d4ac]">
                      {lang === 'fr' ? 'FORGE MAXIMALE (+60 DMG)' : 'MAX FORGE (+60 DMG)'}
                    </div>
                  )}
                </div>
              </div>
            </div>
            );
          })()}

          {/* TAB 2: Equipment & Cosmetics */}
          {sheetTab === 'gear' && (
            <div className="space-y-4">
              {/* Cosmetic Collection Progress Banner */}
              <div className="rpg-card space-y-2 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-fantasy font-bold text-[#efe9dc]">
                    <Gift className="h-3.5 w-3.5 text-[#f0c869]" />
                    {lang === 'fr' ? 'Collection Cosmétique' : 'Cosmetic Collection'}
                  </span>
                  <span className="font-mono-game text-xs font-bold text-[#f0c869]">
                    {ownedCosmeticsTotal} / {totalCosmetics}
                  </span>
                </div>
                <SegmentedBar
                  value={ownedCosmeticsTotal}
                  max={totalCosmetics}
                  fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
                  heightClass="h-1.5"
                />
                <p className="text-[11px] leading-snug text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Les auras, thèmes et titres s’obtiennent uniquement en butin (Expéditions, Boss, Tour, Raids Co-op, Duels) ou par Succès.'
                    : 'Auras, themes, and titles can only be earned as drops (Expeditions, Bosses, Spire, Co-op Raids, Duels) or via Achievements.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['weapon', lang === 'fr' ? 'Armes' : 'Weapons'],
                    [
                      'aura',
                      `Auras (${getOwnedCosmeticCount(inventory, 'aura')}/${getTotalCosmeticCount('aura')})`,
                    ],
                    [
                      'theme',
                      `${lang === 'fr' ? 'Thèmes' : 'Themes'} (${getOwnedCosmeticCount(inventory, 'theme')}/${getTotalCosmeticCount('theme')})`,
                    ],
                    [
                      'title',
                      `${lang === 'fr' ? 'Titres' : 'Titles'} (${getOwnedCosmeticCount(inventory, 'title')}/${getTotalCosmeticCount('title')})`,
                    ],
                  ] as [ItemCategory, string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setGearCategory(k)}
                    className={`rounded-[4px] border px-3 py-1 text-xs font-semibold transition ${
                      gearCategory === k
                        ? 'border-[#d9a441] bg-[#2a2319] text-[#f0c869]'
                        : 'border-[#ebe2d0]/10 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {filteredItems.map((item) => {
                  const owned = Boolean(item.free || inventory.includes(item.key));
                  const equipped = isItemEquipped(item.key, item.value, item.category);
                  const isLockedDropOnly = Boolean(item.dropOnly && !owned);
                  const canAfford =
                    profile.gold >= item.costGold && profile.ink_shards >= item.costInk;

                  return (
                    <div
                      key={item.key}
                      className={`rpg-card flex flex-col justify-between p-3.5 ${
                        equipped
                          ? 'border-[#d9a441] bg-[#2a2319]/65'
                          : isLockedDropOnly
                          ? 'border-[#ebe2d0]/8 bg-[#100e14]/85 opacity-85'
                          : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="flex items-center gap-1.5 text-sm font-bold"
                            style={{ color: isLockedDropOnly ? '#b4acbe' : item.color }}
                          >
                            {isLockedDropOnly && <Lock className="h-3.5 w-3.5 shrink-0 text-[#9d95a8]" />}
                            {item.name[lang]}
                          </span>
                          <span className="shrink-0 text-[9px] font-bold tracking-wider text-[#9d95a8] uppercase">
                            {item.rarity}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#9d95a8]">{item.desc[lang]}</p>
                      </div>

                      {isLockedDropOnly ? (
                        <div className="mt-3 space-y-1.5 border-t border-[#ebe2d0]/8 pt-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase ${
                                item.achievementOnly
                                  ? 'border-[#b197fc]/40 bg-[#b197fc]/10 text-[#b197fc]'
                                  : 'border-[#d9a441]/35 bg-[#d9a441]/10 text-[#f0c869]'
                              }`}
                            >
                              {item.achievementOnly
                                ? lang === 'fr'
                                  ? 'Succès exclusif'
                                  : 'Achievement only'
                                : lang === 'fr'
                                ? 'Butin uniquement'
                                : 'Drop only'}
                            </span>
                            <Lock className="h-3 w-3 text-[#6d6678]" />
                          </div>
                          {item.dropSource && (
                            <div className="flex items-start gap-1.5 text-[10px] leading-snug text-[#b4acbe]">
                              <Gift className="mt-0.5 h-3 w-3 shrink-0 text-[#d9a441]" />
                              <span>
                                {lang === 'fr' ? 'Source : ' : 'Source: '}
                                {item.dropSource[lang]}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mt-3 flex items-center justify-between border-t border-[#ebe2d0]/8 pt-2.5">
                          {!owned ? (
                            <div className="flex items-center gap-2 font-mono-game text-[11px] font-bold">
                              <span className="flex items-center gap-0.5 text-[#f0c869]">
                                <Coins className="h-3 w-3" /> {item.costGold}
                              </span>
                              <span className="flex items-center gap-0.5 text-[#b197fc]">
                                <Sparkles className="h-3 w-3" /> {item.costInk}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#5bc496]">
                              {lang === 'fr' ? 'Débloqué' : 'Unlocked'}
                            </span>
                          )}

                          <button
                            onClick={() => void buyOrEquipItem(item.key)}
                            disabled={!owned && !canAfford}
                            className={
                              equipped
                                ? 'inline-flex items-center gap-1 rounded-[4px] border border-[#3fa37a]/45 bg-[#3fa37a]/15 px-3 py-1 text-[11px] font-bold text-[#79d4ac]'
                                : owned
                                ? 'rpg-btn-ghost px-3 py-1 text-[11px] font-bold'
                                : 'rpg-btn-gold px-3 py-1 text-[11px] font-bold'
                            }
                          >
                            {equipped ? (
                              <>
                                <Check className="h-3 w-3" />
                                {lang === 'fr' ? 'Équipé' : 'Equipped'}
                              </>
                            ) : owned ? (
                              lang === 'fr' ? 'Équiper' : 'Equip'
                            ) : lang === 'fr' ? (
                              'Acheter'
                            ) : (
                              'Buy'
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: Ascension */}
          {sheetTab === 'ascension' && (
            <div className="space-y-4">
              <div className="rpg-card p-5 text-center">
                <Star className="mx-auto h-9 w-9 fill-[#d9a441] text-[#d9a441]" />
                <div className="mt-2 font-mono-game text-2xl font-bold text-[#f0c869]">
                  {lang === 'fr' ? 'Rang' : 'Rank'} {profile.ascension_level}
                </div>
                <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'L’Ascension réinitialise votre niveau et vos attributs tout en conservant vos objets, votre campement, vos paliers de maîtrise, votre record de Tour et vos succès.'
                    : 'Ascension resets your level and attributes while preserving all items, camp levels, mastery stars, spire record, and achievements.'}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5 text-xs">
                  <div className="rpg-frame p-3">
                    <div className="text-[10px] text-[#9d95a8]">DMG</div>
                    <div className="font-mono-game mt-0.5 text-base font-bold text-[#e06c75]">
                      +{profile.ascension_level * 20}%
                    </div>
                  </div>
                  <div className="rpg-frame p-3">
                    <div className="text-[10px] text-[#9d95a8]">XP</div>
                    <div className="font-mono-game mt-0.5 text-base font-bold text-[#7cb8e8]">
                      +{profile.ascension_level * 25}%
                    </div>
                  </div>
                  <div className="rpg-frame p-3">
                    <div className="text-[10px] text-[#9d95a8]">
                      {lang === 'fr' ? 'Or' : 'Gold'}
                    </div>
                    <div className="font-mono-game mt-0.5 text-base font-bold text-[#f0c869]">
                      +{profile.ascension_level * 15}%
                    </div>
                  </div>
                </div>

                {!confirmAscend ? (
                  <button
                    onClick={() => canAscend && setConfirmAscend(true)}
                    disabled={!canAscend}
                    className="rpg-btn-gold mt-6 w-full py-3 text-xs font-bold uppercase tracking-wider"
                  >
                    {canAscend
                      ? lang === 'fr'
                        ? `Effectuer l’Ascension ★${profile.ascension_level + 1}`
                        : `Ascend to ★${profile.ascension_level + 1}`
                      : lang === 'fr'
                      ? `Requiert Niveau ${ascReq} (actuel : ${profile.level})`
                      : `Requires Level ${ascReq} (current: ${profile.level})`}
                  </button>
                ) : (
                  <div className="mt-5 flex gap-3">
                    <button
                      onClick={() => setConfirmAscend(false)}
                      className="rpg-btn-ghost flex-1 py-2.5 text-xs font-semibold"
                    >
                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                    </button>
                    <button
                      onClick={async () => {
                        await performAscension();
                        setConfirmAscend(false);
                      }}
                      className="rpg-btn-gold flex-1 py-2.5 text-xs font-bold uppercase"
                    >
                      {lang === 'fr' ? 'Confirmer' : 'Confirm'}
                    </button>
                  </div>
                )}
              </div>

              {/* Prestige Perks Roadmap */}
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                  {lang === 'fr' ? 'Paliers de Prestige' : 'Prestige Milestones'}
                </div>
                {PRESTIGE_PERKS.map((perk) => {
                  const unlocked = profile.ascension_level >= perk.rank;
                  return (
                    <div
                      key={perk.rank}
                      className={`rpg-card p-4 ${
                        unlocked ? 'border-[#3fa37a]/55 bg-[#13221c]/60' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-fantasy text-sm font-bold"
                          style={{ color: unlocked ? '#79d4ac' : perk.color }}
                        >
                          {perk.title[lang]}
                        </span>
                        {unlocked ? (
                          <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#3fa37a]/45 bg-[#3fa37a]/15 px-2 py-0.5 text-[10px] font-bold text-[#79d4ac]">
                            <Check className="h-3 w-3" />
                            {lang === 'fr' ? 'Actif' : 'Active'}
                          </span>
                        ) : (
                          <span className="rounded-[3px] border border-[#ebe2d0]/12 bg-[#121017] px-2 py-0.5 font-mono-game text-[10px] text-[#9d95a8]">
                            {lang === 'fr' ? `Niv. ${perk.reqLevel}` : `Lvl ${perk.reqLevel}`}
                          </span>
                        )}
                      </div>
                      <ul className="mt-2.5 space-y-1.5 text-[11px] text-[#efe9dc]/85">
                        {perk.unlocks[lang].map((line, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Star
                              className="mt-0.5 h-3 w-3 shrink-0"
                              style={{ color: unlocked ? '#79d4ac' : perk.color }}
                            />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: Achievements & Codex */}
          {sheetTab === 'codex' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCodexTab('achievements')}
                  className={`rounded-[4px] border px-3 py-1 text-xs font-semibold ${
                    codexTab === 'achievements'
                      ? 'border-[#d9a441] bg-[#2a2319] text-[#f0c869]'
                      : 'border-[#ebe2d0]/10 bg-[#121017] text-[#9d95a8]'
                  }`}
                >
                  {lang === 'fr' ? `Succès (${ACHIEVEMENTS.length})` : `Achievements (${ACHIEVEMENTS.length})`}
                </button>
                <button
                  onClick={() => setCodexTab('bestiary')}
                  className={`rounded-[4px] border px-3 py-1 text-xs font-semibold ${
                    codexTab === 'bestiary'
                      ? 'border-[#c9444c] bg-[#2a181b] text-[#e06c75]'
                      : 'border-[#ebe2d0]/10 bg-[#121017] text-[#9d95a8]'
                  }`}
                >
                  {lang === 'fr' ? `Bestiaire (${ALL_ENEMY_IDS.length})` : `Bestiary (${ALL_ENEMY_IDS.length})`}
                </button>
                <button
                  onClick={() => setCodexTab('relics')}
                  className={`rounded-[4px] border px-3 py-1 text-xs font-semibold ${
                    codexTab === 'relics'
                      ? 'border-[#8b6fd6] bg-[#1f1930] text-[#b197fc]'
                      : 'border-[#ebe2d0]/10 bg-[#121017] text-[#9d95a8]'
                  }`}
                >
                  {lang === 'fr'
                    ? `Reliquaire (${discoveredCount}/${RELIC_KEYS.length})`
                    : `Reliquary (${discoveredCount}/${RELIC_KEYS.length})`}
                </button>
              </div>

              {codexTab === 'achievements' && (
                <div className="grid max-h-[520px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const val = getAchievementProgress(ach.id);
                    const done = val >= ach.target;
                    const claimed = isAchievementClaimed(ach.id);
                    const rewardItem = ach.lootItemKey ? getShopItem(ach.lootItemKey) : null;

                    return (
                      <div
                        key={ach.id}
                        className="rpg-card flex flex-col justify-between p-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#efe9dc]">
                              {ach.name[lang]}
                            </span>
                            {claimed && <CheckCircle2 className="h-3.5 w-3.5 text-[#5bc496]" />}
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#9d95a8]">{ach.desc[lang]}</p>
                          {rewardItem && (
                            <div
                              className="mt-1.5 inline-flex items-center gap-1 rounded-[3px] border border-[#d9a441]/30 bg-[#121017] px-2 py-0.5 text-[10px] font-semibold"
                              style={{ color: rewardItem.color }}
                            >
                              <Sparkles className="h-2.5 w-2.5" />
                              {rewardItem.name[lang]}
                            </div>
                          )}
                          <div className="mt-2 flex items-center gap-2">
                            <div className="flex-1">
                              <SegmentedBar
                                value={Math.min(val, ach.target)}
                                max={ach.target}
                                fillClass="bg-gradient-to-r from-[#c68e2d] to-[#f0c869]"
                                heightClass="h-1.5"
                              />
                            </div>
                            <span className="font-mono-game text-[10px] text-[#9d95a8]">
                              {Math.min(val, ach.target)}/{ach.target}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-[#ebe2d0]/8 pt-2">
                          <span className="font-mono-game text-[10px] font-bold text-[#d9a441]">
                            +{ach.rewardGold}g · +{ach.rewardInk}i
                          </span>
                          {claimed ? (
                            <span className="text-[10px] font-bold text-[#5bc496]">
                              {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                            </span>
                          ) : (
                            <button
                              onClick={() => void claimAchievement(ach.id)}
                              disabled={!done}
                              className="rpg-btn-gold inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold"
                            >
                              <Gift className="h-2.5 w-2.5" />
                              {lang === 'fr' ? 'Réclamer' : 'Claim'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {codexTab === 'bestiary' && (
                <div className="space-y-3">
                  <div className="rpg-card flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#efe9dc]">
                      {lang === 'fr' ? 'Créatures vaincues' : 'Creatures Defeated'}
                    </span>
                    <span className="font-mono-game font-bold text-[#e06c75]">
                      {bestiaryDiscoveredCount} / {ALL_ENEMY_IDS.length}
                    </span>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {ALL_ENEMY_IDS.map((eid) => {
                      const e = ENEMIES[eid];
                      const kills = getEnemyKills(eid);
                      const biome = BIOMES[e.biome];
                      const discovered = kills > 0;
                      return (
                        <div
                          key={eid}
                          className={`rpg-card p-3.5 ${discovered ? '' : 'opacity-60'}`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-fantasy text-sm font-bold text-[#efe9dc]">
                              {discovered ? e.name[lang] : '???'}
                            </span>
                            <span className="rounded-[3px] border border-[#d9a441]/30 bg-[#121017] px-2 py-0.5 font-mono-game text-[10px] font-bold text-[#f0c869]">
                              {kills} {lang === 'fr' ? 'vaincu(s)' : 'kills'}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-[#9d95a8]">
                            <span>{biome.name[lang]}</span>
                            <span>
                              {discovered ? `${e.baseHp} PV · ` : ''}
                              {e.isBoss ? 'BOSS' : 'MOB'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {codexTab === 'relics' && (
                <div className="space-y-4">
                  {/* Reliquary Summary */}
                  <div className="rpg-card space-y-2.5 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-fantasy font-bold text-[#efe9dc]">
                        {lang === 'fr' ? 'Reliquaire' : 'Reliquary'}{' '}
                        <span className="font-mono-game text-[#b197fc]">
                          {discoveredCount} / {RELIC_KEYS.length}
                        </span>
                      </span>
                      <span className="font-mono-game text-[11px] font-bold text-[#f0c869]">
                        {lang === 'fr' ? 'Collection :' : 'Collection:'} {profile.collection_score} pts
                      </span>
                    </div>
                    <SegmentedBar
                      value={discoveredCount}
                      max={RELIC_KEYS.length}
                      fillClass="bg-gradient-to-r from-[#6c52b5] to-[#b197fc]"
                      heightClass="h-2"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9d95a8]">
                      <span>
                        {lang === 'fr' ? 'Relique de départ :' : 'Starting relic:'}{' '}
                        <strong className="text-[#f0c869]">
                          {profile.equipped_starting_relic
                            ? RELICS[profile.equipped_starting_relic].name[lang]
                            : lang === 'fr'
                            ? 'Aucune'
                            : 'None'}
                        </strong>
                      </span>
                      {profile.equipped_starting_relic && (
                        <button
                          onClick={() => void equipStartingRelic(null)}
                          className="text-[10px] font-semibold text-[#9d95a8] underline hover:text-[#efe9dc]"
                        >
                          {lang === 'fr' ? 'Retirer' : 'Unequip'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 4 Relic Sets */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {RELIC_SETS.map((set) => {
                      const foundInSet = set.relics.filter(
                        (rk) => (profile.discovered_relics[rk] ?? 0) > 0
                      ).length;
                      const active = completedSets.includes(set.id);
                      return (
                        <div
                          key={set.id}
                          className={`rpg-card p-3 ${
                            active ? 'border-[#3fa37a]/55 bg-[#16241f]/65' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-fantasy text-xs font-bold"
                              style={{ color: set.color }}
                            >
                              {set.name[lang]}
                            </span>
                            {active ? (
                              <span className="rounded-[3px] border border-[#3fa37a]/50 bg-[#3fa37a]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#79d4ac] uppercase">
                                {lang === 'fr' ? 'Actif' : 'Active'}
                              </span>
                            ) : (
                              <span className="font-mono-game text-[10px] text-[#9d95a8]">
                                {foundInSet}/{set.relics.length}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] text-[#9d95a8]">{set.bonusLabel[lang]}</div>
                          <div className="mt-2">
                            <SegmentedBar
                              value={foundInSet}
                              max={set.relics.length}
                              fillClass={
                                active
                                  ? 'bg-gradient-to-r from-[#2e8562] to-[#5bc496]'
                                  : 'bg-gradient-to-r from-[#6c52b5] to-[#d9a441]'
                              }
                              heightClass="h-1.5"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 20 Collectible Relics Grid */}
                  <div className="grid max-h-[420px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {RELIC_KEYS.map((rk) => {
                      const r = RELICS[rk];
                      const count = profile.discovered_relics[rk] ?? 0;
                      const unlocked = count > 0;
                      const isEquippedStart = profile.equipped_starting_relic === rk;
                      return (
                        <div
                          key={rk}
                          className={`rpg-card flex flex-col justify-between p-3 ${
                            isEquippedStart
                              ? 'border-[#f0c869] bg-[#2a2216]/75'
                              : unlocked
                              ? ''
                              : 'border-[#ebe2d0]/6 bg-[#100e14] opacity-70'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="flex items-center gap-1.5 text-xs font-bold"
                                style={{ color: unlocked ? r.color : '#6d6678' }}
                              >
                                {!unlocked && <Lock className="h-3 w-3" />}
                                {unlocked ? r.name[lang] : '???'}
                              </span>
                              <span className="font-mono-game text-[9px] font-bold tracking-wider text-[#9d95a8] uppercase">
                                {unlocked ? `×${count} · ${r.rarity}` : r.rarity}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] text-[#9d95a8]">
                              {unlocked
                                ? r.desc[lang]
                                : lang === 'fr'
                                ? `Set : ${getRelicSetName(rk)} — découvrez-la en combat ou via le Coffre du Jour 7.`
                                : `Set: ${getRelicSetName(rk)} — discover in combat or Day 7 Chest.`}
                            </p>
                          </div>

                          {unlocked && (
                            <div className="mt-2.5 flex items-center justify-between border-t border-[#ebe2d0]/8 pt-2">
                              <span className="text-[10px] text-[#9d95a8]">
                                {getRelicSetName(rk)}
                              </span>
                              <button
                                onClick={() =>
                                  void equipStartingRelic(isEquippedStart ? null : rk)
                                }
                                className={
                                  isEquippedStart
                                    ? 'inline-flex items-center gap-1 rounded-[3px] border border-[#f0c869]/60 bg-[#d9a441]/20 px-2 py-0.5 text-[10px] font-bold text-[#f0c869]'
                                    : 'rpg-btn-ghost px-2 py-0.5 text-[10px] font-bold'
                                }
                              >
                                {isEquippedStart ? (
                                  <>
                                    <Check className="h-2.5 w-2.5" />
                                    {lang === 'fr' ? 'Active' : 'Active'}
                                  </>
                                ) : lang === 'fr' ? (
                                  'Synchroniser'
                                ) : (
                                  'Attune'
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
