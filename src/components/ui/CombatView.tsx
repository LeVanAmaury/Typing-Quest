import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BIOMES,
  CLASSES,
  ENEMIES,
  RELIC_KEYS,
  RELICS,
  STORY_QUESTS,
  getShopItem,
} from '../../data/gameData';
import { SPELL_WORDS, WORDLISTS } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { soundEngine } from '../../lib/sound';
import type {
  ActiveCombatConfig,
  RelicEffectKey,
  RunSummary,
} from '../../types/game';
import { BattleScene, type ProjectileEvent } from '../three/BattleScene';
import type { HeroAnimState } from '../three/HeroModel';
import type { MonsterAnimState } from '../three/MonsterModel';

interface WordChip {
  id: number;
  text: string;
  isSpell: boolean;
  slot: number;
  createdAt: number;
  durationMs: number;
  frozenPauseMs: number;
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
  { top: '20%', left: '46%' },
  { top: '34%', left: '53%' },
  { top: '52%', left: '49%' },
  { top: '24%', left: '34%' },
  { top: '62%', left: '41%' },
];

export function CombatView({ config, onExit, onReplay }: CombatViewProps) {
  const { profile, recordRunResult } = useGameStore();
  const lang = profile.preferred_lang;
  const heroClassDef = CLASSES[profile.hero_class];
  const biome = BIOMES[config.biome];

  const maxHp = heroClassDef.baseHp + profile.stat_endurance * 18;
  const baseDamage =
    heroClassDef.baseDamage +
    profile.stat_speed * 3 +
    (profile.camp_forge_level - 1) * 4;
  const timerBonusSec = (profile.camp_tower_level - 1) * 0.25;

  const hpMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.enemyHpMult ?? 1), 1);
  const timerMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.timerMult ?? 1), 1);
  const rewardMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.rewardMult ?? 1), 1);
  const scoreMult = (config.modifiers ?? []).reduce((m, mod) => m * (mod.extraScoreMult ?? 1), 1);
  const doubleSpellWords = (config.modifiers ?? []).some((m) => m.doubleSpellWords);

  const [roomIndex, setRoomIndex] = useState(0);
  const enemyId = config.rooms[roomIndex] ?? config.rooms[0];
  const enemyDef = ENEMIES[enemyId];
  const enemyMaxHp = Math.round(enemyDef.baseHp * hpMult);

  const heroHpRef = useRef(maxHp);
  const heroShieldRef = useRef(profile.hero_class === 'Tank' ? 20 : 0);
  const enemyHpRef = useRef(enemyMaxHp);
  const [heroHp, setHeroHp] = useState(maxHp);
  const [heroShield, setHeroShield] = useState(profile.hero_class === 'Tank' ? 20 : 0);
  const [enemyHp, setEnemyHp] = useState(enemyMaxHp);
  const [spellCharge, setSpellCharge] = useState(0);
  const [activeRelics, setActiveRelics] = useState<RelicEffectKey[]>([]);
  const [relicDraft, setRelicDraft] = useState<RelicEffectKey[] | null>(null);

  const [wordsOnScreen, setWordsOnScreen] = useState<WordChip[]>([]);
  const wordsRef = useRef<WordChip[]>([]);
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
  const [startedAt] = useState(() => Date.now());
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

  const wordPoolList = useMemo(() => {
    if (config.customWords && config.customWords.length > 0) return config.customWords;
    return WORDLISTS[lang][config.wordPool] ?? WORDLISTS.fr.simple;
  }, [config.customWords, config.wordPool, lang]);

  const spawnFloater = useCallback((text: string, color: string, side: 'hero' | 'enemy') => {
    const id = Date.now() + Math.random();
    setFloaters((prev) => [...prev.slice(-5), { id, text, color, side }]);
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

  const spawnWord = useCallback(() => {
    if (endedRef.current || relicDraft || transitioningRef.current) return;
    setWordsSync((prev) => {
      const maxSimultaneous = enemyDef.isBoss ? 4 : 3;
      if (prev.length >= maxSimultaneous) return prev;
      const usedSlots = new Set(prev.map((w) => w.slot));
      const freeSlots = [0, 1, 2, 3, 4].filter((s) => !usedSlots.has(s));
      const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)] ?? 0;

      const spellChance = doubleSpellWords ? 0.24 : 0.12;
      const isSpell = !config.customWords && Math.random() < spellChance && prev.every((w) => !w.isSpell);
      let text: string;
      if (isSpell) {
        const sList = SPELL_WORDS[lang];
        text = sList[Math.floor(Math.random() * sList.length)];
      } else if (config.customWords && config.customWords.length > 0) {
        text = config.customWords[customCursorRef.current % config.customWords.length];
        customCursorRef.current += 1;
      } else {
        text = wordPoolList[Math.floor(Math.random() * wordPoolList.length)];
      }

      const extraTime = (activeRelics.includes('extra_time') ? 1.8 : 0) + timerBonusSec;
      const durationMs = Math.max(3200, (enemyDef.timerSeconds + extraTime) * 1000 * timerMult);

      const chip: WordChip = {
        id: wordSeqRef.current++,
        text,
        isSpell,
        slot,
        createdAt: Date.now(),
        durationMs,
        frozenPauseMs: 0,
      };
      return [...prev, chip];
    });
  }, [
    activeRelics,
    config.customWords,
    doubleSpellWords,
    enemyDef.isBoss,
    enemyDef.timerSeconds,
    lang,
    relicDraft,
    setWordsSync,
    timerBonusSec,
    timerMult,
    wordPoolList,
  ]);

  const finishRun = useCallback(
    async (victory: boolean) => {
      if (endedRef.current) return;
      endedRef.current = true;
      setWordsSync(() => []);
      if (victory) setHeroAnim('victory');

      const mins = Math.max(0.08, (Date.now() - startedAt) / 60000);
      const wpm = Math.round(correctKeys / 5 / mins);
      const acc = totalKeys > 0 ? Math.min(100, (correctKeys / totalKeys) * 100) : 100;
      const score = Math.round(
        (victory ? 500 : 120) + wpm * 12 * (acc / 100) * scoreMult + maxCombo * 25
      );

      let xpBase = victory ? biome.rewardXp : Math.round(biome.rewardXp * 0.35);
      let goldBase = victory ? biome.rewardGold : Math.round(biome.rewardGold * 0.3);
      let inkBase = victory ? biome.rewardInk : Math.round(biome.rewardInk * 0.3);
      let lootItemKey: string | null = null;

      if (config.mode === 'boss') {
        xpBase = victory ? enemyDef.rewardXp : 55;
        goldBase = victory ? enemyDef.rewardGold : 35;
        inkBase = victory ? enemyDef.rewardInk : 8;
        if (victory && config.bossId === 'stone_golem') {
          lootItemKey = 'title_golem_slayer';
        }
      } else if (config.mode === 'quest' && config.questId) {
        const q = STORY_QUESTS.find((item) => item.id === config.questId);
        if (q) {
          xpBase = victory ? q.rewardXp : 30;
          goldBase = victory ? q.rewardGold : 20;
          inkBase = victory ? q.rewardInk : 5;
          if (victory) lootItemKey = q.lootItemKey ?? null;
        }
      } else if (config.mode === 'daily') {
        xpBase = Math.round(xpBase * 1.35 * rewardMult);
        goldBase = Math.round(goldBase * 1.35 * rewardMult);
        inkBase = Math.round(inkBase * 1.35 * rewardMult);
      }

      if (activeRelics.includes('gold_boost')) {
        goldBase = Math.round(goldBase * 1.35);
      }
      xpBase = Math.round(xpBase * heroClassDef.xpMultiplier);

      const res = await recordRunResult({
        mode: config.mode,
        biomeOrTarget: config.questId ?? config.bossId ?? config.biome,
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
      });
      setSummary(res);
    },
    [
      activeRelics,
      biome.rewardGold,
      biome.rewardInk,
      biome.rewardXp,
      config.biome,
      config.bossId,
      config.mode,
      config.questId,
      correctKeys,
      enemyDef.rewardGold,
      enemyDef.rewardInk,
      enemyDef.rewardXp,
      heroClassDef.xpMultiplier,
      maxCombo,
      recordRunResult,
      rewardMult,
      scoreMult,
      startedAt,
      totalKeys,
      wordsTyped,
    ]
  );

  const damageHero = useCallback(
    (rawDmg: number) => {
      if (endedRef.current) return;
      const reduction = Math.min(0.65, profile.stat_precision * 0.08);
      const dmg = Math.max(4, Math.round(rawDmg * (1 - reduction)));
      soundEngine.playEnemyHit();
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
      spawnFloater(`-${dmg}`, '#f87171', 'hero');

      let leftover = dmg;
      if (heroShieldRef.current > 0) {
        const absorbed = Math.min(heroShieldRef.current, leftover);
        heroShieldRef.current = Math.max(0, heroShieldRef.current - absorbed);
        setHeroShield(heroShieldRef.current);
        leftover -= absorbed;
      }
      if (leftover > 0) {
        const nextHp = Math.max(0, heroHpRef.current - leftover);
        heroHpRef.current = nextHp;
        setHeroHp(nextHp);
        if (nextHp <= 0) {
          void finishRun(false);
        }
      }
    },
    [enemyDef.glowColor, finishRun, profile.stat_precision, spawnFloater, triggerHeroAnim, triggerMonsterAnim]
  );

  const castClassSpell = useCallback(() => {
    if (endedRef.current || relicDraft || transitioningRef.current) return;
    soundEngine.playSpell();
    setSpellCharge(0);
    setShakeKey((k) => k + 1);
    triggerHeroAnim('spell', 600);
    triggerMonsterAnim('hit', 450);

    let spellDmg = Math.round(baseDamage * 3.1);
    if (profile.hero_class === 'Berserker') {
      spellDmg = Math.round(baseDamage * 4.4);
    } else if (profile.hero_class === 'Tank') {
      heroShieldRef.current += 35;
      setHeroShield(heroShieldRef.current);
      heroHpRef.current = Math.min(maxHp, heroHpRef.current + 25);
      setHeroHp(heroHpRef.current);
      spawnFloater('+35 🛡️ +25 HP', '#38bdf8', 'hero');
    } else if (profile.hero_class === 'Mage') {
      setTimeFrozenUntil(Date.now() + 5000);
      spawnFloater(lang === 'fr' ? 'TEMPS FIGÉ !' : 'TIME WARP!', '#22d3ee', 'enemy');
    }

    if (activeRelics.includes('arcane_echo')) {
      heroHpRef.current = Math.min(maxHp, heroHpRef.current + 15);
      setHeroHp(heroHpRef.current);
    }

    setProjectile({
      id: projSeqRef.current++,
      fromHero: true,
      color: heroClassDef.accent,
      isSpell: true,
      isCrit: true,
    });
    spawnFloater(`-${spellDmg}!`, heroClassDef.accent, 'enemy');

    const nextEnemyHp = Math.max(0, enemyHpRef.current - spellDmg);
    enemyHpRef.current = nextEnemyHp;
    setEnemyHp(nextEnemyHp);
    if (nextEnemyHp <= 0) {
      transitioningRef.current = true;
      setMonsterAnim('defeated');
      window.setTimeout(() => advanceOrWin(), 650);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRelics, baseDamage, heroClassDef.accent, lang, maxHp, profile.hero_class, relicDraft, spawnFloater, triggerHeroAnim, triggerMonsterAnim]);

  const advanceOrWin = useCallback(() => {
    setWordsSync(() => []);
    setTyped('');
    setLockedWordId(null);
    if (roomIndex + 1 >= config.rooms.length) {
      transitioningRef.current = false;
      void finishRun(true);
      return;
    }
    // In daily/dungeon, offer 3 roguelite relics
    if (config.mode === 'daily' || config.mode === 'dungeon') {
      const available = RELIC_KEYS.filter((k) => !activeRelics.includes(k));
      const shuffled = [...available].sort(() => Math.random() - 0.5).slice(0, 3);
      setRelicDraft(shuffled);
    } else {
      setRoomIndex((r) => r + 1);
      setRoomWordsCleared(0);
      setMistakeUsedInRoom(false);
      transitioningRef.current = false;
    }
  }, [activeRelics, config.mode, config.rooms.length, finishRun, roomIndex]);

  const pickRelic = (relicId: RelicEffectKey) => {
    soundEngine.playLevelUp();
    const nextRelics = [...activeRelics, relicId];
    setActiveRelics(nextRelics);
    setRelicDraft(null);
    const nextRoomIdx = roomIndex + 1;
    setRoomIndex(nextRoomIdx);
    setRoomWordsCleared(0);
    setMistakeUsedInRoom(false);
    setMonsterAnim('idle');
    if (relicId === 'room_shield' || nextRelics.includes('room_shield')) {
      heroShieldRef.current += 25;
      setHeroShield(heroShieldRef.current);
    }
    const nextEnemyDef = ENEMIES[config.rooms[nextRoomIdx]];
    const nextEnemyHpVal = Math.round(nextEnemyDef.baseHp * hpMult);
    enemyHpRef.current = nextEnemyHpVal;
    setEnemyHp(nextEnemyHpVal);
    transitioningRef.current = false;
  };

  // Sync enemy HP when room changes without draft
  useEffect(() => {
    enemyHpRef.current = enemyMaxHp;
    setEnemyHp(enemyMaxHp);
    setMonsterAnim('idle');
    if (activeRelics.includes('room_shield')) {
      heroShieldRef.current += 25;
      setHeroShield(heroShieldRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomIndex]);

  // Spawn & clock tick
  useEffect(() => {
    if (summary || relicDraft) return;
    spawnWord();
    const spawner = window.setInterval(spawnWord, enemyDef.spawnIntervalMs);
    const clock = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now < timeFrozenUntil) return;
      const expired = wordsRef.current.filter((w) => now - w.createdAt >= w.durationMs);
      if (expired.length > 0 && !transitioningRef.current) {
        setWordsSync((prev) => prev.filter((w) => now - w.createdAt < w.durationMs));
        setCombo(0);
        expired.forEach(() => damageHero(enemyDef.attackDamage));
      }
    }, 100);
    return () => {
      window.clearInterval(spawner);
      window.clearInterval(clock);
    };
  }, [damageHero, enemyDef.attackDamage, enemyDef.spawnIntervalMs, relicDraft, setWordsSync, spawnWord, summary, timeFrozenUntil]);

  // Word completion logic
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

      if (chip.isSpell) {
        void castClassSpell();
        return;
      }

      // Compute damage with class + relics
      const elapsedMins = Math.max(0.05, (Date.now() - startedAt) / 60000);
      const currentWpm = correctKeys / 5 / elapsedMins;

      let dmg = baseDamage;
      let isCrit = newCombo % 5 === 0 || chip.text.length >= 8;
      if (activeRelics.includes('long_word_crit') && chip.text.length >= 7) dmg *= 1.4;
      if (activeRelics.includes('first_strike') && newRoomWords === 1) {
        dmg *= 2.5;
        isCrit = true;
      }
      if (activeRelics.includes('speed_damage') && currentWpm > 45) dmg *= 1.25;
      if (activeRelics.includes('double_hit_5') && newWords % 5 === 0) {
        dmg *= 2;
        isCrit = true;
      }
      if (isCrit) {
        dmg *= heroClassDef.critMultiplier;
        if (activeRelics.includes('burn_dot')) dmg += 10;
      }
      dmg = Math.round(dmg);

      if (activeRelics.includes('combo_heal') && newCombo % 8 === 0) {
        heroHpRef.current = Math.min(maxHp, heroHpRef.current + 8);
        setHeroHp(heroHpRef.current);
        spawnFloater('+8 HP', '#34d399', 'hero');
      }

      const chargeGain = Math.round(
        heroClassDef.spellChargePerWord * (activeRelics.includes('spell_charge') ? 1.45 : 1)
      );
      setSpellCharge((c) => Math.min(100, c + chargeGain));

      soundEngine.playAttack(profile.hero_class, isCrit);
      if (isCrit) setShakeKey((k) => k + 1);
      triggerHeroAnim('attack', 350);
      triggerMonsterAnim('hit', 300);
      setProjectile({
        id: projSeqRef.current++,
        fromHero: true,
        color: isCrit ? '#fbbf24' : heroClassDef.color,
        isCrit,
      });
      spawnFloater(isCrit ? `CRIT -${dmg}!` : `-${dmg}`, isCrit ? '#fbbf24' : '#ffffff', 'enemy');

      const nextEnemyHp = Math.max(0, enemyHpRef.current - dmg);
      enemyHpRef.current = nextEnemyHp;
      setEnemyHp(nextEnemyHp);
      if (nextEnemyHp <= 0 && !transitioningRef.current) {
        transitioningRef.current = true;
        setMonsterAnim('defeated');
        window.setTimeout(() => advanceOrWin(), 650);
      }
    },
    [
      activeRelics,
      advanceOrWin,
      baseDamage,
      castClassSpell,
      combo,
      correctKeys,
      heroClassDef.color,
      heroClassDef.critMultiplier,
      heroClassDef.spellChargePerWord,
      maxHp,
      profile.hero_class,
      roomWordsCleared,
      setWordsSync,
      spawnFloater,
      startedAt,
      triggerHeroAnim,
      triggerMonsterAnim,
      wordsTyped,
    ]
  );

  // Global keyboard handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || relicDraft || transitioningRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        setTyped('');
        setLockedWordId(null);
        return;
      }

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
        const match = wordsOnScreen.find(
          (w) => w.text.toLowerCase() === typed.trim().toLowerCase()
        );
        if (match) {
          completeWord(match);
        }
        return;
      }

      if (e.key.length === 1) {
        e.preventDefault();
        const ch = e.key;
        const candidateStr = typed + ch;
        setTotalKeys((k) => k + 1);

        let targetChip = lockedWordId
          ? wordsOnScreen.find((w) => w.id === lockedWordId)
          : undefined;

        if (!targetChip || !targetChip.text.toLowerCase().startsWith(candidateStr.toLowerCase())) {
          targetChip = wordsOnScreen.find((w) =>
            w.text.toLowerCase().startsWith(candidateStr.toLowerCase())
          );
        }

        if (targetChip) {
          setLockedWordId(targetChip.id);
          setTyped(candidateStr);
          setCorrectKeys((k) => k + 1);
          soundEngine.playKeystroke(combo);
          if (candidateStr.toLowerCase() === targetChip.text.toLowerCase()) {
            completeWord(targetChip);
          }
        } else {
          // Mistake
          soundEngine.playError();
          setShakeUi(true);
          window.setTimeout(() => setShakeUi(false), 200);
          if (activeRelics.includes('mistake_forgiveness') && !mistakeUsedInRoom) {
            setMistakeUsedInRoom(true);
            spawnFloater(lang === 'fr' ? 'Pardonné' : 'Forgiven', '#2dd4bf', 'hero');
          } else {
            setCombo(0);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeRelics,
    castClassSpell,
    combo,
    completeWord,
    lang,
    lockedWordId,
    mistakeUsedInRoom,
    relicDraft,
    spawnFloater,
    spellCharge,
    summary,
    typed,
    wordsOnScreen,
  ]);

  const elapsedMins = Math.max(0.05, (Date.now() - startedAt) / 60000);
  const liveWpm = Math.round(correctKeys / 5 / elapsedMins);
  const liveAcc = totalKeys > 0 ? Math.round((correctKeys / totalKeys) * 100) : 100;

  return (
    <div className={`relative h-screen w-full overflow-hidden bg-[#090b12] ${shakeUi ? 'animate-shake' : ''}`}>
      {/* Full-bleed 3D Battle Arena */}
      <div className="absolute inset-0">
        <BattleScene
          biomeId={config.biome}
          heroClass={profile.hero_class}
          weaponKey={profile.equipped_weapon}
          auraKey={profile.equipped_aura}
          enemyId={enemyId}
          heroAnim={heroAnim}
          monsterAnim={monsterAnim}
          projectile={projectile}
          shakeKey={shakeKey}
          timeFrozen={timeFrozen}
        />
      </div>

      {/* Top Combat HUD */}
      <div className="absolute top-3 left-3 right-3 z-20 mx-auto max-w-6xl">
        <div className="glass-panel rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            {/* Hero Status */}
            <div className="w-1/3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-white">{profile.username}</span>
                <span className="flex items-center gap-2 font-mono-game">
                  {heroShield > 0 && (
                    <span className="flex items-center gap-0.5 text-sky-300">
                      <Shield className="h-3 w-3" /> {heroShield}
                    </span>
                  )}
                  <span className="flex items-center gap-0.5 text-emerald-300">
                    <Heart className="h-3 w-3" /> {heroHp}/{maxHp}
                  </span>
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-200"
                  style={{ width: `${Math.max(0, Math.min(100, (heroHp / maxHp) * 100))}%` }}
                />
              </div>
              {/* Spell Gauge */}
              <div className="flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all"
                    style={{ width: `${spellCharge}%` }}
                  />
                </div>
                <button
                  onClick={() => spellCharge >= 100 && void castClassSpell()}
                  disabled={spellCharge < 100}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                    spellCharge >= 100
                      ? 'animate-pulse bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  <Zap className="h-2.5 w-2.5" />
                  {spellCharge >= 100 ? 'TAB' : `${spellCharge}%`}
                </button>
              </div>
            </div>

            {/* Center Room & Metrics */}
            <div className="flex flex-col items-center text-center">
              <div className="text-[10px] font-bold tracking-widest text-amber-300 uppercase">
                {config.title} • {roomIndex + 1}/{config.rooms.length}
              </div>
              <div className="mt-0.5 flex items-center gap-3 font-mono-game text-xs font-bold">
                <span className="text-amber-300">{liveWpm} WPM</span>
                <span className="text-emerald-300">{liveAcc}%</span>
                <span className="flex items-center gap-0.5 text-orange-300">
                  <Flame className="h-3.5 w-3.5" /> x{combo}
                </span>
              </div>
            </div>

            {/* Enemy Status */}
            <div className="w-1/3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="font-mono-game text-rose-300">
                  {enemyHp}/{enemyMaxHp}
                </span>
                <span className={enemyDef.isBoss ? 'text-amber-300' : 'text-white'}>
                  {enemyDef.name[lang]}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="ml-auto h-full rounded-full bg-gradient-to-l from-rose-500 to-orange-500 transition-all duration-200"
                  style={{ width: `${Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100))}%` }}
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={onExit}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" />
                  {lang === 'fr' ? 'Quitter' : 'Leave'}
                </button>
              </div>
            </div>
          </div>

          {/* Active Relics Strip */}
          {activeRelics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-700/40 pt-2">
              {activeRelics.map((rk) => {
                const r = RELICS[rk];
                return (
                  <span
                    key={rk}
                    className="rounded-md bg-slate-900/90 px-2 py-0.5 text-[10px] font-bold"
                    style={{ color: r.color }}
                    title={r.desc[lang]}
                  >
                    {r.name[lang]}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Floating Damage Numbers */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {floaters.map((f) => (
          <div
            key={f.id}
            className="animate-pop-in font-mono-game absolute text-xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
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

      {/* Floating Word Targets */}
      {!relicDraft && !summary && (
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
                className={`animate-pop-in absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border px-3.5 py-2 backdrop-blur-md transition ${
                  chip.isSpell
                    ? 'border-amber-300 bg-amber-950/85 shadow-[0_0_24px_rgba(251,191,36,0.5)]'
                    : urgent
                    ? 'animate-urgent border-rose-500 bg-rose-950/90'
                    : isLocked
                    ? 'border-emerald-400 bg-slate-900/95 shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                    : 'border-slate-500/60 bg-slate-950/85'
                }`}
                style={{ top: pos.top, left: pos.left }}
              >
                {chip.isSpell && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-extrabold tracking-wider text-amber-300 uppercase">
                    <Sparkles className="h-2.5 w-2.5" /> {lang === 'fr' ? 'SORT' : 'SPELL'}
                  </div>
                )}
                <div className="font-mono-game text-lg font-bold tracking-wide sm:text-xl">
                  <span className="text-emerald-400">{chip.text.slice(0, matchedLen)}</span>
                  <span className={chip.isSpell ? 'text-amber-200' : 'text-white'}>
                    {chip.text.slice(matchedLen)}
                  </span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-100 ${
                      timeFrozen
                        ? 'bg-cyan-400'
                        : urgent
                        ? 'bg-rose-500'
                        : chip.isSpell
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${remainingPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Live Typing Bar */}
      {!relicDraft && !summary && (
        <div className="pointer-events-none fixed bottom-6 left-4 right-4 z-20 mx-auto max-w-md">
          <div className="glass-panel rounded-2xl px-5 py-3 text-center">
            <div className="font-mono-game text-lg font-bold text-amber-300">
              {typed || (
                <span className="text-xs font-normal text-slate-400">
                  {lang === 'fr'
                    ? 'Tapez les mots à l’écran pour attaquer !'
                    : 'Type the words on screen to attack!'}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Roguelite Relic Draft Modal */}
      {relicDraft && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel animate-pop-in w-full max-w-2xl rounded-2xl p-6 text-center">
            <div className="text-xs font-bold tracking-widest text-amber-300 uppercase">
              {lang === 'fr' ? 'Salle nettoyée !' : 'Room Cleared!'}
            </div>
            <h2 className="font-fantasy mt-1 text-3xl font-bold text-white">
              {lang === 'fr' ? 'Choisissez une Relique' : 'Choose a Relic'}
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {relicDraft.map((rk) => {
                const r = RELICS[rk];
                return (
                  <button
                    key={rk}
                    onClick={() => pickRelic(rk)}
                    className="glass-card glass-card-hover flex flex-col items-center gap-2 rounded-2xl border border-slate-700 p-4 text-center"
                  >
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${r.color}25`, color: r.color }}
                    >
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div className="font-fantasy text-sm font-bold text-white">
                      {r.name[lang]}
                    </div>
                    <div className="text-[10px] font-bold uppercase" style={{ color: r.color }}>
                      {r.rarity}
                    </div>
                    <p className="text-xs text-slate-300">{r.desc[lang]}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Run Summary Modal */}
      {summary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="glass-panel animate-pop-in w-full max-w-md rounded-2xl p-6 text-center">
            <Trophy
              className={`mx-auto h-11 w-11 ${
                summary.victory ? 'text-amber-400' : 'text-rose-400'
              }`}
            />
            <h2 className="font-fantasy mt-2 text-3xl font-bold text-white">
              {summary.victory
                ? lang === 'fr'
                  ? 'Victoire !'
                  : 'Victory!'
                : lang === 'fr'
                ? 'Défaite...'
                : 'Defeated...'}
            </h2>
            {summary.leveledUp && (
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
                <Sparkles className="h-3.5 w-3.5" />
                {lang === 'fr'
                  ? `Niveau ${summary.newLevel} atteint ! +1 pt`
                  : `Reached Level ${summary.newLevel}! +1 pt`}
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-slate-900/80 p-3">
                <div className="text-[10px] text-slate-400">WPM</div>
                <div className="font-mono-game text-xl font-bold text-amber-300">
                  {summary.wpm}
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/80 p-3">
                <div className="text-[10px] text-slate-400">
                  {lang === 'fr' ? 'Précision' : 'Acc'}
                </div>
                <div className="font-mono-game text-xl font-bold text-emerald-300">
                  {summary.accuracy}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-900/80 p-3">
                <div className="text-[10px] text-slate-400">Combo</div>
                <div className="font-mono-game text-xl font-bold text-orange-300">
                  x{summary.maxCombo}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-4 text-sm font-bold">
              <span className="text-sky-300">+{summary.xpEarned} XP</span>
              <span className="text-amber-300">+{summary.goldEarned} Or</span>
              <span className="text-purple-300">+{summary.inkEarned} Encre</span>
            </div>

            {summary.lootItemKey && (
              <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-500/15 p-2.5 text-xs font-bold text-amber-200">
                🎉 {lang === 'fr' ? 'Nouveau butin :' : 'New Loot:'}{' '}
                {getShopItem(summary.lootItemKey)?.name[lang] ?? summary.lootItemKey}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                onClick={onExit}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                {lang === 'fr' ? 'Sanctuaire' : 'Sanctuary'}
              </button>
              <button
                onClick={onReplay}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" />
                {lang === 'fr' ? 'Rejouer' : 'Replay'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
