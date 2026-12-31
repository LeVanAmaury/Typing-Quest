import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ACHIEVEMENTS,
  ALL_ENEMY_IDS,
  BIOME_SIGNATURE_DROPS,
  BOSS_SIGNATURE_DROPS,
  BUILDINGS,
  CONSUMABLES,
  COOP_DIFFICULTIES,
  DAILY_CHECKIN_REWARDS,
  DROP_POOL_COSMETICS,
  MAIN_QUEST_STEPS,
  RELIC_KEYS,
  RELICS,
  SHOP_ITEMS,
  TOWER_MILESTONES,
  computeCollectionScore,
  getAscensionLevelRequirement,
  getBuildingUpgradeCost,
  getCompletedRelicSets,
  getDailyQuests,
  getDiscoveredRelicCount,
  getOwnedCosmeticCount,
  getProgressionUnlocks,
  getShopItem,
  getWeaponUpgradeCost,
  getWeeklyWorldBoss,
  getXpForNextLevel,
} from '../data/gameData';
import { getCurrentWeekKey, getTodayDateKey, getYesterdayDateKey } from '../lib/seededRandom';
import { soundEngine } from '../lib/sound';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  BiomeId,
  BuildingId,
  ConsumableId,
  ConsumableInventory,
  CoopDifficulty,
  CoopPlayerState,
  CoopRaidRecord,
  CoopResultSummary,
  EnemyId,
  GameMode,
  GlobalLeaderboardCategory,
  GlobalLeaderboardRow,
  HeroClass,
  Lang,
  MainQuestStepDef,
  Profile,
  ProgressionUnlocks,
  PvpMatchRecord,
  PvpResultSummary,
  RelicEffectKey,
  RunHistoryEntry,
  RunSummary,
  UserProgressRow,
  WorldBossHit,
} from '../types/game';

const GUEST_PROFILE_KEY = 'tq3d_guest_profile_v1';
const GUEST_INVENTORY_KEY = 'tq3d_guest_inventory_v1';
const GUEST_PROGRESS_KEY = 'tq3d_guest_progress_v1';
const GUEST_HISTORY_KEY = 'tq3d_guest_history_v1';
const GUEST_DAILY_WORDS_KEY = 'tq3d_daily_words_v1';
const GUEST_WB_HITS_KEY = 'tq3d_wb_hits_v1';
const GUEST_PVP_MATCHES_KEY = 'tq3d_pvp_matches_v1';
const GUEST_COOP_RAIDS_KEY = 'tq3d_coop_raids_v1';
const PREFS_KEY = 'tq3d_prefs_v1';
const CONSUMABLES_KEY_PREFIX = 'tq3d_consumables_v1_';
const DEFAULT_CONSUMABLES: ConsumableInventory = {
  elixir_heal: 1,
  scroll_freeze: 0,
  talisman_loot: 0,
};

const FREE_ITEM_KEYS = SHOP_ITEMS.filter((i) => i.free).map((i) => i.key);

