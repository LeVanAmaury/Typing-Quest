export type HeroClass = 'Berserker' | 'Tank' | 'Mage';
export type BiomeId =
  | 'forest'
  | 'cavern'
  | 'volcano'
  | 'code_sanctuary'
  | 'glacier'
  | 'citadel';
export type EnemyId =
  | 'goblin'
  | 'skeleton'
  | 'wraith'
  | 'ember_elemental'
  | 'stone_golem'
  | 'number_lich'
  | 'obsidian_dragon'
  | 'frost_archon'
  | 'ink_titan';
export type Lang = 'fr' | 'en';
export type GameMode =
  | 'daily'
  | 'dungeon'
  | 'boss'
  | 'quest'
  | 'training'
  | 'world_boss'
  | 'endless'
  | 'pvp'
  | 'coop';
export type WordPool = 'simple' | 'punctuation' | 'numbers' | 'code' | 'quotes' | 'long_words';
export type ViewId =
  | 'sanctuary'
  | 'daily'
  | 'pvp'
  | 'pvp_combat'
  | 'coop'
  | 'coop_combat'
  | 'tower'
  | 'world_boss'
  | 'expeditions'
  | 'bosses'
  | 'leaderboard'
  | 'quests'
  | 'training'
  | 'hero'
  | 'combat';

export interface Profile {
  id: string;
  username: string;
  hero_class: HeroClass;
  level: number;
  xp: number;
  skill_points: number;
  stat_precision: number;
  stat_speed: number;
  stat_endurance: number;
  stat_focus: number;
  gold: number;
  ink_shards: number;
  streak_days: number;
  last_daily_date: string | null;
  best_wpm: number;
  total_words_typed: number;
  equipped_weapon: string;
  equipped_aura: string;
  equipped_title: string | null;
  equipped_biome_theme: BiomeId;
  camp_forge_level: number;
  camp_library_level: number;
  camp_tower_level: number;
  last_camp_claim_at: string;
  preferred_lang: Lang;
  sound_enabled: boolean;
  best_tower_floor: number;
  ascension_level: number;
  weapon_upgrade_level: number;
  mastery_map: Record<string, number>;
  enemy_kills: Record<string, number>;
  discovered_relics: Record<string, number>;
  equipped_starting_relic: RelicEffectKey | null;
  collection_score: number;
  checkin_day: number;
  last_checkin_date: string | null;
  pvp_rating: number;
  pvp_wins: number;
  pvp_losses: number;
  created_at?: string;
  updated_at?: string;
}

export interface ClassDef {
  id: HeroClass;
  name: Record<Lang, string>;
  role: Record<Lang, string>;
  desc: Record<Lang, string>;
  bonusLabel: Record<Lang, string>;
  spellName: Record<Lang, string>;
  spellDesc: Record<Lang, string>;
  color: string;
  accent: string;
  baseHp: number;
  baseDamage: number;
  xpMultiplier: number;
  critMultiplier: number;
  spellChargePerWord: number;
  focusDiscount: number;
}

export interface BiomeDef {
  id: BiomeId;
  name: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  desc: Record<Lang, string>;
  wordPool: WordPool;
  focusRequired: number;
  minLevel: number;
  bossId: EnemyId;
  enemies: EnemyId[];
  skyColor: string;
  fogColor: string;
  groundColor: string;
  accentColor: string;
  ambientColor: string;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: Record<Lang, string>;
  title?: Record<Lang, string>;
  isBoss: boolean;
  baseHp: number;
  attackDamage: number;
  timerSeconds: number;
  spawnIntervalMs: number;
  minLevel: number;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  rewardXp: number;
  rewardGold: number;
  rewardInk: number;
  biome: BiomeId;
}

export type RelicEffectKey =
  | 'long_word_crit'
  | 'combo_heal'
  | 'burn_dot'
  | 'extra_time'
  | 'double_hit_5'
  | 'room_shield'
  | 'mistake_forgiveness'
  | 'gold_boost'
  | 'spell_charge'
  | 'speed_damage'
  | 'first_strike'
  | 'arcane_echo'
  | 'chain_lightning'
  | 'ink_vampire'
  | 'phoenix_heart'
  | 'chronos_grace'
  | 'double_spell'
  | 'frost_armor'
  | 'treasure_hunter'
  | 'blood_frenzy';

