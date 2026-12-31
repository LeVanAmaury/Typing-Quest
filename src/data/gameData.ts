import type {
  AchievementDef,
  BiomeDef,
  BiomeId,
  BossMechanicDef,
  BuildingDef,
  ClassDef,
  ConsumableDef,
  ConsumableId,
  CoopDifficulty,
  CoopTeamBuffType,
  DailyCheckinRewardDef,
  DailyModifier,
  DailyQuestDef,
  DailyRunConfig,
  EnemyDef,
  EnemyId,
  HeroClass,
  ItemCategory,
  Lang,
  MainQuestStepDef,
  MasteryTierDef,
  PrestigePerkDef,
  Profile,
  ProgressionUnlocks,
  PvpBotDifficulty,
  QuestDef,
  RelicDef,
  RelicEffectKey,
  RelicSetDef,
  RelicSetId,
  RunHistoryEntry,
  ShopItemDef,
  TowerMilestoneDef,
  UserProgressRow,
  WorldBossConfig,
} from '../types/game';
import {
  createSeededRng,
  getCurrentWeekKey,
  getTodayDateKey,
  pickSeeded,
  shuffleSeeded,
} from '../lib/seededRandom';

export const CLASSES: Record<HeroClass, ClassDef> = {
  Berserker: {
    id: 'Berserker',
    name: { fr: 'Berserker', en: 'Berserker' },
    role: { fr: 'Dégâts & XP', en: 'Burst & XP' },
    desc: {
      fr: 'Brute déchaînée qui convertit sa vitesse en frappes critiques dévastatrices.',
      en: 'Relentless warrior turning typing speed into devastating critical strikes.',
    },
    bonusLabel: { fr: '+25% XP • Crit x1.8', en: '+25% XP • Crit x1.8' },
    spellName: { fr: 'Fureur Sanguinaire', en: 'Blood Fury' },
    spellDesc: {
      fr: 'Déclenche une rafale colossale infligeant des dégâts massifs à l’ennemi.',
      en: 'Unleashes a massive cleave dealing huge burst damage.',
    },
    color: '#ef4444',
    accent: '#fb923c',
    baseHp: 100,
    baseDamage: 24,
    xpMultiplier: 1.25,
    critMultiplier: 1.8,
    spellChargePerWord: 14,
    focusDiscount: 0,
  },
  Tank: {
    id: 'Tank',
    name: { fr: 'Gardien', en: 'Guardian' },
    role: { fr: 'Bouclier & Survie', en: 'Shield & Sustain' },
    desc: {
      fr: 'Rempart d’acier qui encaisse les assauts et se régénère dans l’effort.',
      en: 'Steel bulwark absorbing enemy assaults while restoring shields.',
    },
    bonusLabel: { fr: '+45 PV max • Bouclier', en: '+45 Max HP • Shield' },
    spellName: { fr: 'Égide d’Acier', en: 'Steel Aegis' },
    spellDesc: {
      fr: 'Restaure des PV, octroie un bouclier sacré et contre-attaque.',
      en: 'Restores HP, grants a sacred shield, and counter-strikes.',
    },
    color: '#38bdf8',
    accent: '#93c5fd',
    baseHp: 145,
    baseDamage: 20,
    xpMultiplier: 1.05,
    critMultiplier: 1.5,
    spellChargePerWord: 14,
    focusDiscount: 0,
  },
  Mage: {
    id: 'Mage',
    name: { fr: 'Arcaniste', en: 'Arcanist' },
    role: { fr: 'Temps & Magie', en: 'Tempo & Magic' },
    desc: {
      fr: 'Maître des runes qui débloque les biomes plus tôt et fige le temps en combat.',
      en: 'Rune master unlocking biomes earlier and freezing enemy timers.',
    },
    bonusLabel: { fr: 'Focus réduit • Sorts rapides', en: 'Lower Focus • Fast Spells' },
    spellName: { fr: 'Distorsion Temporelle', en: 'Time Warp' },
    spellDesc: {
      fr: 'Fige les chronos ennemis pendant 5s et lance une nova arcanique.',
      en: 'Freezes enemy timers for 5s and blasts with an arcane nova.',
    },
    color: '#a855f7',
    accent: '#22d3ee',
    baseHp: 95,
    baseDamage: 22,
    xpMultiplier: 1.1,
    critMultiplier: 1.65,
    spellChargePerWord: 20,
    focusDiscount: 2,
  },
};

export const BIOMES: Record<BiomeId, BiomeDef> = {
  forest: {
    id: 'forest',
    name: { fr: 'Forêt des Runes', en: 'Rune Forest' },
    subtitle: { fr: 'Mots simples', en: 'Simple words' },
    desc: {
      fr: 'Une clairière mystique où les gobelins et squelettes gardent d’anciens totems.',
      en: 'A mystic glade where goblins and skeletons guard ancient totems.',
    },
    wordPool: 'simple',
    focusRequired: 0,
    minLevel: 1,
    bossId: 'stone_golem',
    enemies: ['goblin', 'skeleton', 'wraith'],
    skyColor: '#0f1e2e',
    fogColor: '#132836',
    groundColor: '#1e3a2f',
    accentColor: '#34d399',
    ambientColor: '#a7f3d0',
    rewardGold: 90,
    rewardInk: 18,
    rewardXp: 140,
  },
  cavern: {
    id: 'cavern',
    name: { fr: 'Cavernes de Ponctuation', en: 'Punctuation Caverns' },
    subtitle: { fr: 'Ponctuation & rythme', en: 'Punctuation & rhythm' },
    desc: {
      fr: 'Des grottes d’améthyste où chaque virgule et exclamation compte pour survivre.',
      en: 'Amethyst caves where every comma and exclamation counts to survive.',
    },
    wordPool: 'punctuation',
    focusRequired: 2,
    minLevel: 2,
    bossId: 'stone_golem',
    enemies: ['skeleton', 'wraith', 'goblin'],
    skyColor: '#140f2d',
    fogColor: '#1e1640',
    groundColor: '#231c3a',
    accentColor: '#a78bfa',
    ambientColor: '#ddd6fe',
    rewardGold: 130,
    rewardInk: 28,
    rewardXp: 210,
  },
  volcano: {
    id: 'volcano',
    name: { fr: 'Volcan des Chiffres', en: 'Volcano of Numbers' },
    subtitle: { fr: 'Chiffres & formules', en: 'Numbers & formulas' },
    desc: {
      fr: 'Une caldeira en fusion gardée par les élémentaires et la Liche des Chiffres.',
      en: 'A molten caldera guarded by elementals and the Number Lich.',
    },
    wordPool: 'numbers',
    focusRequired: 4,
    minLevel: 4,
    bossId: 'number_lich',
    enemies: ['ember_elemental', 'skeleton', 'wraith'],
    skyColor: '#210c09',
    fogColor: '#33120c',
    groundColor: '#2b1612',
    accentColor: '#fb923c',
    ambientColor: '#fed7aa',
    rewardGold: 185,
    rewardInk: 40,
    rewardXp: 300,
  },
  code_sanctuary: {
    id: 'code_sanctuary',
    name: { fr: 'Sanctuaire du Code', en: 'Code Sanctuary' },
    subtitle: { fr: 'Syntaxe & code', en: 'Syntax & code' },
    desc: {
      fr: 'Les ruines d’obsidienne où règne le Dragon d’Obsidienne sur les fragments de code.',
      en: 'Obsidian ruins ruled by the Obsidian Dragon over shattered code.',
    },
    wordPool: 'code',
    focusRequired: 6,
    minLevel: 6,
    bossId: 'obsidian_dragon',
    enemies: ['wraith', 'ember_elemental', 'skeleton'],
    skyColor: '#050b18',
    fogColor: '#0a162b',
    groundColor: '#0f172a',
    accentColor: '#22d3ee',
    ambientColor: '#a5f3fc',
    rewardGold: 260,
    rewardInk: 60,
    rewardXp: 420,
  },
  glacier: {
    id: 'glacier',
    name: { fr: 'Abîme Glacial', en: 'Glacial Abyss' },
    subtitle: { fr: 'Longs mots & composés', en: 'Long & compound words' },
    desc: {
      fr: 'Une toundra cristalline où l’Archonte de Givre teste votre endurance sur des incantations complexes.',
      en: 'A crystalline tundra where the Frost Archon tests your endurance on long incantations.',
    },
    wordPool: 'long_words',
    focusRequired: 8,
    minLevel: 9,
    bossId: 'frost_archon',
    enemies: ['wraith', 'skeleton', 'ember_elemental'],
    skyColor: '#061a2b',
    fogColor: '#0b2d47',
    groundColor: '#133c55',
    accentColor: '#7dd3fc',
    ambientColor: '#e0f2fe',
    rewardGold: 360,
    rewardInk: 85,
    rewardXp: 580,
  },
  citadel: {
    id: 'citadel',
    name: { fr: 'Citadelle des Anciens', en: 'Citadel of Ancients' },
    subtitle: { fr: 'Phrases & vitesse extrême', en: 'Quotes & extreme speed' },
    desc: {
      fr: 'Le sommet du monde où le Titan d’Encre veille sur les chroniques éternelles.',
      en: 'The summit of the realm where the Ink Titan guards eternal chronicles.',
    },
    wordPool: 'quotes',
    focusRequired: 10,
    minLevel: 12,
    bossId: 'ink_titan',
    enemies: ['ember_elemental', 'wraith', 'skeleton'],
    skyColor: '#190826',
    fogColor: '#290d3f',
    groundColor: '#1b112c',
    accentColor: '#e879f9',
    ambientColor: '#f5d0fe',
    rewardGold: 520,
    rewardInk: 125,
    rewardXp: 820,
  },
};

export const BIOME_ORDER: BiomeId[] = [
  'forest',
  'cavern',
  'volcano',
  'code_sanctuary',
  'glacier',
  'citadel',
];

export const MASTERY_TIERS: MasteryTierDef[] = [
  {
    tier: 1,
    name: { fr: 'Normal', en: 'Normal' },
    color: '#94a3b8',
    hpMult: 1,
    dmgMult: 1,
    timerMult: 1,
    rewardMult: 1,
  },
  {
    tier: 2,
    name: { fr: 'Vétéran', en: 'Veteran' },
    color: '#34d399',
    hpMult: 1.75,
    dmgMult: 1.38,
    timerMult: 0.88,
    rewardMult: 1.65,
  },
  {
    tier: 3,
    name: { fr: 'Épique', en: 'Epic' },
    color: '#a78bfa',
    hpMult: 2.65,
    dmgMult: 1.75,
    timerMult: 0.79,
    rewardMult: 2.55,
  },
  {
    tier: 4,
    name: { fr: 'Mythique', en: 'Mythic' },
    color: '#f97316',
    hpMult: 4.0,
    dmgMult: 2.2,
    timerMult: 0.71,
    rewardMult: 3.7,
  },
  {
    tier: 5,
    name: { fr: 'Légendaire', en: 'Legendary' },
    color: '#fbbf24',
    hpMult: 6.0,
    dmgMult: 2.75,
    timerMult: 0.64,
    rewardMult: 5.5,
  },
];

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  goblin: {
    id: 'goblin',
    name: { fr: 'Gobelin Pillard', en: 'Goblin Raider' },
    isBoss: false,
    baseHp: 90,
    attackDamage: 12,
    timerSeconds: 7.5,
    spawnIntervalMs: 2600,
    minLevel: 1,
    primaryColor: '#4ade80',
    secondaryColor: '#713f12',
    glowColor: '#bef264',
    rewardXp: 35,
    rewardGold: 22,
    rewardInk: 5,
    biome: 'forest',
  },
  skeleton: {
    id: 'skeleton',
    name: { fr: 'Squelette Runique', en: 'Rune Skeleton' },
    isBoss: false,
    baseHp: 115,
    attackDamage: 15,
    timerSeconds: 6.8,
    spawnIntervalMs: 2450,
    minLevel: 1,
    primaryColor: '#e2e8f0',
    secondaryColor: '#475569',
    glowColor: '#38bdf8',
    rewardXp: 45,
    rewardGold: 28,
    rewardInk: 7,
    biome: 'cavern',
  },
  wraith: {
    id: 'wraith',
    name: { fr: 'Spectre d’Encre', en: 'Ink Wraith' },
    isBoss: false,
    baseHp: 135,
    attackDamage: 18,
    timerSeconds: 6.2,
    spawnIntervalMs: 2250,
    minLevel: 2,
    primaryColor: '#7c3aed',
    secondaryColor: '#1e1b4b',
    glowColor: '#c084fc',
    rewardXp: 58,
    rewardGold: 36,
    rewardInk: 10,
    biome: 'cavern',
  },
  ember_elemental: {
    id: 'ember_elemental',
    name: { fr: 'Élémentaire de Braise', en: 'Ember Elemental' },
    isBoss: false,
    baseHp: 165,
    attackDamage: 22,
    timerSeconds: 5.8,
    spawnIntervalMs: 2150,
    minLevel: 3,
    primaryColor: '#f97316',
    secondaryColor: '#450a0a',
    glowColor: '#fde047',
    rewardXp: 72,
    rewardGold: 48,
    rewardInk: 13,
    biome: 'volcano',
  },
  stone_golem: {
    id: 'stone_golem',
    name: { fr: 'Golem de Pierre', en: 'Stone Golem' },
    title: { fr: 'Le Boss Originel', en: 'The Original Boss' },
    isBoss: true,
    baseHp: 560,
    attackDamage: 24,
    timerSeconds: 5.8,
    spawnIntervalMs: 2150,
    minLevel: 1,
    primaryColor: '#64748b',
    secondaryColor: '#334155',
    glowColor: '#fbbf24',
    rewardXp: 280,
    rewardGold: 190,
    rewardInk: 48,
    biome: 'forest',
  },
  number_lich: {
    id: 'number_lich',
    name: { fr: 'Seigneur Liche des Chiffres', en: 'Number Lich Lord' },
    title: { fr: 'Maître du Calcul Maudit', en: 'Master of Cursed Math' },
    isBoss: true,
    baseHp: 680,
    attackDamage: 28,
    timerSeconds: 5.3,
    spawnIntervalMs: 1950,
    minLevel: 4,
    primaryColor: '#4c1d95',
    secondaryColor: '#f97316',
    glowColor: '#fb923c',
    rewardXp: 410,
    rewardGold: 275,
    rewardInk: 75,
    biome: 'volcano',
  },
  obsidian_dragon: {
    id: 'obsidian_dragon',
    name: { fr: 'Dragon d’Obsidienne', en: 'Obsidian Dragon' },
    title: { fr: 'Gardien du Sanctuaire', en: 'Sanctuary Sovereign' },
    isBoss: true,
    baseHp: 820,
    attackDamage: 34,
    timerSeconds: 4.9,
    spawnIntervalMs: 1800,
    minLevel: 6,
    primaryColor: '#0f172a',
    secondaryColor: '#1e293b',
    glowColor: '#22d3ee',
    rewardXp: 580,
    rewardGold: 410,
    rewardInk: 115,
    biome: 'code_sanctuary',
  },
  frost_archon: {
    id: 'frost_archon',
    name: { fr: 'Archonte de Givre', en: 'Frost Archon' },
    title: { fr: 'Souverain de l’Abîme Glacial', en: 'Sovereign of the Glacial Abyss' },
    isBoss: true,
    baseHp: 940,
    attackDamage: 38,
    timerSeconds: 4.6,
    spawnIntervalMs: 1700,
    minLevel: 9,
    primaryColor: '#0284c7',
    secondaryColor: '#0c4a6e',
    glowColor: '#7dd3fc',
    rewardXp: 820,
    rewardGold: 560,
    rewardInk: 155,
    biome: 'glacier',
  },
  ink_titan: {
    id: 'ink_titan',
    name: { fr: 'Titan d’Encre', en: 'Ink Titan' },
    title: { fr: 'Colosse de la Citadelle', en: 'Citadel Colossus' },
    isBoss: true,
    baseHp: 1120,
    attackDamage: 44,
    timerSeconds: 4.4,
    spawnIntervalMs: 1600,
    minLevel: 12,
    primaryColor: '#1e1b4b',
    secondaryColor: '#3b0764',
    glowColor: '#f472b6',
    rewardXp: 1150,
    rewardGold: 780,
    rewardInk: 220,
    biome: 'citadel',
  },
};

