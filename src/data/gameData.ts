import type {
  AchievementDef,
  BiomeDef,
  BiomeId,
  BuildingDef,
  ClassDef,
  DailyModifier,
  DailyQuestDef,
  DailyRunConfig,
  EnemyDef,
  EnemyId,
  HeroClass,
  Lang,
  QuestDef,
  RelicDef,
  RelicEffectKey,
  ShopItemDef,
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
};

export const BIOME_ORDER: BiomeId[] = ['forest', 'cavern', 'volcano', 'code_sanctuary'];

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
    baseHp: 280,
    attackDamage: 22,
    timerSeconds: 6.5,
    spawnIntervalMs: 2100,
    minLevel: 1,
    primaryColor: '#64748b',
    secondaryColor: '#334155',
    glowColor: '#fbbf24',
    rewardXp: 240,
    rewardGold: 160,
    rewardInk: 40,
    biome: 'forest',
  },
  number_lich: {
    id: 'number_lich',
    name: { fr: 'Seigneur Liche des Chiffres', en: 'Number Lich Lord' },
    title: { fr: 'Maître du Calcul Maudit', en: 'Master of Cursed Math' },
    isBoss: true,
    baseHp: 390,
    attackDamage: 26,
    timerSeconds: 5.8,
    spawnIntervalMs: 1950,
    minLevel: 4,
    primaryColor: '#4c1d95',
    secondaryColor: '#f97316',
    glowColor: '#fb923c',
    rewardXp: 360,
    rewardGold: 240,
    rewardInk: 65,
    biome: 'volcano',
  },
  obsidian_dragon: {
    id: 'obsidian_dragon',
    name: { fr: 'Dragon d’Obsidienne', en: 'Obsidian Dragon' },
    title: { fr: 'Gardien du Sanctuaire', en: 'Sanctuary Sovereign' },
    isBoss: true,
    baseHp: 520,
    attackDamage: 30,
    timerSeconds: 5.5,
    spawnIntervalMs: 1850,
    minLevel: 6,
    primaryColor: '#0f172a',
    secondaryColor: '#1e293b',
    glowColor: '#22d3ee',
    rewardXp: 520,
    rewardGold: 360,
    rewardInk: 100,
    biome: 'code_sanctuary',
  },
  ink_titan: {
    id: 'ink_titan',
    name: { fr: 'Titan d’Encre', en: 'Ink Titan' },
    title: { fr: 'Colosse Hebdomadaire', en: 'Weekly Raid Colossus' },
    isBoss: true,
    baseHp: 9999,
    attackDamage: 24,
    timerSeconds: 5.8,
    spawnIntervalMs: 1750,
    minLevel: 1,
    primaryColor: '#1e1b4b',
    secondaryColor: '#3b0764',
    glowColor: '#f472b6',
    rewardXp: 320,
    rewardGold: 220,
    rewardInk: 65,
    biome: 'code_sanctuary',
  },
};

export const BOSS_LIST: EnemyId[] = ['stone_golem', 'number_lich', 'obsidian_dragon'];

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
    desc: { fr: 'Chaque critique ajoute +10 dégâts bonus.', en: 'Every crit deals +10 bonus burn damage.' },
    rarity: 'rare',
    icon: 'Flame',
    color: '#f97316',
  },
  extra_time: {
    id: 'extra_time',
    name: { fr: 'Sablier Runique', en: 'Rune Hourglass' },
    desc: { fr: '+1.8s sur le chrono de chaque mot.', en: '+1.8s to every word timer.' },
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
};

export const RELIC_KEYS: RelicEffectKey[] = Object.keys(RELICS) as RelicEffectKey[];

export const STORY_QUESTS: QuestDef[] = [
  {
    id: 'quest_forgeron',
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
    id: 'quest_dragonslayer',
    name: { fr: 'L’Éveil du Dragon', en: 'Awakening the Dragon' },
    desc: {
      fr: 'Affrontez les incantations ultimes du Dragon d’Obsidienne.',
      en: 'Face the final incantations of the Obsidian Dragon.',
    },
    minLevel: 6,
    biome: 'code_sanctuary',
    enemyId: 'obsidian_dragon',
    words: {
      fr: ['dragon', 'obsidienne', 'sanctuaire', 'flamme', 'eternel', 'couronne', 'destin', 'glorieux', 'foudre', 'abyme', 'victoire', 'legende'],
      en: ['dragon', 'obsidian', 'sanctuary', 'flame', 'eternal', 'crown', 'destiny', 'glorious', 'thunder', 'abyss', 'victory', 'legend'],
    },
    rewardXp: 460,
    rewardGold: 320,
    rewardInk: 75,
  },
];

