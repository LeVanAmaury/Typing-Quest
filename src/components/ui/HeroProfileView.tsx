import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Gift,
  Hammer,
  Plus,
  Shield,
  Skull,
  Sparkles,
  Star,
  Sword,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  ALL_ENEMY_IDS,
  BIOMES,
  CLASSES,
  ENEMIES,
  RELIC_KEYS,
  RELICS,
  SHOP_ITEMS,
  getAscensionLevelRequirement,
  getWeaponUpgradeCost,
  getXpForNextLevel,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { HeroClass, ItemCategory } from '../../types/game';
import { HeroModel } from '../three/HeroModel';

export function HeroProfileView() {
  const {
    profile,
    inventory,
    runHistory,
    myWorldBossDamage,
    upgradeStat,
    setHeroClass,
    upgradeWeapon,
    performAscension,
    buyOrEquipItem,
    claimAchievement,
    isBossDefeated,
    isAchievementClaimed,
    getEnemyKills,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const [tab, setTab] = useState<ItemCategory>('weapon');
  const [bottomTab, setBottomTab] = useState<'achievements' | 'bestiary' | 'relics'>('achievements');
  const [confirmAscend, setConfirmAscend] = useState(false);

  const xpNeeded = getXpForNextLevel(profile.level);
  const weaponUpgradeCost = getWeaponUpgradeCost(profile.weapon_upgrade_level);
  const canAffordWeaponUp =
    profile.weapon_upgrade_level < 10 &&
    profile.gold >= weaponUpgradeCost.gold &&
    profile.ink_shards >= weaponUpgradeCost.ink;

  const ascReq = getAscensionLevelRequirement(profile.ascension_level);
  const canAscend = profile.level >= ascReq;
  const highestMastery = Math.max(0, ...Object.values(profile.mastery_map ?? {}));

  const stats: {
    key: 'precision' | 'speed' | 'endurance' | 'focus';
    label: string;
    value: number;
    desc: string;
    color: string;
  }[] = [
    {
      key: 'precision',
      label: lang === 'fr' ? 'Précision' : 'Precision',
      value: profile.stat_precision,
      desc: lang === 'fr' ? '-8% dégâts subis / niv.' : '-8% dmg taken / lvl',
      color: 'text-emerald-300',
    },
    {
      key: 'speed',
      label: lang === 'fr' ? 'Vitesse' : 'Speed',
      value: profile.stat_speed,
      desc: lang === 'fr' ? '+3 dégâts / niv.' : '+3 damage / lvl',
      color: 'text-amber-300',
    },
    {
      key: 'endurance',
      label: lang === 'fr' ? 'Endurance' : 'Endurance',
      value: profile.stat_endurance,
      desc: lang === 'fr' ? '+18 PV max / niv.' : '+18 Max HP / lvl',
      color: 'text-rose-300',
    },
    {
      key: 'focus',
      label: 'Focus',
      value: profile.stat_focus,
      desc: lang === 'fr' ? 'Débloque les 6 biomes' : 'Unlocks all 6 biomes',
      color: 'text-cyan-300',
    },
  ];

  const filteredItems = SHOP_ITEMS.filter((i) => i.category === tab);

  const isItemEquipped = (key: string, value: string, category: ItemCategory) => {
    if (category === 'weapon') return profile.equipped_weapon === key;
    if (category === 'aura') return profile.equipped_aura === key;
    if (category === 'theme') return profile.equipped_biome_theme === value;
    if (category === 'title') return profile.equipped_title === value;
    return false;
  };

  const getAchValue = (id: string) => {
    switch (id) {
      case 'ach_first_win':
        return runHistory.some((r) => r.victory && r.mode !== 'training') ? 1 : 0;
      case 'ach_wpm_50':
      case 'ach_wpm_80':
      case 'ach_wpm_100':
        return profile.best_wpm;
      case 'ach_combo_20':
        return runHistory.reduce((m, r) => Math.max(m, r.max_combo || 0), 0);
      case 'ach_words_500':
      case 'ach_words_2500':
        return profile.total_words_typed;
      case 'ach_golem_slayer':
        return isBossDefeated('stone_golem') || getEnemyKills('stone_golem') > 0 ? 1 : 0;
      case 'ach_dragon_slayer':
        return isBossDefeated('obsidian_dragon') || getEnemyKills('obsidian_dragon') > 0 ? 1 : 0;
      case 'ach_archon_slayer':
        return isBossDefeated('frost_archon') || getEnemyKills('frost_archon') > 0 ? 1 : 0;
      case 'ach_camp_architect':
      case 'ach_camp_master':
        return (
          profile.camp_forge_level +
          profile.camp_library_level +
          profile.camp_tower_level
        );
      case 'ach_daily_streak_3':
        return profile.streak_days;
      case 'ach_titan_hunter':
        return myWorldBossDamage;
      case 'ach_tower_10':
      case 'ach_tower_25':
        return profile.best_tower_floor;
      case 'ach_forge_5':
        return profile.weapon_upgrade_level;
      case 'ach_mastery_3':
      case 'ach_mastery_5':
        return highestMastery;
      case 'ach_first_ascension':
        return profile.ascension_level;
      default:
        return 0;
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-20 pb-12">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Live 3D Hero Preview + Class + Forge + Ascension */}
        <div className="glass-panel flex flex-col overflow-hidden rounded-2xl lg:col-span-2">
          <div className="relative h-72 w-full bg-gradient-to-b from-slate-900 to-slate-950">
            <Canvas camera={{ position: [0, 1.8, 4.4], fov: 40 }}>
              <ambientLight intensity={0.6} />
              <directionalLight position={[4, 6, 4]} intensity={1.4} />
              <directionalLight position={[-4, 3, -3]} intensity={0.6} color="#38bdf8" />
              <HeroModel
                heroClass={profile.hero_class}
                weaponKey={profile.equipped_weapon}
                auraKey={profile.equipped_aura}
                position={[0, -0.95, 0]}
                scale={1.1}
                overdrive={profile.ascension_level > 0}
              />
              <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} />
            </Canvas>
            <div className="absolute bottom-3 left-3 right-3 text-center">
              <div className="font-fantasy text-xl font-bold text-white">
                {profile.username}{' '}
                {profile.ascension_level > 0 && (
                  <span className="text-amber-300">★{profile.ascension_level}</span>
                )}
              </div>
              {profile.equipped_title && (
                <div className="text-xs font-semibold text-amber-300 italic">
                  « {profile.equipped_title} »
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 p-5">
            {/* Class Switcher */}
            <div>
              <div className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                {lang === 'fr' ? 'Classe du héros' : 'Hero Class'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['Berserker', 'Tank', 'Mage'] as HeroClass[]).map((c) => {
                  const Icon = c === 'Berserker' ? Sword : c === 'Tank' ? Shield : Sparkles;
                  const active = profile.hero_class === c;
                  return (
                    <button
                      key={c}
                      onClick={() => void setHeroClass(c)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs font-bold transition ${
                        active
                          ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                          : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {CLASSES[c].name[lang]}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                {CLASSES[profile.hero_class].bonusLabel[lang]}
              </p>
            </div>

            {/* Forge Weapon Upgrade (+0 -> +10) */}
            <div className="rounded-xl border border-orange-500/30 bg-orange-950/20 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-300">
                  <Hammer className="h-4 w-4" />
                  {lang === 'fr' ? 'Forge de l’Arme' : 'Weapon Forge'}
                </div>
                <span className="font-mono-game text-xs font-bold text-amber-300">
                  +{profile.weapon_upgrade_level} / 10
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {lang === 'fr'
                  ? `Bonus actuel : +${profile.weapon_upgrade_level * 6} DMG (+6 / niveau)`
                  : `Current bonus: +${profile.weapon_upgrade_level * 6} DMG (+6 / level)`}
              </div>
              {profile.weapon_upgrade_level < 10 ? (
                <button
                  onClick={() => void upgradeWeapon()}
                  disabled={!canAffordWeaponUp}
                  className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-40"
                >
                  <span>{lang === 'fr' ? 'Renforcer (+6 DMG)' : 'Upgrade (+6 DMG)'}</span>
                  <span className="font-mono-game text-[11px]">
                    {weaponUpgradeCost.gold}g • {weaponUpgradeCost.ink}i
                  </span>
                </button>
              ) : (
                <div className="mt-2 rounded-lg bg-emerald-500/15 py-1 text-center text-[11px] font-bold text-emerald-300">
                  {lang === 'fr' ? 'FORGE MAXIMALE (+60 DMG)' : 'MAX FORGE (+60 DMG)'}
                </div>
              )}
            </div>

            {/* Ascension / Prestige Panel */}
            <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {lang === 'fr' ? 'Ascension (Prestige)' : 'Ascension (Prestige)'}
                </div>
                <span className="font-mono-game text-xs font-bold text-white">
                  ★{profile.ascension_level}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-300">
                {lang === 'fr'
                  ? `Bonus permanents : +${profile.ascension_level * 20}% DMG • +${profile.ascension_level * 25}% XP • +${profile.ascension_level * 15}% Or`
                  : `Permanent: +${profile.ascension_level * 20}% DMG • +${profile.ascension_level * 25}% XP • +${profile.ascension_level * 15}% Gold`}
              </div>
              {!confirmAscend ? (
                <button
                  onClick={() => canAscend && setConfirmAscend(true)}
                  disabled={!canAscend}
                  className="mt-2.5 w-full rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 py-1.5 text-xs font-bold text-slate-950 transition hover:brightness-110 disabled:opacity-40"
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
                <div className="mt-2.5 space-y-1.5">
                  <div className="text-[10px] text-amber-200">
                    {lang === 'fr'
                      ? 'Réinitialise niveau & stats (garde items, camp, maîtrise, tour & succès) pour +20% DMG / +25% XP / +15% Or permanents.'
                      : 'Resets level & stats (keeps items, camp, mastery, spire & achievements) for permanent +20% DMG / +25% XP / +15% Gold.'}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmAscend(false)}
                      className="flex-1 rounded-lg bg-slate-800 py-1 text-xs font-semibold text-slate-300"
                    >
                      {lang === 'fr' ? 'Annuler' : 'Cancel'}
                    </button>
                    <button
                      onClick={async () => {
                        await performAscension();
                        setConfirmAscend(false);
                      }}
                      className="flex-1 rounded-lg bg-amber-400 py-1 text-xs font-extrabold text-slate-950"
                    >
                      {lang === 'fr' ? 'Confirmer' : 'Confirm'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Career Stats */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-slate-900/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">WPM</div>
                <div className="font-mono-game text-base font-bold text-amber-300">
                  {profile.best_wpm}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">
                  {lang === 'fr' ? 'Mots' : 'Words'}
                </div>
                <div className="font-mono-game text-base font-bold text-cyan-300">
                  {profile.total_words_typed}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-2 text-center">
                <div className="text-[10px] text-slate-400">
                  {lang === 'fr' ? 'Tour' : 'Spire'}
                </div>
                <div className="font-mono-game text-base font-bold text-purple-300">
                  {profile.best_tower_floor}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Skills + Shop */}
        <div className="space-y-6 lg:col-span-3">
          {/* Skills */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-fantasy text-xl font-bold text-white">
                  {lang === 'fr' ? 'Niveau & Compétences' : 'Level & Skills'}
                </h2>
                <div className="text-xs text-slate-400">
                  {lang === 'fr' ? 'Niveau' : 'Level'} {profile.level} — {profile.xp} / {xpNeeded} XP
                </div>
              </div>
              <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
                {profile.skill_points} {lang === 'fr' ? 'pt(s) disponible(s)' : 'pt(s) available'}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {stats.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between rounded-xl border border-slate-700/50 bg-slate-900/70 p-3"
                >
                  <div>
                    <div className={`text-sm font-bold ${s.color}`}>
                      {s.label}{' '}
                      <span className="font-mono-game text-white">{s.value}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{s.desc}</div>
                  </div>
                  <button
                    onClick={() => void upgradeStat(s.key)}
                    disabled={profile.skill_points <= 0}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-slate-950 transition hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-600"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Shop & Equipment */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-fantasy text-xl font-bold text-white">
                {lang === 'fr' ? 'Équipement & Cosmétiques 3D' : 'Gear & 3D Cosmetics'}
              </h2>
              <div className="flex gap-1 rounded-xl bg-slate-900/80 p-1 text-xs">
                {(
                  [
                    ['weapon', lang === 'fr' ? 'Armes' : 'Weapons'],
                    ['aura', 'Auras'],
                    ['theme', lang === 'fr' ? 'Thèmes' : 'Themes'],
                    ['title', lang === 'fr' ? 'Titres' : 'Titles'],
                  ] as [ItemCategory, string][]
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setTab(k)}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      tab === k ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {filteredItems.map((item) => {
                const owned = Boolean(item.free || inventory.includes(item.key));
                const equipped = isItemEquipped(item.key, item.value, item.category);
                const canAfford =
                  profile.gold >= item.costGold && profile.ink_shards >= item.costInk;

                return (
                  <div
                    key={item.key}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      equipped
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-slate-700/50 bg-slate-900/65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold" style={{ color: item.color }}>
                          {item.name[lang]}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">
                          {item.rarity}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{item.desc[lang]}</p>
                      {(item.bonusDamage || item.bonusHp || item.bonusShield || item.bonusXpMult || item.bonusGoldMult) && (
                        <div className="mt-1.5 flex flex-wrap gap-1 text-[9px] font-bold">
                          {item.bonusDamage ? (
                            <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                              +{item.bonusDamage} DMG
                            </span>
                          ) : null}
                          {item.bonusCrit ? (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                              +{item.bonusCrit}x CRIT
                            </span>
                          ) : null}
                          {item.bonusHp ? (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                              +{item.bonusHp} PV
                            </span>
                          ) : null}
                          {item.bonusShield ? (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">
                              +{item.bonusShield} SHD
                            </span>
                          ) : null}
                          {item.bonusXpMult ? (
                            <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-purple-300">
                              +{Math.round(item.bonusXpMult * 100)}% XP
                            </span>
                          ) : null}
                          {item.bonusGoldMult ? (
                            <span className="rounded bg-yellow-500/15 px-1.5 py-0.5 text-yellow-300">
                              +{Math.round(item.bonusGoldMult * 100)}% OR
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {!owned ? (
                          <>
                            <span className="flex items-center gap-0.5 text-amber-300">
                              <Coins className="h-3.5 w-3.5" /> {item.costGold}
                            </span>
                            <span className="flex items-center gap-0.5 text-purple-300">
                              <Sparkles className="h-3.5 w-3.5" /> {item.costInk}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px] text-emerald-400">
                            {lang === 'fr' ? 'Possédé' : 'Owned'}
                          </span>
                        )}
                      </div>

                      <button
                        onClick={() => void buyOrEquipItem(item.key)}
                        disabled={!owned && !canAfford}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                            : owned
                            ? 'bg-slate-800 text-white hover:bg-amber-500 hover:text-slate-950'
                            : 'bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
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
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tabs: Achievements (20) | Bestiary (9) | Relics Codex (20) */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {bottomTab === 'achievements' ? (
              <Trophy className="h-5 w-5 text-amber-400" />
            ) : bottomTab === 'bestiary' ? (
              <Skull className="h-5 w-5 text-rose-400" />
            ) : (
              <BookOpen className="h-5 w-5 text-purple-400" />
            )}
            <h2 className="font-fantasy text-xl font-bold text-white">
              {bottomTab === 'achievements'
                ? lang === 'fr'
                  ? `Succès & Exploits (${ACHIEVEMENTS.length})`
                  : `Achievements (${ACHIEVEMENTS.length})`
                : bottomTab === 'bestiary'
                ? lang === 'fr'
                  ? `Codex : Bestiaire (${ALL_ENEMY_IDS.length})`
                  : `Codex: Bestiary (${ALL_ENEMY_IDS.length})`
                : lang === 'fr'
                ? `Codex : Reliques (${RELIC_KEYS.length})`
                : `Codex: Relics (${RELIC_KEYS.length})`}
            </h2>
          </div>

          <div className="flex gap-1 rounded-xl bg-slate-900/90 p-1 text-xs">
            <button
              onClick={() => setBottomTab('achievements')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                bottomTab === 'achievements'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'fr' ? 'Succès' : 'Achievements'}
            </button>
            <button
              onClick={() => setBottomTab('bestiary')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                bottomTab === 'bestiary'
                  ? 'bg-rose-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'fr' ? 'Bestiaire' : 'Bestiary'}
            </button>
            <button
              onClick={() => setBottomTab('relics')}
              className={`rounded-lg px-3 py-1 font-semibold ${
                bottomTab === 'relics'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lang === 'fr' ? 'Reliques' : 'Relics'}
            </button>
          </div>
        </div>

        {bottomTab === 'achievements' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENTS.map((ach) => {
              const val = getAchValue(ach.id);
              const pct = Math.min(100, Math.round((val / ach.target) * 100));
              const done = val >= ach.target;
              const claimed = isAchievementClaimed(ach.id);

              return (
                <div
                  key={ach.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-700/50 bg-slate-900/70 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: ach.color }}>
                        {ach.name[lang]}
                      </span>
                      {claimed && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{ach.desc[lang]}</p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: ach.color }}
                        />
                      </div>
                      <span className="font-mono-game text-[10px] text-slate-400">
                        {Math.min(val, ach.target)}/{ach.target}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-700/30 pt-2">
                    <span className="text-[10px] font-bold text-amber-300">
                      +{ach.rewardGold}g • +{ach.rewardInk}i
                    </span>
                    {claimed ? (
                      <span className="text-[10px] font-bold text-emerald-400">
                        {lang === 'fr' ? 'Réclamé' : 'Claimed'}
                      </span>
                    ) : (
                      <button
                        onClick={() => void claimAchievement(ach.id)}
                        disabled={!done}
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
        )}

        {bottomTab === 'bestiary' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_ENEMY_IDS.map((eid) => {
              const e = ENEMIES[eid];
              const kills = getEnemyKills(eid);
              const biome = BIOMES[e.biome];
              return (
                <div
                  key={eid}
                  className="rounded-xl border border-slate-700/50 bg-slate-900/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="text-sm font-bold"
                      style={{ color: e.isBoss ? e.glowColor : '#ffffff' }}
                    >
                      {e.name[lang]}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono-game text-[10px] font-bold text-amber-300">
                      {kills} {lang === 'fr' ? 'vaincu(s)' : 'kills'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{biome.name[lang]}</span>
                    <span>
                      {e.baseHp} PV • {e.isBoss ? 'BOSS' : 'MOB'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {bottomTab === 'relics' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {RELIC_KEYS.map((rk) => {
              const r = RELICS[rk];
              return (
                <div
                  key={rk}
                  className="rounded-xl border border-slate-700/50 bg-slate-900/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold" style={{ color: r.color }}>
                      {r.name[lang]}
                    </span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase">
                      {r.rarity}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{r.desc[lang]}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