export const BOSS_LIST: EnemyId[] = [
  'stone_golem',
  'number_lich',
  'obsidian_dragon',
  'frost_archon',
  'ink_titan',
];

export const ALL_ENEMY_IDS: EnemyId[] = Object.keys(ENEMIES) as EnemyId[];

export const RELICS: Record<RelicEffectKey, RelicDef> = {
  long_word_crit: {
    id: 'long_word_crit',
    name: { fr: 'Plume Acérée', en: 'Sharp Quill' },
    desc: { fr: '+40% dégâts sur les mots de 7+ lettres.', en: '+40% damage on words with 7+ chars.' },
    rarity: 'common',
    icon: 'Feather',
    color: '#fbbf24',
  },
  combo_heal: {
    id: 'combo_heal',
    name: { fr: 'Fiole de Rythme', en: 'Rhythm Vial' },
    desc: { fr: 'Soigne 8 PV tous les 8 mots en combo.', en: 'Heals 8 HP every 8 combo words.' },
    rarity: 'rare',
    icon: 'Heart',
    color: '#f43f5e',
  },
  burn_dot: {
    id: 'burn_dot',
    name: { fr: 'Cendre Ardente', en: 'Searing Ash' },
    desc: { fr: 'Chaque critique ajoute +12 dégâts bonus.', en: 'Every crit deals +12 bonus burn damage.' },
    rarity: 'rare',
    icon: 'Flame',
    color: '#f97316',
  },
  extra_time: {
    id: 'extra_time',
    name: { fr: 'Sablier Runique', en: 'Rune Hourglass' },
    desc: { fr: '+1.6s sur le chrono de chaque mot.', en: '+1.6s to every word timer.' },
    rarity: 'common',
    icon: 'Hourglass',
    color: '#38bdf8',
  },
  double_hit_5: {
    id: 'double_hit_5',
    name: { fr: 'Écho Jumeau', en: 'Twin Echo' },
    desc: { fr: '1 mot sur 5 frappe deux fois.', en: 'Every 5th word strikes twice.' },
    rarity: 'epic',
    icon: 'Sparkles',
    color: '#c084fc',
  },
  room_shield: {
    id: 'room_shield',
    name: { fr: 'Cachet d’Égide', en: 'Aegis Seal' },
    desc: { fr: '+25 Bouclier au début de chaque salle.', en: '+25 Shield at the start of every room.' },
    rarity: 'common',
    icon: 'Shield',
    color: '#60a5fa',
  },
  mistake_forgiveness: {
    id: 'mistake_forgiveness',
    name: { fr: 'Gomme Astrale', en: 'Astral Eraser' },
    desc: { fr: 'La 1ère erreur par salle ne casse pas le combo.', en: 'First mistake per room keeps your combo.' },
    rarity: 'rare',
    icon: 'RotateCcw',
    color: '#2dd4bf',
  },
  gold_boost: {
    id: 'gold_boost',
    name: { fr: 'Bourse Dorée', en: 'Gilded Pouch' },
    desc: { fr: '+35% Or gagné à la fin du run.', en: '+35% Gold earned at the end of the run.' },
    rarity: 'common',
    icon: 'Coins',
    color: '#eab308',
  },
  spell_charge: {
    id: 'spell_charge',
    name: { fr: 'Cristal de Mana', en: 'Mana Crystal' },
    desc: { fr: '+45% charge de Sort de Classe.', en: '+45% Class Spell charge rate.' },
    rarity: 'rare',
    icon: 'Zap',
    color: '#a855f7',
  },
  speed_damage: {
    id: 'speed_damage',
    name: { fr: 'Gantelet Véloce', en: 'Swift Gauntlet' },
    desc: { fr: '+25% dégâts au-dessus de 45 WPM.', en: '+25% damage while above 45 WPM.' },
    rarity: 'epic',
    icon: 'Wind',
    color: '#22d3ee',
  },
  first_strike: {
    id: 'first_strike',
    name: { fr: 'Initiative', en: 'First Strike' },
    desc: { fr: 'Le 1er mot de chaque salle inflige x2.5.', en: 'First word of each room deals x2.5.' },
    rarity: 'common',
    icon: 'Sword',
    color: '#fb7185',
  },
  arcane_echo: {
    id: 'arcane_echo',
    name: { fr: 'Grimoire Vivant', en: 'Living Grimoire' },
    desc: { fr: 'Lancer un sort soigne aussi +15 PV.', en: 'Casting a spell also heals +15 HP.' },
    rarity: 'epic',
    icon: 'BookOpen',
    color: '#34d399',
  },
  chain_lightning: {
    id: 'chain_lightning',
    name: { fr: 'Foudre en Chaîne', en: 'Chain Lightning' },
    desc: { fr: 'Tous les 3 mots, inflige +28 dégâts foudre.', en: 'Every 3rd word deals +28 lightning dmg.' },
    rarity: 'epic',
    icon: 'Zap',
    color: '#38bdf8',
  },
  ink_vampire: {
    id: 'ink_vampire',
    name: { fr: 'Vampire d’Encre', en: 'Ink Vampire' },
    desc: { fr: 'Vaincre un ennemi soigne +20 PV.', en: 'Defeating an enemy restores +20 HP.' },
    rarity: 'rare',
    icon: 'Heart',
    color: '#f472b6',
  },
  phoenix_heart: {
    id: 'phoenix_heart',
    name: { fr: 'Cœur de Phénix', en: 'Phoenix Heart' },
    desc: { fr: 'Vous ressuscite à 50% PV une fois par run.', en: 'Revive at 50% HP once per run.' },
    rarity: 'epic',
    icon: 'Flame',
    color: '#fb923c',
  },
  chronos_grace: {
    id: 'chronos_grace',
    name: { fr: 'Grâce de Chronos', en: 'Chronos Grace' },
    desc: { fr: 'Les mots de sort figent aussi le temps 2.5s.', en: 'Spell words also freeze timers for 2.5s.' },
    rarity: 'rare',
    icon: 'Hourglass',
    color: '#22d3ee',
  },
  double_spell: {
    id: 'double_spell',
    name: { fr: 'Sceau Gémeau', en: 'Twin Sigil' },
    desc: { fr: 'Vos Sorts de Classe infligent +55% dégâts.', en: 'Your Class Spells deal +55% damage.' },
    rarity: 'epic',
    icon: 'Sparkles',
    color: '#e879f9',
  },
  frost_armor: {
    id: 'frost_armor',
    name: { fr: 'Armure de Givre', en: 'Frost Armor' },
    desc: { fr: '+12 Bouclier tous les 6 mots tapés.', en: '+12 Shield every 6 words typed.' },
    rarity: 'common',
    icon: 'Shield',
    color: '#7dd3fc',
  },
  treasure_hunter: {
    id: 'treasure_hunter',
    name: { fr: 'Chasseur de Trésors', en: 'Treasure Hunter' },
    desc: { fr: '+40% Éclats d’Encre gagnés en fin de run.', en: '+40% Ink Shards earned per run.' },
    rarity: 'rare',
    icon: 'Coins',
    color: '#c084fc',
  },
  blood_frenzy: {
    id: 'blood_frenzy',
    name: { fr: 'Frénésie Sanglante', en: 'Blood Frenzy' },
    desc: { fr: '+3% dégâts par pile de combo (max +60%).', en: '+3% damage per combo stack (max +60%).' },
    rarity: 'epic',
    icon: 'Flame',
    color: '#ef4444',
  },
};

export const RELIC_KEYS: RelicEffectKey[] = Object.keys(RELICS) as RelicEffectKey[];

export const RELIC_SETS: RelicSetDef[] = [
  {
    id: 'set_blade',
    name: { fr: 'Lame d’Obsidienne', en: 'Obsidian Blade' },
    bonusLabel: { fr: '+5% Dégâts de base', en: '+5% Base Damage' },
    relics: ['long_word_crit', 'double_hit_5', 'first_strike', 'speed_damage', 'blood_frenzy'],
    color: '#c9444c',
  },
  {
    id: 'set_aegis',
    name: { fr: 'Égide du Sanctuaire', en: 'Sanctuary Aegis' },
    bonusLabel: { fr: '+15 PV max • +10 Bouclier', en: '+15 Max HP • +10 Shield' },
    relics: ['combo_heal', 'room_shield', 'mistake_forgiveness', 'frost_armor', 'phoenix_heart'],
    color: '#3fa37a',
  },
  {
    id: 'set_arcane',
    name: { fr: 'Arcanes du Scribe', en: 'Scribe’s Arcana' },
    bonusLabel: { fr: '+10% Charge Sort • +0.5s chrono', en: '+10% Spell Charge • +0.5s timer' },
    relics: ['burn_dot', 'extra_time', 'spell_charge', 'arcane_echo', 'chain_lightning'],
    color: '#8b6fd6',
  },
  {
    id: 'set_fortune',
    name: { fr: 'Fortune Dorée', en: 'Gilded Fortune' },
    bonusLabel: { fr: '+12% Or • +12% Encre', en: '+12% Gold • +12% Ink' },
    relics: ['gold_boost', 'ink_vampire', 'chronos_grace', 'double_spell', 'treasure_hunter'],
    color: '#d9a441',
  },
];

export function getDiscoveredRelicCount(discovered: Record<string, number>): number {
  return RELIC_KEYS.filter((k) => (discovered[k] ?? 0) > 0).length;
}

export function getCompletedRelicSets(discovered: Record<string, number>): RelicSetId[] {
  return RELIC_SETS.filter((set) => set.relics.every((r) => (discovered[r] ?? 0) > 0)).map(
    (set) => set.id
  );
}

export function computeCollectionScore(params: {
  discoveredRelics: Record<string, number>;
  claimedAchievements: number;
  enemyKills: Record<string, number>;
  masteryMap: Record<string, number>;
  ownedNonFreeItems: number;
}): number {
  const discoveredCount = getDiscoveredRelicCount(params.discoveredRelics);
  const completedSets = getCompletedRelicSets(params.discoveredRelics).length;
  const uniqueBestiaryKills = ALL_ENEMY_IDS.filter((id) => (params.enemyKills[id] ?? 0) > 0).length;
  const totalMasteryStars = Object.values(params.masteryMap ?? {}).reduce(
    (sum, tier) => sum + (tier || 0),
    0
  );
  return (
    discoveredCount * 25 +
    completedSets * 100 +
    params.claimedAchievements * 30 +
    uniqueBestiaryKills * 20 +
    totalMasteryStars * 15 +
    params.ownedNonFreeItems * 10
  );
}

export const DAILY_CHECKIN_REWARDS: DailyCheckinRewardDef[] = [
  { day: 1, gold: 120, ink: 25, xp: 0, label: { fr: 'Offrande de l’Aube', en: 'Dawn Offering' } },
  { day: 2, gold: 180, ink: 40, xp: 0, label: { fr: 'Encre Scellée', en: 'Sealed Ink' } },
  { day: 3, gold: 240, ink: 60, xp: 200, label: { fr: 'Savoir Runique', en: 'Runic Lore' } },
  { day: 4, gold: 320, ink: 80, xp: 0, label: { fr: 'Trésor du Camp', en: 'Camp Tribute' } },
  { day: 5, gold: 400, ink: 110, xp: 350, label: { fr: 'Faveur du Laiton', en: 'Brass Favor' } },
  { day: 6, gold: 520, ink: 150, xp: 0, label: { fr: 'Relique Mineure', en: 'Lesser Seal' } },
  {
    day: 7,
    gold: 800,
    ink: 240,
    xp: 600,
    guaranteedRelic: true,
    label: { fr: 'Coffre du Grimoire', en: 'Grimoire Chest' },
  },
];