export interface RelicDef {
  id: RelicEffectKey;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  rarity: 'common' | 'rare' | 'epic';
  icon: string;
  color: string;
}

export interface QuestDef {
  id: string;
  chapter: 1 | 2 | 3;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  minLevel: number;
  biome: BiomeId;
  enemyId: EnemyId;
  rooms?: EnemyId[];
  words: Record<Lang, string[]>;
  rewardXp: number;
  rewardGold: number;
  rewardInk: number;
  lootItemKey?: string;
}

export type DailyQuestKind = 'words' | 'wpm' | 'combat' | 'boss' | 'accuracy';

export interface DailyQuestDef {
  id: string;
  kind: DailyQuestKind;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  target: number;
  rewardXp: number;
  rewardGold: number;
  rewardInk: number;
}

export type ItemCategory = 'weapon' | 'aura' | 'title' | 'theme';

export interface ShopItemDef {
  key: string;
  category: ItemCategory;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  costGold: number;
  costInk: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  color: string;
  value: string;
  free?: boolean;
  dropOnly?: boolean;
  achievementOnly?: boolean;
  dropSource?: Record<Lang, string>;
  bonusDamage?: number;
  bonusCrit?: number;
  bonusHp?: number;
  bonusShield?: number;
  bonusSpellCharge?: number;
  bonusXpMult?: number;
  bonusGoldMult?: number;
}

export type BuildingId = 'forge' | 'library' | 'tower';

export interface BuildingDef {
  id: BuildingId;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  maxLevel: number;
  baseCostGold: number;
  baseCostInk: number;
  goldPerHourPerLevel: number;
  inkPerHourPerLevel: number;
  bonusDesc: Record<Lang, string>;
  color: string;
}

export interface DailyModifier {
  id: string;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  color: string;
  enemyHpMult?: number;
  timerMult?: number;
  rewardMult?: number;
  doubleSpellWords?: boolean;
  extraScoreMult?: number;
}

export interface DailyRunConfig {
  dateKey: string;
  biome: BiomeDef;
  modifiers: DailyModifier[];
  enemies: EnemyId[];
  bossId: EnemyId;
  relicSeeds: RelicEffectKey[];
  title: Record<Lang, string>;
}

export interface ActiveCombatConfig {
  mode: 'daily' | 'dungeon' | 'boss' | 'quest' | 'world_boss' | 'endless';
  biome: BiomeId;
  title: string;
  subtitle?: string;
  rooms: EnemyId[];
  wordPool: WordPool;
  customWords?: string[];
  questId?: string;
  bossId?: EnemyId;
  masteryTier?: number;
  masteryKey?: string;
  modifiers?: DailyModifier[];
  dateKey?: string;
  isWorldBoss?: boolean;
  weekKey?: string;
  isEndless?: boolean;
  startFloor?: number;
  isTutorial?: boolean;
}

export interface RunSummary {
  mode: GameMode;
  victory: boolean;
  wpm: number;
  accuracy: number;
  score: number;
  maxCombo: number;
  wordsTyped: number;
  xpEarned: number;
  goldEarned: number;
  inkEarned: number;
  newLevel: number;
  leveledUp: boolean;
  lootItemKey: string | null;
  biomeOrTarget: string;
  streakUpdated?: number;
  totalDamageDealt?: number;
  highestFloor?: number;
  masteryCleared?: number;
  newlyDiscoveredRelics?: RelicEffectKey[];
}

export interface RunHistoryEntry {
  id?: number;
  user_id: string;
  username: string;
  hero_class: HeroClass;
  mode: GameMode;
  biome_or_target: string;
  run_date: string;
  wpm: number;
  accuracy: number;
  score: number;
  max_combo: number;
  words_typed: number;
  victory: boolean;
  created_at: string;
}

export interface UserProgressRow {
  progress_type: 'quest' | 'boss' | 'daily_quest' | 'achievement' | 'wb_milestone';
  target_key: string;
  completed_on: string;
  best_wpm: number;
}

