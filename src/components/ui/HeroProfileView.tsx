import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  Check,
  Coins,
  Plus,
  Shield,
  Sparkles,
  Sword,
  Trophy,
} from 'lucide-react';
import { CLASSES, SHOP_ITEMS, getXpForNextLevel } from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import type { HeroClass, ItemCategory } from '../../types/game';
import { HeroModel } from '../three/HeroModel';

export function HeroProfileView() {
  const { profile, inventory, upgradeStat, setHeroClass, buyOrEquipItem } = useGameStore();
  const lang = profile.preferred_lang;
  const [tab, setTab] = useState<ItemCategory>('weapon');
  const xpNeeded = getXpForNextLevel(profile.level);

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
      desc: lang === 'fr' ? '-10% dégâts d’erreur / niv.' : '-10% mistake dmg / lvl',
      color: 'text-emerald-300',
    },
    {
      key: 'speed',
      label: lang === 'fr' ? 'Vitesse' : 'Speed',
      value: profile.stat_speed,
      desc: lang === 'fr' ? '+8% XP & +3 dégâts / niv.' : '+8% XP & +3 dmg / lvl',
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
      desc: lang === 'fr' ? 'Débloque les biomes avancés' : 'Unlocks higher biomes',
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

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 pt-20 pb-12">
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Live 3D Hero Preview */}
        <div className="glass-panel flex flex-col overflow-hidden rounded-2xl lg:col-span-2">
          <div className="relative h-80 w-full bg-gradient-to-b from-slate-900 to-slate-950">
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
              />
              <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} />
            </Canvas>
            <div className="absolute bottom-3 left-3 right-3 text-center">
              <div className="font-fantasy text-xl font-bold text-white">{profile.username}</div>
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

            {/* Career Stats */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-slate-900/70 p-2.5 text-center">
                <div className="flex items-center justify-center gap-1 text-slate-400">
                  <Trophy className="h-3 w-3 text-amber-400" /> Record WPM
                </div>
                <div className="font-mono-game mt-0.5 text-lg font-bold text-amber-300">
                  {profile.best_wpm}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/70 p-2.5 text-center">
                <div className="text-slate-400">
                  {lang === 'fr' ? 'Mots tapés' : 'Words Typed'}
                </div>
                <div className="font-mono-game mt-0.5 text-lg font-bold text-cyan-300">
                  {profile.total_words_typed}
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

          {/* Shop & Inventory */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-fantasy text-xl font-bold text-white">
                {lang === 'fr' ? 'Boutique & Cosmétiques 3D' : 'Shop & 3D Cosmetics'}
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
    </div>
  );
}