function normalizeUsernameSlug(username: string): string {
  return username
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toAuthEmail(identifier: string): string {
  const clean = identifier.trim();
  if (clean.includes('@')) return clean.toLowerCase();
  return `${normalizeUsernameSlug(clean)}@players.typingquest.gg`;
}

function rollCosmeticDrop(
  ownedInventory: string[],
  preferredKeys: string[],
  chance: number,
  allowFallbackPool = true
): string | null {
  if (Math.random() >= chance) return null;
  const unownedPreferred = Array.from(new Set(preferredKeys)).filter(
    (k) => !ownedInventory.includes(k) && Boolean(getShopItem(k))
  );
  if (unownedPreferred.length > 0) {
    return unownedPreferred[Math.floor(Math.random() * unownedPreferred.length)];
  }
  if (!allowFallbackPool) return null;
  const fallbackPool = DROP_POOL_COSMETICS.filter((i) => !ownedInventory.includes(i.key));
  if (fallbackPool.length === 0) return null;
  return fallbackPool[Math.floor(Math.random() * fallbackPool.length)].key;
}

function createDefaultProfile(
  id: string,
  username: string,
  heroClass: HeroClass = 'Berserker'
): Profile {
  return {
    id,
    username,
    hero_class: heroClass,
    level: 1,
    xp: 0,
    skill_points: 2,
    stat_precision: 0,
    stat_speed: 0,
    stat_endurance: 0,
    stat_focus: 0,
    gold: 160,
    ink_shards: 30,
    streak_days: 0,
    last_daily_date: null,
    best_wpm: 0,
    total_words_typed: 0,
    equipped_weapon: 'starter',
    equipped_aura: 'aura_none',
    equipped_title: null,
    equipped_biome_theme: 'forest',
    camp_forge_level: 1,
    camp_library_level: 1,
    camp_tower_level: 1,
    last_camp_claim_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    preferred_lang: 'fr',
    sound_enabled: true,
    best_tower_floor: 0,
    ascension_level: 0,
    weapon_upgrade_level: 0,
    mastery_map: {},
    enemy_kills: {},
    discovered_relics: {},
    equipped_starting_relic: null,
    collection_score: 0,
    checkin_day: 0,
    last_checkin_date: null,
    pvp_rating: 1000,
    pvp_wins: 0,
    pvp_losses: 0,
  };
}

function normalizeProfile(p: Partial<Profile> & { id: string; username: string }): Profile {
  const base = createDefaultProfile(p.id, p.username, p.hero_class ?? 'Berserker');
  return {
    ...base,
    ...p,
    best_tower_floor: p.best_tower_floor ?? 0,
    ascension_level: p.ascension_level ?? 0,
    weapon_upgrade_level: p.weapon_upgrade_level ?? 0,
    mastery_map: p.mastery_map && typeof p.mastery_map === 'object' ? p.mastery_map : {},
    enemy_kills: p.enemy_kills && typeof p.enemy_kills === 'object' ? p.enemy_kills : {},
    discovered_relics:
      p.discovered_relics && typeof p.discovered_relics === 'object' ? p.discovered_relics : {},
    equipped_starting_relic: p.equipped_starting_relic ?? null,
    collection_score: p.collection_score ?? 0,
    checkin_day: p.checkin_day ?? 0,
    last_checkin_date: p.last_checkin_date ?? null,
    pvp_rating: p.pvp_rating ?? 1000,
    pvp_wins: p.pvp_wins ?? 0,
    pvp_losses: p.pvp_losses ?? 0,
  };
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

interface CampPending {
  gold: number;
  ink: number;
  hoursElapsed: number;
}

interface CompleteRunPayload {
  mode: GameMode;
  biomeOrTarget: string;
  wpm: number;
  accuracy: number;
  score: number;
  maxCombo: number;
  wordsTyped: number;
  victory: boolean;
  xpEarned: number;
  goldEarned: number;
  inkEarned: number;
  questId?: string;
  bossId?: string;
  lootItemKey?: string | null;
  masteryKey?: string;
  masteryTier?: number;
  highestFloor?: number;
  kills?: Record<string, number>;
}

interface RecordPvpResultPayload {
  roomCode: string;
  biome: BiomeId;
  isBot: boolean;
  victory: boolean;
  byForfeit?: boolean;
  myWpm: number;
  myAccuracy: number;
  myMaxCombo: number;
  myWordsTyped: number;
  oppId: string | null;
  oppName: string;
  oppClass: HeroClass;
  oppWpm: number;
  oppRating: number;
  durationSec: number;
  shouldInsertMatch: boolean;
}

interface RecordCoopResultPayload {
  roomCode: string;
  bossId: EnemyId;
  difficulty: CoopDifficulty;
  victory: boolean;
  durationSec: number;
  squad: CoopPlayerState[];
  myPeerId: string;
  myWordsTyped: number;
  myWpm: number;
  shouldInsertRecord: boolean;
}

interface GameStoreValue {
  user: User | null;
  profile: Profile;
  isGuest: boolean;
  isLoading: boolean;
  inventory: string[];
  progress: UserProgressRow[];
  runHistory: RunHistoryEntry[];
  dailyLeaderboard: RunHistoryEntry[];
  endlessLeaderboard: RunHistoryEntry[];
  globalLeaderboard: GlobalLeaderboardRow[];
  isLeaderboardLoading: boolean;
  worldBossHits: WorldBossHit[];
  recentPvpMatches: PvpMatchRecord[];
  recentCoopRaids: CoopRaidRecord[];
  worldBossTotalDamage: number;
  myWorldBossDamage: number;
  isWorldBossDefeated: boolean;
  worldBossSlayerName: string | null;
  isWorldBossBountyClaimed: boolean;
  canClaimWorldBossBounty: boolean;
  todayWordsTyped: number;
  campPending: CampPending;
  canClaimDailyCheckin: boolean;
  claimableAchievementsCount: number;
  toast: string | null;
  showToast: (msg: string) => void;
  setLang: (lang: Lang) => Promise<void>;
  toggleSound: () => Promise<void>;
  signIn: (identifier: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    username: string,
    password: string,
    heroClass: HeroClass
  ) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  upgradeStat: (stat: 'precision' | 'speed' | 'endurance' | 'focus') => Promise<void>;
  setHeroClass: (heroClass: HeroClass) => Promise<void>;
  claimCampResources: () => Promise<{ gold: number; ink: number }>;
  claimDailyCheckin: () => Promise<{
    day: number;
    gold: number;
    ink: number;
    xp: number;
    unlockedRelic: RelicEffectKey | null;
  } | null>;
  upgradeBuilding: (buildingId: BuildingId) => Promise<boolean>;
  upgradeWeapon: () => Promise<boolean>;
  performAscension: () => Promise<boolean>;
  buyOrEquipItem: (itemKey: string) => Promise<void>;
  recordRelicDiscovery: (relicId: RelicEffectKey) => Promise<boolean>;
  equipStartingRelic: (relicId: RelicEffectKey | null) => Promise<void>;
  recordRunResult: (payload: CompleteRunPayload) => Promise<RunSummary>;
  recordPvpResult: (payload: RecordPvpResultPayload) => Promise<PvpResultSummary>;
  refreshPvpMatches: () => Promise<void>;
  recordCoopResult: (payload: RecordCoopResultPayload) => Promise<CoopResultSummary>;
  refreshCoopRaids: () => Promise<void>;
  recordWorldBossHit: (damage: number, wpm: number) => Promise<void>;
  refreshWorldBoss: () => Promise<void>;
  refreshEndlessLeaderboard: () => Promise<void>;
  fetchGlobalLeaderboard: (
    category: GlobalLeaderboardCategory,
    heroClassFilter?: HeroClass | 'ALL'
  ) => Promise<void>;
  claimWorldBossMilestone: (milestoneId: string) => Promise<boolean>;
  claimWorldBossKillBounty: () => Promise<{
    gold: number;
    ink: number;
    xp: number;
    unlockedRelic: RelicEffectKey | null;
    bonusInk: number;
  } | null>;
  claimTowerMilestone: (floor: number) => Promise<boolean>;
  claimAchievement: (achievementId: string) => Promise<boolean>;
  claimDailyQuest: (questId: string) => Promise<boolean>;
  refreshDailyLeaderboard: () => Promise<void>;
  isQuestCompleted: (questId: string) => boolean;
  isBossDefeated: (bossId: string) => boolean;
  isDailyQuestClaimed: (questId: string) => boolean;
  isAchievementClaimed: (achievementId: string) => boolean;
  isMilestoneClaimed: (milestoneId: string) => boolean;
  isTowerMilestoneClaimed: (floor: number) => boolean;
  getMasteryCleared: (key: string) => number;
  getEnemyKills: (enemyId: EnemyId) => number;
  getAchievementProgress: (achievementId: string) => number;
  unlocks: ProgressionUnlocks;
  completeTutorial: () => Promise<void>;
  currentMainQuestStep: MainQuestStepDef | null;
  canClaimMainQuest: boolean;
  isMainQuestClaimed: (stepId: string) => boolean;
  getMainQuestProgress: (stepId: string) => number;
  claimMainQuestStep: (stepId: string) => Promise<boolean>;
  forgiveAccents: boolean;
  toggleForgiveAccents: () => void;
  soundVolume: number;
  setSoundVolume: (val: number) => void;
  consumables: ConsumableInventory;
  talismanArmed: boolean;
  toggleTalismanArmed: () => void;
  buyConsumable: (id: ConsumableId) => Promise<boolean>;
  useConsumable: (id: ConsumableId) => boolean;
  respecStats: () => Promise<boolean>;
  resetGuestSave: () => void;
}

const GameStoreContext = createContext<GameStoreValue | null>(null);

export function GameStoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<Profile>(() =>
    normalizeProfile(
      readLocal<Profile>(GUEST_PROFILE_KEY, createDefaultProfile('guest', 'Aventurier', 'Berserker'))
    )
  );
  const [inventory, setInventory] = useState<string[]>(() => {
    const saved = readLocal<string[]>(GUEST_INVENTORY_KEY, FREE_ITEM_KEYS);
    return Array.from(new Set([...FREE_ITEM_KEYS, ...saved]));
  });
  const [progress, setProgress] = useState<UserProgressRow[]>(() =>
    readLocal<UserProgressRow[]>(GUEST_PROGRESS_KEY, [])
  );
  const [runHistory, setRunHistory] = useState<RunHistoryEntry[]>(() =>
    readLocal<RunHistoryEntry[]>(GUEST_HISTORY_KEY, [])
  );
  const [dailyLeaderboard, setDailyLeaderboard] = useState<RunHistoryEntry[]>([]);
  const [endlessLeaderboard, setEndlessLeaderboard] = useState<RunHistoryEntry[]>([]);
  const [globalLeaderboard, setGlobalLeaderboard] = useState<GlobalLeaderboardRow[]>([]);
  const [isLeaderboardLoading, setIsLeaderboardLoading] = useState(false);
  const [worldBossHits, setWorldBossHits] = useState<WorldBossHit[]>(() =>
    readLocal<WorldBossHit[]>(GUEST_WB_HITS_KEY, []).filter(
      (h) => h.week_key === getCurrentWeekKey()
    )
  );
  const [recentPvpMatches, setRecentPvpMatches] = useState<PvpMatchRecord[]>(() =>
    readLocal<PvpMatchRecord[]>(GUEST_PVP_MATCHES_KEY, [])
  );
  const [recentCoopRaids, setRecentCoopRaids] = useState<CoopRaidRecord[]>(() =>
    readLocal<CoopRaidRecord[]>(GUEST_COOP_RAIDS_KEY, [])
  );
  const [todayWordsTyped, setTodayWordsTyped] = useState<number>(() => {
    const saved = readLocal<{ date: string; words: number }>(GUEST_DAILY_WORDS_KEY, {
      date: getTodayDateKey(),
      words: 0,
    });
    return saved.date === getTodayDateKey() ? saved.words : 0;
  });
  const [toast, setToast] = useState<string | null>(null);
  const [forgiveAccents, setForgiveAccents] = useState<boolean>(() => {
    const saved = readLocal<{ forgiveAccents?: boolean }>(PREFS_KEY, {});
    return saved.forgiveAccents !== false;
  });
  const [soundVolume, setSoundVolumeState] = useState<number>(() => {
    const saved = readLocal<{ soundVolume?: number }>(PREFS_KEY, {});
    const v = typeof saved.soundVolume === 'number' ? Math.max(0, Math.min(1, saved.soundVolume)) : 0.75;
    soundEngine.setVolume(v);
    return v;
  });
  const [consumables, setConsumables] = useState<ConsumableInventory>(() =>
    readLocal<ConsumableInventory>(`${CONSUMABLES_KEY_PREFIX}guest`, DEFAULT_CONSUMABLES)
  );
  const [talismanArmed, setTalismanArmed] = useState(false);

  const consumablesStorageKey = `${CONSUMABLES_KEY_PREFIX}${user?.id ?? 'guest'}`;

  useEffect(() => {
    const loaded = readLocal<ConsumableInventory>(consumablesStorageKey, DEFAULT_CONSUMABLES);
    setConsumables({
      elixir_heal: loaded.elixir_heal ?? 0,
      scroll_freeze: loaded.scroll_freeze ?? 0,
      talisman_loot: loaded.talisman_loot ?? 0,
    });
    if ((loaded.talisman_loot ?? 0) <= 0) setTalismanArmed(false);
  }, [consumablesStorageKey]);

  const toggleForgiveAccents = useCallback(() => {
    setForgiveAccents((prev) => {
      const next = !prev;
      const saved = readLocal<Record<string, unknown>>(PREFS_KEY, {});
      writeLocal(PREFS_KEY, { ...saved, forgiveAccents: next });
      return next;
    });
  }, []);

  const setSoundVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    soundEngine.setVolume(clamped);
    setSoundVolumeState(clamped);
    const saved = readLocal<Record<string, unknown>>(PREFS_KEY, {});
    writeLocal(PREFS_KEY, { ...saved, soundVolume: clamped });
  }, []);

  const toggleTalismanArmed = useCallback(() => {
    setTalismanArmed((prev) => {
      if (!prev && (consumables.talisman_loot ?? 0) <= 0) return false;
      return !prev;
    });
  }, [consumables.talisman_loot]);

  const useConsumable = useCallback(
    (id: ConsumableId): boolean => {
      if ((consumables[id] ?? 0) <= 0) return false;
      setConsumables((prev) => {
        const nextCount = Math.max(0, (prev[id] ?? 0) - 1);
        const next = { ...prev, [id]: nextCount };
        writeLocal(consumablesStorageKey, next);
        if (id === 'talisman_loot' && nextCount <= 0) setTalismanArmed(false);
        return next;
      });
      return true;
    },
    [consumables, consumablesStorageKey]
  );

  const consumeTalismanBonus = useCallback((): number => {
    if (!talismanArmed || (consumables.talisman_loot ?? 0) <= 0) return 0;
    useConsumable('talisman_loot');
    return 0.25;
  }, [consumables.talisman_loot, talismanArmed, useConsumable]);
  const [tick, setTick] = useState(0);

  const isGuest = !user;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  useEffect(() => {
    soundEngine.setEnabled(profile.sound_enabled);
  }, [profile.sound_enabled]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

  const refreshDailyLeaderboard = useCallback(async () => {
    const today = getTodayDateKey();
    if (supabase) {
      const { data } = await supabase
        .from('run_history')
        .select('*')
        .eq('mode', 'daily')
        .eq('run_date', today)
        .order('score', { ascending: false })
        .limit(12);
      if (data) {
        setDailyLeaderboard(data as RunHistoryEntry[]);
        return;
      }
    }
    const localDaily = readLocal<RunHistoryEntry[]>(GUEST_HISTORY_KEY, [])
      .filter((r) => r.mode === 'daily' && r.run_date === today)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
    setDailyLeaderboard(localDaily);
  }, []);

  const refreshWorldBoss = useCallback(async () => {
    const weekKey = getCurrentWeekKey();
    if (supabase) {
      const { data } = await supabase
        .from('world_boss_hits')
        .select('*')
        .eq('week_key', weekKey)
        .order('created_at', { ascending: false })
        .limit(250);
      if (data) {
        setWorldBossHits(data as WorldBossHit[]);
        return;
      }
    }
    const localHits = readLocal<WorldBossHit[]>(GUEST_WB_HITS_KEY, []).filter(
      (h) => h.week_key === weekKey
    );
    setWorldBossHits(localHits);
  }, []);

  const refreshEndlessLeaderboard = useCallback(async () => {
    if (supabase) {
      const { data } = await supabase
        .from('run_history')
        .select('*')
        .eq('mode', 'endless')
        .order('score', { ascending: false })
        .limit(12);
      if (data) {
        setEndlessLeaderboard(data as RunHistoryEntry[]);
        return;
      }
    }
    const localEndless = readLocal<RunHistoryEntry[]>(GUEST_HISTORY_KEY, [])
      .filter((r) => r.mode === 'endless')
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
    setEndlessLeaderboard(localEndless);
  }, []);

  const refreshCoopRaids = useCallback(async () => {
    if (supabase) {
      const { data } = await supabase
        .from('coop_raids')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12);
      if (data) {
        setRecentCoopRaids(data as CoopRaidRecord[]);
        return;
      }
    }
    setRecentCoopRaids(readLocal<CoopRaidRecord[]>(GUEST_COOP_RAIDS_KEY, []).slice(0, 12));
  }, []);

  const refreshPvpMatches = useCallback(async () => {
    if (supabase) {
      const { data } = await supabase
        .from('pvp_matches')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(12);
      if (data) {
        setRecentPvpMatches(data as PvpMatchRecord[]);
        return;
      }
    }
    setRecentPvpMatches(readLocal<PvpMatchRecord[]>(GUEST_PVP_MATCHES_KEY, []).slice(0, 12));
  }, []);

  const fetchGlobalLeaderboard = useCallback(
    async (category: GlobalLeaderboardCategory, heroClassFilter: HeroClass | 'ALL' = 'ALL') => {
      setIsLeaderboardLoading(true);
      try {
        if (supabase) {
          let query = supabase
            .from('profiles')
            .select(
              'id, username, hero_class, level, ascension_level, best_wpm, best_tower_floor, streak_days, total_words_typed, equipped_title, discovered_relics, collection_score, pvp_rating, pvp_wins, pvp_losses'
            );
          if (heroClassFilter !== 'ALL') {
            query = query.eq('hero_class', heroClassFilter);
          }
          if (category === 'wpm') {
            query = query.order('best_wpm', { ascending: false }).order('level', { ascending: false });
          } else if (category === 'tower') {
            query = query
              .order('best_tower_floor', { ascending: false })
              .order('best_wpm', { ascending: false });
          } else if (category === 'prestige') {
            query = query
              .order('ascension_level', { ascending: false })
              .order('level', { ascending: false })
              .order('xp', { ascending: false });
          } else if (category === 'collection') {
            query = query
              .order('collection_score', { ascending: false })
              .order('level', { ascending: false });
          } else if (category === 'pvp') {
            query = query
              .order('pvp_rating', { ascending: false })
              .order('pvp_wins', { ascending: false });
          } else {
            query = query
              .order('streak_days', { ascending: false })
              .order('total_words_typed', { ascending: false });
          }
          const { data } = await query.limit(50);
          if (data) {
            setGlobalLeaderboard(
              (data as Partial<GlobalLeaderboardRow>[]).map((row) => ({
                id: row.id ?? '',
                username: row.username ?? 'Hero',
                hero_class: (row.hero_class as HeroClass) ?? 'Berserker',
                level: row.level ?? 1,
                ascension_level: row.ascension_level ?? 0,
                best_wpm: row.best_wpm ?? 0,
                best_tower_floor: row.best_tower_floor ?? 0,
                streak_days: row.streak_days ?? 0,
                total_words_typed: row.total_words_typed ?? 0,
                equipped_title: row.equipped_title ?? null,
                discovered_relics:
                  row.discovered_relics && typeof row.discovered_relics === 'object'
                    ? row.discovered_relics
                    : {},
                collection_score: row.collection_score ?? 0,
                pvp_rating: row.pvp_rating ?? 1000,
                pvp_wins: row.pvp_wins ?? 0,
                pvp_losses: row.pvp_losses ?? 0,
              }))
            );
            return;
          }
        }
        if (heroClassFilter === 'ALL' || profile.hero_class === heroClassFilter) {
          setGlobalLeaderboard([
            {
              id: profile.id,
              username: profile.username,
              hero_class: profile.hero_class,
              level: profile.level,
              ascension_level: profile.ascension_level,
              best_wpm: profile.best_wpm,
              best_tower_floor: profile.best_tower_floor,
              streak_days: profile.streak_days,
              total_words_typed: profile.total_words_typed,
              equipped_title: profile.equipped_title,
              discovered_relics: profile.discovered_relics,
              collection_score: profile.collection_score,
              pvp_rating: profile.pvp_rating,
              pvp_wins: profile.pvp_wins,
              pvp_losses: profile.pvp_losses,
            },
          ]);
        } else {
          setGlobalLeaderboard([]);
        }
      } finally {
        setIsLeaderboardLoading(false);
      }
    },
    [profile]
  );

  const loadAuthenticatedUserData = useCallback(async (authUser: User) => {
    if (!supabase) return;
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    let loadedProfile: Profile;
    if (existingProfile) {
      loadedProfile = normalizeProfile(existingProfile as Profile);
    } else {
      const meta = (authUser.user_metadata ?? {}) as {
        username?: string;
        hero_class?: HeroClass;
      };
      const baseName =
        meta.username?.trim() ||
        authUser.email?.split('@')[0]?.replace(/[^a-zA-Z0-9_-]/g, '') ||
        'Hero';
      const uniqueName = `${baseName}`;
      const chosenClass: HeroClass =
        meta.hero_class === 'Tank' || meta.hero_class === 'Mage' ? meta.hero_class : 'Berserker';

      const fresh = createDefaultProfile(authUser.id, uniqueName, chosenClass);
      const { data: inserted, error: insertErr } = await supabase
        .from('profiles')
        .insert({
          id: fresh.id,
          username: fresh.username,
          hero_class: fresh.hero_class,
          level: fresh.level,
          xp: fresh.xp,
          skill_points: fresh.skill_points,
          gold: fresh.gold,
          ink_shards: fresh.ink_shards,
          equipped_weapon: fresh.equipped_weapon,
          equipped_aura: fresh.equipped_aura,
          equipped_biome_theme: fresh.equipped_biome_theme,
        })
        .select('*')
        .maybeSingle();

      if (insertErr) {
        const retryName = `${baseName}_${authUser.id.slice(0, 4)}`;
        const { data: retried } = await supabase
          .from('profiles')
          .insert({
            id: fresh.id,
            username: retryName,
            hero_class: fresh.hero_class,
            level: fresh.level,
            xp: fresh.xp,
            skill_points: fresh.skill_points,
            gold: fresh.gold,
            ink_shards: fresh.ink_shards,
            equipped_weapon: fresh.equipped_weapon,
            equipped_aura: fresh.equipped_aura,
            equipped_biome_theme: fresh.equipped_biome_theme,
          })
          .select('*')
          .maybeSingle();
        loadedProfile = (retried as Profile) || fresh;
      } else {
        loadedProfile = (inserted as Profile) || fresh;
      }
    }

    setProfile(loadedProfile);

    const [{ data: invRows }, { data: progRows }, { data: histRows }] = await Promise.all([
      supabase.from('user_inventory').select('item_key').eq('user_id', authUser.id),
      supabase
        .from('user_progress')
        .select('progress_type, target_key, completed_on, best_wpm')
        .eq('user_id', authUser.id),
      supabase
        .from('run_history')
        .select('*')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })
        .limit(40),
    ]);

    const itemKeys = (invRows ?? []).map((r: { item_key: string }) => r.item_key);
    setInventory(Array.from(new Set([...FREE_ITEM_KEYS, ...itemKeys])));
    setProgress((progRows ?? []) as UserProgressRow[]);
    const hist = (histRows ?? []) as RunHistoryEntry[];
    setRunHistory(hist);

    const today = getTodayDateKey();
    const wordsToday = hist
      .filter((r) => r.run_date === today)
      .reduce((sum, r) => sum + (r.words_typed || 0), 0);
    setTodayWordsTyped(wordsToday);
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (isSupabaseConfigured && supabase) {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user && active) {
          setUser(session.user);
          await loadAuthenticatedUserData(session.user);
        }
        await refreshDailyLeaderboard();
        await refreshWorldBoss();
        await refreshEndlessLeaderboard();
        await refreshPvpMatches();
        await refreshCoopRaids();

        supabase.auth.onAuthStateChange(async (_event, nextSession) => {
          if (!active) return;
          if (nextSession?.user) {
            setUser(nextSession.user);
            await loadAuthenticatedUserData(nextSession.user);
          } else {
            setUser(null);
            setProfile(
              normalizeProfile(
                readLocal<Profile>(
                  GUEST_PROFILE_KEY,
                  createDefaultProfile('guest', 'Aventurier', 'Berserker')
                )
              )
            );
            setInventory(
              Array.from(
                new Set([
                  ...FREE_ITEM_KEYS,
                  ...readLocal<string[]>(GUEST_INVENTORY_KEY, FREE_ITEM_KEYS),
                ])
              )
            );
            setProgress(readLocal<UserProgressRow[]>(GUEST_PROGRESS_KEY, []));
            setRunHistory(readLocal<RunHistoryEntry[]>(GUEST_HISTORY_KEY, []));
          }
          await refreshDailyLeaderboard();
          await refreshWorldBoss();
          await refreshEndlessLeaderboard();
          await refreshPvpMatches();
          await refreshCoopRaids();
        });
      } else {
        await refreshDailyLeaderboard();
        await refreshWorldBoss();
        await refreshEndlessLeaderboard();
        await refreshPvpMatches();
        await refreshCoopRaids();
      }
      if (active) setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [
    loadAuthenticatedUserData,
    refreshCoopRaids,
    refreshDailyLeaderboard,
    refreshEndlessLeaderboard,
    refreshPvpMatches,
    refreshWorldBoss,
  ]);

  const persistProfilePatch = useCallback(
    async (patch: Partial<Profile>) => {
      let nextProfile!: Profile;
      setProfile((prev) => {
        nextProfile = { ...prev, ...patch, updated_at: new Date().toISOString() };
        if (!user) {
          writeLocal(GUEST_PROFILE_KEY, nextProfile);
        }
        return nextProfile;
      });
      if (user && supabase) {
        await supabase.from('profiles').update(patch).eq('id', user.id);
      }
      return nextProfile;
    },
    [user]
  );

  const calcCollectionScore = useCallback(
    (overrides?: {
      discoveredRelics?: Record<string, number>;
      claimedAchievements?: number;
      enemyKills?: Record<string, number>;
      masteryMap?: Record<string, number>;
      inv?: string[];
    }) => {
      const invList = overrides?.inv ?? inventory;
      const ownedNonFreeItems = invList.filter((k) => !FREE_ITEM_KEYS.includes(k)).length;
      const claimedAchievements =
        overrides?.claimedAchievements ??
        progress.filter(
          (p) =>
            p.progress_type === 'achievement' &&
            !p.target_key.startsWith('tower_ms_') &&
            !p.target_key.startsWith('sys_') &&
            !p.target_key.startsWith('mq_')
        ).length;
      return computeCollectionScore({
        discoveredRelics: overrides?.discoveredRelics ?? profile.discovered_relics,
        claimedAchievements,
        enemyKills: overrides?.enemyKills ?? profile.enemy_kills,
        masteryMap: overrides?.masteryMap ?? profile.mastery_map,
        ownedNonFreeItems,
      });
    },
    [inventory, profile.discovered_relics, profile.enemy_kills, profile.mastery_map, progress]
  );

  const canClaimDailyCheckin = profile.last_checkin_date !== getTodayDateKey();

  const campPending = useMemo<CampPending>(() => {
    void tick;
    const lastClaim = new Date(profile.last_camp_claim_at).getTime();
    const diffMs = Math.max(0, Date.now() - lastClaim);
    const hoursElapsed = Math.min(24, diffMs / (1000 * 60 * 60));

    const forgeDef = BUILDINGS[0];
    const libDef = BUILDINGS[1];
    const towerDef = BUILDINGS[2];

    const goldPerHour =
      profile.camp_forge_level * forgeDef.goldPerHourPerLevel +
      profile.camp_library_level * libDef.goldPerHourPerLevel +
      profile.camp_tower_level * towerDef.goldPerHourPerLevel;
    const inkPerHour =
      profile.camp_library_level * libDef.inkPerHourPerLevel +
      profile.camp_tower_level * towerDef.inkPerHourPerLevel;

    return {
      gold: Math.floor(goldPerHour * hoursElapsed),
      ink: Math.floor(inkPerHour * hoursElapsed),
      hoursElapsed,
    };
  }, [
    profile.last_camp_claim_at,
    profile.camp_forge_level,
    profile.camp_library_level,
    profile.camp_tower_level,
    tick,
  ]);

  const setLang = useCallback(
    async (lang: Lang) => {
      await persistProfilePatch({ preferred_lang: lang });
    },
    [persistProfilePatch]
  );

  const toggleSound = useCallback(async () => {
    const next = !profile.sound_enabled;
    soundEngine.setEnabled(next);
    await persistProfilePatch({ sound_enabled: next });
  }, [profile.sound_enabled, persistProfilePatch]);

  const signIn = useCallback(
    async (identifier: string, password: string) => {
      if (!supabase) return { error: 'Supabase non configuré.' };
      const clean = identifier.trim();
      if (!clean) {
        return {
          error:
            profile.preferred_lang === 'fr'
              ? 'Entrez votre pseudo ou email.'
              : 'Enter your username or email.',
        };
      }
      const email = toAuthEmail(clean);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (/invalid login credentials/i.test(error.message)) {
          return {
            error:
              profile.preferred_lang === 'fr'
                ? 'Pseudo ou mot de passe incorrect.'
                : 'Incorrect username or password.',
          };
        }
        if (/email not confirmed/i.test(error.message)) {
          return {
            error:
              profile.preferred_lang === 'fr'
                ? 'Désactivez « Confirm email » dans Supabase Dashboard (Authentication → Providers → Email).'
                : 'Disable "Confirm email" in Supabase Dashboard (Authentication → Providers → Email).',
          };
        }
        return { error: error.message };
      }
      return {};
    },
    [profile.preferred_lang]
  );

  const signUp = useCallback(
    async (username: string, password: string, heroClass: HeroClass) => {
      if (!supabase) return { error: 'Supabase non configuré.' };
      const slug = normalizeUsernameSlug(username);
      if (slug.length < 3) {
        return {
          error:
            profile.preferred_lang === 'fr'
              ? 'Pseudo : au moins 3 lettres ou chiffres.'
              : 'Username: at least 3 letters or numbers.',
        };
      }
      const email = `${slug}@players.typingquest.gg`;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username.trim(),
            hero_class: heroClass,
          },
        },
      });
      if (error) {
        if (/user already registered|already exists/i.test(error.message)) {
          return {
            error:
              profile.preferred_lang === 'fr'
                ? 'Ce pseudo est déjà pris.'
                : 'This username is already taken.',
          };
        }
        return { error: error.message };
      }
      if (!data.session) {
        const retry = await supabase.auth.signInWithPassword({ email, password });
        if (retry.error) {
          if (/email not confirmed/i.test(retry.error.message)) {
            return {
              error:
                profile.preferred_lang === 'fr'
                  ? 'Compte créé, mais Supabase demande encore une confirmation email. Désactivez « Confirm email » dans Supabase Dashboard (Authentication → Providers → Email).'
                  : 'Account created, but Supabase still requires email confirmation. Disable "Confirm email" in Supabase Dashboard (Authentication → Providers → Email).',
            };
          }
          return { error: retry.error.message };
        }
      }
      return {};
    },
    [profile.preferred_lang]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    showToast(profile.preferred_lang === 'fr' ? 'Déconnecté.' : 'Signed out.');
  }, [profile.preferred_lang, showToast]);

  const upgradeStat = useCallback(
    async (stat: 'precision' | 'speed' | 'endurance' | 'focus') => {
      if (profile.skill_points <= 0) return;
      soundEngine.playCoin();
      const key = `stat_${stat}` as
        | 'stat_precision'
        | 'stat_speed'
        | 'stat_endurance'
        | 'stat_focus';
      await persistProfilePatch({
        skill_points: profile.skill_points - 1,
        [key]: profile[key] + 1,
      });
    },
    [profile, persistProfilePatch]
  );

  const setHeroClass = useCallback(
    async (heroClass: HeroClass) => {
      soundEngine.playCoin();
      await persistProfilePatch({ hero_class: heroClass });
      showToast(
        profile.preferred_lang === 'fr'
          ? `Classe changée : ${heroClass}`
          : `Class changed: ${heroClass}`
      );
    },
    [persistProfilePatch, profile.preferred_lang, showToast]
  );

  const buyConsumable = useCallback(
    async (id: ConsumableId): Promise<boolean> => {
      const def = CONSUMABLES[id];
      if (!def) return false;
      if (profile.gold < def.costGold || profile.ink_shards < def.costInk) {
        soundEngine.playError();
        showToast(
          profile.preferred_lang === 'fr'
            ? 'Or ou Encre insuffisants !'
            : 'Not enough Gold or Ink!'
        );
        return false;
      }
      await persistProfilePatch({
        gold: profile.gold - def.costGold,
        ink_shards: profile.ink_shards - def.costInk,
      });
      setConsumables((prev) => {
        const next = { ...prev, [id]: (prev[id] ?? 0) + 1 };
        writeLocal(consumablesStorageKey, next);
        return next;
      });
      soundEngine.playCoin();
      showToast(
        profile.preferred_lang === 'fr'
          ? `${def.name.fr} acheté (+1)`
          : `${def.name.en} purchased (+1)`
      );
      return true;
    },
    [consumablesStorageKey, persistProfilePatch, profile.gold, profile.ink_shards, profile.preferred_lang, showToast]
  );

  const respecStats = useCallback(async (): Promise<boolean> => {
    const totalSpent =
      profile.stat_precision +
      profile.stat_speed +
      profile.stat_endurance +
      profile.stat_focus;
    if (totalSpent <= 0) return false;
    const cost = totalSpent <= 4 ? 0 : 100;
    if (profile.gold < cost) {
      soundEngine.playError();
      showToast(
        profile.preferred_lang === 'fr'
          ? `Or insuffisant (${cost}g requis).`
          : `Not enough Gold (${cost}g required).`
      );
      return false;
    }
    await persistProfilePatch({
      gold: profile.gold - cost,
      skill_points: profile.skill_points + totalSpent,
      stat_precision: 0,
      stat_speed: 0,
      stat_endurance: 0,
      stat_focus: 0,
    });
    soundEngine.playLevelUp();
    showToast(
      profile.preferred_lang === 'fr'
        ? `${totalSpent} point(s) d’attribut réinitialisé(s) !`
        : `${totalSpent} attribute point(s) refunded!`
    );
    return true;
  }, [persistProfilePatch, profile, showToast]);

  const resetGuestSave = useCallback(() => {
    if (user) return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('tq3d_')) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  }, [user]);

  const claimCampResources = useCallback(async () => {
    const gainedGold = campPending.gold;
    const gainedInk = campPending.ink;
    if (gainedGold <= 0 && gainedInk <= 0) {
      return { gold: 0, ink: 0 };
    }
    soundEngine.playCoin();
    await persistProfilePatch({
      gold: profile.gold + gainedGold,
      ink_shards: profile.ink_shards + gainedInk,
      last_camp_claim_at: new Date().toISOString(),
    });
    showToast(
      profile.preferred_lang === 'fr'
        ? `+${gainedGold} Or • +${gainedInk} Encre récoltés !`
        : `+${gainedGold} Gold • +${gainedInk} Ink claimed!`
    );
    return { gold: gainedGold, ink: gainedInk };
  }, [campPending, profile.gold, profile.ink_shards, profile.preferred_lang, persistProfilePatch, showToast]);

  const upgradeBuilding = useCallback(
    async (buildingId: BuildingId) => {
      const def = BUILDINGS.find((b) => b.id === buildingId);
      if (!def) return false;
      const field =
        buildingId === 'forge'
          ? 'camp_forge_level'
          : buildingId === 'library'
          ? 'camp_library_level'
          : 'camp_tower_level';
      const currentLevel = profile[field];
      if (currentLevel >= def.maxLevel) return false;
      const cost = getBuildingUpgradeCost(def, currentLevel);
      if (profile.gold < cost.gold || profile.ink_shards < cost.ink) {
        soundEngine.playError();
        showToast(
          profile.preferred_lang === 'fr'
            ? 'Ressources insuffisantes !'
            : 'Not enough resources!'
        );
        return false;
      }
      soundEngine.playLevelUp();
      await persistProfilePatch({
        gold: profile.gold - cost.gold,
        ink_shards: profile.ink_shards - cost.ink,
        [field]: currentLevel + 1,
      });
      showToast(
        `${def.name[profile.preferred_lang]} → Niv. ${currentLevel + 1} !`
      );
      return true;
    },
    [profile, persistProfilePatch, showToast]
  );

  const upgradeWeapon = useCallback(async () => {
    const cur = profile.weapon_upgrade_level;
    if (cur >= 10) return false;
    const cost = getWeaponUpgradeCost(cur);
    if (profile.gold < cost.gold || profile.ink_shards < cost.ink) {
      soundEngine.playError();
      showToast(
        profile.preferred_lang === 'fr' ? 'Ressources insuffisantes !' : 'Not enough resources!'
      );
      return false;
    }
    soundEngine.playLevelUp();
    await persistProfilePatch({
      gold: profile.gold - cost.gold,
      ink_shards: profile.ink_shards - cost.ink,
      weapon_upgrade_level: cur + 1,
    });
    showToast(
      profile.preferred_lang === 'fr'
        ? `Arme forgée → +${cur + 1} ! (+6 DMG)`
        : `Weapon forged → +${cur + 1}! (+6 DMG)`
    );
    return true;
  }, [persistProfilePatch, profile, showToast]);

  const addInventoryItem = useCallback(
    async (itemKey: string) => {
      if (inventory.includes(itemKey)) return false;
      const next = Array.from(new Set([...inventory, itemKey]));
      setInventory(next);
      if (user && supabase) {
        await supabase.from('user_inventory').insert({ user_id: user.id, item_key: itemKey });
      } else {
        writeLocal(GUEST_INVENTORY_KEY, next);
      }
      return true;
    },
    [inventory, user]
  );

  const performAscension = useCallback(async () => {
    const reqLevel = getAscensionLevelRequirement(profile.ascension_level);
    if (profile.level < reqLevel) {
      soundEngine.playError();
      showToast(
        profile.preferred_lang === 'fr'
          ? `Niveau ${reqLevel} requis pour l’Ascension.`
          : `Level ${reqLevel} required to Ascend.`
      );
      return false;
    }
    const nextAsc = profile.ascension_level + 1;
    soundEngine.playLevelUp();
    await persistProfilePatch({
      ascension_level: nextAsc,
      level: 1,
      xp: 0,
      skill_points: 2 + nextAsc * 2,
      stat_precision: 0,
      stat_speed: 0,
      stat_endurance: 0,
      stat_focus: Math.min(4, nextAsc),
    });
    if (!inventory.includes('title_ascended')) {
      await addInventoryItem('title_ascended');
    }
    showToast(
      profile.preferred_lang === 'fr'
        ? `Ascension ★${nextAsc} ! +${nextAsc * 20}% DMG & +${nextAsc * 25}% XP permanents !`
        : `Ascension ★${nextAsc}! +${nextAsc * 20}% DMG & +${nextAsc * 25}% XP permanent!`
    );
    return true;
  }, [addInventoryItem, inventory, persistProfilePatch, profile, showToast]);

  const recordRelicDiscovery = useCallback(
    async (relicId: RelicEffectKey): Promise<boolean> => {
      const prevCount = profile.discovered_relics[relicId] ?? 0;
      const isNew = prevCount === 0;
      const nextDiscovered = {
        ...profile.discovered_relics,
        [relicId]: prevCount + 1,
      };
      const nextScore = calcCollectionScore({ discoveredRelics: nextDiscovered });
      await persistProfilePatch({
        discovered_relics: nextDiscovered,
        collection_score: nextScore,
      });
      if (isNew) {
        const relic = RELICS[relicId];
        showToast(
          profile.preferred_lang === 'fr'
            ? `Nouvelle relique : ${relic.name.fr}`
            : `New relic discovered: ${relic.name.en}`
        );
      }
      return isNew;
    },
    [calcCollectionScore, persistProfilePatch, profile.discovered_relics, profile.preferred_lang, showToast]
  );

  const equipStartingRelic = useCallback(
    async (relicId: RelicEffectKey | null) => {
      if (relicId !== null && (profile.discovered_relics[relicId] ?? 0) <= 0) return;
      await persistProfilePatch({ equipped_starting_relic: relicId });
      soundEngine.playKeystroke(12);
      if (relicId) {
        showToast(
          profile.preferred_lang === 'fr'
            ? `Relique de départ : ${RELICS[relicId].name.fr}`
            : `Starting relic: ${RELICS[relicId].name.en}`
        );
      } else {
        showToast(
          profile.preferred_lang === 'fr'
            ? 'Relique de départ retirée.'
            : 'Starting relic unequipped.'
        );
      }
    },
    [persistProfilePatch, profile.discovered_relics, profile.preferred_lang, showToast]
  );

  const claimDailyCheckin = useCallback(async () => {
    const today = getTodayDateKey();
    if (profile.last_checkin_date === today) return null;
    const nextDay = profile.checkin_day >= 7 ? 1 : profile.checkin_day + 1;
    const reward = DAILY_CHECKIN_REWARDS[nextDay - 1] ?? DAILY_CHECKIN_REWARDS[0];

    let unlockedRelic: RelicEffectKey | null = null;
    let nextDiscovered = { ...profile.discovered_relics };
    let bonusInk = 0;

    if (reward.guaranteedRelic) {
      const undiscovered = RELIC_KEYS.filter((k) => (nextDiscovered[k] ?? 0) === 0);
      if (undiscovered.length > 0) {
        unlockedRelic = undiscovered[Math.floor(Math.random() * undiscovered.length)];
        nextDiscovered[unlockedRelic] = 1;
      } else {
        bonusInk = 300;
      }
    }

    let nextXp = profile.xp + reward.xp;
    let nextLevel = profile.level;
    let nextPoints = profile.skill_points;
    while (nextXp >= getXpForNextLevel(nextLevel)) {
      nextXp -= getXpForNextLevel(nextLevel);
      nextLevel += 1;
      nextPoints += 1;
    }

    const totalInk = reward.ink + bonusInk;
    const nextScore = calcCollectionScore({ discoveredRelics: nextDiscovered });
    await persistProfilePatch({
      checkin_day: nextDay,
      last_checkin_date: today,
      gold: profile.gold + reward.gold,
      ink_shards: profile.ink_shards + totalInk,
      xp: nextXp,
      level: nextLevel,
      skill_points: nextPoints,
      discovered_relics: nextDiscovered,
      collection_score: nextScore,
    });
    soundEngine.playLevelUp();
    if (unlockedRelic) {
      showToast(
        profile.preferred_lang === 'fr'
          ? `Jour 7 ! Relique débloquée : ${RELICS[unlockedRelic].name.fr}`
          : `Day 7! Unlocked relic: ${RELICS[unlockedRelic].name.en}`
      );
    } else {
      showToast(
        profile.preferred_lang === 'fr'
          ? `Rituel Jour ${nextDay} : +${reward.gold} Or • +${totalInk} Encre`
          : `Day ${nextDay} Ritual: +${reward.gold} Gold • +${totalInk} Ink`
      );
    }
    return { day: nextDay, gold: reward.gold, ink: totalInk, xp: reward.xp, unlockedRelic };
  }, [calcCollectionScore, persistProfilePatch, profile, showToast]);

  const buyOrEquipItem = useCallback(
    async (itemKey: string) => {
      const item = getShopItem(itemKey);
      if (!item) return;

      const isOwned = item.free || inventory.includes(itemKey);
      if (!isOwned) {
        if (item.dropOnly) {
          soundEngine.playError();
          showToast(
            profile.preferred_lang === 'fr'
              ? 'Cosmétique de butin uniquement — obtenez-le en expédition, boss ou succès !'
              : 'Drop-only cosmetic — earn it from expeditions, bosses, or achievements!'
          );
          return;
        }
        if (profile.gold < item.costGold || profile.ink_shards < item.costInk) {
          soundEngine.playError();
          showToast(
            profile.preferred_lang === 'fr'
              ? 'Or ou Encre insuffisants !'
              : 'Not enough Gold or Ink!'
          );
          return;
        }
        await addInventoryItem(itemKey);
        await persistProfilePatch({
          gold: profile.gold - item.costGold,
          ink_shards: profile.ink_shards - item.costInk,
        });
        soundEngine.playCoin();
      }

      if (item.category === 'weapon') {
        await persistProfilePatch({ equipped_weapon: itemKey });
      } else if (item.category === 'aura') {
        await persistProfilePatch({ equipped_aura: itemKey });
      } else if (item.category === 'theme') {
        await persistProfilePatch({ equipped_biome_theme: item.value as BiomeId });
      } else if (item.category === 'title') {
        const nextTitle = profile.equipped_title === item.value ? null : item.value;
        await persistProfilePatch({ equipped_title: nextTitle });
      }
      soundEngine.playKeystroke(12);
      showToast(
        profile.preferred_lang === 'fr'
          ? `${item.name.fr} équipé !`
          : `${item.name.en} equipped!`
      );
    },
    [inventory, profile, addInventoryItem, persistProfilePatch, showToast]
  );

  const addProgress = useCallback(
    async (
      progressType: 'quest' | 'boss' | 'daily_quest' | 'achievement' | 'wb_milestone',
      targetKey: string,
      bestWpm: number,
      completedOn: string
    ) => {
      const exists = progress.some(
        (p) =>
          p.progress_type === progressType &&
          p.target_key === targetKey &&
          (progressType !== 'daily_quest' || p.completed_on === completedOn)
      );
      if (!exists) {
        const nextRow: UserProgressRow = {
          progress_type: progressType,
          target_key: targetKey,
          completed_on: completedOn,
          best_wpm: bestWpm,
        };
        const next = [...progress, nextRow];
        setProgress(next);
        if (user && supabase) {
          await supabase.from('user_progress').upsert(
            {
              user_id: user.id,
              progress_type: progressType,
              target_key: targetKey,
              completed_on: completedOn,
              best_wpm: bestWpm,
            },
            { onConflict: 'user_id,progress_type,target_key,completed_on' }
          );
        } else {
          writeLocal(GUEST_PROGRESS_KEY, next);
        }
      }
    },
    [progress, user]
  );

  const recordRunResult = useCallback(
    async (payload: CompleteRunPayload): Promise<RunSummary> => {
      const today = getTodayDateKey();
      const yesterday = getYesterdayDateKey();

      // Apply Library XP bonus + Aura XP/Gold bonus + Ascension bonuses + Relic Set (Fortune)
      const auraDef = getShopItem(profile.equipped_aura);
      const hasFortuneSet = getCompletedRelicSets(profile.discovered_relics).includes('set_fortune');
      const xpBonusMult =
        (1 + (profile.camp_library_level - 1) * 0.08) *
        (1 + (auraDef?.bonusXpMult ?? 0)) *
        (1 + profile.ascension_level * 0.25);
      const goldBonusMult =
        (1 + (auraDef?.bonusGoldMult ?? 0)) *
        (1 + profile.ascension_level * 0.15) *
        (hasFortuneSet ? 1.12 : 1);
      const inkBonusMult = hasFortuneSet ? 1.12 : 1;

      const finalXp = Math.round(payload.xpEarned * xpBonusMult);
      const finalGold = Math.round(payload.goldEarned * goldBonusMult);
      const finalInk = Math.round(payload.inkEarned * inkBonusMult);

      let nextXp = profile.xp + finalXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      let leveledUp = false;

      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
        leveledUp = true;
      }

      let nextStreak = profile.streak_days;
      let nextLastDaily = profile.last_daily_date;
      let streakUpdated: number | undefined;

      if (payload.mode === 'daily' && payload.victory) {
        if (profile.last_daily_date !== today) {
          nextStreak = profile.last_daily_date === yesterday ? profile.streak_days + 1 : 1;
          nextLastDaily = today;
          streakUpdated = nextStreak;
        }
      }

      let lootItemKey: string | null = payload.lootItemKey ?? null;
      let nextInv = inventory;
      if (lootItemKey && !inventory.includes(lootItemKey)) {
        await addInventoryItem(lootItemKey);
        nextInv = Array.from(new Set([...inventory, lootItemKey]));
      } else {
        lootItemKey = null;
      }

      if (
        !lootItemKey &&
        payload.mode !== 'training' &&
        (payload.victory || (payload.mode === 'endless' && (payload.highestFloor ?? 0) >= 3))
      ) {
        const prestigeDropBonus = profile.ascension_level >= 2 ? 0.2 : 0;
        const talismanBonus = consumeTalismanBonus();
        const extraDropBonus = prestigeDropBonus + talismanBonus;
        let pickedKey: string | null = null;
        if (payload.mode === 'dungeon') {
          const tier = payload.masteryTier ?? 1;
          const biomeId = payload.biomeOrTarget as BiomeId;
          const chance = Math.min(0.98, 0.5 + (tier - 1) * 0.1 + extraDropBonus);
          const preferred = [
            ...(BIOME_SIGNATURE_DROPS[biomeId] ?? []),
            ...(tier >= 3 ? ['aura_stellar', 'aura_lightning'] : []),
          ];
          pickedKey = rollCosmeticDrop(nextInv, preferred, chance);
        } else if (payload.mode === 'boss') {
          const tier = payload.masteryTier ?? 1;
          const bossId = payload.bossId as EnemyId | undefined;
          const chance = Math.min(0.98, 0.55 + (tier - 1) * 0.1 + extraDropBonus);
          const preferred = [
            ...(bossId ? BOSS_SIGNATURE_DROPS[bossId] ?? [] : []),
            ...(tier >= 3 ? ['aura_stellar'] : []),
            ...(tier >= 5 ? ['title_ascended'] : []),
          ];
          pickedKey = rollCosmeticDrop(nextInv, preferred, chance);
        } else if (payload.mode === 'daily') {
          const preferred = [
            ...(payload.wpm >= 55 ? ['title_fast'] : []),
            'aura_flame',
            'aura_emerald',
          ];
          pickedKey = rollCosmeticDrop(nextInv, preferred, Math.min(0.98, 0.5 + extraDropBonus));
        } else if (payload.mode === 'endless') {
          const floor = payload.highestFloor ?? 0;
          const chance = Math.min(0.98, Math.min(0.85, 0.3 + floor * 0.04) + extraDropBonus);
          const preferred = [
            ...(floor >= 15 ? ['title_spire_lord'] : []),
            'aura_stellar',
            'aura_emerald',
          ];
          pickedKey = rollCosmeticDrop(nextInv, preferred, chance);
        }

        if (pickedKey) {
          await addInventoryItem(pickedKey);
          nextInv = Array.from(new Set([...nextInv, pickedKey]));
          lootItemKey = pickedKey;
        }
      }

      const nextMasteryMap = { ...profile.mastery_map };
      let masteryCleared: number | undefined;
      if (payload.victory && payload.masteryKey && payload.masteryTier) {
        const prevBest = nextMasteryMap[payload.masteryKey] ?? 0;
        if (payload.masteryTier > prevBest) {
          nextMasteryMap[payload.masteryKey] = payload.masteryTier;
          masteryCleared = payload.masteryTier;
        }
      }

      const nextKills = { ...profile.enemy_kills };
      if (payload.kills) {
        for (const [eid, cnt] of Object.entries(payload.kills)) {
          nextKills[eid] = (nextKills[eid] ?? 0) + cnt;
        }
      }

      const nextBestTower =
        payload.mode === 'endless' && payload.highestFloor
          ? Math.max(profile.best_tower_floor, payload.highestFloor)
          : profile.best_tower_floor;

      const nextCollectionScore = calcCollectionScore({
        masteryMap: nextMasteryMap,
        enemyKills: nextKills,
        inv: nextInv,
      });

      const patch: Partial<Profile> = {
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + finalGold,
        ink_shards: profile.ink_shards + finalInk,
        best_wpm: Math.max(profile.best_wpm, Math.round(payload.wpm)),
        total_words_typed: profile.total_words_typed + payload.wordsTyped,
        streak_days: nextStreak,
        last_daily_date: nextLastDaily,
        best_tower_floor: nextBestTower,
        mastery_map: nextMasteryMap,
        enemy_kills: nextKills,
        collection_score: nextCollectionScore,
      };
      await persistProfilePatch(patch);

      if (payload.victory && payload.questId) {
        await addProgress('quest', payload.questId, Math.round(payload.wpm), today);
      }
      if (payload.victory && payload.bossId) {
        await addProgress('boss', payload.bossId, Math.round(payload.wpm), today);
      }

      // Record run history
      const entry: RunHistoryEntry = {
        user_id: user?.id ?? 'guest',
        username: profile.username,
        hero_class: profile.hero_class,
        mode: payload.mode,
        biome_or_target: payload.biomeOrTarget,
        run_date: today,
        wpm: Math.round(payload.wpm),
        accuracy: Math.round(payload.accuracy * 100) / 100,
        score: Math.round(payload.score),
        max_combo: payload.maxCombo,
        words_typed: payload.wordsTyped,
        victory: payload.victory,
        created_at: new Date().toISOString(),
      };

      const nextHist = [entry, ...runHistory].slice(0, 60);
      setRunHistory(nextHist);

      const newTodayWords = todayWordsTyped + payload.wordsTyped;
      setTodayWordsTyped(newTodayWords);
      writeLocal(GUEST_DAILY_WORDS_KEY, { date: today, words: newTodayWords });

      if (user && supabase) {
        await supabase.from('run_history').insert({
          user_id: user.id,
          username: profile.username,
          hero_class: profile.hero_class,
          mode: entry.mode,
          biome_or_target: entry.biome_or_target,
          run_date: entry.run_date,
          wpm: entry.wpm,
          accuracy: entry.accuracy,
          score: entry.score,
          max_combo: entry.max_combo,
          words_typed: entry.words_typed,
          victory: entry.victory,
        });
      } else {
        writeLocal(GUEST_HISTORY_KEY, nextHist);
      }

      if (payload.mode === 'daily') {
        await refreshDailyLeaderboard();
      } else if (payload.mode === 'endless') {
        await refreshEndlessLeaderboard();
      }

      if (leveledUp) {
        soundEngine.playLevelUp();
      } else if (payload.victory) {
        soundEngine.playVictory();
      }

      return {
        mode: payload.mode,
        victory: payload.victory,
        wpm: Math.round(payload.wpm),
        accuracy: Math.round(payload.accuracy),
        score: Math.round(payload.score),
        maxCombo: payload.maxCombo,
        wordsTyped: payload.wordsTyped,
        xpEarned: finalXp,
        goldEarned: finalGold,
        inkEarned: finalInk,
        newLevel: nextLevel,
        leveledUp,
        lootItemKey,
        biomeOrTarget: payload.biomeOrTarget,
        streakUpdated,
        highestFloor: payload.highestFloor,
        masteryCleared,
      };
    },
    [
      profile,
      inventory,
      user,
      runHistory,
      todayWordsTyped,
      addInventoryItem,
      persistProfilePatch,
      addProgress,
      refreshDailyLeaderboard,
      refreshEndlessLeaderboard,
      calcCollectionScore,
      consumeTalismanBonus,
    ]
  );

  const isQuestCompleted = useCallback(
    (questId: string) =>
      progress.some((p) => p.progress_type === 'quest' && p.target_key === questId),
    [progress]
  );

  const isBossDefeated = useCallback(
    (bossId: string) =>
      progress.some((p) => p.progress_type === 'boss' && p.target_key === bossId),
    [progress]
  );

  const isDailyQuestClaimed = useCallback(
    (questId: string) => {
      const today = getTodayDateKey();
      return progress.some(
        (p) =>
          p.progress_type === 'daily_quest' &&
          p.target_key === questId &&
          p.completed_on === today
      );
    },
    [progress]
  );

  const isAchievementClaimed = useCallback(
    (achievementId: string) =>
      progress.some(
        (p) => p.progress_type === 'achievement' && p.target_key === achievementId
      ),
    [progress]
  );

  const isMilestoneClaimed = useCallback(
    (milestoneId: string) =>
      progress.some(
        (p) => p.progress_type === 'wb_milestone' && p.target_key === milestoneId
      ),
    [progress]
  );

  const isTowerMilestoneClaimed = useCallback(
    (floor: number) =>
      progress.some(
        (p) => p.progress_type === 'achievement' && p.target_key === `tower_ms_${floor}`
      ),
    [progress]
  );

  const getMasteryCleared = useCallback(
    (key: string) => profile.mastery_map[key] ?? 0,
    [profile.mastery_map]
  );

  const getEnemyKills = useCallback(
    (enemyId: EnemyId) => profile.enemy_kills[enemyId] ?? 0,
    [profile.enemy_kills]
  );

  const getAchievementProgress = useCallback(
    (id: string): number => {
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
        case 'ach_daily_streak_7':
          return profile.streak_days;
        case 'ach_titan_hunter': {
          const myId = user?.id ?? 'guest';
          return worldBossHits
            .filter((h) => h.user_id === myId)
            .reduce((sum, h) => sum + (h.damage || 0), 0);
        }
        case 'ach_tower_10':
        case 'ach_tower_25':
          return profile.best_tower_floor;
        case 'ach_forge_5':
          return profile.weapon_upgrade_level;
        case 'ach_mastery_3':
        case 'ach_mastery_5':
          return Math.max(0, ...Object.values(profile.mastery_map ?? {}));
        case 'ach_first_ascension':
          return profile.ascension_level;
        case 'ach_relics_5':
        case 'ach_relics_12':
        case 'ach_relics_20':
          return getDiscoveredRelicCount(profile.discovered_relics);
        case 'ach_relic_set_1':
        case 'ach_relic_set_4':
          return getCompletedRelicSets(profile.discovered_relics).length;
        case 'ach_bestiary_all':
          return ALL_ENEMY_IDS.filter((eid) => (profile.enemy_kills[eid] ?? 0) > 0).length;
        case 'ach_collector_gear_10':
          return inventory.filter((k) => !FREE_ITEM_KEYS.includes(k)).length;
        case 'ach_themes_all':
          return getOwnedCosmeticCount(inventory, 'theme');
        case 'ach_auras_all':
          return getOwnedCosmeticCount(inventory, 'aura');
        case 'ach_titles_6':
          return getOwnedCosmeticCount(inventory, 'title');
        case 'ach_cosmetics_all':
          return getOwnedCosmeticCount(inventory);
        default:
          return 0;
      }
    },
    [getEnemyKills, inventory, isBossDefeated, profile, runHistory, user, worldBossHits]
  );

  const claimableAchievementsCount = useMemo(
    () =>
      ACHIEVEMENTS.filter(
        (ach) => !isAchievementClaimed(ach.id) && getAchievementProgress(ach.id) >= ach.target
      ).length,
    [getAchievementProgress, isAchievementClaimed]
  );

  const worldBossTotalDamage = useMemo(
    () => worldBossHits.reduce((sum, h) => sum + (h.damage || 0), 0),
    [worldBossHits]
  );

  const myWorldBossDamage = useMemo(() => {
    const myId = user?.id ?? 'guest';
    return worldBossHits
      .filter((h) => h.user_id === myId)
      .reduce((sum, h) => sum + (h.damage || 0), 0);
  }, [worldBossHits, user]);

  const weeklyBossDef = useMemo(() => getWeeklyWorldBoss(), []);
  const isWorldBossDefeated = worldBossTotalDamage >= weeklyBossDef.totalHp;

  const worldBossSlayerName = useMemo(() => {
    if (!isWorldBossDefeated) return null;
    const chronological = [...worldBossHits].sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      if (ta !== tb) return ta - tb;
      return (a.id ?? 0) - (b.id ?? 0);
    });
    let acc = 0;
    for (const h of chronological) {
      acc += h.damage || 0;
      if (acc >= weeklyBossDef.totalHp) {
        return h.username;
      }
    }
    return chronological[chronological.length - 1]?.username ?? null;
  }, [isWorldBossDefeated, weeklyBossDef.totalHp, worldBossHits]);

  const isWorldBossBountyClaimed = isMilestoneClaimed(weeklyBossDef.killBounty.id);
  const canClaimWorldBossBounty =
    isWorldBossDefeated && myWorldBossDamage > 0 && !isWorldBossBountyClaimed;

  const unlocks = useMemo(
    () =>
      getProgressionUnlocks({
        profile,
        progress,
        runHistory,
        myWorldBossDamage,
      }),
    [myWorldBossDamage, profile, progress, runHistory]
  );

  const completeTutorial = useCallback(async () => {
    await addProgress('achievement', 'sys_tutorial_done', profile.best_wpm, getTodayDateKey());
  }, [addProgress, profile.best_wpm]);

  const isMainQuestClaimed = useCallback(
    (stepId: string) =>
      progress.some((p) => p.progress_type === 'achievement' && p.target_key === stepId),
    [progress]
  );

  const getMainQuestProgress = useCallback(
    (stepId: string): number => {
      switch (stepId) {
        case 'mq_step_1':
          return unlocks.tutorialDone || runHistory.some((r) => r.victory) ? 1 : 0;
        case 'mq_step_2':
          return (profile.mastery_map['biome_forest'] ?? 0) >= 1 ||
            unlocks.clearedBiomesCount >= 1
            ? 1
            : 0;
        case 'mq_step_3':
          return profile.stat_precision +
            profile.stat_speed +
            profile.stat_endurance +
            profile.stat_focus >=
            1 ||
            profile.camp_forge_level + profile.camp_library_level + profile.camp_tower_level > 3
            ? 1
            : 0;
        case 'mq_step_4':
          return unlocks.bossesDefeatedCount >= 1 ? 1 : 0;
        case 'mq_step_5':
          return unlocks.clearedBiomesCount;
        case 'mq_step_6':
          return unlocks.bossesDefeatedCount;
        case 'mq_step_7':
          return unlocks.clearedBiomesCount >= 4 ||
            profile.level >= 10 ||
            profile.ascension_level >= 1
            ? 1
            : 0;
        case 'mq_step_8':
          return profile.ascension_level;
        case 'mq_step_9':
          return profile.best_tower_floor;
        case 'mq_step_10':
          return profile.ascension_level;
        default:
          return 0;
      }
    },
    [profile, runHistory, unlocks]
  );

  const currentMainQuestStep = useMemo(
    () => MAIN_QUEST_STEPS.find((s) => !isMainQuestClaimed(s.id)) ?? null,
    [isMainQuestClaimed]
  );

  const canClaimMainQuest = useMemo(
    () =>
      Boolean(
        currentMainQuestStep &&
          getMainQuestProgress(currentMainQuestStep.id) >= currentMainQuestStep.target
      ),
    [currentMainQuestStep, getMainQuestProgress]
  );

  const claimMainQuestStep = useCallback(
    async (stepId: string) => {
      const step = MAIN_QUEST_STEPS.find((s) => s.id === stepId);
      if (!step || isMainQuestClaimed(stepId)) return false;
      if (getMainQuestProgress(stepId) < step.target) return false;

      const today = getTodayDateKey();
      let nextXp = profile.xp + step.rewardXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
      }
      await addProgress('achievement', stepId, profile.best_wpm, today);
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + step.rewardGold,
        ink_shards: profile.ink_shards + step.rewardInk,
      });
      soundEngine.playLevelUp();
      showToast(
        `${step.title[profile.preferred_lang]} : +${step.rewardGold} Or • +${step.rewardInk} Encre • ${step.unlockLabel[profile.preferred_lang]}`
      );
      return true;
    },
    [
      addProgress,
      getMainQuestProgress,
      isMainQuestClaimed,
      persistProfilePatch,
      profile,
      showToast,
    ]
  );

  const recordPvpResult = useCallback(
    async (payload: RecordPvpResultPayload): Promise<PvpResultSummary> => {
      const safeMyWpm = Math.max(0, Math.min(240, Math.round(payload.myWpm)));
      const safeOppWpm = Math.max(0, Math.min(240, Math.round(payload.oppWpm)));
      const safeAcc = Math.max(0, Math.min(100, Math.round(payload.myAccuracy)));
      const safeDuration = Math.max(1, Math.min(1800, Math.round(payload.durationSec)));

      let eloDelta = 0;
      let newRating = profile.pvp_rating;
      if (!payload.isBot) {
        const expected = 1 / (1 + Math.pow(10, (payload.oppRating - profile.pvp_rating) / 400));
        eloDelta = payload.victory
          ? Math.max(8, Math.round(24 * (1 - expected)))
          : -Math.max(6, Math.round(24 * expected));
        newRating = Math.max(600, profile.pvp_rating + eloDelta);
      }

      const xpEarned = payload.isBot
        ? payload.victory
          ? 55
          : 25
        : payload.victory
        ? 120
        : 55;
      const goldEarned = payload.isBot
        ? payload.victory
          ? 40
          : 18
        : payload.victory
        ? 90
        : 40;
      const inkEarned = payload.isBot
        ? payload.victory
          ? 10
          : 4
        : payload.victory
        ? 24
        : 10;

      let nextXp = profile.xp + xpEarned;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      let leveledUp = false;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
        leveledUp = true;
      }

      let lootItemKey: string | null = null;
      let nextInv = inventory;
      if (payload.victory && !payload.isBot) {
        const preferred = [
          ...(safeMyWpm >= 55 ? ['title_fast'] : []),
          'aura_lightning',
          ...(BIOME_SIGNATURE_DROPS[payload.biome] ?? []),
        ];
        const prestigeDropBonus = profile.ascension_level >= 2 ? 0.2 : 0;
        const talismanBonus = consumeTalismanBonus();
        const dropped = rollCosmeticDrop(
          nextInv,
          preferred,
          Math.min(0.98, 0.45 + prestigeDropBonus + talismanBonus)
        );
        if (dropped) {
          await addInventoryItem(dropped);
          nextInv = Array.from(new Set([...nextInv, dropped]));
          lootItemKey = dropped;
        }
      }

      const patch: Partial<Profile> = {
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + goldEarned,
        ink_shards: profile.ink_shards + inkEarned,
        best_wpm: Math.max(profile.best_wpm, safeMyWpm),
        total_words_typed: profile.total_words_typed + payload.myWordsTyped,
      };
      if (lootItemKey) {
        patch.collection_score = calcCollectionScore({ inv: nextInv });
      }
      if (!payload.isBot) {
        patch.pvp_rating = newRating;
        patch.pvp_wins = profile.pvp_wins + (payload.victory ? 1 : 0);
        patch.pvp_losses = profile.pvp_losses + (payload.victory ? 0 : 1);
      }
      await persistProfilePatch(patch);

      const rec: PvpMatchRecord = {
        room_code: payload.roomCode,
        winner_id: payload.victory ? (user?.id ?? null) : payload.oppId,
        winner_name: payload.victory ? profile.username : payload.oppName,
        winner_class: payload.victory ? profile.hero_class : payload.oppClass,
        winner_wpm: payload.victory ? safeMyWpm : safeOppWpm,
        loser_id: payload.victory ? payload.oppId : (user?.id ?? null),
        loser_name: payload.victory ? payload.oppName : profile.username,
        loser_class: payload.victory ? payload.oppClass : profile.hero_class,
        loser_wpm: payload.victory ? safeOppWpm : safeMyWpm,
        biome: payload.biome,
        duration_sec: safeDuration,
        elo_delta: payload.isBot ? 0 : Math.abs(eloDelta),
        is_bot: payload.isBot,
        created_at: new Date().toISOString(),
      };

      if (user && supabase && payload.shouldInsertMatch) {
        await supabase.from('pvp_matches').insert({
          room_code: rec.room_code,
          winner_id: rec.winner_id,
          winner_name: rec.winner_name,
          winner_class: rec.winner_class,
          winner_wpm: rec.winner_wpm,
          loser_id: rec.loser_id,
          loser_name: rec.loser_name,
          loser_class: rec.loser_class,
          loser_wpm: rec.loser_wpm,
          biome: rec.biome,
          duration_sec: rec.duration_sec,
          elo_delta: rec.elo_delta,
          is_bot: rec.is_bot,
        });
        await refreshPvpMatches();
      } else if (!user) {
        const nextLocal = [rec, ...readLocal<PvpMatchRecord[]>(GUEST_PVP_MATCHES_KEY, [])].slice(
          0,
          12
        );
        writeLocal(GUEST_PVP_MATCHES_KEY, nextLocal);
        setRecentPvpMatches(nextLocal);
      }

      if (leveledUp) {
        soundEngine.playLevelUp();
      }

      return {
        victory: payload.victory,
        byForfeit: payload.byForfeit,
        isBot: payload.isBot,
        myWpm: safeMyWpm,
        myAccuracy: safeAcc,
        myMaxCombo: payload.myMaxCombo,
        myWordsTyped: payload.myWordsTyped,
        oppWpm: safeOppWpm,
        oppName: payload.oppName,
        oppClass: payload.oppClass,
        eloDelta,
        newRating,
        xpEarned,
        goldEarned,
        inkEarned,
        leveledUp,
        newLevel: nextLevel,
        durationSec: safeDuration,
        lootItemKey,
      };
    },
    [addInventoryItem, calcCollectionScore, consumeTalismanBonus, inventory, persistProfilePatch, profile, refreshPvpMatches, user]
  );

  const recordCoopResult = useCallback(
    async (payload: RecordCoopResultPayload): Promise<CoopResultSummary> => {
      const sorted = [...payload.squad].sort((a, b) => b.damageDealt - a.damageDealt);
      const totalDamage = sorted.reduce((sum, p) => sum + (p.damageDealt || 0), 0);
      const mvp = sorted[0];
      const mvpName = mvp?.username ?? profile.username;
      const isMvp = mvp?.peerId === payload.myPeerId;
      const diffMult = COOP_DIFFICULTIES[payload.difficulty]?.rewardMult ?? 1.0;
      const mvpBonus = isMvp && payload.victory ? 1.25 : 1.0;

      const xpEarned = Math.round(
        (payload.victory ? 160 : 60) * diffMult * mvpBonus
      );
      const goldEarned = Math.round(
        (payload.victory ? 120 : 45) * diffMult * mvpBonus
      );
      const inkEarned = Math.round(
        (payload.victory ? 32 : 10) * diffMult * mvpBonus
      );

      let nextXp = profile.xp + xpEarned;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      let leveledUp = false;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
        leveledUp = true;
      }

      let lootItemKey: string | null = null;
      let nextInv = inventory;
      if (payload.victory) {
        const prestigeDropBonus = profile.ascension_level >= 2 ? 0.2 : 0;
        const talismanBonus = consumeTalismanBonus();
        const dropChance = Math.min(
          0.98,
          (payload.difficulty === 'mythic' ? 0.95 : payload.difficulty === 'heroic' ? 0.75 : 0.55) +
            prestigeDropBonus +
            talismanBonus
        );
        const preferred = [
          ...(BOSS_SIGNATURE_DROPS[payload.bossId] ?? []),
          'aura_lightning',
          ...(payload.difficulty !== 'normal' ? ['aura_stellar', 'theme_citadel'] : []),
        ];
        const dropped = rollCosmeticDrop(nextInv, preferred, dropChance);
        if (dropped) {
          await addInventoryItem(dropped);
          nextInv = Array.from(new Set([...nextInv, dropped]));
          lootItemKey = dropped;
        }
      }

      const safeWpm = Math.max(0, Math.min(240, Math.round(payload.myWpm)));
      const coopPatch: Partial<Profile> = {
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + goldEarned,
        ink_shards: profile.ink_shards + inkEarned,
        best_wpm: Math.max(profile.best_wpm, safeWpm),
        total_words_typed: profile.total_words_typed + payload.myWordsTyped,
      };
      if (lootItemKey) {
        coopPatch.collection_score = calcCollectionScore({ inv: nextInv });
      }
      await persistProfilePatch(coopPatch);

      const rec: CoopRaidRecord = {
        room_code: payload.roomCode,
        boss_id: payload.bossId,
        difficulty: payload.difficulty,
        victory: payload.victory,
        duration_sec: Math.max(1, Math.min(1800, Math.round(payload.durationSec))),
        total_damage: totalDamage,
        mvp_name: mvpName,
        player_count: Math.max(1, Math.min(4, sorted.length)),
        squad_summary: sorted.map((p) => ({
          username: p.username,
          heroClass: p.heroClass,
          damageDealt: p.damageDealt,
          wpm: p.wpm,
          spellsCast: p.spellsCast,
        })),
        created_at: new Date().toISOString(),
      };

      if (user && supabase && payload.shouldInsertRecord) {
        await supabase.from('coop_raids').insert({
          room_code: rec.room_code,
          boss_id: rec.boss_id,
          difficulty: rec.difficulty,
          victory: rec.victory,
          duration_sec: rec.duration_sec,
          total_damage: rec.total_damage,
          mvp_name: rec.mvp_name,
          player_count: rec.player_count,
          squad_summary: rec.squad_summary,
          recorded_by: user.id,
        });
        await refreshCoopRaids();
      } else if (!user) {
        const nextLocal = [rec, ...readLocal<CoopRaidRecord[]>(GUEST_COOP_RAIDS_KEY, [])].slice(
          0,
          12
        );
        writeLocal(GUEST_COOP_RAIDS_KEY, nextLocal);
        setRecentCoopRaids(nextLocal);
      }

      if (leveledUp) {
        soundEngine.playLevelUp();
      }

      return {
        victory: payload.victory,
        bossId: payload.bossId,
        difficulty: payload.difficulty,
        durationSec: rec.duration_sec,
        totalDamage,
        mvpName,
        isMvp,
        squad: sorted,
        xpEarned,
        goldEarned,
        inkEarned,
        leveledUp,
        newLevel: nextLevel,
        lootItemKey,
      };
    },
    [addInventoryItem, calcCollectionScore, consumeTalismanBonus, inventory, persistProfilePatch, profile, refreshCoopRaids, user]
  );

  const recordWorldBossHit = useCallback(
    async (damage: number, wpm: number) => {
      const safeDmg = Math.max(1, Math.min(50000, Math.round(damage)));
      const weekKey = getCurrentWeekKey();
      const hit: WorldBossHit = {
        week_key: weekKey,
        user_id: user?.id ?? 'guest',
        username: profile.username,
        hero_class: profile.hero_class,
        damage: safeDmg,
        wpm: Math.round(wpm),
        created_at: new Date().toISOString(),
      };
      const nextHits = [hit, ...worldBossHits];
      setWorldBossHits(nextHits);
      if (user && supabase) {
        await supabase.from('world_boss_hits').insert({
          week_key: weekKey,
          user_id: user.id,
          username: profile.username,
          hero_class: profile.hero_class,
          damage: safeDmg,
          wpm: Math.round(wpm),
        });
        await refreshWorldBoss();
      } else {
        writeLocal(GUEST_WB_HITS_KEY, nextHits.slice(0, 100));
      }
    },
    [profile.hero_class, profile.username, refreshWorldBoss, user, worldBossHits]
  );

  const claimWorldBossMilestone = useCallback(
    async (milestoneId: string) => {
      const wb = getWeeklyWorldBoss();
      const ms = wb.milestones.find((m) => m.id === milestoneId);
      if (!ms || isMilestoneClaimed(milestoneId) || myWorldBossDamage < ms.damageRequired) {
        return false;
      }
      const today = getTodayDateKey();
      let nextXp = profile.xp + ms.rewardXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
      }
      await addProgress('wb_milestone', milestoneId, profile.best_wpm, today);
      if (ms.lootItemKey) {
        await addInventoryItem(ms.lootItemKey);
      }
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + ms.rewardGold,
        ink_shards: profile.ink_shards + ms.rewardInk,
      });
      soundEngine.playLevelUp();
      showToast(`+${ms.rewardGold} Or • +${ms.rewardInk} Encre • +${ms.rewardXp} XP`);
      return true;
    },
    [
      addInventoryItem,
      addProgress,
      isMilestoneClaimed,
      myWorldBossDamage,
      persistProfilePatch,
      profile,
      showToast,
    ]
  );

  const claimWorldBossKillBounty = useCallback(async () => {
    const wb = getWeeklyWorldBoss();
    if (!isWorldBossDefeated || myWorldBossDamage <= 0 || isMilestoneClaimed(wb.killBounty.id)) {
      return null;
    }
    const today = getTodayDateKey();
    const { rewardGold, rewardInk, rewardXp, guaranteedRelic } = wb.killBounty;
    let nextXp = profile.xp + rewardXp;
    let nextLevel = profile.level;
    let nextPoints = profile.skill_points;
    while (nextXp >= getXpForNextLevel(nextLevel)) {
      nextXp -= getXpForNextLevel(nextLevel);
      nextLevel += 1;
      nextPoints += 1;
    }

    let nextDiscovered = { ...(profile.discovered_relics ?? {}) };
    let unlockedRelic: RelicEffectKey | null = null;
    let bonusInk = 0;
    if (guaranteedRelic) {
      const undiscovered = RELIC_KEYS.filter((k) => (nextDiscovered[k] ?? 0) === 0);
      if (undiscovered.length > 0) {
        unlockedRelic = undiscovered[Math.floor(Math.random() * undiscovered.length)];
        nextDiscovered = {
          ...nextDiscovered,
          [unlockedRelic]: (nextDiscovered[unlockedRelic] ?? 0) + 1,
        };
      } else {
        bonusInk = 250;
      }
    }

    await addProgress('wb_milestone', wb.killBounty.id, profile.best_wpm, today);
    const nextScore = calcCollectionScore({
      discoveredRelics: nextDiscovered,
    });

    await persistProfilePatch({
      xp: nextXp,
      level: nextLevel,
      skill_points: nextPoints,
      gold: profile.gold + rewardGold,
      ink_shards: profile.ink_shards + rewardInk + bonusInk,
      discovered_relics: nextDiscovered,
      collection_score: nextScore,
    });
    soundEngine.playLevelUp();
    const relicText = unlockedRelic
      ? ` • +${RELICS[unlockedRelic].name[profile.preferred_lang]}`
      : bonusInk > 0
      ? ` • +${bonusInk} Encre`
      : '';
    showToast(`+${rewardGold} Or • +${rewardInk} Encre • +${rewardXp} XP${relicText}`);
    return {
      gold: rewardGold,
      ink: rewardInk,
      xp: rewardXp,
      unlockedRelic,
      bonusInk,
    };
  }, [
    addProgress,
    calcCollectionScore,
    isMilestoneClaimed,
    isWorldBossDefeated,
    myWorldBossDamage,
    persistProfilePatch,
    profile,
    showToast,
  ]);

  const claimAchievement = useCallback(
    async (achievementId: string) => {
      const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
      if (!ach || isAchievementClaimed(achievementId)) return false;
      const today = getTodayDateKey();
      let nextXp = profile.xp + ach.rewardXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
      }
      await addProgress('achievement', achievementId, profile.best_wpm, today);
      let nextInv = inventory;
      if (ach.lootItemKey && !inventory.includes(ach.lootItemKey)) {
        await addInventoryItem(ach.lootItemKey);
        nextInv = Array.from(new Set([...inventory, ach.lootItemKey]));
      }
      const nextClaimedCount =
        progress.filter(
          (p) =>
            p.progress_type === 'achievement' &&
            !p.target_key.startsWith('tower_ms_') &&
            !p.target_key.startsWith('sys_') &&
            !p.target_key.startsWith('mq_')
        ).length + 1;
      const nextScore = calcCollectionScore({
        claimedAchievements: nextClaimedCount,
        inv: nextInv,
      });
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + ach.rewardGold,
        ink_shards: profile.ink_shards + ach.rewardInk,
        collection_score: nextScore,
      });
      soundEngine.playLevelUp();
      const lootName = ach.lootItemKey ? getShopItem(ach.lootItemKey)?.name[profile.preferred_lang] : null;
      showToast(
        lootName
          ? `${ach.name[profile.preferred_lang]} : +${ach.rewardGold} Or • ${lootName}`
          : `${ach.name[profile.preferred_lang]} : +${ach.rewardGold} Or • +${ach.rewardInk} Encre`
      );
      return true;
    },
    [
      addInventoryItem,
      addProgress,
      calcCollectionScore,
      inventory,
      isAchievementClaimed,
      persistProfilePatch,
      profile,
      progress,
      showToast,
    ]
  );

  const claimTowerMilestone = useCallback(
    async (floor: number) => {
      const ms = TOWER_MILESTONES.find((m) => m.floor === floor);
      if (!ms || isTowerMilestoneClaimed(floor) || profile.best_tower_floor < floor) {
        return false;
      }
      const today = getTodayDateKey();
      let nextXp = profile.xp + ms.rewardXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
      }
      await addProgress('achievement', `tower_ms_${floor}`, profile.best_wpm, today);
      if (ms.lootItemKey) {
        await addInventoryItem(ms.lootItemKey);
      }
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + ms.rewardGold,
        ink_shards: profile.ink_shards + ms.rewardInk,
      });
      soundEngine.playLevelUp();
      showToast(
        profile.preferred_lang === 'fr'
          ? `Palier Étage ${floor} : +${ms.rewardGold} Or • +${ms.rewardInk} Encre !`
          : `Floor ${floor} Milestone: +${ms.rewardGold} Gold • +${ms.rewardInk} Ink!`
      );
      return true;
    },
    [addInventoryItem, addProgress, isTowerMilestoneClaimed, persistProfilePatch, profile, showToast]
  );

  const claimDailyQuest = useCallback(
    async (questId: string) => {
      const today = getTodayDateKey();
      const dq = getDailyQuests(today).find((q) => q.id === questId);
      if (!dq || isDailyQuestClaimed(questId)) return false;

      let nextXp = profile.xp + dq.rewardXp;
      let nextLevel = profile.level;
      let nextPoints = profile.skill_points;
      while (nextXp >= getXpForNextLevel(nextLevel)) {
        nextXp -= getXpForNextLevel(nextLevel);
        nextLevel += 1;
        nextPoints += 1;
      }

      await addProgress('daily_quest', questId, profile.best_wpm, today);
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + dq.rewardGold,
        ink_shards: profile.ink_shards + dq.rewardInk,
      });
      soundEngine.playLevelUp();
      showToast(`+${dq.rewardGold} Or • +${dq.rewardInk} Encre • +${dq.rewardXp} XP`);
      return true;
    },
    [isDailyQuestClaimed, profile, addProgress, persistProfilePatch, showToast]
  );

  const value: GameStoreValue = {
    user,
    profile,
    isGuest,
    isLoading,
    inventory,
    progress,
    runHistory,
    dailyLeaderboard,
    endlessLeaderboard,
    globalLeaderboard,
    isLeaderboardLoading,
    worldBossHits,
    recentPvpMatches,
    recentCoopRaids,
    worldBossTotalDamage,
    myWorldBossDamage,
    isWorldBossDefeated,
    worldBossSlayerName,
    isWorldBossBountyClaimed,
    canClaimWorldBossBounty,
    todayWordsTyped,
    campPending,
    canClaimDailyCheckin,
    claimableAchievementsCount,
    toast,
    showToast,
    setLang,
    toggleSound,
    signIn,
    signUp,
    signOut,
    upgradeStat,
    setHeroClass,
    claimCampResources,
    claimDailyCheckin,
    upgradeBuilding,
    upgradeWeapon,
    performAscension,
    buyOrEquipItem,
    recordRelicDiscovery,
    equipStartingRelic,
    recordRunResult,
    recordPvpResult,
    refreshPvpMatches,
    recordCoopResult,
    refreshCoopRaids,
    recordWorldBossHit,
    refreshWorldBoss,
    refreshEndlessLeaderboard,
    fetchGlobalLeaderboard,
    claimWorldBossMilestone,
    claimWorldBossKillBounty,
    claimTowerMilestone,
    claimAchievement,
    claimDailyQuest,
    refreshDailyLeaderboard,
    isQuestCompleted,
    isBossDefeated,
    isDailyQuestClaimed,
    isAchievementClaimed,
    isMilestoneClaimed,
    isTowerMilestoneClaimed,
    getMasteryCleared,
    getEnemyKills,
    getAchievementProgress,
    unlocks,
    completeTutorial,
    currentMainQuestStep,
    canClaimMainQuest,
    isMainQuestClaimed,
    getMainQuestProgress,
    claimMainQuestStep,
    forgiveAccents,
    toggleForgiveAccents,
    soundVolume,
    setSoundVolume,
    consumables,
    talismanArmed,
    toggleTalismanArmed,
    buyConsumable,
    useConsumable,
    respecStats,
    resetGuestSave,
  };

  return <GameStoreContext.Provider value={value}>{children}</GameStoreContext.Provider>;
}

export function useGameStore() {
  const ctx = useContext(GameStoreContext);
  if (!ctx) {
    throw new Error('useGameStore must be used inside GameStoreProvider');
  }
  return ctx;
}