export const SHOP_ITEMS: ShopItemDef[] = [
  // Weapons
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
  },
  {
    key: 'weapon_ember',
    category: 'weapon',
    name: { fr: 'Lame de Braise', en: 'Ember Blade' },
    desc: { fr: 'Forgée dans le cœur du volcan, incandescente en 3D.', en: 'Forged inside the volcano, glowing bright in 3D.' },
    costGold: 180,
    costInk: 25,
    rarity: 'rare',
    color: '#f97316',
    value: 'ember',
  },
  {
    key: 'weapon_astral',
    category: 'weapon',
    name: { fr: 'Armement Astral', en: 'Astral Armament' },
    desc: { fr: 'Canalise l’énergie cyan et violette des étoiles.', en: 'Channels cyan and violet starlight energy.' },
    costGold: 320,
    costInk: 55,
    rarity: 'epic',
    color: '#22d3ee',
    value: 'astral',
  },
  {
    key: 'weapon_gold',
    category: 'weapon',
    name: { fr: 'Relique Solaire', en: 'Solar Relic' },
    desc: { fr: 'Or pur sacré forgé pour les légendes du clavier.', en: 'Pure sacred gold forged for keyboard legends.' },
    costGold: 550,
    costInk: 95,
    rarity: 'legendary',
    color: '#fbbf24',
    value: 'solar',
  },
  {
    key: 'weapon_void',
    category: 'weapon',
    name: { fr: 'Lame du Vide', en: 'Voidblade' },
    desc: { fr: 'Arme cosmique imprégnée d’encre du Titan.', en: 'Cosmic weapon infused with Titan ink.' },
    costGold: 780,
    costInk: 140,
    rarity: 'legendary',
    color: '#e879f9',
    value: 'void',
  },
  // Auras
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
    desc: { fr: 'Hommage au skin Enflammé original — braises 3D en orbite.', en: 'Tribute to the original Flame skin — orbiting 3D embers.' },
    costGold: 150,
    costInk: 20,
    rarity: 'rare',
    color: '#fb923c',
    value: 'flame',
  },
  {
    key: 'aura_emerald',
    category: 'aura',
    name: { fr: 'Aura Émeraude', en: 'Emerald Aura' },
    desc: { fr: 'Lucioles runiques de la Forêt ancienne.', en: 'Runic fireflies from the ancient Forest.' },
    costGold: 220,
    costInk: 35,
    rarity: 'rare',
    color: '#34d399',
    value: 'emerald',
  },
  {
    key: 'aura_stellar',
    category: 'aura',
    name: { fr: 'Aura Stellaire', en: 'Stellar Aura' },
    desc: { fr: 'Étoiles arcaniques gravitant autour du héros.', en: 'Arcane stars orbiting your hero.' },
    costGold: 420,
    costInk: 70,
    rarity: 'legendary',
    color: '#a855f7',
    value: 'stellar',
  },
  {
    key: 'aura_lightning',
    category: 'aura',
    name: { fr: 'Aura Foudre', en: 'Storm Aura' },
    desc: { fr: 'Arcs électriques cyan survoltés en 3D.', en: 'High-voltage cyan arcs orbiting in 3D.' },
    costGold: 620,
    costInk: 110,
    rarity: 'legendary',
    color: '#38bdf8',
    value: 'lightning',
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
    costGold: 120,
    costInk: 18,
    rarity: 'rare',
    color: '#a78bfa',
    value: 'cavern',
  },
  {
    key: 'theme_volcano',
    category: 'theme',
    name: { fr: 'Thème Volcan', en: 'Volcano Theme' },
    desc: { fr: 'Ciel de braise et reflets ardents au Sanctuaire.', en: 'Ember sky and molten glow at the Sanctuary.' },
    costGold: 160,
    costInk: 24,
    rarity: 'rare',
    color: '#f97316',
    value: 'volcano',
  },
  {
    key: 'theme_code',
    category: 'theme',
    name: { fr: 'Thème Sanctuaire Cyber', en: 'Cyber Sanctuary Theme' },
    desc: { fr: 'Obsidienne bleutée et runes cyan futuristes.', en: 'Deep obsidian and glowing cyan runes.' },
    costGold: 300,
    costInk: 50,
    rarity: 'epic',
    color: '#22d3ee',
    value: 'code_sanctuary',
  },
  // Titles
  {
    key: 'title_fast',
    category: 'title',
    name: { fr: 'Le Rapide', en: 'The Swift' },
    desc: { fr: 'Le titre légendaire du tout premier Typing Quest.', en: 'The classic title from the original Typing Quest.' },
    costGold: 90,
    costInk: 10,
    rarity: 'rare',
    color: '#fbbf24',
    value: 'Le Rapide',
  },
  {
    key: 'title_golem_slayer',
    category: 'title',
    name: { fr: 'Pourfendeur de Golem', en: 'Golem Slayer' },
    desc: { fr: 'Porté par ceux qui brisent la pierre avec leurs doigts.', en: 'Worn by those who shatter stone with their keystrokes.' },
    costGold: 200,
    costInk: 30,
    rarity: 'epic',
    color: '#94a3b8',
    value: 'Pourfendeur de Golem',
  },
  {
    key: 'title_dragon_tamer',
    category: 'title',
    name: { fr: 'Fléau du Dragon', en: 'Dragonbane' },
    desc: { fr: 'Marque des champions du Sanctuaire du Code.', en: 'Mark of champions of the Code Sanctuary.' },
    costGold: 450,
    costInk: 80,
    rarity: 'legendary',
    color: '#22d3ee',
    value: 'Fléau du Dragon',
  },
  {
    key: 'title_titan_hunter',
    category: 'title',
    name: { fr: 'Chasseur de Titan', en: 'Titan Hunter' },
    desc: { fr: 'Décerné aux héros défiant le Titan d’Encre.', en: 'Awarded to heroes challenging the Ink Titan.' },
    costGold: 600,
    costInk: 120,
    rarity: 'legendary',
    color: '#f472b6',
    value: 'Chasseur de Titan',
  },
];

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'forge',
    name: { fr: 'Forge du Camp', en: 'Camp Forge' },
    desc: {
      fr: 'Produit de l’Or passif et renforce vos armes en combat.',
      en: 'Generates passive Gold and empowers your weapon damage.',
    },
    maxLevel: 5,
    baseCostGold: 80,
    baseCostInk: 10,
    goldPerHourPerLevel: 35,
    inkPerHourPerLevel: 0,
    bonusDesc: { fr: '+4 dégâts / niv.', en: '+4 damage / lvl' },
    color: '#f97316',
  },
  {
    id: 'library',
    name: { fr: 'Bibliothèque Runique', en: 'Rune Library' },
    desc: {
      fr: 'Distille des Éclats d’Encre et augmente vos gains d’XP.',
      en: 'Distills Ink Shards and boosts XP earned.',
    },
    maxLevel: 5,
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
    maxLevel: 5,
    baseCostGold: 110,
    baseCostInk: 15,
    goldPerHourPerLevel: 15,
    inkPerHourPerLevel: 5,
    bonusDesc: { fr: '+0.25s chrono / niv.', en: '+0.25s timer / lvl' },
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
  const wordsTarget = pickSeeded([35, 50, 65], rng);
  const wpmTarget = pickSeeded([35, 45, 55, 65], rng);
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
      rewardXp: 90,
      rewardGold: 80,
      rewardInk: 18,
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
      rewardXp: 110,
      rewardGold: 95,
      rewardInk: 22,
    },
    {
      id: `dq_combat_${dateKey}`,
      kind: 'combat',
      name: { fr: 'Rituel du Sanctuaire', en: 'Sanctuary Ritual' },
      desc: {
        fr: 'Terminez un Donjon du Jour, une Expédition ou un Boss.',
        en: 'Clear a Daily Run, Expedition, or Boss battle.',
      },
      target: 1,
      rewardXp: 140,
      rewardGold: 120,
      rewardInk: 30,
    },
  ];
}