export const STORY_QUESTS: QuestDef[] = [
  // --- CHAPTER I: Awakening of the Scribe ---
  {
    id: 'quest_forgeron',
    chapter: 1,
    name: { fr: 'Aider le Forgeron', en: 'Help the Blacksmith' },
    desc: {
      fr: 'La quête originale : forgez les lames au rythme de l’enclume avant que le feu ne meure.',
      en: 'The original quest: hammer glowing blades before the forge fire fades.',
    },
    minLevel: 1,
    biome: 'forest',
    enemyId: 'goblin',
    words: {
      fr: ['forge', 'feu', 'fer', 'chaud', 'marteau', 'enclume', 'taper', 'vite', 'rouge', 'acier', 'braise', 'lame'],
      en: ['forge', 'fire', 'iron', 'hot', 'hammer', 'anvil', 'strike', 'fast', 'red', 'steel', 'ember', 'blade'],
    },
    rewardXp: 110,
    rewardGold: 75,
    rewardInk: 16,
    lootItemKey: 'title_fast',
  },
  {
    id: 'quest_parchemin',
    chapter: 1,
    name: { fr: 'Le Parchemin Ancien', en: 'The Ancient Scroll' },
    desc: {
      fr: 'Aidez l’archiviste à déchiffrer un manuscrit royal rempli de ponctuation.',
      en: 'Help the archivist decipher a royal scroll filled with punctuation.',
    },
    minLevel: 2,
    biome: 'cavern',
    enemyId: 'skeleton',
    words: {
      fr: ['il,', 'était', 'une', 'fois.', 'le', 'roi', 'dit:', '"silence!"', 'la', 'reine;', 'répondit.', 'enfin!'],
      en: ['once,', 'upon', 'a', 'time.', 'the', 'king', 'said:', '"silence!"', 'queen;', 'replied.', 'dawn!', 'rise,'],
    },
    rewardXp: 160,
    rewardGold: 110,
    rewardInk: 24,
  },
  {
    id: 'quest_rune_gate',
    chapter: 1,
    name: { fr: 'Les Portes Runiques', en: 'The Rune Gates' },
    desc: {
      fr: 'Récitez les glyphes de la forêt pour sceller le portail des spectres.',
      en: 'Recite the forest glyphs to seal away the wraith portal.',
    },
    minLevel: 3,
    biome: 'forest',
    enemyId: 'wraith',
    words: {
      fr: ['rune', 'portail', 'ombre', 'lumière', 'sceller', 'garde', 'esprit', 'nuit', 'étoile', 'clarté', 'cycle', 'voile'],
      en: ['rune', 'portal', 'shadow', 'light', 'seal', 'guard', 'spirit', 'night', 'star', 'clear', 'cycle', 'veil'],
    },
    rewardXp: 210,
    rewardGold: 135,
    rewardInk: 30,
  },
  {
    id: 'quest_caldera_math',
    chapter: 1,
    name: { fr: 'Alchimie Volcanique', en: 'Volcanic Alchemy' },
    desc: {
      fr: 'Stabilisez les dosages du volcan avant l’éruption finale.',
      en: 'Stabilize the volcanic ratios before the final eruption.',
    },
    minLevel: 4,
    biome: 'volcano',
    enemyId: 'ember_elemental',
    words: {
      fr: ['314', '42%', 'temp:99', '1024', 'feu+7', 'lave:88', '2026', 'x3', 'lv10', '999', '512', '808'],
      en: ['314', '42%', 'temp:99', '1024', 'fire+7', 'lava:88', '2026', 'x3', 'lv10', '999', '512', '808'],
    },
    rewardXp: 260,
    rewardGold: 170,
    rewardInk: 38,
    lootItemKey: 'aura_flame',
  },
  {
    id: 'quest_compiler',
    chapter: 1,
    name: { fr: 'Le Compilateur Perdu', en: 'The Lost Compiler' },
    desc: {
      fr: 'Réparez les incantations de code qui protègent le Sanctuaire.',
      en: 'Repair the ancient code incantations shielding the Sanctuary.',
    },
    minLevel: 5,
    biome: 'code_sanctuary',
    enemyId: 'skeleton',
    words: {
      fr: ['const', 'async', 'await', 'return', 'import', 'export', 'map()', 'try', 'catch', '=>', '===', 'build'],
      en: ['const', 'async', 'await', 'return', 'import', 'export', 'map()', 'try', 'catch', '=>', '===', 'build'],
    },
    rewardXp: 320,
    rewardGold: 220,
    rewardInk: 48,
  },
  {
    id: 'quest_golem_awakens',
    chapter: 1,
    name: { fr: 'Le Colosse de la Clairière', en: 'Colossus of the Glade' },
    desc: {
      fr: 'Affrontez une avant-garde suivie du Golem de Pierre pour clore le Chapitre I.',
      en: 'Defeat the vanguard and the Stone Golem to complete Chapter I.',
    },
    minLevel: 6,
    biome: 'forest',
    enemyId: 'stone_golem',
    rooms: ['goblin', 'stone_golem'],
    words: {
      fr: ['roche', 'pierre', 'trembler', 'foudre', 'marteau', 'briser', 'golem', 'victoire', 'enclume', 'rune', 'acier', 'gardien'],
      en: ['rock', 'stone', 'tremble', 'thunder', 'hammer', 'shatter', 'golem', 'victory', 'anvil', 'rune', 'steel', 'warden'],
    },
    rewardXp: 420,
    rewardGold: 280,
    rewardInk: 65,
    lootItemKey: 'title_golem_slayer',
  },

  // --- CHAPTER II: Elemental Trials ---
  {
    id: 'quest_ch2_echoes',
    chapter: 2,
    name: { fr: 'Échos d’Améthyste', en: 'Amethyst Echoes' },
    desc: {
      fr: 'Des spectres multiplient la ponctuation dans les profondeurs des cavernes.',
      en: 'Wraiths unleash rapid punctuation waves inside the deep caverns.',
    },
    minLevel: 7,
    biome: 'cavern',
    enemyId: 'wraith',
    rooms: ['skeleton', 'wraith'],
    words: {
      fr: ['halte!', 'qui?', 'là:', 'ombre;', 'écho,', 'fuis!', 'cristal.', '"vite!"', '(cache)', 'lune:', 'nuit;', 'aube!'],
      en: ['halt!', 'who?', 'there:', 'shadow;', 'echo,', 'run!', 'crystal.', '"fast!"', '(hide)', 'moon:', 'night;', 'dawn!'],
    },
    rewardXp: 480,
    rewardGold: 320,
    rewardInk: 75,
  },
  {
    id: 'quest_ch2_forge_heart',
    chapter: 2,
    name: { fr: 'Le Cœur de la Caldeira', en: 'Heart of the Caldera' },
    desc: {
      fr: 'Purifiez les gardiens ardents qui menacent de consumer la Forge.',
      en: 'Purge the molten guardians threatening to consume the Forge.',
    },
    minLevel: 8,
    biome: 'volcano',
    enemyId: 'number_lich',
    rooms: ['ember_elemental', 'number_lich'],
    words: {
      fr: ['2048', '777', 'atk+99', 'lv15', '3.141', '500%', 'crit80', 'magma', 'braise', 'cendre', '0xFF', '1337'],
      en: ['2048', '777', 'atk+99', 'lv15', '3.141', '500%', 'crit80', 'magma', 'ember', 'ash', '0xFF', '1337'],
    },
    rewardXp: 560,
    rewardGold: 380,
    rewardInk: 90,
  },
  {
    id: 'quest_ch2_frost_gate',
    chapter: 2,
    name: { fr: 'Les Portes de Givre', en: 'Gates of Frost' },
    desc: {
      fr: 'Brisez le sceau de glace avec des incantations longues et précises.',
      en: 'Shatter the ice seal using long, precise incantations.',
    },
    minLevel: 9,
    biome: 'glacier',
    enemyId: 'wraith',
    rooms: ['skeleton', 'wraith'],
    words: {
      fr: ['incantation', 'cristallin', 'avalanche', 'stalactite', 'constellation', 'prophétie', 'labyrinthique', 'glaciaire', 'givre-éternel', 'brise-glace'],
      en: ['incantation', 'crystalline', 'avalanche', 'stalactite', 'constellation', 'prophecy', 'labyrinthine', 'glacial', 'frost-eternal', 'ice-breaker'],
    },
    rewardXp: 640,
    rewardGold: 430,
    rewardInk: 105,
    lootItemKey: 'aura_frost',
  },
  {
    id: 'quest_ch2_syntax_war',
    chapter: 2,
    name: { fr: 'Guerre des Compilateurs', en: 'Compiler War' },
    desc: {
      fr: 'Défendez le Sanctuaire du Code contre une tempête d’instructions corrompues.',
      en: 'Defend the Code Sanctuary against a storm of corrupted instructions.',
    },
    minLevel: 10,
    biome: 'code_sanctuary',
    enemyId: 'wraith',
    rooms: ['skeleton', 'ember_elemental', 'wraith'],
    words: {
      fr: ['interface', 'extends', 'reduce()', 'filter()', 'useFrame', 'useEffect', 'schema', 'index', 'await', '=>', '===', 'export'],
      en: ['interface', 'extends', 'reduce()', 'filter()', 'useFrame', 'useEffect', 'schema', 'index', 'await', '=>', '===', 'export'],
    },
    rewardXp: 720,
    rewardGold: 480,
    rewardInk: 118,
  },
  {
    id: 'quest_ch2_dragon_lair',
    chapter: 2,
    name: { fr: 'L’Éveil du Dragon', en: 'Awakening the Dragon' },
    desc: {
      fr: 'Terrassez le Dragon d’Obsidienne et son escorte pour revendiquer son trésor.',
      en: 'Slay the Obsidian Dragon and its escort to claim its hoard.',
    },
    minLevel: 11,
    biome: 'code_sanctuary',
    enemyId: 'obsidian_dragon',
    rooms: ['wraith', 'obsidian_dragon'],
    words: {
      fr: ['dragon', 'obsidienne', 'sanctuaire', 'flamme', 'eternel', 'couronne', 'destin', 'glorieux', 'foudre', 'abîme', 'victoire', 'légende'],
      en: ['dragon', 'obsidian', 'sanctuary', 'flame', 'eternal', 'crown', 'destiny', 'glorious', 'thunder', 'abyss', 'victory', 'legend'],
    },
    rewardXp: 840,
    rewardGold: 560,
    rewardInk: 140,
    lootItemKey: 'title_dragon_tamer',
  },
  {
    id: 'quest_ch2_archon',
    chapter: 2,
    name: { fr: 'Chute de l’Archonte', en: 'Fall of the Archon' },
    desc: {
      fr: 'Le climax du Chapitre II : affrontez l’Archonte de Givre dans son abîme.',
      en: 'Chapter II climax: confront the Frost Archon inside the abyss.',
    },
    minLevel: 12,
    biome: 'glacier',
    enemyId: 'frost_archon',
    rooms: ['wraith', 'frost_archon'],
    words: {
      fr: ['tempête-bleue', 'coeur-de-givre', 'métamorphose', 'impénétrable', 'éternité', 'invincible', 'apocalypse', 'clairvoyance', 'splendeur', 'archimage'],
      en: ['blue-tempest', 'frost-heart', 'metamorphosis', 'impenetrable', 'eternity', 'invincible', 'apocalypse', 'clairvoyance', 'splendor', 'archmage'],
    },
    rewardXp: 980,
    rewardGold: 660,
    rewardInk: 165,
    lootItemKey: 'title_archon_slayer',
  },

  // --- CHAPTER III: Ascension of the Citadel ---
  {
    id: 'quest_ch3_chronicles',
    chapter: 3,
    name: { fr: 'Chroniques Oubliées', en: 'Forgotten Chronicles' },
    desc: {
      fr: 'Récitez les récits des anciens maîtres sous la pression des gardes.',
      en: 'Recite the tales of ancient masters under relentless assault.',
    },
    minLevel: 13,
    biome: 'citadel',
    enemyId: 'skeleton',
    rooms: ['skeleton', 'wraith'],
    words: {
      fr: ['chaque', 'lettre', 'forgée', 'avec', 'précision', 'devient', 'un', 'sort', 'invincible.', 'combo', 'parfait', 'sanctuaire'],
      en: ['every', 'keystroke', 'forged', 'with', 'precision', 'becomes', 'an', 'unstoppable', 'spell.', 'flawless', 'rhythm', 'sanctuary'],
    },
    rewardXp: 1120,
    rewardGold: 760,
    rewardInk: 190,
  },
  {
    id: 'quest_ch3_dual_guardians',
    chapter: 3,
    name: { fr: 'Les Gardiens Jumeaux', en: 'Twin Guardians' },
    desc: {
      fr: 'Enchaînez le Golem de Pierre et la Liche des Chiffres sans répit !',
      en: 'Defeat the Stone Golem and Number Lich back to back!',
    },
    minLevel: 14,
    biome: 'volcano',
    enemyId: 'number_lich',
    rooms: ['stone_golem', 'number_lich'],
    words: {
      fr: ['314', '2026', 'pierre', 'lave', 'crit+50', 'enclume', 'marteau', '999', '1024', 'foudre', 'cendre', 'victoire'],
      en: ['314', '2026', 'stone', 'lava', 'crit+50', 'anvil', 'hammer', '999', '1024', 'thunder', 'ash', 'victory'],
    },
    rewardXp: 1300,
    rewardGold: 880,
    rewardInk: 220,
  },
  {
    id: 'quest_ch3_ice_and_fire',
    chapter: 3,
    name: { fr: 'Givre et Obsidienne', en: 'Frost and Obsidian' },
    desc: {
      fr: 'Deux souverains légendaires gardent la dernière marche de la Citadelle.',
      en: 'Two legendary sovereigns guard the final stair of the Citadel.',
    },
    minLevel: 16,
    biome: 'glacier',
    enemyId: 'obsidian_dragon',
    rooms: ['frost_archon', 'obsidian_dragon'],
    words: {
      fr: ['constellation', 'obsidienne', 'archimage', 'incantation', 'crépuscule', 'sanctuaire', 'impénétrable', 'éternité', 'glaciaire', 'légende'],
      en: ['constellation', 'obsidian', 'archmage', 'incantation', 'twilight', 'sanctuary', 'impenetrable', 'eternity', 'glacial', 'legend'],
    },
    rewardXp: 1550,
    rewardGold: 1050,
    rewardInk: 265,
  },
  {
    id: 'quest_ch3_titan_trial',
    chapter: 3,
    name: { fr: 'L’Épreuve du Titan', en: 'Trial of the Titan' },
    desc: {
      fr: 'Terrassez le Titan d’Encre en duel singulier au sommet du monde.',
      en: 'Defeat the Ink Titan in single combat atop the realm.',
    },
    minLevel: 17,
    biome: 'citadel',
    enemyId: 'ink_titan',
    rooms: ['ember_elemental', 'ink_titan'],
    words: {
      fr: ['celui', 'qui', 'maîtrise', 'son', 'clavier', 'ne', 'craint', 'ni', 'golem', 'ni', 'dragon', 'titan.'],
      en: ['one', 'who', 'masters', 'the', 'keyboard', 'fears', 'neither', 'golem', 'nor', 'dragon', 'nor', 'titan.'],
    },
    rewardXp: 1850,
    rewardGold: 1280,
    rewardInk: 320,
    lootItemKey: 'title_titan_hunter',
  },
  {
    id: 'quest_ch3_grand_gauntlet',
    chapter: 3,
    name: { fr: 'Le Grand Tournoi', en: 'The Grand Gauntlet' },
    desc: {
      fr: 'Affrontez 3 Boss consécutifs : Dragon, Archonte et Titan !',
      en: 'Face 3 consecutive Bosses: Dragon, Archon, and Titan!',
    },
    minLevel: 18,
    biome: 'citadel',
    enemyId: 'ink_titan',
    rooms: ['obsidian_dragon', 'frost_archon', 'ink_titan'],
    words: {
      fr: ['ascension', 'renaissance', 'inexpugnable', 'catastrophe', 'prophétie', 'triomphant', 'sanctuaire', 'excalibur', 'cataclysme', 'légendaire'],
      en: ['ascension', 'rebirth', 'unbreakable', 'catastrophe', 'prophecy', 'triumphant', 'sanctuary', 'excalibur', 'cataclysm', 'legendary'],
    },
    rewardXp: 2400,
    rewardGold: 1700,
    rewardInk: 450,
    lootItemKey: 'weapon_ascended',
  },
  {
    id: 'quest_ch3_eternal_scribe',
    chapter: 3,
    name: { fr: 'Le Scribe Éternel', en: 'The Eternal Scribe' },
    desc: {
      fr: 'L’ultime défi de l’Histoire : prouvez que votre nom mérite l’immortalité.',
      en: 'The final story trial: prove your name belongs in eternity.',
    },
    minLevel: 20,
    biome: 'citadel',
    enemyId: 'ink_titan',
    rooms: ['number_lich', 'frost_archon', 'obsidian_dragon', 'ink_titan'],
    words: {
      fr: ['éternité', 'souffrance', 'triomphant', 'invincible', 'phosphorescent', 'résonance', 'harmonie', 'splendeur', 'vertigineux', 'immortel'],
      en: ['eternity', 'endurance', 'triumphant', 'invincible', 'phosphorescent', 'resonance', 'harmony', 'splendor', 'vertiginous', 'immortal'],
    },
    rewardXp: 3500,
    rewardGold: 2600,
    rewardInk: 700,
    lootItemKey: 'title_ascended',
  },
];

