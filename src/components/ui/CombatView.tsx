import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BIOMES,
  BOSS_MECHANICS,
  CLASSES,
  CONSUMABLES,
  ENEMIES,
  MASTERY_TIERS,
  RELIC_KEYS,
  RELICS,
  STORY_QUESTS,
  getCompletedRelicSets,
  getEndlessFloorEnemy,
  getShopItem,
} from '../../data/gameData';
import {
  SPELL_WORDS,
  getDifficultyWordList,
  type WordDifficultyLevel,
} from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { soundEngine } from '../../lib/sound';
import {
  matchesExact,
  matchesPrefix,
  pickNonCollidingWord,
  recordMissedChar,
} from '../../lib/typing';
import type {
  ActiveCombatConfig,
  BossMechanicTag,
  RelicEffectKey,
  RunSummary,
} from '../../types/game';
import { BattleScene, type ProjectileEvent } from '../three/BattleScene';
import type { HeroAnimState } from '../three/HeroModel';
import type { MonsterAnimState } from '../three/MonsterModel';
import { SegmentedBar } from './RpgPrimitives';

interface WordChip {
  id: number;
  text: string;
  isSpell: boolean;
  isHeal?: boolean;
  mechanicTag?: BossMechanicTag;
  slot: number;
  createdAt: number;
  durationMs: number;
}

interface FloatingDmg {
  id: number;
  text: string;
  color: string;
  side: 'hero' | 'enemy';
}

interface CombatViewProps {
  config: ActiveCombatConfig;
  onExit: () => void;
  onReplay: () => void;
}

const SLOT_POSITIONS = [
  { top: '22%', left: '46%' },
  { top: '36%', left: '54%' },
  { top: '53%', left: '48%' },
  { top: '25%', left: '34%' },
  { top: '61%', left: '38%' },
];