export interface WorldBossMilestone {
  id: string;
  damageRequired: number;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
  lootItemKey?: string;
}

export interface WorldBossKillBounty {
  id: string;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
  guaranteedRelic: boolean;
}

export interface WorldBossConfig {
  weekKey: string;
  bossId: EnemyId;
  biomeId: BiomeId;
  totalHp: number;
  modifiers: DailyModifier[];
  milestones: WorldBossMilestone[];
  killBounty: WorldBossKillBounty;
  title: Record<Lang, string>;
}

export interface WorldBossHit {
  id?: number;
  week_key: string;
  user_id: string;
  username: string;
  hero_class: HeroClass;
  damage: number;
  wpm: number;
  created_at: string;
}

export interface AchievementDef {
  id: string;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
  target: number;
  color: string;
  category: 'combat' | 'speed' | 'progression' | 'collection';
  lootItemKey?: string;
}

export type RelicSetId = 'set_blade' | 'set_aegis' | 'set_arcane' | 'set_fortune';

export interface RelicSetDef {
  id: RelicSetId;
  name: Record<Lang, string>;
  bonusLabel: Record<Lang, string>;
  relics: RelicEffectKey[];
  color: string;
}

export interface DailyCheckinRewardDef {
  day: number;
  gold: number;
  ink: number;
  xp: number;
  guaranteedRelic?: boolean;
  label: Record<Lang, string>;
}

export type GlobalLeaderboardCategory = 'wpm' | 'tower' | 'prestige' | 'collection' | 'streak' | 'pvp';

export interface GlobalLeaderboardRow {
  id: string;
  username: string;
  hero_class: HeroClass;
  level: number;
  ascension_level: number;
  best_wpm: number;
  best_tower_floor: number;
  streak_days: number;
  total_words_typed: number;
  equipped_title: string | null;
  discovered_relics: Record<string, number>;
  collection_score: number;
  pvp_rating: number;
  pvp_wins: number;
  pvp_losses: number;
}

export interface MasteryTierDef {
  tier: number;
  name: Record<Lang, string>;
  color: string;
  hpMult: number;
  dmgMult: number;
  timerMult: number;
  rewardMult: number;
}

export interface TowerMilestoneDef {
  floor: number;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
  lootItemKey?: string;
}

export type PvpBotDifficulty = 'apprentice' | 'champion' | 'grandmaster';

export interface PvpFighterInfo {
  peerId: string;
  userId: string | null;
  username: string;
  heroClass: HeroClass;
  level: number;
  ascensionLevel: number;
  weaponKey: string;
  auraKey: string;
  title: string | null;
  rating: number;
  ready?: boolean;
}

export interface PvpMatchConfig {
  roomCode: string;
  seed: string;
  biome: BiomeId;
  lang: Lang;
  isBot: boolean;
  botDifficulty?: PvpBotDifficulty;
  isHost: boolean;
  me: PvpFighterInfo;
  opponent: PvpFighterInfo;
  initialLastEventId?: number;
}

export interface PvpMatchRecord {
  id?: number;
  room_code: string;
  winner_id?: string | null;
  winner_name: string;
  winner_class: HeroClass;
  winner_wpm: number;
  loser_id?: string | null;
  loser_name: string;
  loser_class: HeroClass;
  loser_wpm: number;
  biome: BiomeId;
  duration_sec: number;
  elo_delta: number;
  is_bot: boolean;
  created_at: string;
}

export interface PvpResultSummary {
  victory: boolean;
  byForfeit?: boolean;
  isBot: boolean;
  myWpm: number;
  myAccuracy: number;
  myMaxCombo: number;
  myWordsTyped: number;
  oppWpm: number;
  oppName: string;
  oppClass: HeroClass;
  eloDelta: number;
  newRating: number;
  xpEarned: number;
  goldEarned: number;
  inkEarned: number;
  leveledUp: boolean;
  newLevel: number;
  durationSec: number;
  lootItemKey?: string | null;
}

export type CoopDifficulty = 'normal' | 'heroic' | 'mythic';
export type CoopTeamBuffType = 'team_shield' | 'team_freeze' | 'team_fury';

