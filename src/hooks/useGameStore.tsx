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
  BUILDINGS,
  SHOP_ITEMS,
  TOWER_MILESTONES,
  getAscensionLevelRequirement,
  getBuildingUpgradeCost,
  getDailyQuests,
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
  EnemyId,
  GameMode,
  HeroClass,
  Lang,
  Profile,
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

const FREE_ITEM_KEYS = SHOP_ITEMS.filter((i) => i.free).map((i) => i.key);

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
  worldBossHits: WorldBossHit[];
  worldBossTotalDamage: number;
  myWorldBossDamage: number;
  todayWordsTyped: number;
  campPending: CampPending;
  toast: string | null;
  showToast: (msg: string) => void;
  setLang: (lang: Lang) => Promise<void>;
  toggleSound: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    username: string,
    heroClass: HeroClass
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  upgradeStat: (stat: 'precision' | 'speed' | 'endurance' | 'focus') => Promise<void>;
  setHeroClass: (heroClass: HeroClass) => Promise<void>;
  claimCampResources: () => Promise<{ gold: number; ink: number }>;
  upgradeBuilding: (buildingId: BuildingId) => Promise<boolean>;
  upgradeWeapon: () => Promise<boolean>;
  performAscension: () => Promise<boolean>;
  buyOrEquipItem: (itemKey: string) => Promise<void>;
  recordRunResult: (payload: CompleteRunPayload) => Promise<RunSummary>;
  recordWorldBossHit: (damage: number, wpm: number) => Promise<void>;
  refreshWorldBoss: () => Promise<void>;
  refreshEndlessLeaderboard: () => Promise<void>;
  claimWorldBossMilestone: (milestoneId: string) => Promise<boolean>;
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
  const [worldBossHits, setWorldBossHits] = useState<WorldBossHit[]>(() =>
    readLocal<WorldBossHit[]>(GUEST_WB_HITS_KEY, []).filter(
      (h) => h.week_key === getCurrentWeekKey()
    )
  );
  const [todayWordsTyped, setTodayWordsTyped] = useState<number>(() => {
    const saved = readLocal<{ date: string; words: number }>(GUEST_DAILY_WORDS_KEY, {
      date: getTodayDateKey(),
      words: 0,
    });
    return saved.date === getTodayDateKey() ? saved.words : 0;
  });
  const [toast, setToast] = useState<string | null>(null);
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
        });
      } else {
        await refreshDailyLeaderboard();
        await refreshWorldBoss();
        await refreshEndlessLeaderboard();
      }
      if (active) setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadAuthenticatedUserData, refreshDailyLeaderboard, refreshEndlessLeaderboard, refreshWorldBoss]);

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

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Supabase non configuré.' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, username: string, heroClass: HeroClass) => {
      if (!supabase) return { error: 'Supabase non configuré.' };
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
      if (error) return { error: error.message };
      if (!data.session) {
        return { needsConfirmation: true };
      }
      return {};
    },
    []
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
    showToast(
      profile.preferred_lang === 'fr'
        ? `✨ Ascension ★${nextAsc} ! +${nextAsc * 20}% DMG & +${nextAsc * 25}% XP permanents !`
        : `✨ Ascension ★${nextAsc}! +${nextAsc * 20}% DMG & +${nextAsc * 25}% XP permanent!`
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

  const buyOrEquipItem = useCallback(
    async (itemKey: string) => {
      const item = getShopItem(itemKey);
      if (!item) return;

      const isOwned = item.free || inventory.includes(itemKey);
      if (!isOwned) {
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

      // Apply Library XP bonus + Aura XP/Gold bonus + Ascension bonuses
      const auraDef = getShopItem(profile.equipped_aura);
      const xpBonusMult =
        (1 + (profile.camp_library_level - 1) * 0.08) *
        (1 + (auraDef?.bonusXpMult ?? 0)) *
        (1 + profile.ascension_level * 0.25);
      const goldBonusMult =
        (1 + (auraDef?.bonusGoldMult ?? 0)) * (1 + profile.ascension_level * 0.15);

      const finalXp = Math.round(payload.xpEarned * xpBonusMult);
      const finalGold = Math.round(payload.goldEarned * goldBonusMult);
      const finalInk = payload.inkEarned;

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
      if (lootItemKey && !inventory.includes(lootItemKey)) {
        await addInventoryItem(lootItemKey);
      } else {
        lootItemKey = null;
      }

      if (!lootItemKey && payload.victory && payload.mode !== 'training' && Math.random() < 0.25) {
        const unowned = SHOP_ITEMS.filter(
          (i) => !i.free && !inventory.includes(i.key) && i.costGold <= 350
        );
        if (unowned.length > 0) {
          const picked = unowned[Math.floor(Math.random() * unowned.length)];
          await addInventoryItem(picked.key);
          lootItemKey = picked.key;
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
      await persistProfilePatch({
        xp: nextXp,
        level: nextLevel,
        skill_points: nextPoints,
        gold: profile.gold + ach.rewardGold,
        ink_shards: profile.ink_shards + ach.rewardInk,
      });
      soundEngine.playLevelUp();
      showToast(
        `${ach.name[profile.preferred_lang]} : +${ach.rewardGold} Or • +${ach.rewardInk} Encre`
      );
      return true;
    },
    [addProgress, isAchievementClaimed, persistProfilePatch, profile, showToast]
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
    worldBossHits,
    worldBossTotalDamage,
    myWorldBossDamage,
    todayWordsTyped,
    campPending,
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
    upgradeBuilding,
    upgradeWeapon,
    performAscension,
    buyOrEquipItem,
    recordRunResult,
    recordWorldBossHit,
    refreshWorldBoss,
    refreshEndlessLeaderboard,
    claimWorldBossMilestone,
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