export function CombatView({ config, onExit, onReplay }: CombatViewProps) {
  const {
    profile,
    forgiveAccents,
    consumables,
    talismanArmed,
    useConsumable,
    recordRunResult,
    recordWorldBossHit,
    recordRelicDiscovery,
    completeTutorial,
  } = useGameStore();
  const lang = profile.preferred_lang;
  const heroClassDef = CLASSES[profile.hero_class];
  const isWorldBoss = Boolean(config.isWorldBoss);
  const isEndless = Boolean(config.isEndless);
  const isTutorial = Boolean(config.isTutorial);

  // Equipped RPG Gear, Relic Set Passives & Ascension bonuses
  const weaponDef = getShopItem(profile.equipped_weapon);
  const auraDef = getShopItem(profile.equipped_aura);
  const completedSets = useMemo(
    () => getCompletedRelicSets(profile.discovered_relics ?? {}),
    [profile.discovered_relics]
  );
  const hasBladeSet = completedSets.includes('set_blade');
  const hasAegisSet = completedSets.includes('set_aegis');
  const hasArcaneSet = completedSets.includes('set_arcane');
  const ascensionDmgMult = 1 + profile.ascension_level * 0.2;

  const maxHp =
    heroClassDef.baseHp +
    profile.stat_endurance * 18 +
    (auraDef?.bonusHp ?? 0) +
    (hasAegisSet ? 15 : 0);
  const startingShield =
    (profile.hero_class === 'Tank' ? 20 : 0) +
    (auraDef?.bonusShield ?? 0) +
    (hasAegisSet ? 10 : 0) +
    (isEndless && profile.equipped_starting_relic === 'room_shield' ? 25 : 0);
  const baseDamage = Math.round(
    (heroClassDef.baseDamage +
      profile.stat_speed * 3 +
      (profile.camp_forge_level - 1) * 5 +
      (weaponDef?.bonusDamage ?? 0) +
      profile.weapon_upgrade_level * 6 +
      (auraDef?.bonusDamage ?? 0)) *
      ascensionDmgMult *
      (hasBladeSet ? 1.05 : 1)
  );
  const critMult = heroClassDef.critMultiplier + (weaponDef?.bonusCrit ?? 0);
  const spellChargeBase = Math.round(
    (heroClassDef.spellChargePerWord + (auraDef?.bonusSpellCharge ?? 0)) *
      (hasArcaneSet ? 1.1 : 1)
  );
  const timerBonusSec = (profile.camp_tower_level - 1) * 0.22 + (hasArcaneSet ? 0.5 : 0);

  // Mastery tier & modifiers
  const tierDef = MASTERY_TIERS[(config.masteryTier ?? 1) - 1] ?? MASTERY_TIERS[0];
  const modHpMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.enemyHpMult ?? 1), 1);
  const modTimerMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.timerMult ?? 1), 1);
  const modRewardMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.rewardMult ?? 1), 1);
  const scoreMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.extraScoreMult ?? 1), 1);
  const doubleSpellWords = (config.modifiers ?? []).some((m) => m.doubleSpellWords);

  // Room / Endless floor state
  const [roomIndex, setRoomIndex] = useState(0);
  const [currentFloor, setCurrentFloor] = useState(config.startFloor ?? 1);
  const highestFloorClearedRef = useRef((config.startFloor ?? 1) - 1);

  const endlessInfo = useMemo(
    () => (isEndless ? getEndlessFloorEnemy(currentFloor) : null),
    [isEndless, currentFloor]
  );

  const activeBiomeId = endlessInfo ? endlessInfo.biomeId : config.biome;
  const biome = BIOMES[activeBiomeId];
  const enemyId = endlessInfo ? endlessInfo.enemyId : (config.rooms[roomIndex] ?? config.rooms[0]);
  const enemyDef = ENEMIES[enemyId];
  const activeWordPool = endlessInfo ? biome.wordPool : config.wordPool;

  const hpMult = isEndless
    ? 1 + (currentFloor - 1) * 0.24
    : tierDef.hpMult * modHpMult * (isTutorial ? 0.55 : 1);
  const enemyDmgMult = isEndless
    ? 1 + (currentFloor - 1) * 0.08
    : tierDef.dmgMult;
  const timerMult = isEndless
    ? Math.max(0.62, 1 - (currentFloor - 1) * 0.014)
    : tierDef.timerMult * modTimerMult;
  const effectiveEnemyDamage = Math.round(enemyDef.attackDamage * enemyDmgMult);
  const enemyMaxHp = Math.round(enemyDef.baseHp * hpMult);

  // Refs for zero-stale, zero-side-effect state transitions
  const heroHpRef = useRef(maxHp);
  const heroShieldRef = useRef(startingShield);
  const enemyHpRef = useRef(enemyMaxHp);
  const totalDamageRef = useRef(0);
  const bossEnragedRef = useRef(false);
  const pausedRef = useRef(false);
  const overdriveRef = useRef(false);
  const initialRelicCounts = useMemo<Record<string, number>>(
    () => (profile.equipped_starting_relic ? { [profile.equipped_starting_relic]: 1 } : {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const wordsRef = useRef<WordChip[]>([]);
  const relicCountsRef = useRef<Record<string, number>>(initialRelicCounts);
  const newlyDiscoveredRelicsRef = useRef<RelicEffectKey[]>([]);
  const killsRef = useRef<Record<string, number>>({});
  const phoenixUsedRef = useRef(false);
  const endlessFloorRewardsRef = useRef({ xp: 0, gold: 0, ink: 0 });
  const enemyIdRef = useRef(enemyId);
  enemyIdRef.current = enemyId;

  const [heroHp, setHeroHp] = useState(maxHp);
  const [heroShield, setHeroShield] = useState(startingShield);
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [totalDamageDealt, setTotalDamageDealt] = useState(0);
  const [raidTimeLeft, setRaidTimeLeft] = useState(60);
  const [bossEnraged, setBossEnraged] = useState(false);
  const [bossArmorActive, setBossArmorActive] = useState(false);
  const bossArmorActiveRef = useRef(false);
  bossArmorActiveRef.current = bossArmorActive;
  const [overdriveUntil, setOverdriveUntil] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedAtRef = useRef<number | null>(null);
  const summaryOpenedAtRef = useRef(0);

  const [spellCharge, setSpellCharge] = useState(0);
  const [relicCounts, setRelicCounts] = useState<Record<string, number>>(initialRelicCounts);
  const [relicDraft, setRelicDraft] = useState<RelicEffectKey[] | null>(null);
  const [selectedRelicIdx, setSelectedRelicIdx] = useState(0);
  const relicDraftOpenedAtRef = useRef(0);

  const getRelicStacks = useCallback(
    (key: RelicEffectKey) => relicCountsRef.current[key] ?? 0,
    []
  );

  const [wordsOnScreen, setWordsOnScreen] = useState<WordChip[]>([]);
  const setWordsSync = useCallback((updater: (prev: WordChip[]) => WordChip[]) => {
    const next = updater(wordsRef.current);
    wordsRef.current = next;
    setWordsOnScreen(next);
  }, []);

  const [typed, setTyped] = useState('');
  const [lockedWordId, setLockedWordId] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [wordsTyped, setWordsTyped] = useState(0);
  const [roomWordsCleared, setRoomWordsCleared] = useState(0);
  const [mistakeUsedInRoom, setMistakeUsedInRoom] = useState(false);
  const [correctKeys, setCorrectKeys] = useState(0);
  const [totalKeys, setTotalKeys] = useState(0);
  const startedAtRef = useRef(Date.now());
  const [timeFrozenUntil, setTimeFrozenUntil] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [shakeUi, setShakeUi] = useState(false);

  const [heroAnim, setHeroAnim] = useState<HeroAnimState>('idle');
  const [monsterAnim, setMonsterAnim] = useState<MonsterAnimState>('idle');
  const [projectile, setProjectile] = useState<ProjectileEvent | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [floaters, setFloaters] = useState<FloatingDmg[]>([]);

  const [summary, setSummary] = useState<RunSummary | null>(null);
  const endedRef = useRef(false);
  const wordSeqRef = useRef(1);
  const projSeqRef = useRef(1);
  const customCursorRef = useRef(0);
  const transitioningRef = useRef(false);

  const timeFrozen = nowMs < timeFrozenUntil;
  const overdrive = nowMs < overdriveUntil;
  overdriveRef.current = overdrive;
  pausedRef.current = paused;

  const wordDifficultyLevel = useMemo<WordDifficultyLevel>(() => {
    if (config.isWorldBoss) return 3;
    if (isEndless) return Math.min(5, 1 + Math.floor((currentFloor - 1) / 5)) as WordDifficultyLevel;
    if (config.mode === 'boss' || config.mode === 'dungeon') {
      return Math.min(5, Math.max(1, config.masteryTier ?? 1)) as WordDifficultyLevel;
    }
    return 1;
  }, [config.isWorldBoss, config.masteryTier, config.mode, currentFloor, isEndless]);

  const wordPoolList = useMemo(() => {
    if (config.customWords && config.customWords.length > 0) return config.customWords;
    return getDifficultyWordList(lang, activeWordPool, wordDifficultyLevel);
  }, [config.customWords, activeWordPool, lang, wordDifficultyLevel]);

  const spawnFloater = useCallback((text: string, color: string, side: 'hero' | 'enemy') => {
    const id = Date.now() + Math.random();
    setFloaters((prev) => [...prev.slice(-6), { id, text, color, side }]);
    window.setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  }, []);

  const triggerHeroAnim = useCallback((anim: HeroAnimState, ms = 360) => {
    setHeroAnim(anim);
    window.setTimeout(() => setHeroAnim((curr) => (curr === anim ? 'idle' : curr)), ms);
  }, []);

  const triggerMonsterAnim = useCallback((anim: MonsterAnimState, ms = 340) => {
    setMonsterAnim(anim);
    window.setTimeout(() => setMonsterAnim((curr) => (curr === anim ? 'idle' : curr)), ms);
  }, []);

  const togglePause = useCallback(
    (next?: boolean) => {
      setPaused((prev) => {
        const target = typeof next === 'boolean' ? next : !prev;
        if (target === prev) return prev;
        if (target) {
          pausedAtRef.current = Date.now();
        } else {
          const pausedAt = pausedAtRef.current;
          pausedAtRef.current = null;
          if (pausedAt !== null) {
            const delta = Math.max(0, Date.now() - pausedAt);
            startedAtRef.current += delta;
            setWordsSync((list) =>
              list.map((w) => ({ ...w, createdAt: w.createdAt + delta }))
            );
            setTimeFrozenUntil((t) => (t > pausedAt ? t + delta : t));
            setOverdriveUntil((t) => (t > pausedAt ? t + delta : t));
            setNowMs(Date.now());
          }
        }
        return target;
      });
    },
    [setWordsSync]
  );

  const handleUseElixir = useCallback(() => {
    if (endedRef.current || pausedRef.current || relicDraft || summary) return;
    if (!useConsumable('elixir_heal')) return;
    soundEngine.playConsumable();
    const heal = Math.round(maxHp * 0.45);
    heroHpRef.current = Math.min(maxHp, heroHpRef.current + heal);
    setHeroHp(heroHpRef.current);
    spawnFloater(`+${heal} PV`, '#5bc496', 'hero');
  }, [maxHp, relicDraft, spawnFloater, summary, useConsumable]);

  const handleUseFreezeScroll = useCallback(() => {
    if (endedRef.current || pausedRef.current || relicDraft || summary) return;
    if (!useConsumable('scroll_freeze')) return;
    soundEngine.playConsumable();
    setTimeFrozenUntil(Date.now() + 5000);
    spawnFloater(lang === 'fr' ? 'STASE 5s' : 'STASIS 5s', '#7cb8e8', 'enemy');
  }, [lang, relicDraft, spawnFloater, summary, useConsumable]);

  const spawnWord = useCallback(() => {
    if (endedRef.current || relicDraft || transitioningRef.current || pausedRef.current) return;
    setWordsSync((prev) => {
      const maxSimultaneous = enemyDef.isBoss
        ? (config.masteryTier ?? 1) >= 4
          ? 5
          : 4
        : 3;
      if (prev.length >= maxSimultaneous) return prev;
      const usedSlots = new Set(prev.map((w) => w.slot));
      const freeSlots = [0, 1, 2, 3, 4].filter((s) => !usedSlots.has(s));
      const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)] ?? 0;

      const spellChance = doubleSpellWords ? 0.24 : 0.12;
      const canHeal = heroHpRef.current < maxHp * 0.75 && prev.every((w) => !w.isHeal);
      const isHeal = canHeal && !config.customWords && Math.random() < 0.14;
      const isSpell =
        !isHeal &&
        !config.customWords &&
        Math.random() < spellChance &&
        prev.every((w) => !w.isSpell);

      let mechanicTag: BossMechanicTag | undefined;
      if (!isHeal && !isSpell && !isTutorial && enemyDef.isBoss) {
        const hasMech = prev.some((w) => Boolean(w.mechanicTag));
        if (!hasMech) {
          if (
            enemyDef.id === 'stone_golem' &&
            !bossArmorActiveRef.current &&
            enemyHpRef.current < enemyMaxHp * 0.85 &&
            Math.random() < 0.28
          ) {
            mechanicTag = 'armor';
            bossArmorActiveRef.current = true;
            setBossArmorActive(true);
            spawnFloater(lang === 'fr' ? 'CARAPACE !' : 'CARAPACE!', '#94a3b8', 'enemy');
          } else if (enemyDef.id === 'number_lich' && Math.random() < 0.24) {
            mechanicTag = 'formula';
          } else if (enemyDef.id === 'obsidian_dragon' && Math.random() < 0.24) {
            mechanicTag = 'ember';
          } else if (enemyDef.id === 'frost_archon' && Math.random() < 0.24) {
            mechanicTag = 'frost';
          } else if (enemyDef.id === 'ink_titan' && Math.random() < 0.24) {
            mechanicTag = 'corrupt';
          }
        }
      }

      let text: string;
      let timerScale = 1;
      if (mechanicTag === 'armor') {
        text = lang === 'fr' ? 'brise-roc' : 'shatter-rock';
      } else if (mechanicTag === 'formula') {
        const formulas = ['7x8=56', '12+24', '99-33', '404+99', '256/4', '15x3=45'];
        text = pickNonCollidingWord(formulas, prev, forgiveAccents);
      } else if (mechanicTag === 'ember') {
        const embers = lang === 'fr' ? ['souffle', 'braise', 'volcan', 'caldeira'] : ['breath', 'ember', 'inferno', 'scorched'];
        text = pickNonCollidingWord(embers, prev, forgiveAccents);
        timerScale = 0.82;
      } else if (mechanicTag === 'frost') {
        const frosts = lang === 'fr' ? ['blizzard', 'glaciaire', 'cristal', 'givre'] : ['blizzard', 'glacial', 'crystal', 'frost'];
        text = pickNonCollidingWord(frosts, prev, forgiveAccents);
      } else if (mechanicTag === 'corrupt') {
        const corrupts = lang === 'fr' ? ['corrompu', 'neant', 'abyssal', 'tenebres'] : ['corrupt', 'voidling', 'abyssal', 'blight'];
        text = pickNonCollidingWord(corrupts, prev, forgiveAccents);
      } else if (isHeal) {
        text = lang === 'fr' ? 'soin' : 'heal';
      } else if (isSpell) {
        text = pickNonCollidingWord(SPELL_WORDS[lang], prev, forgiveAccents);
      } else if (config.customWords && config.customWords.length > 0) {
        text = pickNonCollidingWord(config.customWords, prev, forgiveAccents, customCursorRef);
      } else {
        text = pickNonCollidingWord(wordPoolList, prev, forgiveAccents);
      }

      const extraTime =
        getRelicStacks('extra_time') * 1.6 + timerBonusSec + (isTutorial ? 2.5 : 0);
      const enrageMult = bossEnragedRef.current ? 0.88 : 1;
      const durationMs = Math.max(
        2600,
        (enemyDef.timerSeconds + extraTime) * 1000 * timerMult * enrageMult * timerScale
      );

      return [
        ...prev,
        {
          id: wordSeqRef.current++,
          text,
          isSpell,
          isHeal,
          mechanicTag,
          slot,
          createdAt: Date.now(),
          durationMs,
        },
      ];
    });
  }, [
    config.customWords,
    config.masteryTier,
    doubleSpellWords,
    enemyDef.id,
    enemyDef.isBoss,
    enemyDef.timerSeconds,
    enemyMaxHp,
    forgiveAccents,
    getRelicStacks,
    isTutorial,
    lang,
    maxHp,
    relicDraft,
    setWordsSync,
    spawnFloater,
    timerBonusSec,
    timerMult,
    wordPoolList,
  ]);

  const finishRun = useCallback(
    async (victory: boolean) => {
      if (endedRef.current) return;
      endedRef.current = true;
      setRelicDraft(null);
      setWordsSync(() => []);
      if (victory) setHeroAnim('victory');

      const mins = Math.max(0.08, (Date.now() - startedAtRef.current) / 60000);
      const wpm = Math.round(correctKeys / 5 / mins);
      const acc = totalKeys > 0 ? Math.min(100, (correctKeys / totalKeys) * 100) : 100;
      const highestFloor = isEndless ? Math.max(0, highestFloorClearedRef.current) : undefined;
      const score = isWorldBoss
        ? totalDamageRef.current
        : isEndless
        ? Math.round((highestFloor ?? 0) * 420 + wpm * 14 * (acc / 100) + maxCombo * 30)
        : Math.round(
            (victory ? 500 : 120) +
              wpm * 12 * (acc / 100) * scoreMult * tierDef.rewardMult +
              maxCombo * 25
          );

      let xpBase = victory ? biome.rewardXp : Math.round(biome.rewardXp * 0.35);
      let goldBase = victory ? biome.rewardGold : Math.round(biome.rewardGold * 0.3);
      let inkBase = victory ? biome.rewardInk : Math.round(biome.rewardInk * 0.3);
      let lootItemKey: string | null = null;

      if (isTutorial) {
        xpBase = victory ? 120 : 40;
        goldBase = victory ? 100 : 25;
        inkBase = victory ? 25 : 8;
        if (victory) {
          void completeTutorial();
        }
      } else if (isEndless) {
        const accRew = endlessFloorRewardsRef.current;
        xpBase = Math.max(25, accRew.xp);
        goldBase = Math.max(15, accRew.gold);
        inkBase = Math.max(4, accRew.ink);
      } else if (config.mode === 'boss') {
        xpBase = victory ? Math.round(enemyDef.rewardXp * tierDef.rewardMult) : 55;
        goldBase = victory ? Math.round(enemyDef.rewardGold * tierDef.rewardMult) : 35;
        inkBase = victory ? Math.round(enemyDef.rewardInk * tierDef.rewardMult) : 8;
        if (victory && config.bossId === 'stone_golem') {
          lootItemKey = 'title_golem_slayer';
        }
      } else if (config.mode === 'dungeon') {
        xpBase = Math.round(xpBase * tierDef.rewardMult);
        goldBase = Math.round(goldBase * tierDef.rewardMult);
        inkBase = Math.round(inkBase * tierDef.rewardMult);
      } else if (config.mode === 'quest' && config.questId) {
        const q = STORY_QUESTS.find((item) => item.id === config.questId);
        if (q) {
          xpBase = victory ? q.rewardXp : 30;
          goldBase = victory ? q.rewardGold : 20;
          inkBase = victory ? q.rewardInk : 5;
          if (victory) lootItemKey = q.lootItemKey ?? null;
        }
      } else if (config.mode === 'daily') {
        xpBase = Math.round(xpBase * 1.35 * modRewardMult);
        goldBase = Math.round(goldBase * 1.35 * modRewardMult);
        inkBase = Math.round(inkBase * 1.35 * modRewardMult);
      } else if (config.mode === 'world_boss') {
        const dmg = totalDamageRef.current;
        xpBase = Math.max(60, Math.round(dmg * 0.25));
        goldBase = Math.max(40, Math.round(dmg * 0.18));
        inkBase = Math.max(12, Math.round(dmg * 0.045));
        if (dmg > 0) {
          void recordWorldBossHit(dmg, wpm);
        }
      }

      const goldBoostStacks = getRelicStacks('gold_boost');
      if (goldBoostStacks > 0) {
        goldBase = Math.round(goldBase * (1 + 0.35 * goldBoostStacks));
      }
      const inkBoostStacks = getRelicStacks('treasure_hunter');
      if (inkBoostStacks > 0) {
        inkBase = Math.round(inkBase * (1 + 0.4 * inkBoostStacks));
      }
      xpBase = Math.round(xpBase * heroClassDef.xpMultiplier);

      const res = await recordRunResult({
        mode: config.mode,
        biomeOrTarget: isEndless
          ? `floor_${highestFloor ?? 0}`
          : (config.questId ?? config.bossId ?? config.biome),
        wpm,
        accuracy: acc,
        score,
        maxCombo,
        wordsTyped,
        victory,
        xpEarned: xpBase,
        goldEarned: goldBase,
        inkEarned: inkBase,
        questId: config.questId,
        bossId: config.bossId,
        lootItemKey,
        masteryKey: config.masteryKey,
        masteryTier: config.masteryTier,
        highestFloor,
        kills: { ...killsRef.current },
      });
      setSummary({
        ...res,
        totalDamageDealt: isWorldBoss ? totalDamageRef.current : undefined,
        newlyDiscoveredRelics:
          newlyDiscoveredRelicsRef.current.length > 0
            ? [...newlyDiscoveredRelicsRef.current]
            : undefined,
      });
    },
    [
      biome.rewardGold,
      biome.rewardInk,
      biome.rewardXp,
      completeTutorial,
      config.biome,
      config.bossId,
      config.masteryKey,
      config.masteryTier,
      config.mode,
      config.questId,
      correctKeys,
      enemyDef.rewardGold,
      enemyDef.rewardInk,
      enemyDef.rewardXp,
      getRelicStacks,
      heroClassDef.xpMultiplier,
      isEndless,
      isTutorial,
      isWorldBoss,
      maxCombo,
      modRewardMult,
      recordRunResult,
      recordWorldBossHit,
      scoreMult,
      setWordsSync,
      tierDef.rewardMult,
      totalKeys,
      wordsTyped,
    ]
  );

  const damageHero = useCallback(
    (rawDmg: number) => {
      if (endedRef.current) return;
      const reduction = Math.min(0.65, profile.stat_precision * 0.08);
      const dmg = Math.max(4, Math.round(rawDmg * (1 - reduction)));
      setShakeKey((k) => k + 1);
      setShakeUi(true);
      window.setTimeout(() => setShakeUi(false), 300);
      triggerMonsterAnim('attack', 420);
      triggerHeroAnim('hit', 340);
      setProjectile({
        id: projSeqRef.current++,
        fromHero: false,
        color: enemyDef.glowColor,
      });

      let leftover = dmg;
      if (heroShieldRef.current > 0) {
        soundEngine.playShieldBlock();
        const absorbed = Math.min(heroShieldRef.current, leftover);
        heroShieldRef.current = Math.max(0, heroShieldRef.current - absorbed);
        setHeroShield(heroShieldRef.current);
        leftover -= absorbed;
      } else {
        soundEngine.playEnemyHit();
      }
      spawnFloater(
        leftover > 0 ? `-${leftover}` : lang === 'fr' ? 'BLOQUÉ' : 'BLOCKED',
        leftover > 0 ? '#e06c75' : '#7cb8e8',
        'hero'
      );

      if (leftover > 0) {
        const nextHp = Math.max(0, heroHpRef.current - leftover);
        if (nextHp <= 0 && getRelicStacks('phoenix_heart') > 0 && !phoenixUsedRef.current) {
          phoenixUsedRef.current = true;
          const reviveHp = Math.round(maxHp * 0.5);
          heroHpRef.current = reviveHp;
          setHeroHp(reviveHp);
          soundEngine.playLevelUp();
          spawnFloater(lang === 'fr' ? 'PHÉNIX' : 'PHOENIX', '#f0c869', 'hero');
          return;
        }
        heroHpRef.current = nextHp;
        setHeroHp(nextHp);
        if (nextHp <= 0) {
          void finishRun(isWorldBoss || (isEndless && highestFloorClearedRef.current > 0));
        }
      }
    },
    [
      enemyDef.glowColor,
      finishRun,
      getRelicStacks,
      isEndless,
      isWorldBoss,
      lang,
      maxHp,
      profile.stat_precision,
      spawnFloater,
      triggerHeroAnim,
      triggerMonsterAnim,
    ]
  );

  const advanceOrWin = useCallback(() => {
    setWordsSync(() => []);
    setTyped('');
    setLockedWordId(null);

    const killedId = enemyIdRef.current;
    killsRef.current[killedId] = (killsRef.current[killedId] ?? 0) + 1;

    const vampStacks = getRelicStacks('ink_vampire');
    if (vampStacks > 0) {
      const heal = 20 * vampStacks;
      heroHpRef.current = Math.min(maxHp, heroHpRef.current + heal);
      setHeroHp(heroHpRef.current);
      spawnFloater(`+${heal} PV`, '#5bc496', 'hero');
    }

    if (isEndless) {
      highestFloorClearedRef.current = currentFloor;
      const isBossFloor = currentFloor % 5 === 0;
      const scale = 1 + (currentFloor - 1) * 0.16;
      endlessFloorRewardsRef.current.xp += Math.round((isBossFloor ? 140 : 48) * scale);
      endlessFloorRewardsRef.current.gold += Math.round((isBossFloor ? 95 : 32) * scale);
      endlessFloorRewardsRef.current.ink += Math.round((isBossFloor ? 26 : 8) * scale);

      const shuffled = [...RELIC_KEYS].sort(() => Math.random() - 0.5).slice(0, 3);
      setRelicDraft(shuffled);
      return;
    }

    if (roomIndex + 1 >= config.rooms.length) {
      transitioningRef.current = false;
      void finishRun(true);
      return;
    }
    if (config.mode === 'daily' || config.mode === 'dungeon') {
      const available = RELIC_KEYS.filter((k) => getRelicStacks(k) === 0);
      const pool = available.length >= 3 ? available : RELIC_KEYS;
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
      setRelicDraft(shuffled);
    } else {
      setRoomIndex((r) => r + 1);
      setRoomWordsCleared(0);
      setMistakeUsedInRoom(false);
      transitioningRef.current = false;
    }
  }, [
    config.mode,
    config.rooms.length,
    currentFloor,
    finishRun,
    getRelicStacks,
    isEndless,
    maxHp,
    roomIndex,
    setWordsSync,
    spawnFloater,
  ]);

  const applyEnemyDamage = useCallback(
    (dmg: number) => {
      totalDamageRef.current += dmg;
      setTotalDamageDealt(totalDamageRef.current);

      if (isWorldBoss) return;
      const nextEnemyHp = Math.max(0, enemyHpRef.current - dmg);
      enemyHpRef.current = nextEnemyHp;
      setEnemyHp(nextEnemyHp);

      if (
        enemyDef.isBoss &&
        !bossEnragedRef.current &&
        nextEnemyHp > 0 &&
        nextEnemyHp <= enemyMaxHp * 0.5
      ) {
        bossEnragedRef.current = true;
        setBossEnraged(true);
        soundEngine.playBossPhase();
        spawnFloater(
          lang === 'fr' ? 'PHASE II : FUREUR' : 'PHASE II: ENRAGE',
          '#c9444c',
          'enemy'
        );
      }

      if (nextEnemyHp <= 0 && !transitioningRef.current) {
        transitioningRef.current = true;
        setMonsterAnim('defeated');
        window.setTimeout(() => advanceOrWin(), 650);
      }
    },
    [advanceOrWin, enemyDef.isBoss, enemyMaxHp, isWorldBoss, lang, spawnFloater]
  );

  const castClassSpell = useCallback(() => {
    if (endedRef.current || relicDraft || transitioningRef.current || pausedRef.current) return;
    soundEngine.playSpell();
    setSpellCharge(0);
    setShakeKey((k) => k + 1);
    triggerHeroAnim('spell', 600);
    triggerMonsterAnim('hit', 450);

    const spellMult = 1 + getRelicStacks('double_spell') * 0.55;
    let spellDmg = Math.round(baseDamage * 3.1 * spellMult);
    if (profile.hero_class === 'Berserker') {
      spellDmg = Math.round(baseDamage * 4.4 * spellMult);
    } else if (profile.hero_class === 'Tank') {
      heroShieldRef.current += 35;
      setHeroShield(heroShieldRef.current);
      heroHpRef.current = Math.min(maxHp, heroHpRef.current + 25);
      setHeroHp(heroHpRef.current);
      spawnFloater('+35 SHD / +25 PV', '#7cb8e8', 'hero');
    } else if (profile.hero_class === 'Mage') {
      setTimeFrozenUntil(Date.now() + 5000);
      spawnFloater(lang === 'fr' ? 'TEMPS FIGÉ' : 'TIME WARP', '#b197fc', 'enemy');
    }

    if (getRelicStacks('chronos_grace') > 0 && profile.hero_class !== 'Mage') {
      setTimeFrozenUntil(Date.now() + 2500);
    }

    const echoStacks = getRelicStacks('arcane_echo');
    if (echoStacks > 0) {
      heroHpRef.current = Math.min(maxHp, heroHpRef.current + 15 * echoStacks);
      setHeroHp(heroHpRef.current);
    }

    setProjectile({
      id: projSeqRef.current++,
      fromHero: true,
      color: '#b197fc',
      isSpell: true,
      isCrit: true,
    });
    spawnFloater(`-${spellDmg}`, '#f0c869', 'enemy');
    applyEnemyDamage(spellDmg);
  }, [
    applyEnemyDamage,
    baseDamage,
    getRelicStacks,
    isTutorial,
    lang,
    maxHp,
    profile.hero_class,
    relicDraft,
    spawnFloater,
    triggerHeroAnim,
    triggerMonsterAnim,
  ]);

  const advanceToNextEncounter = useCallback(
    (shieldBonusStacks: number) => {
      setRelicDraft(null);
      setRoomWordsCleared(0);
      setMistakeUsedInRoom(false);
      setMonsterAnim('idle');
      bossEnragedRef.current = false;
      setBossEnraged(false);
      if (shieldBonusStacks > 0) {
        heroShieldRef.current += 25 * shieldBonusStacks;
        setHeroShield(heroShieldRef.current);
      }
      if (isEndless) {
        const nextFloor = currentFloor + 1;
        const nextInfo = getEndlessFloorEnemy(nextFloor);
        const nextDef = ENEMIES[nextInfo.enemyId];
        const nextHp = Math.round(nextDef.baseHp * (1 + (nextFloor - 1) * 0.24));
        enemyHpRef.current = nextHp;
        setEnemyHp(nextHp);
        setCurrentFloor(nextFloor);
      } else {
        const nextRoomIdx = roomIndex + 1;
        const nextEnemyDef = ENEMIES[config.rooms[nextRoomIdx]];
        const nextHp = Math.round(nextEnemyDef.baseHp * hpMult);
        enemyHpRef.current = nextHp;
        setEnemyHp(nextHp);
        setRoomIndex(nextRoomIdx);
      }
      transitioningRef.current = false;
    },
    [config.rooms, currentFloor, hpMult, isEndless, roomIndex]
  );

  const pickRelic = useCallback(
    (relicId: RelicEffectKey) => {
      soundEngine.playLevelUp();
      const isNew = (profile.discovered_relics[relicId] ?? 0) === 0;
      if (isNew && !newlyDiscoveredRelicsRef.current.includes(relicId)) {
        newlyDiscoveredRelicsRef.current.push(relicId);
      }
      void recordRelicDiscovery(relicId);
      const nextCounts = {
        ...relicCountsRef.current,
        [relicId]: (relicCountsRef.current[relicId] ?? 0) + 1,
      };
      relicCountsRef.current = nextCounts;
      setRelicCounts(nextCounts);
      advanceToNextEncounter(nextCounts.room_shield ?? 0);
    },
    [advanceToNextEncounter, profile.discovered_relics, recordRelicDiscovery]
  );

  const restAtCampfire = useCallback(() => {
    soundEngine.playHeal();
    const heal = Math.round(maxHp * 0.4);
    heroHpRef.current = Math.min(maxHp, heroHpRef.current + heal);
    setHeroHp(heroHpRef.current);
    spawnFloater(`+${heal} PV`, '#5bc496', 'hero');
    advanceToNextEncounter(relicCountsRef.current.room_shield ?? 0);
  }, [advanceToNextEncounter, maxHp, spawnFloater]);

  useEffect(() => {
    if (relicDraft) {
      setSelectedRelicIdx(0);
      relicDraftOpenedAtRef.current = Date.now();
    }
  }, [relicDraft]);

  useEffect(() => {
    if (!relicDraft || summary) return;
    const onRelicKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedRelicIdx((idx) => (idx < 3 ? (idx + 2) % 3 : idx === 3 ? 4 : 3));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSelectedRelicIdx((idx) => (idx < 3 ? (idx + 1) % 3 : idx === 3 ? 4 : 3));
      } else if (e.key === 'ArrowDown' && isEndless) {
        e.preventDefault();
        setSelectedRelicIdx((idx) => (idx < 3 ? (idx === 2 ? 4 : 3) : idx));
      } else if (e.key === 'ArrowUp' && isEndless) {
        e.preventDefault();
        setSelectedRelicIdx((idx) => (idx >= 3 ? (idx === 4 ? 2 : 0) : idx));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (Date.now() - relicDraftOpenedAtRef.current < 220) return;
        if (selectedRelicIdx < 3) {
          const rk = relicDraft[selectedRelicIdx];
          if (rk) pickRelic(rk);
        } else if (selectedRelicIdx === 3 && isEndless) {
          restAtCampfire();
        } else if (selectedRelicIdx === 4 && isEndless) {
          void finishRun(true);
        }
      }
    };
    window.addEventListener('keydown', onRelicKeyDown);
    return () => window.removeEventListener('keydown', onRelicKeyDown);
  }, [finishRun, isEndless, pickRelic, relicDraft, restAtCampfire, selectedRelicIdx, summary]);

  useEffect(() => {
    if (summary) {
      summaryOpenedAtRef.current = Date.now();
    }
  }, [summary]);

  useEffect(() => {
    if (!summary) return;
    const onSummaryKeyDown = (e: KeyboardEvent) => {
      if (Date.now() - summaryOpenedAtRef.current < 320) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onReplay();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
      }
    };
    window.addEventListener('keydown', onSummaryKeyDown);
    return () => window.removeEventListener('keydown', onSummaryKeyDown);
  }, [onExit, onReplay, summary]);

  useEffect(() => {
    enemyHpRef.current = enemyMaxHp;
    setEnemyHp(enemyMaxHp);
    setMonsterAnim('idle');
    bossEnragedRef.current = false;
    setBossEnraged(false);
    bossArmorActiveRef.current = false;
    setBossArmorActive(false);
    if (!isEndless && getRelicStacks('room_shield') > 0) {
      heroShieldRef.current += 25 * getRelicStacks('room_shield');
      setHeroShield(heroShieldRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomIndex]);

  useEffect(() => {
    if (summary || relicDraft || paused) return;
    spawnWord();
    const tierSpawnMult =
      (config.masteryTier ?? 1) > 1
        ? Math.max(0.72, 1 - ((config.masteryTier ?? 1) - 1) * 0.07)
        : 1;
    const baseSpawnMs = Math.round(enemyDef.spawnIntervalMs * tierSpawnMult);
    const intervalMs = bossEnraged ? Math.round(baseSpawnMs * 0.82) : baseSpawnMs;
    const spawner = window.setInterval(spawnWord, intervalMs);
    const clock = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (isWorldBoss) {
        const rem = Math.max(0, Math.ceil(60 - (now - startedAtRef.current) / 1000));
        setRaidTimeLeft(rem);
        if (rem <= 0 && !endedRef.current) {
          void finishRun(true);
          return;
        }
      }
      if (now < timeFrozenUntil) return;
      const expired = wordsRef.current.filter((w) => now - w.createdAt >= w.durationMs);
      if (expired.length > 0 && !transitioningRef.current) {
        setWordsSync((prev) => prev.filter((w) => now - w.createdAt < w.durationMs));
        if (combo > 0 && combo >= 5) soundEngine.playComboBreak();
        setCombo(0);
        expired.forEach((w) => {
          if (w.mechanicTag === 'formula') {
            setSpellCharge((c) => Math.max(0, c - 25));
            spawnFloater(lang === 'fr' ? '-25% SORT' : '-25% SPELL', '#fb923c', 'hero');
          } else if (w.mechanicTag === 'corrupt') {
            spawnFloater(lang === 'fr' ? 'CORRUPTION !' : 'CORRUPTED!', '#e879f9', 'enemy');
            window.setTimeout(() => spawnWord(), 120);
          }
          damageHero(effectiveEnemyDamage);
        });
      }
    }, 100);
    return () => {
      window.clearInterval(spawner);
      window.clearInterval(clock);
    };
  }, [
    bossEnraged,
    combo,
    damageHero,
    effectiveEnemyDamage,
    enemyDef.spawnIntervalMs,
    finishRun,
    isWorldBoss,
    lang,
    paused,
    relicDraft,
    setWordsSync,
    spawnFloater,
    spawnWord,
    summary,
    timeFrozenUntil,
  ]);

  const completeWord = useCallback(
    (chip: WordChip) => {
      setWordsSync((prev) => prev.filter((w) => w.id !== chip.id));
      setTyped('');
      setLockedWordId(null);

      const newWords = wordsTyped + 1;
      const newCombo = combo + 1;
      const newRoomWords = roomWordsCleared + 1;
      setWordsTyped(newWords);
      setCombo(newCombo);
      setMaxCombo((m) => Math.max(m, newCombo));
      setRoomWordsCleared(newRoomWords);

      if (chip.isHeal) {
        soundEngine.playHeal();
        heroHpRef.current = Math.min(maxHp, heroHpRef.current + 18);
        setHeroHp(heroHpRef.current);
        spawnFloater('+18 PV', '#5bc496', 'hero');
        return;
      }

      if (chip.isSpell) {
        if (getRelicStacks('chronos_grace') > 0) {
          setTimeFrozenUntil(Date.now() + 2500);
        }
        void castClassSpell();
        return;
      }

      if (newCombo === 15) {
        soundEngine.playOverdrive();
        setOverdriveUntil(Date.now() + 8000);
        spawnFloater('OVERDRIVE', '#f0c869', 'hero');
      }

      const elapsedMins = Math.max(0.05, (Date.now() - startedAtRef.current) / 60000);
      const currentWpm = correctKeys / 5 / elapsedMins;

      let dmg = baseDamage;
      if (bossArmorActiveRef.current && chip.mechanicTag !== 'armor') {
        dmg *= 0.55;
      }
      if (chip.mechanicTag === 'armor') {
        bossArmorActiveRef.current = false;
        setBossArmorActive(false);
        dmg *= 1.8;
        spawnFloater(lang === 'fr' ? 'CARAPACE BRISÉE !' : 'ARMOR BROKEN!', '#f0c869', 'enemy');
      } else if (chip.mechanicTag === 'formula') {
        setSpellCharge((c) => Math.min(100, c + 35));
        spawnFloater(lang === 'fr' ? '+35% SORT' : '+35% SPELL', '#b197fc', 'hero');
      } else if (chip.mechanicTag === 'ember') {
        dmg *= 2.0;
        spawnFloater(lang === 'fr' ? 'CONTRE-SOUFFLE ×2' : 'COUNTER ×2', '#f0c869', 'enemy');
      } else if (chip.mechanicTag === 'frost') {
        setTimeFrozenUntil(Date.now() + 2000);
        spawnFloater(lang === 'fr' ? 'GIVRE PURGÉ 2s' : 'FROST PURGED 2s', '#7cb8e8', 'enemy');
      } else if (chip.mechanicTag === 'corrupt') {
        dmg *= 1.6;
        spawnFloater(lang === 'fr' ? 'PURGÉ ×1.6' : 'PURGED ×1.6', '#e879f9', 'enemy');
      }
      if (overdriveRef.current) dmg *= 1.35;
      const frenzyStacks = getRelicStacks('blood_frenzy');
      if (frenzyStacks > 0) {
        dmg *= 1 + Math.min(0.6, newCombo * 0.03) * frenzyStacks;
      }

      const prestigeCritBonus = profile.ascension_level >= 3 ? 0.15 : 0;
      let isCrit =
        newCombo % 5 === 0 ||
        chip.text.length >= 8 ||
        (prestigeCritBonus > 0 && Math.random() < prestigeCritBonus);
      const longStacks = getRelicStacks('long_word_crit');
      if (longStacks > 0 && chip.text.length >= 7) dmg *= 1 + 0.4 * longStacks;

      const fsStacks = getRelicStacks('first_strike');
      if (fsStacks > 0 && newRoomWords === 1) {
        dmg *= 2.5 + (fsStacks - 1) * 0.75;
        isCrit = true;
      }

      const spdStacks = getRelicStacks('speed_damage');
      if (spdStacks > 0 && currentWpm > 45) dmg *= 1 + 0.25 * spdStacks;

      const dblStacks = getRelicStacks('double_hit_5');
      if (dblStacks > 0 && newWords % 5 === 0) {
        dmg *= 1 + dblStacks;
        isCrit = true;
      }

      if (isCrit) {
        dmg *= critMult;
        dmg += 12 * getRelicStacks('burn_dot');
      }

      const chainStacks = getRelicStacks('chain_lightning');
      if (chainStacks > 0 && newWords % 3 === 0) {
        const bolt = 28 * chainStacks;
        dmg += bolt;
        spawnFloater(`+${bolt}`, '#7cb8e8', 'enemy');
      }
      dmg = Math.round(dmg);

      const healStacks = getRelicStacks('combo_heal');
      if (healStacks > 0 && newCombo % 8 === 0) {
        const healAmt = 8 * healStacks;
        heroHpRef.current = Math.min(maxHp, heroHpRef.current + healAmt);
        setHeroHp(heroHpRef.current);
        spawnFloater(`+${healAmt} PV`, '#5bc496', 'hero');
      }

      const frostStacks = getRelicStacks('frost_armor');
      if (frostStacks > 0 && newWords % 6 === 0) {
        heroShieldRef.current += 12 * frostStacks;
        setHeroShield(heroShieldRef.current);
      }

      const hasFrostWord = wordsRef.current.some((w) => w.mechanicTag === 'frost');
      const chargeGain = Math.round(
        spellChargeBase *
          (1 + 0.45 * getRelicStacks('spell_charge')) *
          (hasFrostWord ? 0.5 : 1)
      );
      setSpellCharge((c) => Math.min(100, c + chargeGain));

      soundEngine.playAttack(profile.hero_class, isCrit);
      if (isCrit) setShakeKey((k) => k + 1);
      triggerHeroAnim('attack', 350);
      triggerMonsterAnim('hit', 300);
      setProjectile({
        id: projSeqRef.current++,
        fromHero: true,
        color: overdriveRef.current || isCrit ? '#f0c869' : '#d9a441',
        isCrit,
      });
      spawnFloater(isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#f0c869' : '#efe9dc', 'enemy');
      applyEnemyDamage(dmg);
    },
    [
      applyEnemyDamage,
      baseDamage,
      castClassSpell,
      combo,
      correctKeys,
      critMult,
      getRelicStacks,
      maxHp,
      profile.hero_class,
      roomWordsCleared,
      setWordsSync,
      spawnFloater,
      spellChargeBase,
      triggerHeroAnim,
      triggerMonsterAnim,
      wordsTyped,
    ]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || relicDraft || transitioningRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (typed) {
          setTyped('');
          setLockedWordId(null);
        } else {
          togglePause();
        }
        return;
      }

      if (e.key === 'F1') {
        e.preventDefault();
        handleUseElixir();
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        handleUseFreezeScroll();
        return;
      }

      if (pausedRef.current) return;

      if (e.key === 'Tab' && spellCharge >= 100) {
        e.preventDefault();
        void castClassSpell();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        setTyped((prev) => {
          const next = prev.slice(0, -1);
          if (!next) setLockedWordId(null);
          return next;
        });
        return;
      }

      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        const match = wordsOnScreen.find((w) =>
          matchesExact(w.text, typed.trim(), forgiveAccents)
        );
        if (match) completeWord(match);
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        const candidateStr = typed + e.key;
        setTotalKeys((k) => k + 1);

        let targetChip = lockedWordId
          ? wordsOnScreen.find((w) => w.id === lockedWordId)
          : undefined;
        if (!targetChip || !matchesPrefix(targetChip.text, candidateStr, forgiveAccents)) {
          targetChip = wordsOnScreen.find((w) =>
            matchesPrefix(w.text, candidateStr, forgiveAccents)
          );
        }

        if (targetChip) {
          setLockedWordId(targetChip.id);
          setTyped(candidateStr);
          setCorrectKeys((k) => k + 1);
          soundEngine.playKeystroke(combo);
          if (matchesExact(targetChip.text, candidateStr, forgiveAccents)) {
            completeWord(targetChip);
          }
        } else {
          const currentLocked = lockedWordId
            ? wordsOnScreen.find((w) => w.id === lockedWordId)
            : undefined;
          if (currentLocked) {
            recordMissedChar(currentLocked.text[typed.length]);
          }
          soundEngine.playError();
          setShakeUi(true);
          window.setTimeout(() => setShakeUi(false), 200);
          if (getRelicStacks('mistake_forgiveness') > 0 && !mistakeUsedInRoom) {
            setMistakeUsedInRoom(true);
            spawnFloater(lang === 'fr' ? 'Pardonné' : 'Forgiven', '#79d4ac', 'hero');
          } else {
            if (combo >= 5) soundEngine.playComboBreak();
            setCombo(0);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    castClassSpell,
    combo,
    completeWord,
    forgiveAccents,
    getRelicStacks,
    handleUseElixir,
    handleUseFreezeScroll,
    lang,
    lockedWordId,
    mistakeUsedInRoom,
    relicDraft,
    spawnFloater,
    spellCharge,
    summary,
    togglePause,
    typed,
    wordsOnScreen,
  ]);

  const elapsedMins = Math.max(0.05, (Date.now() - startedAtRef.current) / 60000);
  const liveWpm = Math.round(correctKeys / 5 / elapsedMins);
  const liveAcc = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 100;
  const relicEntries = Object.entries(relicCounts) as [RelicEffectKey, number][];

  const rarityBorder = (rarity: string) => {
    if (rarity === 'epic') return 'border-[#d9a441]/65';
    if (rarity === 'rare') return 'border-[#8b6fd6]/65';
    return 'border-[#ebe2d0]/25';
  };

  return (
    <div
      className={`relative h-screen w-full overflow-hidden bg-[#0d0c10] ${
        shakeUi ? 'animate-shake' : ''
      }`}
    >
      {/* Full-bleed 3D Battle Arena */}
      <div className="absolute inset-0">
        <BattleScene
          biomeId={activeBiomeId}
          heroClass={profile.hero_class}
          weaponKey={profile.equipped_weapon}
          auraKey={profile.equipped_aura}
          enemyId={enemyId}
          heroAnim={heroAnim}
          monsterAnim={monsterAnim}
          projectile={projectile}
          shakeKey={shakeKey}
          timeFrozen={timeFrozen}
          hasShield={heroShield > 0}
          overdrive={overdrive}
          bossEnraged={bossEnraged || isWorldBoss}
        />
      </div>

      {/* Top gradient vignette for crisp HUD readability without enclosing box */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0d0c10]/90 via-[#0d0c10]/45 to-transparent" />

      {/* Sculpted Game HUD */}
      <div className="absolute top-4 right-4 left-4 z-20 mx-auto max-w-6xl">
        <div className="flex items-start justify-between gap-4 sm:gap-6">
          {/* Left Hero Plate */}
          <div className="w-[34%] max-w-xs space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <span className="font-fantasy truncate tracking-wide text-[#efe9dc]">
                {profile.username}
                {profile.ascension_level > 0 && (
                  <span className="ml-1.5 text-[#d9a441]">*{profile.ascension_level}</span>
                )}
              </span>
              <span className="flex shrink-0 items-center gap-2 font-mono-game text-[11px]">
                {heroShield > 0 && (
                  <span className="flex items-center gap-0.5 text-[#7cb8e8]">
                    <Shield className="h-3 w-3" /> {heroShield}
                  </span>
                )}
                <span className="flex items-center gap-0.5 text-[#5bc496]">
                  <Heart className="h-3 w-3" /> {heroHp}/{maxHp}
                </span>
              </span>
            </div>
            <SegmentedBar
              value={heroHp}
              max={maxHp}
              fillClass="bg-gradient-to-r from-[#2e8562] to-[#4cc08f]"
              heightClass="h-3"
              showTrail
            />
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <SegmentedBar
                  value={spellCharge}
                  max={100}
                  fillClass="bg-gradient-to-r from-[#6c52b5] to-[#a78bfa]"
                  heightClass="h-1.5"
                />
              </div>
              <button
                onClick={() => spellCharge >= 100 && void castClassSpell()}
                disabled={spellCharge < 100}
                className={`inline-flex items-center gap-1 rounded-[3px] px-1.5 py-0.5 font-mono-game text-[10px] font-bold transition ${
                  spellCharge >= 100
                    ? 'animate-pulse border border-[#f0c869] bg-[#d9a441] text-[#141008]'
                    : 'border border-[#ebe2d0]/12 bg-[#15131b]/80 text-[#9d95a8]'
                }`}
              >
                <Zap className="h-2.5 w-2.5" />
                {spellCharge >= 100 ? 'TAB' : `${spellCharge}%`}
              </button>
            </div>
          </div>

          {/* Center Minimal Crest */}
          <div className="rpg-frame flex shrink-0 flex-col items-center px-4 py-1.5 text-center">
            <div className="text-[10px] font-bold tracking-[0.16em] text-[#d9a441] uppercase">
              {isWorldBoss
                ? `${raidTimeLeft}s`
                : isEndless
                ? `${lang === 'fr' ? 'Ét.' : 'Fl.'} ${currentFloor}${currentFloor % 5 === 0 ? ' · BOSS' : ''}`
                : `${roomIndex + 1} / ${config.rooms.length}${
                    (config.masteryTier ?? 1) > 1 ? ` · T${config.masteryTier}` : ''
                  }`}
            </div>
            <div className="mt-0.5 flex items-center gap-3 font-mono-game text-xs font-bold">
              <span className="text-[#f0c869]">{liveWpm}</span>
              <span className="text-[#5bc496]">{liveAcc}%</span>
              <span
                className={`flex items-center gap-0.5 ${
                  overdrive ? 'text-[#f0c869]' : 'text-[#d98441]'
                }`}
              >
                <Flame className="h-3 w-3" /> {combo}
              </span>
            </div>
            {overdrive && (
              <div className="mt-0.5 text-[9px] font-extrabold tracking-[0.2em] text-[#f0c869] uppercase">
                Overdrive
              </div>
            )}
          </div>

          {/* Right Enemy Plate */}
          <div className="w-[34%] max-w-xs space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <span className="shrink-0 font-mono-game text-[11px] text-[#e06c75]">
                {isWorldBoss ? `${totalDamageDealt} DMG` : `${enemyHp}/${enemyMaxHp}`}
              </span>
              <span className="font-fantasy flex items-center gap-1 truncate tracking-wide text-[#efe9dc]">
                {bossArmorActive && <Shield className="h-3 w-3 shrink-0 text-[#94a3b8]" />}
                {bossEnraged && <Flame className="h-3 w-3 shrink-0 text-[#c9444c]" />}
                <span className="truncate">{enemyDef.name[lang]}</span>
              </span>
            </div>
            <SegmentedBar
              value={isWorldBoss ? raidTimeLeft : enemyHp}
              max={isWorldBoss ? 60 : enemyMaxHp}
              fillClass="bg-gradient-to-l from-[#9e2e37] to-[#d44d56]"
              heightClass="h-3"
              showTrail={!isWorldBoss}
              alignRight
            />
            <div className="flex items-center justify-end gap-3 text-[10px] font-semibold">
              <button
                onClick={() => togglePause()}
                className="inline-flex items-center gap-1 text-[#9d95a8] transition hover:text-[#f0c869]"
              >
                <Pause className="h-3 w-3" /> Pause
              </button>
              <button
                onClick={onExit}
                className="inline-flex items-center gap-1 text-[#9d95a8] transition hover:text-[#efe9dc]"
              >
                <ArrowLeft className="h-3 w-3" />
                {lang === 'fr' ? 'Quitter' : 'Leave'}
              </button>
            </div>
          </div>
        </div>

        {/* Compact Active Relics Strip */}
        {relicEntries.length > 0 && (
          <div className="mt-2.5 flex flex-wrap justify-center gap-1.5">
            {relicEntries.map(([rk, count]) => {
              const r = RELICS[rk];
              return (
                <span
                  key={rk}
                  className="rounded-[3px] border border-[#d9a441]/30 bg-[#15131b]/90 px-2 py-0.5 text-[10px] font-semibold text-[#efe9dc]"
                  title={r.desc[lang]}
                >
                  <span style={{ color: r.color }}>{r.name[lang]}</span>
                  {count > 1 ? ` ×${count}` : ''}
                </span>
              );
            })}
          </div>
        )}

        {/* Tutorial Guided Coaching Banner */}
        {isTutorial && !summary && (
          <div className="mx-auto mt-2.5 max-w-xl rounded-[4px] border border-[#f0c869]/55 bg-[#241d11]/92 px-4 py-1.5 text-center text-xs font-semibold text-[#f6dc9b]">
            {relicDraft
              ? lang === 'fr'
                ? 'Choisissez une relique avec les flèches ← → puis Entrée !'
                : 'Choose a relic with ← → arrow keys then press Enter!'
              : spellCharge >= 100
              ? lang === 'fr'
                ? 'Sort prêt ! Appuyez sur TAB (ou cliquez sur Sort) pour déclencher votre pouvoir !'
                : 'Spell ready! Press TAB (or click Spell) to unleash your power!'
              : roomIndex === 0
              ? lang === 'fr'
                ? 'Tapez un mot affiché au clavier pour attaquer le Gobelin avant la fin de sa jauge !'
                : 'Type any displayed word to strike the Goblin before its timer runs out!'
              : lang === 'fr'
              ? 'Dernière vague ! Enchaînez les mots pour monter votre combo et vaincre le Squelette !'
              : 'Final wave! Chain words to build your combo and defeat the Skeleton!'}
          </div>
        )}
      </div>

      {/* Floating Damage Numbers */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {floaters.map((f) => (
          <div
            key={f.id}
            className="animate-pop-in font-mono-game absolute text-xl font-extrabold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
            style={{
              color: f.color,
              top: '38%',
              left: f.side === 'enemy' ? '67%' : '26%',
            }}
          >
            {f.text}
          </div>
        ))}
      </div>

      {/* Runic Word Plaques */}
      {!relicDraft && !summary && !paused && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {wordsOnScreen.map((chip) => {
            const pos = SLOT_POSITIONS[chip.slot] ?? SLOT_POSITIONS[0];
            const elapsed = Math.max(0, nowMs - chip.createdAt);
            const remainingPct = Math.max(0, 100 - (elapsed / chip.durationMs) * 100);
            const urgent = remainingPct < 30 && !timeFrozen;
            const isLocked = lockedWordId === chip.id;
            const matchedLen = isLocked ? typed.length : 0;

            return (
              <div
                key={chip.id}
                className={`runic-plaque animate-pop-in absolute -translate-x-1/2 -translate-y-1/2 rounded-[5px] border px-4 py-2 transition ${
                  chip.mechanicTag
                    ? 'shadow-[0_0_22px_rgba(240,200,105,0.28)]'
                    : chip.isHeal
                    ? 'border-[#3fa37a]'
                    : chip.isSpell
                    ? 'border-[#d9a441] shadow-[0_0_24px_rgba(217,164,65,0.4)]'
                    : urgent
                    ? 'animate-urgent border-[#c9444c]'
                    : isLocked
                    ? 'border-[#f0c869] shadow-[0_0_20px_rgba(240,200,105,0.28)]'
                    : 'border-[#d9a441]/35'
                }`}
                style={{
                  top: pos.top,
                  left: pos.left,
                  borderColor: chip.mechanicTag
                    ? BOSS_MECHANICS[enemyDef.id]?.color ?? '#f0c869'
                    : undefined,
                }}
              >
                {chip.mechanicTag && (
                  <div
                    className="mb-0.5 text-center text-[9px] font-extrabold tracking-[0.2em] uppercase"
                    style={{ color: BOSS_MECHANICS[enemyDef.id]?.color ?? '#f0c869' }}
                  >
                    {BOSS_MECHANICS[enemyDef.id]?.badge[lang] ?? chip.mechanicTag}
                  </div>
                )}
                {chip.isHeal && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#5bc496] uppercase">
                    <Heart className="h-2.5 w-2.5" /> {lang === 'fr' ? 'Soin' : 'Heal'}
                  </div>
                )}
                {chip.isSpell && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#f0c869] uppercase">
                    <Sparkles className="h-2.5 w-2.5" /> {lang === 'fr' ? 'Sort' : 'Spell'}
                  </div>
                )}
                <div className="font-mono-game text-lg font-bold tracking-wide sm:text-xl">
                  <span className="text-[#5bc496]">{chip.text.slice(0, matchedLen)}</span>
                  {isLocked && matchedLen < chip.text.length ? (
                    <>
                      <span className="border-b-2 border-[#f0c869] text-[#f0c869]">
                        {chip.text[matchedLen]}
                      </span>
                      <span className={chip.isSpell ? 'text-[#f6dc9b]' : 'text-[#efe9dc]'}>
                        {chip.text.slice(matchedLen + 1)}
                      </span>
                    </>
                  ) : (
                    <span
                      className={
                        chip.isHeal
                          ? 'text-[#a3e8c9]'
                          : chip.isSpell
                          ? 'text-[#f6dc9b]'
                          : 'text-[#efe9dc]'
                      }
                    >
                      {chip.text.slice(matchedLen)}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 h-[2px] w-full overflow-hidden bg-[#2b2636]">
                  <div
                    className={`h-full transition-all duration-100 ${
                      timeFrozen
                        ? 'bg-[#7cb8e8]'
                        : urgent
                        ? 'bg-[#c9444c]'
                        : chip.isHeal
                        ? 'bg-[#3fa37a]'
                        : chip.isSpell
                        ? 'bg-[#f0c869]'
                        : 'bg-[#d9a441]'
                    }`}
                    style={{ width: `${remainingPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Live Input Bar + Consumable Belt */}
      {!relicDraft && !summary && !paused && (
        <div className="fixed right-4 bottom-6 left-4 z-20 mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-2">
          <div className="rpg-frame pointer-events-none min-w-[240px] flex-1 px-5 py-2.5 text-center">
            <div className="font-mono-game text-base font-bold text-[#f0c869]">
              {typed || (
                <span className="font-sans text-xs font-medium tracking-wide text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Tapez les mots affichés pour frapper'
                    : 'Type the runic words to strike'}
                </span>
              )}
              {typed && <span className="animate-caret ml-0.5 text-[#efe9dc]">|</span>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleUseElixir}
              disabled={(consumables.elixir_heal ?? 0) <= 0}
              title={CONSUMABLES.elixir_heal.desc[lang]}
              className="rpg-frame flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-bold text-[#79d4ac] transition hover:border-[#5bc496] disabled:opacity-40"
            >
              <Heart className="h-3.5 w-3.5" />
              <span className="font-mono-game">F1 ×{consumables.elixir_heal ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={handleUseFreezeScroll}
              disabled={(consumables.scroll_freeze ?? 0) <= 0}
              title={CONSUMABLES.scroll_freeze.desc[lang]}
              className="rpg-frame flex items-center gap-1.5 px-2.5 py-2 text-[11px] font-bold text-[#7cb8e8] transition hover:border-[#7cb8e8] disabled:opacity-40"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="font-mono-game">F2 ×{consumables.scroll_freeze ?? 0}</span>
            </button>
            {talismanArmed && (consumables.talisman_loot ?? 0) > 0 && (
              <span
                className="rpg-frame border-[#f0c869]/60 px-2.5 py-2 text-[10px] font-bold text-[#f0c869]"
                title={CONSUMABLES.talisman_loot.desc[lang]}
              >
                +25% DROP
              </span>
            )}
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {paused && !summary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/78 p-4 backdrop-blur-sm">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-xs p-6 text-center">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
              {lang === 'fr' ? 'Combat suspendu' : 'Battle Suspended'}
            </div>
            <h2 className="font-fantasy mt-1 text-2xl font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Pause' : 'Paused'}
            </h2>
            <div className="rpg-divider my-4" />
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => togglePause(false)}
                className="rpg-btn-gold flex items-center justify-center gap-2 py-2.5 text-xs font-bold uppercase tracking-wider"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {lang === 'fr' ? 'Reprendre' : 'Resume'}
              </button>
              <button
                onClick={onExit}
                className="rpg-btn-ghost py-2.5 text-xs font-semibold"
              >
                {lang === 'fr' ? 'Abandonner' : 'Abandon'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tarot / Grimoire Relic Draft Modal */}
      {relicDraft && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/82 p-4 backdrop-blur-sm">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-2xl p-6 text-center sm:p-7">
            <div className="text-[10px] font-bold tracking-[0.22em] text-[#d9a441] uppercase">
              {isEndless
                ? lang === 'fr'
                  ? `Étage ${currentFloor} vaincu`
                  : `Floor ${currentFloor} Cleared`
                : lang === 'fr'
                ? 'Salle nettoyée'
                : 'Room Cleared'}
            </div>
            <h2 className="font-fantasy mt-1 text-3xl font-bold text-[#efe9dc]">
              {lang === 'fr' ? 'Choisissez une Relique' : 'Choose a Relic'}
            </h2>
            <div className="rpg-divider mx-auto my-4 w-48" />
            <div className="grid gap-3 sm:grid-cols-3">
              {relicDraft.map((rk, idx) => {
                const r = RELICS[rk];
                const curStacks = relicCounts[rk] ?? 0;
                const isNewRelic = (profile.discovered_relics[rk] ?? 0) === 0;
                const isSelected = selectedRelicIdx === idx;
                return (
                  <button
                    key={rk}
                    onClick={() => pickRelic(rk)}
                    onMouseEnter={() => setSelectedRelicIdx(idx)}
                    aria-selected={isSelected}
                    className={`rpg-card rpg-card-interactive relative flex flex-col items-center gap-2.5 border p-4 text-center transition ${
                      isSelected ? 'rpg-card-selected' : rarityBorder(r.rarity)
                    }`}
                  >
                    {isNewRelic && (
                      <span className="absolute top-2 right-2 rounded-[3px] border border-[#f0c869]/60 bg-[#d9a441] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-[#141008] uppercase">
                        {lang === 'fr' ? 'Nouveau' : 'New'}
                      </span>
                    )}
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-[5px] border border-[#d9a441]/30 bg-[#121017]"
                      style={{ color: r.color }}
                    >
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="font-fantasy text-sm font-bold text-[#efe9dc]">
                      {r.name[lang]}
                      {curStacks > 0 && (
                        <span className="ml-1 font-mono-game text-xs text-[#f0c869]">
                          ×{curStacks + 1}
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[9px] font-bold tracking-[0.18em] uppercase"
                      style={{ color: r.color }}
                    >
                      {r.rarity}
                    </div>
                    <p className="text-xs leading-relaxed text-[#9d95a8]">{r.desc[lang]}</p>
                  </button>
                );
              })}
            </div>

            {isEndless && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 border-t border-[#d9a441]/20 pt-4">
                <button
                  onClick={restAtCampfire}
                  onMouseEnter={() => setSelectedRelicIdx(3)}
                  aria-selected={selectedRelicIdx === 3}
                  className={`rpg-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#79d4ac] ${
                    selectedRelicIdx === 3 ? 'rpg-btn-selected' : 'border-[#3fa37a]/45'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" />
                  {lang === 'fr' ? 'Repos au Feu (+40% PV)' : 'Campfire Rest (+40% HP)'}
                </button>
                <button
                  onClick={() => void finishRun(true)}
                  onMouseEnter={() => setSelectedRelicIdx(4)}
                  aria-selected={selectedRelicIdx === 4}
                  className={`rpg-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#f0c869] ${
                    selectedRelicIdx === 4 ? 'rpg-btn-selected' : ''
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {lang === 'fr'
                    ? `Encaisser (Étage ${currentFloor})`
                    : `Cash Out (Floor ${currentFloor})`}
                </button>
              </div>
            )}

            <div className="mt-4 text-[10px] font-medium tracking-[0.14em] text-[#9d95a8] uppercase">
              {lang === 'fr'
                ? isEndless
                  ? '← → Naviguer · Entrée Valider · ↑ ↓ Feu / Encaisser'
                  : '← → Naviguer · Entrée Valider'
                : isEndless
                ? '← → Navigate · Enter Confirm · ↑ ↓ Rest / Cash Out'
                : '← → Navigate · Enter Confirm'}
            </div>
          </div>
        </div>
      )}

      {/* Run Summary Modal */}
      {summary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/85 p-4 backdrop-blur-sm">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-md p-6 text-center">
            <Trophy
              className={`mx-auto h-10 w-10 ${
                summary.victory ? 'text-[#f0c869]' : 'text-[#c9444c]'
              }`}
            />
            <h2 className="font-fantasy mt-2 text-3xl font-bold text-[#efe9dc]">
              {isWorldBoss
                ? lang === 'fr'
                  ? 'Assaut terminé'
                  : 'Raid Complete'
                : isEndless
                ? lang === 'fr'
                  ? `Étage ${summary.highestFloor ?? 0} atteint`
                  : `Reached Floor ${summary.highestFloor ?? 0}`
                : summary.victory
                ? lang === 'fr'
                  ? 'Victoire'
                  : 'Victory'
                : lang === 'fr'
                ? 'Défaite'
                : 'Defeated'}
            </h2>
            {summary.masteryCleared && (
              <div className="mt-2 inline-block rounded-[3px] border border-[#8b6fd6]/50 bg-[#8b6fd6]/15 px-3 py-1 text-[11px] font-bold text-[#c4b5fd]">
                {lang === 'fr'
                  ? `Tier ${summary.masteryCleared} maîtrisé`
                  : `Tier ${summary.masteryCleared} Mastered`}
              </div>
            )}
            {summary.leveledUp && (
              <div className="mt-2 ml-1 inline-flex items-center gap-1 rounded-[3px] border border-[#d9a441]/50 bg-[#d9a441]/15 px-3 py-1 text-[11px] font-bold text-[#f0c869]">
                <Sparkles className="h-3 w-3" />
                {lang === 'fr'
                  ? `Niveau ${summary.newLevel} (+1 pt)`
                  : `Level ${summary.newLevel} (+1 pt)`}
              </div>
            )}

            <div className="rpg-divider my-4" />

            <div className="grid grid-cols-3 gap-2">
              <div className="rpg-card p-3">
                <div className="text-[10px] tracking-wider text-[#9d95a8] uppercase">
                  {summary.totalDamageDealt !== undefined ? 'DMG' : 'WPM'}
                </div>
                <div className="font-mono-game text-xl font-bold text-[#f0c869]">
                  {summary.totalDamageDealt !== undefined
                    ? summary.totalDamageDealt
                    : summary.wpm}
                </div>
              </div>
              <div className="rpg-card p-3">
                <div className="text-[10px] tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Préc.' : 'Acc'}
                </div>
                <div className="font-mono-game text-xl font-bold text-[#5bc496]">
                  {summary.accuracy}%
                </div>
              </div>
              <div className="rpg-card p-3">
                <div className="text-[10px] tracking-wider text-[#9d95a8] uppercase">Combo</div>
                <div className="font-mono-game text-xl font-bold text-[#efe9dc]">
                  ×{summary.maxCombo}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-4 font-mono-game text-xs font-bold">
              <span className="text-[#7cb8e8]">+{summary.xpEarned} XP</span>
              <span className="text-[#f0c869]">+{summary.goldEarned} Or</span>
              <span className="text-[#b197fc]">+{summary.inkEarned} Encre</span>
            </div>

            {summary.lootItemKey && (
              <div className="mt-3 flex items-center justify-center gap-1.5 rounded-[4px] border border-[#d9a441]/45 bg-[#d9a441]/10 px-3 py-2 text-xs font-bold text-[#f0c869]">
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Butin :' : 'Loot:'}{' '}
                {getShopItem(summary.lootItemKey)?.name[lang] ?? summary.lootItemKey}
              </div>
            )}

            {summary.newlyDiscoveredRelics && summary.newlyDiscoveredRelics.length > 0 && (
              <div className="mt-2.5 rounded-[4px] border border-[#8b6fd6]/45 bg-[#1f1930]/80 px-3 py-2 text-xs">
                <div className="text-[10px] font-bold tracking-[0.16em] text-[#b197fc] uppercase">
                  {lang === 'fr' ? 'Nouvelles reliques découvertes' : 'New Relics Discovered'}
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
                  {summary.newlyDiscoveredRelics.map((rk) => (
                    <span
                      key={rk}
                      className="rounded-[3px] border border-[#d9a441]/35 bg-[#121017] px-2 py-0.5 text-[11px] font-semibold"
                      style={{ color: RELICS[rk].color }}
                    >
                      {RELICS[rk].name[lang]}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                onClick={onExit}
                className="rpg-btn-ghost flex-1 py-2.5 text-xs font-semibold"
              >
                {lang === 'fr' ? 'Sanctuaire' : 'Sanctuary'}
              </button>
              <button
                onClick={onReplay}
                className="rpg-btn-gold flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Rejouer' : 'Replay'}
              </button>
            </div>
            <div className="mt-2.5 text-[10px] tracking-[0.14em] text-[#9d95a8] uppercase">
              {lang === 'fr'
                ? 'Entrée / R : Rejouer · Échap : Sanctuaire'
                : 'Enter / R: Replay · Esc: Sanctuary'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