export const SHOP_ITEMS: ShopItemDef[] = [
  // Weapons (with real RPG stats!)
  {
    key: 'starter',
    category: 'weapon',
    name: { fr: 'Arme d’Apprenti', en: 'Apprentice Gear' },
    desc: { fr: 'Équipement de base fidèle au combat.', en: 'Reliable starter combat gear.' },
    costGold: 0,
    costInk: 0,
    rarity: 'common',
    color: '#94a3b8',
    value: 'starter',
    free: true,
    bonusDamage: 0,
    bonusCrit: 0,
  },
  {
    key: 'weapon_ember',
    category: 'weapon',
    name: { fr: 'Lame de Braise', en: 'Ember Blade' },
    desc: { fr: '+8 DMG • +0.1x Crit. Incandescente en 3D.', en: '+8 DMG • +0.1x Crit. Glowing in 3D.' },
    costGold: 180,
    costInk: 25,
    rarity: 'rare',
    color: '#f97316',
    value: 'ember',
    bonusDamage: 8,
    bonusCrit: 0.1,
  },
  {
    key: 'weapon_astral',
    category: 'weapon',
    name: { fr: 'Armement Astral', en: 'Astral Armament' },
    desc: { fr: '+16 DMG • +0.2x Crit. Énergie stellaire.', en: '+16 DMG • +0.2x Crit. Starlight power.' },
    costGold: 320,
    costInk: 55,
    rarity: 'epic',
    color: '#22d3ee',
    value: 'astral',
    bonusDamage: 16,
    bonusCrit: 0.2,
  },
  {
    key: 'weapon_frost',
    category: 'weapon',
    name: { fr: 'Faux de Givre', en: 'Frost Reaper' },
    desc: { fr: '+24 DMG • +0.25x Crit. Forgée dans la glace.', en: '+24 DMG • +0.25x Crit. Ice-forged edge.' },
    costGold: 480,
    costInk: 85,
    rarity: 'epic',
    color: '#7dd3fc',
    value: 'frost',
    bonusDamage: 24,
    bonusCrit: 0.25,
  },
  {
    key: 'weapon_gold',
    category: 'weapon',
    name: { fr: 'Relique Solaire', en: 'Solar Relic' },
    desc: { fr: '+34 DMG • +0.3x Crit. Or sacré pur.', en: '+34 DMG • +0.3x Crit. Pure sacred gold.' },
    costGold: 620,
    costInk: 110,
    rarity: 'legendary',
    color: '#fbbf24',
    value: 'solar',
    bonusDamage: 34,
    bonusCrit: 0.3,
  },
  {
    key: 'weapon_void',
    category: 'weapon',
    name: { fr: 'Lame du Vide', en: 'Voidblade' },
    desc: { fr: '+46 DMG • +0.4x Crit. Encre cosmique du Titan.', en: '+46 DMG • +0.4x Crit. Cosmic Titan ink.' },
    costGold: 880,
    costInk: 160,
    rarity: 'legendary',
    color: '#e879f9',
    value: 'void',
    bonusDamage: 46,
    bonusCrit: 0.4,
  },
  {
    key: 'weapon_ascended',
    category: 'weapon',
    name: { fr: 'Épée Transcendée', en: 'Ascended Greatsword' },
    desc: { fr: '+65 DMG • +0.55x Crit. Relique ultime.', en: '+65 DMG • +0.55x Crit. Ultimate relic.' },
    costGold: 1600,
    costInk: 320,
    rarity: 'legendary',
    color: '#fde047',
    value: 'ascended',
    bonusDamage: 65,
    bonusCrit: 0.55,
  },
  // Auras (with real RPG stats!)
  {
    key: 'aura_none',
    category: 'aura',
    name: { fr: 'Aucune Aura', en: 'No Aura' },
    desc: { fr: 'Style sobre sans particules autour du héros.', en: 'Clean look without orbiting particles.' },
    costGold: 0,
    costInk: 0,
    rarity: 'common',
    color: '#64748b',
    value: 'none',
    free: true,
  },
  {
    key: 'aura_flame',
    category: 'aura',
    name: { fr: 'Aura Enflammée', en: 'Flame Aura' },
    desc: { fr: '+15 PV • +6 DMG. Braises 3D en orbite.', en: '+15 HP • +6 DMG. Orbiting 3D embers.' },
    costGold: 0,
    costInk: 0,
    rarity: 'rare',
    color: '#fb923c',
    value: 'flame',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Volcan, Liche des Chiffres & Donjon du Jour',
      en: 'Volcano Expedition, Number Lich & Daily Run',
    },
    bonusHp: 15,
    bonusDamage: 6,
  },
  {
    key: 'aura_emerald',
    category: 'aura',
    name: { fr: 'Aura Émeraude', en: 'Emerald Aura' },
    desc: { fr: '+30 PV • +15% Or. Lucioles runiques.', en: '+30 HP • +15% Gold. Runic fireflies.' },
    costGold: 0,
    costInk: 0,
    rarity: 'rare',
    color: '#34d399',
    value: 'emerald',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Forêt, Donjon du Jour & Tour Infinie',
      en: 'Forest Expedition, Daily Run & Endless Spire',
    },
    bonusHp: 30,
    bonusGoldMult: 0.15,
  },
  {
    key: 'aura_frost',
    category: 'aura',
    name: { fr: 'Aura Glaciale', en: 'Glacial Aura' },
    desc: { fr: '+25 Bouclier départ • +15 PV.', en: '+25 Start Shield • +15 HP.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#7dd3fc',
    value: 'frost',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Glacier, Archonte de Givre, Quête Ch. II & Raids Co-op',
      en: 'Glacier Expedition, Frost Archon, Ch. II Quest & Co-op Raids',
    },
    bonusShield: 25,
    bonusHp: 15,
  },
  {
    key: 'aura_stellar',
    category: 'aura',
    name: { fr: 'Aura Stellaire', en: 'Stellar Aura' },
    desc: { fr: '+20% XP • +4 Charge de Sort.', en: '+20% XP • +4 Spell Charge.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#a855f7',
    value: 'stellar',
    dropOnly: true,
    dropSource: {
      fr: 'Tour Infinie (Étage 3+), Boss T3+ & Raids Héroïque+',
      en: 'Endless Spire (Floor 3+), Tier 3+ Bosses & Heroic+ Raids',
    },
    bonusXpMult: 0.2,
    bonusSpellCharge: 4,
  },
  {
    key: 'aura_lightning',
    category: 'aura',
    name: { fr: 'Aura Foudre', en: 'Storm Aura' },
    desc: { fr: '+18 DMG • +6 Charge de Sort.', en: '+18 DMG • +6 Spell Charge.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#38bdf8',
    value: 'lightning',
    dropOnly: true,
    dropSource: {
      fr: 'Raids Co-op, Duel 1v1, Titan d’Encre & Expéditions T3+',
      en: 'Co-op Raids, 1v1 Duels, Ink Titan & Tier 3+ Expeditions',
    },
    bonusDamage: 18,
    bonusSpellCharge: 6,
  },
  {
    key: 'aura_relic_gold',
    category: 'aura',
    name: { fr: 'Aura du Reliquaire', en: 'Reliquary Aura' },
    desc: { fr: '+14 DMG • +15% Or • +15% XP. Succès 4 sets.', en: '+14 DMG • +15% Gold • +15% XP. 4-set reward.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#f0c869',
    value: 'relic_gold',
    dropOnly: true,
    achievementOnly: true,
    dropSource: {
      fr: 'Succès : Souverain du Reliquaire (4 sets de reliques)',
      en: 'Achievement: Reliquary Sovereign (all 4 relic sets)',
    },
    bonusDamage: 14,
    bonusGoldMult: 0.15,
    bonusXpMult: 0.15,
  },
  // Themes
  {
    key: 'theme_forest',
    category: 'theme',
    name: { fr: 'Thème Forêt', en: 'Forest Theme' },
    desc: { fr: 'Ambiance émeraude et ciel nocturne au Sanctuaire.', en: 'Emerald woodland night sky at the Sanctuary.' },
    costGold: 0,
    costInk: 0,
    rarity: 'common',
    color: '#34d399',
    value: 'forest',
    free: true,
  },
  {
    key: 'theme_cavern',
    category: 'theme',
    name: { fr: 'Thème Grotte', en: 'Cavern Theme' },
    desc: { fr: 'L’atmosphère améthyste héritée du jeu original.', en: 'The amethyst atmosphere from the original prototype.' },
    costGold: 0,
    costInk: 0,
    rarity: 'rare',
    color: '#a78bfa',
    value: 'cavern',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Cavernes & Golem de Pierre',
      en: 'Cavern Expedition & Stone Golem',
    },
  },
  {
    key: 'theme_volcano',
    category: 'theme',
    name: { fr: 'Thème Volcan', en: 'Volcano Theme' },
    desc: { fr: 'Ciel de braise et reflets ardents au Sanctuaire.', en: 'Ember sky and molten glow at the Sanctuary.' },
    costGold: 0,
    costInk: 0,
    rarity: 'rare',
    color: '#f97316',
    value: 'volcano',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Volcan & Liche des Chiffres',
      en: 'Volcano Expedition & Number Lich',
    },
  },
  {
    key: 'theme_code',
    category: 'theme',
    name: { fr: 'Thème Sanctuaire Cyber', en: 'Cyber Sanctuary Theme' },
    desc: { fr: 'Obsidienne bleutée et runes cyan futuristes.', en: 'Deep obsidian and glowing cyan runes.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#22d3ee',
    value: 'code_sanctuary',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Sanctuaire du Code & Dragon d’Obsidienne',
      en: 'Code Sanctuary Expedition & Obsidian Dragon',
    },
  },
  {
    key: 'theme_glacier',
    category: 'theme',
    name: { fr: 'Thème Glacier', en: 'Glacier Theme' },
    desc: { fr: 'Aurore boréale glacée autour de votre camp.', en: 'Frozen aurora glow around your camp.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#7dd3fc',
    value: 'glacier',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Glacier & Archonte de Givre',
      en: 'Glacier Expedition & Frost Archon',
    },
  },
  {
    key: 'theme_citadel',
    category: 'theme',
    name: { fr: 'Thème Citadelle', en: 'Citadel Theme' },
    desc: { fr: 'Cosmos violet et or de la Citadelle des Anciens.', en: 'Violet & gold cosmos of the Ancient Citadel.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#e879f9',
    value: 'citadel',
    dropOnly: true,
    dropSource: {
      fr: 'Expédition Citadelle, Titan d’Encre & Raids Co-op',
      en: 'Citadel Expedition, Ink Titan & Co-op Raids',
    },
  },
  // Titles
  {
    key: 'title_fast',
    category: 'title',
    name: { fr: 'Le Rapide', en: 'The Swift' },
    desc: { fr: 'Le titre légendaire du tout premier Typing Quest.', en: 'The classic title from the original Typing Quest.' },
    costGold: 0,
    costInk: 0,
    rarity: 'rare',
    color: '#fbbf24',
    value: 'Le Rapide',
    dropOnly: true,
    dropSource: {
      fr: 'Donjon du Jour, Duel 1v1 (55+ WPM) & Expéditions',
      en: 'Daily Run, 1v1 Duel (55+ WPM) & Expeditions',
    },
  },
  {
    key: 'title_golem_slayer',
    category: 'title',
    name: { fr: 'Pourfendeur de Golem', en: 'Golem Slayer' },
    desc: { fr: 'Porté par ceux qui brisent la pierre avec leurs doigts.', en: 'Worn by those who shatter stone with their keystrokes.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#94a3b8',
    value: 'Pourfendeur de Golem',
    dropOnly: true,
    dropSource: {
      fr: 'Golem de Pierre (Boss, Cavernes & Raid Co-op)',
      en: 'Stone Golem (Boss, Cavern & Co-op Raid)',
    },
  },
  {
    key: 'title_dragon_tamer',
    category: 'title',
    name: { fr: 'Fléau du Dragon', en: 'Dragonbane' },
    desc: { fr: 'Marque des champions du Sanctuaire du Code.', en: 'Mark of champions of the Code Sanctuary.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#22d3ee',
    value: 'Fléau du Dragon',
    dropOnly: true,
    dropSource: {
      fr: 'Dragon d’Obsidienne (Boss, Quête & Raid Co-op)',
      en: 'Obsidian Dragon (Boss, Quest & Co-op Raid)',
    },
  },
  {
    key: 'title_archon_slayer',
    category: 'title',
    name: { fr: 'Briseur de Givre', en: 'Frostbreaker' },
    desc: { fr: 'Vainqueur de l’Archonte de Givre.', en: 'Vanquisher of the Frost Archon.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#7dd3fc',
    value: 'Briseur de Givre',
    dropOnly: true,
    dropSource: {
      fr: 'Archonte de Givre (Boss, Quête & Raid Co-op)',
      en: 'Frost Archon (Boss, Quest & Co-op Raid)',
    },
  },
  {
    key: 'title_titan_hunter',
    category: 'title',
    name: { fr: 'Chasseur de Titan', en: 'Titan Hunter' },
    desc: { fr: 'Décerné aux héros défiant le Titan d’Encre.', en: 'Awarded to heroes challenging the Ink Titan.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#f472b6',
    value: 'Chasseur de Titan',
    dropOnly: true,
    dropSource: {
      fr: 'Titan Hebdomadaire, Titan d’Encre & Quête Ch. III',
      en: 'Weekly Titan, Ink Titan & Ch. III Quest',
    },
  },
  {
    key: 'title_spire_lord',
    category: 'title',
    name: { fr: 'Seigneur de la Tour', en: 'Spire Lord' },
    desc: { fr: 'Maître des étages supérieurs de la Tour Infinie.', en: 'Master of the upper Endless Spire floors.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#fbbf24',
    value: 'Seigneur de la Tour',
    dropOnly: true,
    dropSource: {
      fr: 'Tour Infinie (Palier Étage 30 ou butin Étage 15+)',
      en: 'Endless Spire (Floor 30 Milestone or Floor 15+ drop)',
    },
  },
  {
    key: 'title_ascended',
    category: 'title',
    name: { fr: 'L’Ascendant', en: 'The Ascended' },
    desc: { fr: 'Transcendance ultime au-delà des cycles.', en: 'Ultimate transcendence beyond the cycles.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#fde047',
    value: 'L’Ascendant',
    dropOnly: true,
    dropSource: {
      fr: 'Ascension ★1, Quête finale Ch. III ou Boss Tier 5',
      en: 'Ascension ★1, Ch. III Finale or Tier 5 Boss',
    },
  },
  {
    key: 'title_relic_keeper',
    category: 'title',
    name: { fr: 'Gardien des Reliques', en: 'Relic Keeper' },
    desc: { fr: 'Décerné à qui rassemble 12 reliques au Reliquaire.', en: 'Awarded for discovering 12 Reliquary relics.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#b197fc',
    value: 'Gardien des Reliques',
    dropOnly: true,
    achievementOnly: true,
    dropSource: {
      fr: 'Succès : Gardien des Reliques (12 reliques)',
      en: 'Achievement: Relic Keeper (12 relics)',
    },
  },
  {
    key: 'title_grimoire_master',
    category: 'title',
    name: { fr: 'Maître du Grimoire', en: 'Grimoire Master' },
    desc: { fr: 'Collectionneur suprême des 20 reliques.', en: 'Supreme collector of all 20 relics.' },
    costGold: 0,
    costInk: 0,
    rarity: 'legendary',
    color: '#f0c869',
    value: 'Maître du Grimoire',
    dropOnly: true,
    achievementOnly: true,
    dropSource: {
      fr: 'Succès : Maître du Grimoire (20 reliques)',
      en: 'Achievement: Grimoire Master (20 relics)',
    },
  },
  {
    key: 'title_bestiary_sage',
    category: 'title',
    name: { fr: 'Sage du Bestiaire', en: 'Bestiary Sage' },
    desc: { fr: 'A terrassé chacune des 9 créatures du Sanctuaire.', en: 'Defeated every one of the 9 Sanctuary foes.' },
    costGold: 0,
    costInk: 0,
    rarity: 'epic',
    color: '#5bc496',
    value: 'Sage du Bestiaire',
    dropOnly: true,
    achievementOnly: true,
    dropSource: {
      fr: 'Succès : Sage du Bestiaire (9 créatures)',
      en: 'Achievement: Bestiary Sage (all 9 foes)',
    },
  },
];

export const COSMETIC_CATEGORIES: ItemCategory[] = ['aura', 'theme', 'title'];

export const ALL_UNLOCKABLE_COSMETICS: ShopItemDef[] = SHOP_ITEMS.filter(
  (i) => !i.free && COSMETIC_CATEGORIES.includes(i.category)
);

export const DROP_POOL_COSMETICS: ShopItemDef[] = ALL_UNLOCKABLE_COSMETICS.filter(
  (i) => !i.achievementOnly
);

export const BIOME_SIGNATURE_DROPS: Record<BiomeId, string[]> = {
  forest: ['aura_emerald', 'title_fast'],
  cavern: ['theme_cavern', 'title_golem_slayer'],
  volcano: ['theme_volcano', 'aura_flame'],
  code_sanctuary: ['theme_code', 'title_dragon_tamer'],
  glacier: ['theme_glacier', 'aura_frost', 'title_archon_slayer'],
  citadel: ['theme_citadel', 'aura_lightning', 'title_titan_hunter'],
};

export const BOSS_SIGNATURE_DROPS: Partial<Record<EnemyId, string[]>> = {
  stone_golem: ['title_golem_slayer', 'theme_cavern'],
  number_lich: ['aura_flame', 'theme_volcano'],
  obsidian_dragon: ['title_dragon_tamer', 'theme_code'],
  frost_archon: ['title_archon_slayer', 'aura_frost', 'theme_glacier'],
  ink_titan: ['title_titan_hunter', 'theme_citadel', 'aura_lightning'],
};

export function getOwnedCosmeticCount(inventory: string[], category?: ItemCategory): number {
  return ALL_UNLOCKABLE_COSMETICS.filter(
    (item) => (!category || item.category === category) && inventory.includes(item.key)
  ).length;
}

export function getTotalCosmeticCount(category?: ItemCategory): number {
  return ALL_UNLOCKABLE_COSMETICS.filter(
    (item) => !category || item.category === category
  ).length;
}

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'forge',
    name: { fr: 'Forge du Camp', en: 'Camp Forge' },
    desc: {
      fr: 'Produit de l’Or passif et renforce vos armes en combat.',
      en: 'Generates passive Gold and empowers your weapon damage.',
    },
    maxLevel: 10,
    baseCostGold: 80,
    baseCostInk: 10,
    goldPerHourPerLevel: 35,
    inkPerHourPerLevel: 0,
    bonusDesc: { fr: '+5 dégâts / niv.', en: '+5 damage / lvl' },
    color: '#f97316',
  },
  {
    id: 'library',
    name: { fr: 'Bibliothèque Runique', en: 'Rune Library' },
    desc: {
      fr: 'Distille des Éclats d’Encre et augmente vos gains d’XP.',
      en: 'Distills Ink Shards and boosts XP earned.',
    },
    maxLevel: 10,
    baseCostGold: 95,
    baseCostInk: 12,
    goldPerHourPerLevel: 10,
    inkPerHourPerLevel: 7,
    bonusDesc: { fr: '+8% XP / niv.', en: '+8% XP / lvl' },
    color: '#a855f7',
  },
  {
    id: 'tower',
    name: { fr: 'Tour Arcanique', en: 'Arcane Tower' },
    desc: {
      fr: 'Accélère la recharge des sorts et octroie du temps bonus.',
      en: 'Speeds up spell charging and grants bonus timer duration.',
    },
    maxLevel: 10,
    baseCostGold: 110,
    baseCostInk: 15,
    goldPerHourPerLevel: 15,
    inkPerHourPerLevel: 5,
    bonusDesc: { fr: '+0.22s chrono / niv.', en: '+0.22s timer / lvl' },
    color: '#22d3ee',
  },
];

export const DAILY_MODIFIERS: DailyModifier[] = [
  {
    id: 'frenzy',
    name: { fr: 'Frénésie', en: 'Frenzy' },
    desc: { fr: 'Chronos -15%, mais Score x1.25.', en: 'Timers -15%, but Score x1.25.' },
    color: '#f97316',
    timerMult: 0.85,
    extraScoreMult: 1.25,
  },
  {
    id: 'titanic',
    name: { fr: 'Titanesque', en: 'Titanic' },
    desc: { fr: 'PV ennemis +25%, Récompenses +35%.', en: 'Enemy HP +25%, Rewards +35%.' },
    color: '#ef4444',
    enemyHpMult: 1.25,
    rewardMult: 1.35,
  },
  {
    id: 'arcane_surge',
    name: { fr: 'Vague Arcanique', en: 'Arcane Surge' },
    desc: { fr: '2x plus de mots de Sort dorés.', en: '2x more golden Spell words.' },
    color: '#a855f7',
    doubleSpellWords: true,
    extraScoreMult: 1.15,
  },
  {
    id: 'golden_hour',
    name: { fr: 'Heure Dorée', en: 'Golden Hour' },
    desc: { fr: 'Récompenses d’Or et XP +40%.', en: 'Gold & XP rewards +40%.' },
    color: '#fbbf24',
    rewardMult: 1.4,
  },
];

export const TOWER_MILESTONES: TowerMilestoneDef[] = [
  { floor: 5, rewardGold: 180, rewardInk: 35, rewardXp: 220 },
  { floor: 10, rewardGold: 360, rewardInk: 75, rewardXp: 460 },
  { floor: 15, rewardGold: 620, rewardInk: 130, rewardXp: 780 },
  { floor: 20, rewardGold: 950, rewardInk: 210, rewardXp: 1200, lootItemKey: 'weapon_frost' },
  { floor: 30, rewardGold: 1500, rewardInk: 340, rewardXp: 2000, lootItemKey: 'title_spire_lord' },
  { floor: 50, rewardGold: 2800, rewardInk: 650, rewardXp: 3800, lootItemKey: 'weapon_ascended' },
];

export function getEndlessFloorEnemy(floor: number): { enemyId: EnemyId; biomeId: BiomeId } {
  const bossCycle: EnemyId[] = [
    'stone_golem',
    'number_lich',
    'obsidian_dragon',
    'frost_archon',
    'ink_titan',
  ];
  const mobCycle: EnemyId[] = ['goblin', 'skeleton', 'wraith', 'ember_elemental'];
  if (floor % 5 === 0) {
    const bIdx = Math.floor(floor / 5 - 1) % bossCycle.length;
    const enemyId = bossCycle[bIdx];
    return { enemyId, biomeId: ENEMIES[enemyId].biome };
  }
  const enemyId = mobCycle[(floor - 1) % mobCycle.length];
  const biomeId = BIOME_ORDER[Math.floor((floor - 1) / 4) % BIOME_ORDER.length];
  return { enemyId, biomeId };
}

export function getWeaponUpgradeCost(currentLevel: number) {
  const mult = Math.pow(1.55, currentLevel);
  return {
    gold: Math.round(90 * mult),
    ink: Math.round(18 * mult),
  };
}

export function getAscensionLevelRequirement(ascensionLevel: number): number {
  return 15 + ascensionLevel * 5;
}

export function getDailyRunConfig(dateKey = getTodayDateKey()): DailyRunConfig {
  const rng = createSeededRng(`daily-run:${dateKey}`);
  const biomeId = pickSeeded(BIOME_ORDER, rng);
  const biome = BIOMES[biomeId];
  const modifiers = shuffleSeeded(DAILY_MODIFIERS, rng).slice(0, 2);
  const enemyPool = shuffleSeeded(biome.enemies, rng);
  const enemies: EnemyId[] = [
    enemyPool[0] ?? 'goblin',
    enemyPool[1] ?? 'skeleton',
    enemyPool[2] ?? 'wraith',
  ];
  const relicSeeds = shuffleSeeded(RELIC_KEYS, rng);
  return {
    dateKey,
    biome,
    modifiers,
    enemies,
    bossId: biome.bossId,
    relicSeeds,
    title: {
      fr: `Donjon du Jour — ${dateKey}`,
      en: `Daily Run — ${dateKey}`,
    },
  };
}

export function getDailyQuests(dateKey = getTodayDateKey()): DailyQuestDef[] {
  const rng = createSeededRng(`daily-quests:${dateKey}`);
  const wordsTarget = pickSeeded([40, 60, 85], rng);
  const wpmTarget = pickSeeded([40, 50, 60, 70], rng);
  return [
    {
      id: `dq_words_${dateKey}`,
      kind: 'words',
      name: { fr: 'Pluie de Lettres', en: 'Storm of Letters' },
      desc: {
        fr: `Tapez ${wordsTarget} mots aujourd’hui (tous modes confondus).`,
        en: `Type ${wordsTarget} words today across any mode.`,
      },
      target: wordsTarget,
      rewardXp: 110,
      rewardGold: 100,
      rewardInk: 22,
    },
    {
      id: `dq_wpm_${dateKey}`,
      kind: 'wpm',
      name: { fr: 'Doigts de Feu', en: 'Blazing Fingers' },
      desc: {
        fr: `Atteignez ${wpmTarget} WPM dans un combat ou entraînement.`,
        en: `Reach ${wpmTarget} WPM in any battle or training session.`,
      },
      target: wpmTarget,
      rewardXp: 130,
      rewardGold: 120,
      rewardInk: 28,
    },
    {
      id: `dq_combat_${dateKey}`,
      kind: 'combat',
      name: { fr: 'Rituel du Sanctuaire', en: 'Sanctuary Ritual' },
      desc: {
        fr: 'Terminez un Donjon du Jour, une Expédition, un Boss ou la Tour.',
        en: 'Clear a Daily Run, Expedition, Boss, or Tower run.',
      },
      target: 1,
      rewardXp: 165,
      rewardGold: 150,
      rewardInk: 38,
    },
  ];
}

export function getXpForNextLevel(level: number): number {
  return Math.round(level * 120 + Math.pow(level, 1.35) * 18);
}

export function getBuildingUpgradeCost(building: BuildingDef, currentLevel: number) {
  const mult = Math.pow(1.55, currentLevel - 1);
  return {
    gold: Math.round(building.baseCostGold * mult),
    ink: Math.round(building.baseCostInk * mult),
  };
}

export function getShopItem(key: string): ShopItemDef | undefined {
  return SHOP_ITEMS.find((i) => i.key === key);
}

export function getWeaponColor(weaponKey: string): string {
  switch (weaponKey) {
    case 'weapon_ember':
      return '#f97316';
    case 'weapon_astral':
      return '#22d3ee';
    case 'weapon_frost':
      return '#7dd3fc';
    case 'weapon_gold':
      return '#fbbf24';
    case 'weapon_void':
      return '#e879f9';
    case 'weapon_ascended':
      return '#fde047';
    default:
      return '#cbd5e1';
  }
}

export function getAuraColor(auraKey: string): string | null {
  switch (auraKey) {
    case 'aura_flame':
      return '#fb923c';
    case 'aura_emerald':
      return '#34d399';
    case 'aura_frost':
      return '#7dd3fc';
    case 'aura_stellar':
      return '#a855f7';
    case 'aura_lightning':
      return '#38bdf8';
    case 'aura_relic_gold':
      return '#f0c869';
    default:
      return null;
  }
}

export function getWeeklyWorldBoss(weekKey = getCurrentWeekKey()): WorldBossConfig {
  const rng = createSeededRng(`world-boss:${weekKey}`);
  const bossPool: EnemyId[] = ['ink_titan', 'frost_archon', 'obsidian_dragon', 'stone_golem'];
  const bossId =
    weekKey === getCurrentWeekKey() && bossPool.includes('ink_titan')
      ? 'ink_titan'
      : pickSeeded(bossPool, rng);
  const modifiers = shuffleSeeded(DAILY_MODIFIERS, rng).slice(0, 1);
  return {
    weekKey,
    bossId,
    biomeId: ENEMIES[bossId].biome,
    totalHp: 25000,
    modifiers,
    title: {
      fr: `Assaut Mondial — ${weekKey}`,
      en: `World Raid — ${weekKey}`,
    },
    milestones: [
      { id: `${weekKey}_m1`, damageRequired: 400, rewardGold: 120, rewardInk: 25, rewardXp: 150 },
      { id: `${weekKey}_m2`, damageRequired: 1200, rewardGold: 220, rewardInk: 45, rewardXp: 260 },
      { id: `${weekKey}_m3`, damageRequired: 2500, rewardGold: 360, rewardInk: 75, rewardXp: 400 },
      {
        id: `${weekKey}_m4`,
        damageRequired: 5000,
        rewardGold: 550,
        rewardInk: 120,
        rewardXp: 600,
        lootItemKey: 'title_titan_hunter',
      },
    ],
    killBounty: {
      id: `${weekKey}_slay_bounty`,
      rewardGold: 650,
      rewardInk: 160,
      rewardXp: 750,
      guaranteedRelic: true,
    },
  };
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_first_win',
    name: { fr: 'Premier Triomphe', en: 'First Triumph' },
    desc: { fr: 'Remportez votre premier combat.', en: 'Win your very first battle.' },
    rewardGold: 80,
    rewardInk: 15,
    rewardXp: 90,
    target: 1,
    color: '#34d399',
    category: 'combat',
  },
  {
    id: 'ach_wpm_50',
    name: { fr: 'Plume Vive', en: 'Swift Quill' },
    desc: { fr: 'Atteignez 50 WPM en record.', en: 'Reach a 50 WPM personal best.' },
    rewardGold: 110,
    rewardInk: 20,
    rewardXp: 130,
    target: 50,
    color: '#fbbf24',
    category: 'speed',
  },
  {
    id: 'ach_wpm_80',
    name: { fr: 'Virtuose du Clavier', en: 'Keyboard Virtuoso' },
    desc: { fr: 'Atteignez 80 WPM en record.', en: 'Reach an 80 WPM personal best.' },
    rewardGold: 260,
    rewardInk: 55,
    rewardXp: 300,
    target: 80,
    color: '#22d3ee',
    category: 'speed',
  },
  {
    id: 'ach_wpm_100',
    name: { fr: 'Éclair Absolu', en: 'Absolute Lightning' },
    desc: { fr: 'Atteignez 100 WPM en record.', en: 'Reach a 100 WPM personal best.' },
    rewardGold: 600,
    rewardInk: 140,
    rewardXp: 700,
    target: 100,
    color: '#fde047',
    category: 'speed',
  },
  {
    id: 'ach_combo_20',
    name: { fr: 'Rythme Parfait', en: 'Flawless Rhythm' },
    desc: { fr: 'Atteignez un combo de 20 mots.', en: 'Reach a 20-word combo.' },
    rewardGold: 150,
    rewardInk: 30,
    rewardXp: 180,
    target: 20,
    color: '#fb923c',
    category: 'combat',
  },
  {
    id: 'ach_words_500',
    name: { fr: 'Scribe Infatigable', en: 'Tireless Scribe' },
    desc: { fr: 'Tapez 500 mots au total.', en: 'Type 500 total words.' },
    rewardGold: 200,
    rewardInk: 45,
    rewardXp: 240,
    target: 500,
    color: '#a78bfa',
    category: 'progression',
  },
  {
    id: 'ach_words_2500',
    name: { fr: 'Archiviste Légendaire', en: 'Legendary Archivist' },
    desc: { fr: 'Tapez 2 500 mots au total.', en: 'Type 2,500 total words.' },
    rewardGold: 550,
    rewardInk: 120,
    rewardXp: 650,
    target: 2500,
    color: '#c084fc',
    category: 'progression',
  },
  {
    id: 'ach_golem_slayer',
    name: { fr: 'Briseur de Pierre', en: 'Stone Breaker' },
    desc: { fr: 'Vainquez le Golem de Pierre.', en: 'Defeat the Stone Golem.' },
    rewardGold: 140,
    rewardInk: 28,
    rewardXp: 170,
    target: 1,
    color: '#94a3b8',
    category: 'combat',
  },
  {
    id: 'ach_dragon_slayer',
    name: { fr: 'Fléau du Dragon', en: 'Dragonbane' },
    desc: { fr: 'Vainquez le Dragon d’Obsidienne.', en: 'Defeat the Obsidian Dragon.' },
    rewardGold: 320,
    rewardInk: 70,
    rewardXp: 380,
    target: 1,
    color: '#22d3ee',
    category: 'combat',
  },
  {
    id: 'ach_archon_slayer',
    name: { fr: 'Briseur de Givre', en: 'Frostbreaker' },
    desc: { fr: 'Vainquez l’Archonte de Givre.', en: 'Defeat the Frost Archon.' },
    rewardGold: 480,
    rewardInk: 105,
    rewardXp: 560,
    target: 1,
    color: '#7dd3fc',
    category: 'combat',
  },
  {
    id: 'ach_camp_architect',
    name: { fr: 'Bâtisseur du Sanctuaire', en: 'Sanctuary Architect' },
    desc: { fr: 'Cumulez 10 niveaux de bâtiments au camp.', en: 'Reach 10 total camp building levels.' },
    rewardGold: 260,
    rewardInk: 55,
    rewardXp: 300,
    target: 10,
    color: '#f97316',
    category: 'progression',
  },
  {
    id: 'ach_camp_master',
    name: { fr: 'Seigneur du Campement', en: 'Camp Overlord' },
    desc: { fr: 'Cumulez 20 niveaux de bâtiments au camp.', en: 'Reach 20 total camp building levels.' },
    rewardGold: 750,
    rewardInk: 170,
    rewardXp: 880,
    target: 20,
    color: '#fbbf24',
    category: 'progression',
  },
  {
    id: 'ach_daily_streak_3',
    name: { fr: 'Rituel Sacré', en: 'Sacred Ritual' },
    desc: { fr: 'Atteignez une série de 3 jours.', en: 'Reach a 3-day daily streak.' },
    rewardGold: 220,
    rewardInk: 50,
    rewardXp: 260,
    target: 3,
    color: '#fb923c',
    category: 'progression',
  },
  {
    id: 'ach_titan_hunter',
    name: { fr: 'Chasseur de Titan', en: 'Titan Hunter' },
    desc: { fr: 'Infligez 1 200 dégâts au Boss Mondial.', en: 'Deal 1,200 damage to the World Boss.' },
    rewardGold: 280,
    rewardInk: 65,
    rewardXp: 340,
    target: 1200,
    color: '#f472b6',
    category: 'combat',
  },
  {
    id: 'ach_tower_10',
    name: { fr: 'Grimpeur de la Tour', en: 'Spire Climber' },
    desc: { fr: 'Atteignez l’étage 10 de la Tour Infinie.', en: 'Reach Floor 10 in the Endless Spire.' },
    rewardGold: 320,
    rewardInk: 70,
    rewardXp: 380,
    target: 10,
    color: '#38bdf8',
    category: 'combat',
  },
  {
    id: 'ach_tower_25',
    name: { fr: 'Maître de la Tour', en: 'Spire Master' },
    desc: { fr: 'Atteignez l’étage 25 de la Tour Infinie.', en: 'Reach Floor 25 in the Endless Spire.' },
    rewardGold: 820,
    rewardInk: 180,
    rewardXp: 950,
    target: 25,
    color: '#e879f9',
    category: 'combat',
  },
  {
    id: 'ach_forge_5',
    name: { fr: 'Lame Trempée', en: 'Tempered Blade' },
    desc: { fr: 'Renforcez votre arme jusqu’à +5.', en: 'Upgrade your weapon to +5.' },
    rewardGold: 300,
    rewardInk: 60,
    rewardXp: 340,
    target: 5,
    color: '#fb923c',
    category: 'progression',
  },
  {
    id: 'ach_mastery_3',
    name: { fr: 'Conquérant Épique', en: 'Epic Conqueror' },
    desc: { fr: 'Vainquez un Biome ou Boss en Tier 3 (Épique).', en: 'Clear any Biome or Boss on Tier 3 (Epic).' },
    rewardGold: 420,
    rewardInk: 95,
    rewardXp: 500,
    target: 3,
    color: '#a78bfa',
    category: 'combat',
  },
  {
    id: 'ach_mastery_5',
    name: { fr: 'Légende Vivante', en: 'Living Legend' },
    desc: { fr: 'Vainquez un Biome ou Boss en Tier 5 (Légendaire).', en: 'Clear any Biome or Boss on Tier 5 (Legendary).' },
    rewardGold: 1200,
    rewardInk: 260,
    rewardXp: 1400,
    target: 5,
    color: '#fbbf24',
    category: 'combat',
  },
  {
    id: 'ach_first_ascension',
    name: { fr: 'Renaissance', en: 'First Ascension' },
    desc: { fr: 'Effectuez votre première Ascension.', en: 'Perform your first Ascension.' },
    rewardGold: 900,
    rewardInk: 200,
    rewardXp: 1000,
    target: 1,
    color: '#fde047',
    category: 'progression',
  },
  {
    id: 'ach_relics_5',
    name: { fr: 'Chasseur de Reliques', en: 'Relic Seeker' },
    desc: { fr: 'Découvrez 5 reliques différentes dans le Reliquaire.', en: 'Discover 5 unique relics in the Reliquary.' },
    rewardGold: 220,
    rewardInk: 50,
    rewardXp: 250,
    target: 5,
    color: '#b197fc',
    category: 'collection',
  },
  {
    id: 'ach_relics_12',
    name: { fr: 'Gardien des Reliques', en: 'Relic Keeper' },
    desc: { fr: 'Découvrez 12 reliques différentes. Titre exclusif offert.', en: 'Discover 12 unique relics. Grants exclusive title.' },
    rewardGold: 520,
    rewardInk: 120,
    rewardXp: 600,
    target: 12,
    color: '#b197fc',
    category: 'collection',
    lootItemKey: 'title_relic_keeper',
  },
  {
    id: 'ach_relics_20',
    name: { fr: 'Maître du Grimoire', en: 'Grimoire Master' },
    desc: { fr: 'Complétez les 20 reliques du Reliquaire. Titre légendaire.', en: 'Collect all 20 Reliquary relics. Legendary title.' },
    rewardGold: 1400,
    rewardInk: 350,
    rewardXp: 1600,
    target: 20,
    color: '#f0c869',
    category: 'collection',
    lootItemKey: 'title_grimoire_master',
  },
  {
    id: 'ach_relic_set_1',
    name: { fr: 'Premier Sceau Complet', en: 'First Complete Set' },
    desc: { fr: 'Complétez un set complet de 5 reliques.', en: 'Complete any 5-relic set.' },
    rewardGold: 350,
    rewardInk: 80,
    rewardXp: 400,
    target: 1,
    color: '#d9a441',
    category: 'collection',
  },
  {
    id: 'ach_relic_set_4',
    name: { fr: 'Souverain du Reliquaire', en: 'Reliquary Sovereign' },
    desc: { fr: 'Complétez les 4 sets de reliques. Aura légendaire offerte.', en: 'Complete all 4 relic sets. Legendary aura reward.' },
    rewardGold: 1800,
    rewardInk: 450,
    rewardXp: 2000,
    target: 4,
    color: '#f0c869',
    category: 'collection',
    lootItemKey: 'aura_relic_gold',
  },
  {
    id: 'ach_bestiary_all',
    name: { fr: 'Sage du Bestiaire', en: 'Bestiary Sage' },
    desc: { fr: 'Vainquez chacune des 9 créatures du Sanctuaire.', en: 'Defeat all 9 distinct Sanctuary foes.' },
    rewardGold: 650,
    rewardInk: 150,
    rewardXp: 750,
    target: 9,
    color: '#5bc496',
    category: 'collection',
    lootItemKey: 'title_bestiary_sage',
  },
  {
    id: 'ach_daily_streak_7',
    name: { fr: 'Gardien Fidèle', en: 'Devoted Keeper' },
    desc: { fr: 'Maintenez une série quotidienne de 7 jours.', en: 'Reach a 7-day daily streak.' },
    rewardGold: 600,
    rewardInk: 140,
    rewardXp: 700,
    target: 7,
    color: '#d98441',
    category: 'progression',
  },
  {
    id: 'ach_collector_gear_10',
    name: { fr: 'Trésorier du Sanctuaire', en: 'Sanctuary Treasurer' },
    desc: { fr: 'Possédez 10 équipements ou cosmétiques non gratuits.', en: 'Own 10 non-free gear or cosmetic items.' },
    rewardGold: 450,
    rewardInk: 100,
    rewardXp: 500,
    target: 10,
    color: '#f0c869',
    category: 'collection',
  },
  {
    id: 'ach_themes_all',
    name: { fr: 'Architecte des Royaumes', en: 'Realm Architect' },
    desc: { fr: 'Débloquez les 5 thèmes de biome du Sanctuaire via le butin.', en: 'Unlock all 5 Sanctuary biome themes as drops.' },
    rewardGold: 750,
    rewardInk: 180,
    rewardXp: 850,
    target: 5,
    color: '#5bc496',
    category: 'collection',
  },
  {
    id: 'ach_auras_all',
    name: { fr: 'Halo Légendaire', en: 'Legendary Halo' },
    desc: { fr: 'Débloquez toutes les Auras du Sanctuaire.', en: 'Unlock all Sanctuary Auras.' },
    rewardGold: 1100,
    rewardInk: 260,
    rewardXp: 1200,
    target: 6,
    color: '#b197fc',
    category: 'collection',
  },
  {
    id: 'ach_titles_6',
    name: { fr: 'Héraut des Légendes', en: 'Herald of Legends' },
    desc: { fr: 'Collectionnez 6 titres de prestige en jeu.', en: 'Collect 6 prestige titles in-game.' },
    rewardGold: 850,
    rewardInk: 200,
    rewardXp: 950,
    target: 6,
    color: '#7cb8e8',
    category: 'collection',
  },
  {
    id: 'ach_cosmetics_all',
    name: { fr: 'Garde-Robe Complète', en: 'Complete Wardrobe' },
    desc: { fr: 'Débloquez tous les cosmétiques du jeu (auras, thèmes et titres).', en: 'Unlock every cosmetic in the game (auras, themes, and titles).' },
    rewardGold: 2600,
    rewardInk: 650,
    rewardXp: 3200,
    target: ALL_UNLOCKABLE_COSMETICS.length,
    color: '#f0c869',
    category: 'collection',
  },
];

export const UI_TEXT: Record<
  Lang,
  {
    navSanctuary: string;
    navAdventure: string;
    navDaily: string;
    navTower: string;
    navWorldBoss: string;
    navExpeditions: string;
    navBosses: string;
    navQuests: string;
    navTraining: string;
    navHero: string;
    play: string;
    back: string;
    claim: string;
    upgrade: string;
    equip: string;
    equipped: string;
    buy: string;
    owned: string;
    guest: string;
    signIn: string;
    signOut: string;
    streak: string;
    level: string;
    gold: string;
    ink: string;
  }
> = {
  fr: {
    navSanctuary: 'Sanctuaire',
    navAdventure: 'Aventure',
    navDaily: 'Jour',
    navTower: 'Tour',
    navWorldBoss: 'Titan',
    navExpeditions: 'Expéditions',
    navBosses: 'Boss',
    navQuests: 'Quêtes',
    navTraining: 'Pratique',
    navHero: 'Héros',
    play: 'Jouer',
    back: 'Retour',
    claim: 'Récolter',
    upgrade: 'Améliorer',
    equip: 'Équiper',
    equipped: 'Équipé',
    buy: 'Acheter',
    owned: 'Possédé',
    guest: 'Invité',
    signIn: 'Connexion',
    signOut: 'Déconnexion',
    streak: 'Série',
    level: 'Niv.',
    gold: 'Or',
    ink: 'Encre',
  },
  en: {
    navSanctuary: 'Sanctuary',
    navAdventure: 'Adventure',
    navDaily: 'Daily',
    navTower: 'Spire',
    navWorldBoss: 'Titan',
    navExpeditions: 'Expeditions',
    navBosses: 'Bosses',
    navQuests: 'Quests',
    navTraining: 'Training',
    navHero: 'Hero',
    play: 'Play',
    back: 'Back',
    claim: 'Claim',
    upgrade: 'Upgrade',
    equip: 'Equip',
    equipped: 'Equipped',
    buy: 'Buy',
    owned: 'Owned',
    guest: 'Guest',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    streak: 'Streak',
    level: 'Lvl',
    gold: 'Gold',
    ink: 'Ink',
  },
};

export function getPvpRankTier(rating: number): {
  name: Record<Lang, string>;
  color: string;
  minRating: number;
} {
  if (rating >= 1700) {
    return { name: { fr: 'Archimage', en: 'Archmage' }, color: '#f472b6', minRating: 1700 };
  }
  if (rating >= 1450) {
    return { name: { fr: 'Obsidienne', en: 'Obsidian' }, color: '#b197fc', minRating: 1450 };
  }
  if (rating >= 1250) {
    return { name: { fr: 'Or', en: 'Gold' }, color: '#f0c869', minRating: 1250 };
  }
  if (rating >= 1100) {
    return { name: { fr: 'Argent', en: 'Silver' }, color: '#cbd5e1', minRating: 1100 };
  }
  if (rating >= 950) {
    return { name: { fr: 'Bronze', en: 'Bronze' }, color: '#cd8c52', minRating: 950 };
  }
  return { name: { fr: 'Novice', en: 'Novice' }, color: '#9d95a8', minRating: 0 };
}

export interface PvpClassStatDef {
  maxHp: number;
  initialShield: number;
  baseDamage: number;
  critMult: number;
  spellChargePerWord: number;
  spellDamage: number;
  spellShield?: number;
  spellFreezeMs?: number;
  spellCurses: number;
}

export function getPvpClassStats(heroClass: HeroClass): PvpClassStatDef {
  if (heroClass === 'Tank') {
    return {
      maxHp: 400,
      initialShield: 30,
      baseDamage: 18,
      critMult: 1.35,
      spellChargePerWord: 22,
      spellDamage: 36,
      spellShield: 55,
      spellCurses: 1,
    };
  }
  if (heroClass === 'Mage') {
    return {
      maxHp: 340,
      initialShield: 0,
      baseDamage: 20,
      critMult: 1.5,
      spellChargePerWord: 26,
      spellDamage: 52,
      spellFreezeMs: 4000,
      spellCurses: 2,
    };
  }
  return {
    maxHp: 320,
    initialShield: 0,
    baseDamage: 22,
    critMult: 1.65,
    spellChargePerWord: 20,
    spellDamage: 72,
    spellCurses: 2,
  };
}

export const PVP_BOT_PROFILES: Record<
  PvpBotDifficulty,
  {
    name: Record<Lang, string>;
    heroClass: HeroClass;
    weaponKey: string;
    auraKey: string;
    targetWpm: number;
    rating: number;
    level: number;
    wordIntervalMs: number;
    critChance: number;
  }
> = {
  apprentice: {
    name: { fr: 'Duelliste Apprenti', en: 'Apprentice Duelist' },
    heroClass: 'Tank',
    weaponKey: 'weapon_ember',
    auraKey: 'aura_none',
    targetWpm: 36,
    rating: 950,
    level: 6,
    wordIntervalMs: 2800,
    critChance: 0.14,
  },
  champion: {
    name: { fr: 'Champion Écarlate', en: 'Crimson Champion' },
    heroClass: 'Berserker',
    weaponKey: 'weapon_gold',
    auraKey: 'aura_flame',
    targetWpm: 56,
    rating: 1180,
    level: 16,
    wordIntervalMs: 1950,
    critChance: 0.22,
  },
  grandmaster: {
    name: { fr: 'Grand Maître du Néant', en: 'Void Grandmaster' },
    heroClass: 'Mage',
    weaponKey: 'weapon_void',
    auraKey: 'aura_stellar',
    targetWpm: 82,
    rating: 1480,
    level: 30,
    wordIntervalMs: 1350,
    critChance: 0.28,
  },
};

export const COOP_BOSS_IDS: EnemyId[] = [
  'stone_golem',
  'number_lich',
  'obsidian_dragon',
  'frost_archon',
  'ink_titan',
];

export const COOP_DIFFICULTIES: Record<
  CoopDifficulty,
  {
    name: Record<Lang, string>;
    hpMult: number;
    dmgMult: number;
    rewardMult: number;
    wordLevel: 2 | 3 | 5;
    timerMs: number;
    enragedTimerMs: number;
    spawnMs: number;
    maxWords: number;
    color: string;
  }
> = {
  normal: {
    name: { fr: 'Normal', en: 'Normal' },
    hpMult: 1.2,
    dmgMult: 1.25,
    rewardMult: 1.1,
    wordLevel: 2,
    timerMs: 5600,
    enragedTimerMs: 4700,
    spawnMs: 2050,
    maxWords: 4,
    color: '#5bc496',
  },
  heroic: {
    name: { fr: 'Héroïque', en: 'Heroic' },
    hpMult: 1.95,
    dmgMult: 1.65,
    rewardMult: 1.75,
    wordLevel: 3,
    timerMs: 4800,
    enragedTimerMs: 4000,
    spawnMs: 1720,
    maxWords: 4,
    color: '#b197fc',
  },
  mythic: {
    name: { fr: 'Mythique', en: 'Mythic' },
    hpMult: 2.95,
    dmgMult: 2.15,
    rewardMult: 2.7,
    wordLevel: 5,
    timerMs: 4200,
    enragedTimerMs: 3500,
    spawnMs: 1480,
    maxWords: 5,
    color: '#f0c869',
  },
};

export function getCoopClassKit(heroClass: HeroClass): {
  maxHp: number;
  initialShield: number;
  baseDamage: number;
  critMult: number;
  spellChargePerWord: number;
  spellDamage: number;
  buffType: CoopTeamBuffType;
  buffLabel: Record<Lang, string>;
  buffDesc: Record<Lang, string>;
} {
  if (heroClass === 'Tank') {
    return {
      maxHp: 360,
      initialShield: 35,
      baseDamage: 18,
      critMult: 1.35,
      spellChargePerWord: 22,
      spellDamage: 38,
      buffType: 'team_shield',
      buffLabel: { fr: 'Égide d’Escouade', en: 'Squad Aegis' },
      buffDesc: {
        fr: '+40 Bouclier à toute l’escouade.',
        en: '+40 Shield to the whole squad.',
      },
    };
  }
  if (heroClass === 'Mage') {
    return {
      maxHp: 290,
      initialShield: 0,
      baseDamage: 20,
      critMult: 1.5,
      spellChargePerWord: 25,
      spellDamage: 56,
      buffType: 'team_freeze',
      buffLabel: { fr: 'Stase Arcanique', en: 'Arcane Stasis' },
      buffDesc: {
        fr: 'Fige les chronos de tous les alliés (4.5s).',
        en: 'Freezes word timers for all allies (4.5s).',
      },
    };
  }
  return {
    maxHp: 270,
    initialShield: 0,
    baseDamage: 23,
    critMult: 1.65,
    spellChargePerWord: 20,
    spellDamage: 74,
    buffType: 'team_fury',
    buffLabel: { fr: 'Fureur Collective', en: 'Squad Fury' },
    buffDesc: {
      fr: '+30% dégâts pour toute l’escouade (8s).',
      en: '+30% damage for the whole squad (8s).',
    },
  };
}

export const BOSS_UNLOCK_BIOMES: Record<EnemyId, BiomeId[]> = {
  goblin: [],
  skeleton: [],
  wraith: [],
  ember_elemental: [],
  stone_golem: ['forest', 'cavern'],
  number_lich: ['volcano'],
  obsidian_dragon: ['code_sanctuary'],
  frost_archon: ['glacier'],
  ink_titan: ['citadel'],
};

export const PRESTIGE_PERKS: PrestigePerkDef[] = [
  {
    rank: 1,
    reqLevel: 15,
    title: { fr: 'Prestige ★1 · L’Éveil Éternel', en: 'Prestige ★1 · Eternal Awakening' },
    color: '#f0c869',
    unlocks: {
      fr: [
        'Débloque la Tour Infinie (endgame sans limite + paliers jusqu’à l’étage 50)',
        'Débloque les Tiers Maîtrise T4 (Mythique) & T5 (Légendaire)',
        'Débloque la difficulté Mythique en Raid Co-op (95% drop cosmétique)',
        'Titre exclusif L’Ascendant + Relique de départ + Bonus +20% DMG / +25% XP / +15% Or',
      ],
      en: [
        'Unlocks the Endless Spire (infinite endgame + milestones up to floor 50)',
        'Unlocks Mastery Tiers T4 (Mythic) & T5 (Legendary)',
        'Unlocks Mythic difficulty in Co-op Raids (95% cosmetic drop)',
        'Exclusive title The Ascended + Starting Relic + +20% DMG / +25% XP / +15% Gold',
      ],
    },
  },
  {
    rank: 2,
    reqLevel: 20,
    title: { fr: 'Prestige ★2 · Sceau du Collectionneur', en: 'Prestige ★2 · Collector’s Seal' },
    color: '#b197fc',
    unlocks: {
      fr: [
        '+20% de chance de drop cosmétique dans tous les modes',
        'Bonus permanents portés à +40% DMG / +50% XP / +30% Or',
        '+6 points de compétence dès le Niveau 1 après Ascension',
      ],
      en: [
        '+20% cosmetic drop chance across all game modes',
        'Permanent bonuses raised to +40% DMG / +50% XP / +30% Gold',
        '+6 skill points right at Level 1 after Ascending',
      ],
    },
  },
  {
    rank: 3,
    reqLevel: 25,
    title: { fr: 'Prestige ★3 · Maître Transcendant', en: 'Prestige ★3 · Transcendent Master' },
    color: '#5bc496',
    unlocks: {
      fr: [
        '+15% de chance de coup critique de base en combat',
        'Bonus permanents portés à +60% DMG / +75% XP / +45% Or',
        'Insigne Prestige ★3 affiché au Panthéon mondial',
      ],
      en: [
        '+15% base critical hit chance in combat',
        'Permanent bonuses raised to +60% DMG / +75% XP / +45% Gold',
        'Prestige ★3 badge displayed on the global Pantheon',
      ],
    },
  },
];

export const MAIN_QUEST_STEPS: MainQuestStepDef[] = [
  {
    id: 'mq_step_1',
    order: 1,
    title: { fr: 'Éveil du Scribe', en: 'Scribe’s Awakening' },
    desc: {
      fr: 'Terminez le combat d’initiation (ou gagnez 1 combat).',
      en: 'Complete the initiation trial (or win 1 battle).',
    },
    unlockLabel: {
      fr: 'Débloque les Expéditions',
      en: 'Unlocks Expeditions',
    },
    target: 1,
    rewardGold: 100,
    rewardInk: 25,
    rewardXp: 120,
    actionTarget: 'tutorial',
    actionLabel: { fr: 'Lancer l’initiation', en: 'Start Trial' },
  },
  {
    id: 'mq_step_2',
    order: 2,
    title: { fr: 'Première Expédition', en: 'First Expedition' },
    desc: {
      fr: 'Terminez l’expédition Forêt des Runes.',
      en: 'Clear the Rune Forest expedition.',
    },
    unlockLabel: {
      fr: 'Débloque l’Antre des Boss (Golem) & le Donjon du Jour',
      en: 'Unlocks Boss Lair (Golem) & Daily Run',
    },
    target: 1,
    rewardGold: 150,
    rewardInk: 35,
    rewardXp: 180,
    actionTarget: 'expeditions',
    actionLabel: { fr: 'Expéditions', en: 'Expeditions' },
  },
  {
    id: 'mq_step_3',
    order: 3,
    title: { fr: 'Forger sa Puissance', en: 'Forge Your Power' },
    desc: {
      fr: 'Investissez 1 point de compétence ou améliorez un bâtiment du Campement.',
      en: 'Spend 1 skill point or upgrade a Camp building.',
    },
    unlockLabel: {
      fr: 'Renforce votre Héros et vos dégâts de base',
      en: 'Boosts your Hero and base damage',
    },
    target: 1,
    rewardGold: 140,
    rewardInk: 30,
    rewardXp: 160,
    actionTarget: 'hero',
    actionLabel: { fr: 'Feuille de Héros', en: 'Hero Sheet' },
  },
  {
    id: 'mq_step_4',
    order: 4,
    title: { fr: 'Briseur de Pierre', en: 'Stone Breaker' },
    desc: {
      fr: 'Terrassez le Golem de Pierre dans l’Antre des Boss.',
      en: 'Defeat the Stone Golem in the Boss Lair.',
    },
    unlockLabel: {
      fr: 'Débloque les Duels 1v1 & le Panthéon',
      en: 'Unlocks 1v1 Duels & the Pantheon',
    },
    target: 1,
    rewardGold: 220,
    rewardInk: 50,
    rewardXp: 260,
    actionTarget: 'bosses',
    actionLabel: { fr: 'Antre des Boss', en: 'Boss Lair' },
  },
  {
    id: 'mq_step_5',
    order: 5,
    title: { fr: 'Conquérant des Biomes', en: 'Biome Conqueror' },
    desc: {
      fr: 'Terminez 2 biomes d’expédition distincts (ex. Forêt + Cavernes).',
      en: 'Clear 2 distinct expedition biomes (e.g. Forest + Caverns).',
    },
    unlockLabel: {
      fr: 'Débloque les Raids Co-op (2–4 joueurs)',
      en: 'Unlocks Co-op Raids (2–4 players)',
    },
    target: 2,
    rewardGold: 320,
    rewardInk: 75,
    rewardXp: 380,
    actionTarget: 'expeditions',
    actionLabel: { fr: 'Expéditions', en: 'Expeditions' },
  },
  {
    id: 'mq_step_6',
    order: 6,
    title: { fr: 'Chasseur de Souverains', en: 'Sovereign Hunter' },
    desc: {
      fr: 'Vainquez 2 Boss distincts.',
      en: 'Defeat 2 distinct Bosses.',
    },
    unlockLabel: {
      fr: 'Débloque le Titan Mondial Hebdomadaire',
      en: 'Unlocks Weekly World Titan',
    },
    target: 2,
    rewardGold: 420,
    rewardInk: 100,
    rewardXp: 520,
    actionTarget: 'bosses',
    actionLabel: { fr: 'Antre des Boss', en: 'Boss Lair' },
  },
  {
    id: 'mq_step_7',
    order: 7,
    title: { fr: 'Maître des Terres', en: 'Master of the Realms' },
    desc: {
      fr: 'Terminez 4 biomes distincts ou atteignez le Niveau 10.',
      en: 'Clear 4 distinct biomes or reach Level 10.',
    },
    unlockLabel: {
      fr: 'Prépare l’assaut final vers le 1er Prestige',
      en: 'Prepares your final push to Prestige ★1',
    },
    target: 1,
    rewardGold: 550,
    rewardInk: 130,
    rewardXp: 680,
    actionTarget: 'expeditions',
    actionLabel: { fr: 'Expéditions', en: 'Expeditions' },
  },
  {
    id: 'mq_step_8',
    order: 8,
    title: { fr: 'Premier Prestige (Ascension ★1)', en: 'First Prestige (Ascension ★1)' },
    desc: {
      fr: 'Atteignez le Niveau 15 et effectuez votre 1ère Ascension.',
      en: 'Reach Level 15 and perform your 1st Ascension.',
    },
    unlockLabel: {
      fr: 'Débloque la Tour Infinie, Tiers T4–T5 & Raid Mythique !',
      en: 'Unlocks Endless Spire, Tiers T4–T5 & Mythic Raid!',
    },
    target: 1,
    rewardGold: 900,
    rewardInk: 220,
    rewardXp: 1000,
    actionTarget: 'ascension',
    actionLabel: { fr: 'Voir l’Ascension', en: 'View Ascension' },
  },
  {
    id: 'mq_step_9',
    order: 9,
    title: { fr: 'Ascension de la Tour', en: 'Climb the Spire' },
    desc: {
      fr: 'Atteignez l’Étage 10 de la Tour Infinie.',
      en: 'Reach Floor 10 of the Endless Spire.',
    },
    unlockLabel: {
      fr: 'Maîtrise de l’Endgame post-Prestige',
      en: 'Post-Prestige Endgame mastery',
    },
    target: 10,
    rewardGold: 1200,
    rewardInk: 300,
    rewardXp: 1400,
    actionTarget: 'tower',
    actionLabel: { fr: 'Tour Infinie', en: 'Endless Spire' },
  },
  {
    id: 'mq_step_10',
    order: 10,
    title: { fr: 'Transcendance (Prestige ★2)', en: 'Transcendence (Prestige ★2)' },
    desc: {
      fr: 'Effectuez votre 2ème Ascension (★2).',
      en: 'Perform your 2nd Ascension (★2).',
    },
    unlockLabel: {
      fr: 'Active +20% de chance de drop cosmétique permanent',
      en: 'Activates permanent +20% cosmetic drop chance',
    },
    target: 2,
    rewardGold: 2000,
    rewardInk: 500,
    rewardXp: 2400,
    actionTarget: 'ascension',
    actionLabel: { fr: 'Voir l’Ascension', en: 'View Ascension' },
  },
];

export function getProgressionUnlocks(params: {
  profile: Profile;
  progress: UserProgressRow[];
  runHistory: RunHistoryEntry[];
  myWorldBossDamage: number;
}): ProgressionUnlocks {
  const { profile, progress, myWorldBossDamage } = params;
  const hasSysTutorial = progress.some(
    (p) => p.progress_type === 'achievement' && p.target_key === 'sys_tutorial_done'
  );
  const tutorialDone =
    hasSysTutorial ||
    profile.total_words_typed > 0 ||
    profile.level > 1 ||
    profile.ascension_level > 0;

  const clearedBiomesCount = BIOME_ORDER.filter(
    (b) => (profile.mastery_map[`biome_${b}`] ?? 0) >= 1
  ).length;

  const bossesDefeatedCount = BOSS_LIST.filter(
    (b) =>
      (profile.mastery_map[`boss_${b}`] ?? 0) >= 1 ||
      progress.some((p) => p.progress_type === 'boss' && p.target_key === b) ||
      (profile.enemy_kills[b] ?? 0) > 0
  ).length;

  const unlockedBosses = {} as Record<EnemyId, boolean>;
  for (const eid of ALL_ENEMY_IDS) {
    if (!ENEMIES[eid].isBoss) {
      unlockedBosses[eid] = true;
      continue;
    }
    const reqBiomes = BOSS_UNLOCK_BIOMES[eid] ?? [];
    const biomeCleared = reqBiomes.some((b) => (profile.mastery_map[`biome_${b}`] ?? 0) >= 1);
    const veteranCleared =
      (profile.mastery_map[`boss_${eid}`] ?? 0) >= 1 ||
      progress.some((p) => p.progress_type === 'boss' && p.target_key === eid) ||
      profile.ascension_level >= 1;
    unlockedBosses[eid] = biomeCleared || veteranCleared;
  }

  return {
    tutorialDone,
    expeditions: true,
    bosses: clearedBiomesCount >= 1 || bossesDefeatedCount >= 1 || profile.ascension_level >= 1,
    daily: clearedBiomesCount >= 1 || profile.streak_days > 0 || profile.ascension_level >= 1,
    pvp:
      bossesDefeatedCount >= 1 ||
      profile.level >= 4 ||
      profile.ascension_level >= 1 ||
      profile.pvp_wins + profile.pvp_losses > 0,
    leaderboard: bossesDefeatedCount >= 1 || profile.level >= 4 || profile.ascension_level >= 1,
    coop: clearedBiomesCount >= 2 || profile.level >= 6 || profile.ascension_level >= 1,
    worldBoss:
      bossesDefeatedCount >= 2 ||
      profile.level >= 8 ||
      profile.ascension_level >= 1 ||
      myWorldBossDamage > 0,
    tower: profile.ascension_level >= 1 || profile.best_tower_floor >= 5,
    masteryHighTiers: profile.ascension_level >= 1,
    coopMythic: profile.ascension_level >= 1,
    unlockedBosses,
    clearedBiomesCount,
    bossesDefeatedCount,
  };
}

export const CONSUMABLES: Record<ConsumableId, ConsumableDef> = {
  elixir_heal: {
    id: 'elixir_heal',
    name: { fr: 'Élixir de Vie', en: 'Life Elixir' },
    desc: {
      fr: 'Restaure +45% de vos PV max instantanément en combat (F1).',
      en: 'Restores +45% of your max HP instantly in combat (F1).',
    },
    costGold: 90,
    costInk: 0,
    hotkey: 'F1',
    color: '#5bc496',
  },
  scroll_freeze: {
    id: 'scroll_freeze',
    name: { fr: 'Parchemin de Stase', en: 'Stasis Scroll' },
    desc: {
      fr: 'Fige tous les chronos ennemis pendant 5 secondes (F2).',
      en: 'Freezes all enemy timers for 5 seconds (F2).',
    },
    costGold: 120,
    costInk: 15,
    hotkey: 'F2',
    color: '#7cb8e8',
  },
  talisman_loot: {
    id: 'talisman_loot',
    name: { fr: 'Talisman du Chercheur', en: 'Seeker’s Talisman' },
    desc: {
      fr: '+25% chance de drop cosmétique sur votre prochaine victoire.',
      en: '+25% cosmetic drop chance on your next victory.',
    },
    costGold: 220,
    costInk: 35,
    color: '#f0c869',
  },
};

export const CONSUMABLE_ORDER: ConsumableId[] = [
  'elixir_heal',
  'scroll_freeze',
  'talisman_loot',
];

export const BOSS_MECHANICS: Partial<Record<EnemyId, BossMechanicDef>> = {
  stone_golem: {
    tag: 'armor',
    name: { fr: 'Carapace de Pierre', en: 'Stone Carapace' },
    badge: { fr: 'CARAPACE', en: 'CARAPACE' },
    desc: {
      fr: 'Réduit les dégâts de 45% jusqu’à ce que le mot Brise-Roc soit tapé.',
      en: 'Reduces damage by 45% until the Shatter-Rock word is typed.',
    },
    color: '#94a3b8',
  },
  number_lich: {
    tag: 'formula',
    name: { fr: 'Formule Maudite', en: 'Cursed Formula' },
    badge: { fr: 'FORMULE', en: 'FORMULA' },
    desc: {
      fr: 'Réussie : +35% Sort. Ratée : -25% Sort.',
      en: 'Cleared: +35% Spell. Missed: -25% Spell.',
    },
    color: '#fb923c',
  },
  obsidian_dragon: {
    tag: 'ember',
    name: { fr: 'Souffle Ardent', en: 'Fiery Breath' },
    badge: { fr: 'SOUFFLE ×2', en: 'BREATH ×2' },
    desc: {
      fr: 'Chrono court mais inflige ×2 dégâts si contré à temps.',
      en: 'Short timer, but deals ×2 damage when countered in time.',
    },
    color: '#ef4444',
  },
  frost_archon: {
    tag: 'frost',
    name: { fr: 'Blizzard Runique', en: 'Runic Blizzard' },
    badge: { fr: 'GIVRE', en: 'FROST' },
    desc: {
      fr: 'Ralentit le Sort de 50% tant qu’actif. Purgé : fige le temps 2s.',
      en: 'Slows Spell charge by 50% while active. Cleared: freezes 2s.',
    },
    color: '#7dd3fc',
  },
  ink_titan: {
    tag: 'corrupt',
    name: { fr: 'Corruption d’Encre', en: 'Ink Corruption' },
    badge: { fr: 'CORRUPTION', en: 'CORRUPT' },
    desc: {
      fr: 'Se multiplie si ratée. Purgée : ×1.6 dégâts.',
      en: 'Multiplies if missed. Purged: ×1.6 damage.',
    },
    color: '#e879f9',
  },
};