export interface CoopPlayerState {
  peerId: string;
  userId: string | null;
  username: string;
  heroClass: HeroClass;
  level: number;
  ascensionLevel: number;
  weaponKey: string;
  auraKey: string;
  title: string | null;
  isBot?: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  damageDealt: number;
  wpm: number;
  spellsCast: number;
  seenAt?: string;
}

export interface CoopRoomRow {
  code: string;
  boss_id: EnemyId;
  difficulty: CoopDifficulty;
  lang: Lang;
  is_public: boolean;
  seed: string;
  status: 'waiting' | 'active' | 'victory' | 'defeat';
  host_peer_id: string;
  players: CoopPlayerState[];
  boss_hp: number;
  boss_max_hp: number;
  started_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CoopEventRow {
  id: number;
  room_code: string;
  sender_peer_id: string;
  event_type:
    | 'room_config'
    | 'raid_start'
    | 'boss_hit'
    | 'team_buff'
    | 'player_state'
    | 'player_revive'
    | 'raid_end'
    | 'lobby_chat';
  payload: Record<string, unknown>;
  created_at?: string;
}

export interface CoopMatchConfig {
  roomCode: string;
  bossId: EnemyId;
  difficulty: CoopDifficulty;
  seed: string;
  lang: Lang;
  isHost: boolean;
  myPeerId: string;
  bossMaxHp: number;
  initialPlayers: CoopPlayerState[];
  initialLastEventId: number;
}

export interface CoopRaidRecord {
  id?: number;
  room_code: string;
  boss_id: EnemyId;
  difficulty: CoopDifficulty;
  victory: boolean;
  duration_sec: number;
  total_damage: number;
  mvp_name: string;
  player_count: number;
  squad_summary: {
    username: string;
    heroClass: HeroClass;
    damageDealt: number;
    wpm: number;
    spellsCast: number;
  }[];
  created_at: string;
}

export interface CoopResultSummary {
  victory: boolean;
  bossId: EnemyId;
  difficulty: CoopDifficulty;
  durationSec: number;
  totalDamage: number;
  mvpName: string;
  isMvp: boolean;
  squad: CoopPlayerState[];
  xpEarned: number;
  goldEarned: number;
  inkEarned: number;
  leveledUp: boolean;
  newLevel: number;
  lootItemKey?: string | null;
}

export type MainQuestActionTarget =
  | 'tutorial'
  | 'expeditions'
  | 'hero'
  | 'bosses'
  | 'coop'
  | 'world_boss'
  | 'ascension'
  | 'tower';

export interface MainQuestStepDef {
  id: string;
  order: number;
  title: Record<Lang, string>;
  desc: Record<Lang, string>;
  unlockLabel: Record<Lang, string>;
  target: number;
  rewardGold: number;
  rewardInk: number;
  rewardXp: number;
  actionTarget: MainQuestActionTarget;
  actionLabel: Record<Lang, string>;
}

export interface PrestigePerkDef {
  rank: number;
  reqLevel: number;
  title: Record<Lang, string>;
  unlocks: Record<Lang, string[]>;
  color: string;
}

export interface ProgressionUnlocks {
  tutorialDone: boolean;
  expeditions: boolean;
  bosses: boolean;
  daily: boolean;
  pvp: boolean;
  leaderboard: boolean;
  coop: boolean;
  worldBoss: boolean;
  tower: boolean;
  masteryHighTiers: boolean;
  coopMythic: boolean;
  unlockedBosses: Record<EnemyId, boolean>;
  clearedBiomesCount: number;
  bossesDefeatedCount: number;
}

export type ConsumableId = 'elixir_heal' | 'scroll_freeze' | 'talisman_loot';

export interface ConsumableDef {
  id: ConsumableId;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  costGold: number;
  costInk: number;
  hotkey?: string;
  color: string;
}

export type ConsumableInventory = Record<ConsumableId, number>;

export type BossMechanicTag = 'armor' | 'formula' | 'ember' | 'frost' | 'corrupt';

export interface BossMechanicDef {
  tag: BossMechanicTag;
  name: Record<Lang, string>;
  badge: Record<Lang, string>;
  desc: Record<Lang, string>;
  color: string;
}