export function getXpForNextLevel(level: number): number {
  return level * 120;
}

export function getBuildingUpgradeCost(building: BuildingDef, currentLevel: number) {
  const mult = Math.pow(1.65, currentLevel - 1);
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
    case 'weapon_gold':
      return '#fbbf24';
    case 'weapon_void':
      return '#e879f9';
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
    case 'aura_stellar':
      return '#a855f7';
    case 'aura_lightning':
      return '#38bdf8';
    default:
      return null;
  }
}

export function getWeeklyWorldBoss(weekKey = getCurrentWeekKey()): WorldBossConfig {
  const rng = createSeededRng(`world-boss:${weekKey}`);
  const bossPool: EnemyId[] = ['ink_titan', 'obsidian_dragon', 'stone_golem'];
  const bossId = weekKey === getCurrentWeekKey() && bossPool.includes('ink_titan')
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
    id: 'ach_camp_architect',
    name: { fr: 'Bâtisseur du Sanctuaire', en: 'Sanctuary Architect' },
    desc: { fr: 'Cumulez 6 niveaux de bâtiments au camp.', en: 'Reach 6 total camp building levels.' },
    rewardGold: 180,
    rewardInk: 35,
    rewardXp: 210,
    target: 6,
    color: '#f97316',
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
];

export const UI_TEXT: Record<
  Lang,
  {
    navSanctuary: string;
    navDaily: string;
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
    navDaily: 'Jour',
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
    navDaily: 'Daily',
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
