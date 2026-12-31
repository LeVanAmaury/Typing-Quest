import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Gift,
  Heart,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { BIOMES, CLASSES, getPvpClassStats, getShopItem } from '../../data/gameData';
import { SPELL_WORDS, WORDLISTS } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { openRoomSse, pvpRoomApi } from '../../lib/pvpSse';
import { createSeededRng } from '../../lib/seededRandom';
import { soundEngine } from '../../lib/sound';
import {
  matchesExact,
  matchesPrefix,
  pickNonCollidingWord,
  recordMissedChar,
} from '../../lib/typing';
import type { PvpMatchConfig, PvpResultSummary } from '../../types/game';
import { PvpArenaScene, type PvpProjectileEvent } from '../three/PvpArenaScene';
import type { HeroAnimState } from '../three/HeroModel';
import { SegmentedBar } from './RpgPrimitives';

interface WordChip {
  id: number;
  text: string;
  isSpell: boolean;
  isHeal?: boolean;
  isCurse?: boolean;
  slot: number;
  createdAt: number;
  durationMs: number;
}

interface FloatingDmg {
  id: number;
  text: string;
  color: string;
  side: 'left' | 'right';
}

interface PvpCombatViewProps {
  config: PvpMatchConfig;
  onExit: () => void;
  onRematchBot?: () => void;
  onRematchRoom?: (roomCode: string) => void;
}

const SLOT_POSITIONS = [
  { top: '23%', left: '46%' },
  { top: '37%', left: '54%' },
  { top: '53%', left: '48%' },
  { top: '26%', left: '34%' },
  { top: '61%', left: '38%' },
];

export function PvpCombatView({
  config,
  onExit,
  onRematchBot,
  onRematchRoom,
}: PvpCombatViewProps) {
  const { recordPvpResult, forgiveAccents } = useGameStore();
  const lang = config.lang;
  const biome = BIOMES[config.biome] || BIOMES.citadel;

  const myStats = useMemo(() => getPvpClassStats(config.me.heroClass), [config.me.heroClass]);
  const oppStats = useMemo(
    () => getPvpClassStats(config.opponent.heroClass),
    [config.opponent.heroClass]
  );

  // Seeded word stream shared by both players
  const wordStream = useMemo(() => {
    const rng = createSeededRng(config.seed);
    const pool = WORDLISTS[lang][biome.wordPool] ?? WORDLISTS.fr.simple;
    const out: string[] = [];
    for (let i = 0; i < 160; i++) {
      out.push(pool[Math.floor(rng() * pool.length)]);
    }
    return out;
  }, [biome.wordPool, config.seed, lang]);

  const cursePool = useMemo(() => {
    const longList = WORDLISTS[lang].long_words ?? WORDLISTS.fr.long_words;
    return longList;
  }, [lang]);

  // Synchronized combat refs
  const myHpRef = useRef(myStats.maxHp);
  const myShieldRef = useRef(myStats.initialShield);
  const oppHpRef = useRef(oppStats.maxHp);
  const oppShieldRef = useRef(oppStats.initialShield);
  const wordsRef = useRef<WordChip[]>([]);
  const endedRef = useRef(false);
  const startedAtRef = useRef(Date.now());
  const wordSeqRef = useRef(1);
  const projSeqRef = useRef(1);
  const streamCursorRef = useRef(0);
  const comboRef = useRef(0);
  const myWpmRef = useRef(0);
  const oppWpmRef = useRef(0);
  const correctKeysRef = useRef(0);
  const totalKeysRef = useRef(0);
  const wordsTypedRef = useRef(0);
  const maxComboRef = useRef(0);
  const overdriveRef = useRef(false);
  const suddenDeathRef = useRef(false);
  const sseRef = useRef<{ close: () => void; getLastId: () => number } | null>(null);

  const [myHp, setMyHp] = useState(myStats.maxHp);
  const [myShield, setMyShield] = useState(myStats.initialShield);
  const [oppHp, setOppHp] = useState(oppStats.maxHp);
  const [oppShield, setOppShield] = useState(oppStats.initialShield);
  const [oppWpm, setOppWpm] = useState(0);
  const [oppCombo, setOppCombo] = useState(0);
  const [oppOverdrive, setOppOverdrive] = useState(false);

  const [spellCharge, setSpellCharge] = useState(0);
  const [wordsOnScreen, setWordsOnScreen] = useState<WordChip[]>([]);
  const [typed, setTyped] = useState('');
  const [lockedWordId, setLockedWordId] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [timeFrozenUntil, setTimeFrozenUntil] = useState(0);
  const [overdriveUntil, setOverdriveUntil] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);
  const [shakeUi, setShakeUi] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const [leftAnim, setLeftAnim] = useState<HeroAnimState>('idle');
  const [rightAnim, setRightAnim] = useState<HeroAnimState>('idle');
  const [projectiles, setProjectiles] = useState<PvpProjectileEvent[]>([]);
  const [floaters, setFloaters] = useState<FloatingDmg[]>([]);
  const [summary, setSummary] = useState<PvpResultSummary | null>(null);

  const timeFrozen = nowMs < timeFrozenUntil;
  const overdrive = nowMs < overdriveUntil;
  const suddenDeath = elapsedSec >= 90;
  overdriveRef.current = overdrive;
  suddenDeathRef.current = suddenDeath;

  const setWordsSync = useCallback((updater: (prev: WordChip[]) => WordChip[]) => {
    const next = updater(wordsRef.current);
    wordsRef.current = next;
    setWordsOnScreen(next);
  }, []);

  const spawnFloater = useCallback((text: string, color: string, side: 'left' | 'right') => {
    const id = Date.now() + Math.random();
    setFloaters((prev) => [...prev.slice(-6), { id, text, color, side }]);
    window.setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 850);
  }, []);

  const pushProjectile = useCallback((ev: Omit<PvpProjectileEvent, 'id'>) => {
    const id = projSeqRef.current++;
    setProjectiles((prev) => [...prev.slice(-3), { ...ev, id }]);
    window.setTimeout(() => {
      setProjectiles((prev) => prev.filter((p) => p.id !== id));
    }, 950);
  }, []);

  const triggerLeftAnim = useCallback((anim: HeroAnimState, ms = 360) => {
    setLeftAnim(anim);
    window.setTimeout(() => setLeftAnim((curr) => (curr === anim ? 'idle' : curr)), ms);
  }, []);

  const triggerRightAnim = useCallback((anim: HeroAnimState, ms = 360) => {
    setRightAnim(anim);
    window.setTimeout(() => setRightAnim((curr) => (curr === anim ? 'idle' : curr)), ms);
  }, []);

  const spawnCurseWords = useCallback(
    (count: number) => {
      setWordsSync((prev) => {
        const next = [...prev];
        for (let i = 0; i < count; i++) {
          if (next.length >= 5) break;
          const used = new Set(next.map((w) => w.slot));
          const free = [0, 1, 2, 3, 4].filter((s) => !used.has(s));
          const slot = free[0] ?? i % 5;
          const text = cursePool[Math.floor(Math.random() * cursePool.length)];
          next.push({
            id: wordSeqRef.current++,
            text,
            isSpell: false,
            isCurse: true,
            slot,
            createdAt: Date.now(),
            durationMs: suddenDeathRef.current ? 4200 : 5400,
          });
        }
        return next;
      });
      spawnFloater(lang === 'fr' ? 'MALÉDICTION' : 'CURSE!', '#b197fc', 'left');
    },
    [cursePool, lang, setWordsSync, spawnFloater]
  );

  const sendPvpEvent = useCallback(
    (
      eventType: 'duel_hit' | 'duel_curse' | 'duel_hp' | 'duel_ko' | 'duel_forfeit',
      payload: Record<string, unknown>
    ) => {
      if (config.isBot) return;
      void pvpRoomApi({
        action: 'event',
        code: config.roomCode,
        peerId: config.me.peerId,
        eventType,
        payload,
      });
    },
    [config.isBot, config.me.peerId, config.roomCode]
  );

  const finishDuel = useCallback(
    async (victory: boolean, byForfeit = false, overrideOppWpm?: number) => {
      if (endedRef.current) return;
      endedRef.current = true;
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      setWordsSync(() => []);
      setLeftAnim(victory ? 'victory' : 'hit');
      setRightAnim(victory ? 'hit' : 'victory');

      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const mins = Math.max(0.05, durationSec / 60);
      const myWpm = Math.round(correctKeysRef.current / 5 / mins);
      const acc =
        totalKeysRef.current > 0
          ? Math.min(100, (correctKeysRef.current / totalKeysRef.current) * 100)
          : 100;
      const finalOppWpm = overrideOppWpm ?? oppWpmRef.current;

      const res = await recordPvpResult({
        roomCode: config.roomCode,
        biome: config.biome,
        isBot: config.isBot,
        victory,
        byForfeit,
        myWpm,
        myAccuracy: acc,
        myMaxCombo: maxComboRef.current,
        myWordsTyped: wordsTypedRef.current,
        oppId: config.opponent.userId,
        oppName: config.opponent.username,
        oppClass: config.opponent.heroClass,
        oppWpm: finalOppWpm,
        oppRating: config.opponent.rating,
        durationSec,
        shouldInsertMatch: config.isBot ? true : victory,
      });
      setSummary(res);
    },
    [config, recordPvpResult, setWordsSync]
  );

  const applyLocalDamage = useCallback(
    (rawDmg: number, fromOpponent = false, isSpell = false, isCrit = false) => {
      if (endedRef.current) return;
      const dmg = Math.max(1, Math.min(140, Math.round(rawDmg)));
      setShakeKey((k) => k + 1);
      setShakeUi(true);
      window.setTimeout(() => setShakeUi(false), 260);
      if (fromOpponent) {
        triggerRightAnim(isSpell ? 'spell' : 'attack', isSpell ? 520 : 340);
        pushProjectile({
          fromLeft: false,
          color: isSpell ? '#b197fc' : isCrit ? '#f0c869' : '#c9444c',
          isSpell,
          isCrit,
        });
      }
      triggerLeftAnim('hit', 300);

      let leftover = dmg;
      if (myShieldRef.current > 0) {
        soundEngine.playShieldBlock();
        const absorbed = Math.min(myShieldRef.current, leftover);
        myShieldRef.current = Math.max(0, myShieldRef.current - absorbed);
        setMyShield(myShieldRef.current);
        leftover -= absorbed;
      } else {
        soundEngine.playEnemyHit();
      }
      spawnFloater(
        leftover > 0 ? `-${leftover}` : lang === 'fr' ? 'BLOQUÉ' : 'BLOCKED',
        leftover > 0 ? '#e06c75' : '#7cb8e8',
        'left'
      );

      if (leftover > 0) {
        const nextHp = Math.max(0, myHpRef.current - leftover);
        myHpRef.current = nextHp;
        setMyHp(nextHp);
        if (!config.isBot) {
          sendPvpEvent('duel_hp', {
            senderPeerId: config.me.peerId,
            hp: nextHp,
            shield: myShieldRef.current,
            wpm: myWpmRef.current,
            combo: comboRef.current,
          });
        }
        if (nextHp <= 0) {
          if (!config.isBot) {
            sendPvpEvent('duel_ko', {
              senderPeerId: config.me.peerId,
              loserWpm: myWpmRef.current,
            });
          }
          void finishDuel(false);
        }
      }
    },
    [config.isBot, config.me.peerId, finishDuel, lang, pushProjectile, sendPvpEvent, spawnFloater, triggerLeftAnim, triggerRightAnim]
  );

  // Live SSE Event Stream listener (online mode — zero WebSockets)
  useEffect(() => {
    if (config.isBot) return;

    const handle = openRoomSse({
      code: config.roomCode,
      peerId: config.me.peerId,
      sinceId: config.initialLastEventId ?? 0,
      onEvent: (ev) => {
        if (endedRef.current) return;
        const p = ev.payload ?? {};
        const sender = (p.senderPeerId as string | undefined) ?? ev.sender_peer_id;
        if (sender === config.me.peerId) return;

        if (ev.event_type === 'duel_hit') {
          if (typeof p.wpm === 'number') {
            oppWpmRef.current = Math.min(240, Math.round(p.wpm));
            setOppWpm(oppWpmRef.current);
          }
          if (typeof p.combo === 'number') setOppCombo(p.combo);
          if (typeof p.senderHp === 'number') {
            oppHpRef.current = Math.max(0, Math.min(oppStats.maxHp, p.senderHp));
            setOppHp(oppHpRef.current);
          }
          if (typeof p.senderShield === 'number') {
            oppShieldRef.current = Math.max(0, p.senderShield);
            setOppShield(oppShieldRef.current);
          }
          setOppOverdrive(Boolean(p.overdrive));
          applyLocalDamage(
            typeof p.dmg === 'number' ? p.dmg : 18,
            true,
            Boolean(p.isSpell),
            Boolean(p.isCrit)
          );
        } else if (ev.event_type === 'duel_curse') {
          spawnCurseWords(
            Math.max(1, Math.min(2, typeof p.count === 'number' ? p.count : 1))
          );
        } else if (ev.event_type === 'duel_hp') {
          if (typeof p.hp === 'number') {
            oppHpRef.current = Math.max(0, Math.min(oppStats.maxHp, p.hp));
            setOppHp(oppHpRef.current);
          }
          if (typeof p.shield === 'number') {
            oppShieldRef.current = Math.max(0, p.shield);
            setOppShield(oppShieldRef.current);
          }
          if (typeof p.wpm === 'number') {
            oppWpmRef.current = Math.min(240, Math.round(p.wpm));
            setOppWpm(oppWpmRef.current);
          }
          if (typeof p.combo === 'number') setOppCombo(p.combo);
        } else if (ev.event_type === 'duel_ko') {
          oppHpRef.current = 0;
          setOppHp(0);
          void finishDuel(
            true,
            false,
            typeof p.loserWpm === 'number' ? p.loserWpm : undefined
          );
        } else if (ev.event_type === 'duel_forfeit') {
          void finishDuel(true, true, typeof p.wpm === 'number' ? p.wpm : undefined);
        }
      },
      onOpponentLeft: () => {
        if (!endedRef.current) {
          void finishDuel(true, true);
        }
      },
    });
    sseRef.current = handle;

    return () => {
      handle.close();
      if (sseRef.current === handle) sseRef.current = null;
    };
  }, [
    applyLocalDamage,
    config.initialLastEventId,
    config.isBot,
    config.me.peerId,
    config.roomCode,
    finishDuel,
    oppStats.maxHp,
    spawnCurseWords,
  ]);

  // Ghost AI Bot Simulation
  useEffect(() => {
    if (!config.isBot || summary) return;
    const diff = config.botDifficulty ?? 'champion';
    const intervalMs = diff === 'apprentice' ? 2800 : diff === 'grandmaster' ? 1350 : 1950;
    const targetWpm = diff === 'apprentice' ? 36 : diff === 'grandmaster' ? 82 : 56;
    const critChance = diff === 'apprentice' ? 0.14 : diff === 'grandmaster' ? 0.28 : 0.22;

    let botCombo = 0;
    let botCharge = 0;

    const id = window.setInterval(() => {
      if (endedRef.current) return;
      botCombo += 1;
      botCharge += oppStats.spellChargePerWord;
      const wpmJitter = Math.round(targetWpm * (0.9 + Math.random() * 0.2));
      oppWpmRef.current = wpmJitter;
      setOppWpm(wpmJitter);
      setOppCombo(botCombo);
      setOppOverdrive(botCombo >= 12);

      const sdMult = suddenDeathRef.current ? 1.5 : 1;
      if (botCharge >= 100) {
        botCharge = 0;
        if (oppStats.spellShield) {
          oppShieldRef.current += oppStats.spellShield;
          setOppShield(oppShieldRef.current);
        }
        applyLocalDamage(Math.round(oppStats.spellDamage * sdMult), true, true, true);
        if (oppStats.spellCurses > 0 && Math.random() < 0.75) {
          spawnCurseWords(1);
        }
      } else {
        const isCrit = Math.random() < critChance;
        const dmg = Math.round(
          oppStats.baseDamage *
            (0.88 + Math.random() * 0.26) *
            (isCrit ? oppStats.critMult : 1) *
            sdMult
        );
        applyLocalDamage(dmg, true, false, isCrit);
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [applyLocalDamage, config.botDifficulty, config.isBot, oppStats, spawnCurseWords, summary]);

  const spawnWord = useCallback(() => {
    if (endedRef.current) return;
    setWordsSync((prev) => {
      const normalCount = prev.filter((w) => !w.isCurse).length;
      if (normalCount >= 3 || prev.length >= 5) return prev;
      const usedSlots = new Set(prev.map((w) => w.slot));
      const freeSlots = [0, 1, 2, 3, 4].filter((s) => !usedSlots.has(s));
      const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)] ?? 0;

      const canHeal = myHpRef.current < myStats.maxHp * 0.7 && prev.every((w) => !w.isHeal);
      const isHeal = canHeal && Math.random() < 0.14;
      const isSpell = !isHeal && Math.random() < 0.14 && prev.every((w) => !w.isSpell);

      let text: string;
      if (isHeal) {
        text = lang === 'fr' ? 'soin' : 'heal';
      } else if (isSpell) {
        text = pickNonCollidingWord(SPELL_WORDS[lang], prev, forgiveAccents);
      } else {
        text = pickNonCollidingWord(wordStream, prev, forgiveAccents, streamCursorRef);
      }

      const baseMs = suddenDeathRef.current ? 4600 : 5800;
      return [
        ...prev,
        {
          id: wordSeqRef.current++,
          text,
          isSpell,
          isHeal,
          slot,
          createdAt: Date.now(),
          durationMs: baseMs,
        },
      ];
    });
  }, [forgiveAccents, lang, myStats.maxHp, setWordsSync, wordStream]);

  // Spawner & match clock
  useEffect(() => {
    if (summary) return;
    spawnWord();
    const spawner = window.setInterval(spawnWord, suddenDeath ? 1650 : 2100);
    const clock = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setElapsedSec(Math.floor((now - startedAtRef.current) / 1000));
      const mins = Math.max(0.05, (now - startedAtRef.current) / 60000);
      myWpmRef.current = Math.round(correctKeysRef.current / 5 / mins);

      if (now < timeFrozenUntil) return;
      const expired = wordsRef.current.filter((w) => now - w.createdAt >= w.durationMs);
      if (expired.length > 0) {
        setWordsSync((prev) => prev.filter((w) => now - w.createdAt < w.durationMs));
        setCombo(0);
        comboRef.current = 0;
        const dmgTotal = expired.reduce((s, w) => s + (w.isCurse ? 28 : 18), 0);
        applyLocalDamage(dmgTotal, false, false, false);
      }
    }, 100);
    return () => {
      window.clearInterval(spawner);
      window.clearInterval(clock);
    };
  }, [applyLocalDamage, setWordsSync, spawnWord, suddenDeath, summary, timeFrozenUntil]);

  const sendStrikeToOpponent = useCallback(
    (dmg: number, isCrit: boolean, isSpell: boolean, curses = 0) => {
      triggerLeftAnim(isSpell ? 'spell' : 'attack', isSpell ? 520 : 340);
      triggerRightAnim('hit', 280);
      pushProjectile({
        fromLeft: true,
        color: isSpell ? '#b197fc' : isCrit ? '#f0c869' : '#d9a441',
        isSpell,
        isCrit,
      });
      spawnFloater(isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#f0c869' : '#efe9dc', 'right');

      // Optimistic opponent HP update (synced by opponent's duel_hp in online mode)
      let left = dmg;
      if (oppShieldRef.current > 0) {
        const abs = Math.min(oppShieldRef.current, left);
        oppShieldRef.current = Math.max(0, oppShieldRef.current - abs);
        setOppShield(oppShieldRef.current);
        left -= abs;
      }
      if (left > 0) {
        const nextOppHp = Math.max(0, oppHpRef.current - left);
        oppHpRef.current = nextOppHp;
        setOppHp(nextOppHp);
        if (config.isBot && nextOppHp <= 0) {
          void finishDuel(true);
          return;
        }
      }

      if (!config.isBot) {
        sendPvpEvent('duel_hit', {
          senderPeerId: config.me.peerId,
          dmg,
          isCrit,
          isSpell,
          wpm: myWpmRef.current,
          combo: comboRef.current,
          senderHp: myHpRef.current,
          senderShield: myShieldRef.current,
          overdrive: overdriveRef.current,
        });
        if (curses > 0) {
          sendPvpEvent('duel_curse', {
            senderPeerId: config.me.peerId,
            count: curses,
          });
        }
      }
    },
    [config.isBot, config.me.peerId, finishDuel, pushProjectile, sendPvpEvent, spawnFloater, triggerLeftAnim, triggerRightAnim]
  );

  const castClassSpell = useCallback(() => {
    if (endedRef.current) return;
    soundEngine.playSpell();
    setSpellCharge(0);
    setShakeKey((k) => k + 1);
    const sdMult = suddenDeathRef.current ? 1.5 : 1;
    const dmg = Math.round(myStats.spellDamage * sdMult);

    if (config.me.heroClass === 'Tank' && myStats.spellShield) {
      myShieldRef.current += myStats.spellShield;
      setMyShield(myShieldRef.current);
      spawnFloater(`+${myStats.spellShield} SHD`, '#7cb8e8', 'left');
    } else if (config.me.heroClass === 'Mage' && myStats.spellFreezeMs) {
      setTimeFrozenUntil(Date.now() + myStats.spellFreezeMs);
      spawnFloater(lang === 'fr' ? 'TEMPS FIGÉ' : 'TIME WARP', '#b197fc', 'left');
    }
    sendStrikeToOpponent(dmg, true, true, myStats.spellCurses);
  }, [config.me.heroClass, lang, myStats, sendStrikeToOpponent, spawnFloater]);

  const completeWord = useCallback(
    (chip: WordChip) => {
      setWordsSync((prev) => prev.filter((w) => w.id !== chip.id));
      setTyped('');
      setLockedWordId(null);

      wordsTypedRef.current += 1;
      const newCombo = comboRef.current + 1;
      comboRef.current = newCombo;
      setCombo(newCombo);
      maxComboRef.current = Math.max(maxComboRef.current, newCombo);

      if (chip.isHeal) {
        soundEngine.playHeal();
        const nextHp = Math.min(myStats.maxHp, myHpRef.current + 28);
        myHpRef.current = nextHp;
        setMyHp(nextHp);
        spawnFloater('+28 PV', '#5bc496', 'left');
        if (!config.isBot) {
          sendPvpEvent('duel_hp', {
            senderPeerId: config.me.peerId,
            hp: nextHp,
            shield: myShieldRef.current,
            wpm: myWpmRef.current,
            combo: newCombo,
          });
        }
        return;
      }

      if (chip.isSpell) {
        castClassSpell();
        return;
      }

      if (newCombo === 12) {
        soundEngine.playOverdrive();
        setOverdriveUntil(Date.now() + 7000);
        spawnFloater('OVERDRIVE', '#f0c869', 'left');
      }

      const isCrit = newCombo % 5 === 0 || chip.text.length >= 8;
      const dmg = Math.round(
        myStats.baseDamage *
          (overdriveRef.current ? 1.25 : 1) *
          (suddenDeathRef.current ? 1.5 : 1) *
          (isCrit ? myStats.critMult : 1)
      );
      const curses = newCombo % 8 === 0 ? 1 : 0;

      setSpellCharge((c) => Math.min(100, c + myStats.spellChargePerWord));
      soundEngine.playAttack(config.me.heroClass, isCrit);
      if (isCrit) setShakeKey((k) => k + 1);
      sendStrikeToOpponent(dmg, isCrit, false, curses);
    },
    [castClassSpell, config, myStats, sendStrikeToOpponent, setWordsSync, spawnFloater]
  );

  // Keyboard engine
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || endedRef.current) return;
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
        castClassSpell();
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
        totalKeysRef.current += 1;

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
          correctKeysRef.current += 1;
          soundEngine.playKeystroke(comboRef.current);
          if (matchesExact(targetChip.text, candidateStr, forgiveAccents)) {
            completeWord(targetChip);
          }
        } else {
          const cur = lockedWordId ? wordsOnScreen.find((w) => w.id === lockedWordId) : undefined;
          if (cur) recordMissedChar(cur.text[typed.length]);
          soundEngine.playError();
          setShakeUi(true);
          window.setTimeout(() => setShakeUi(false), 180);
          if (comboRef.current >= 5) soundEngine.playComboBreak();
          setCombo(0);
          comboRef.current = 0;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [castClassSpell, completeWord, forgiveAccents, lockedWordId, spellCharge, summary, typed, wordsOnScreen]);

  const handleLeave = () => {
    if (!config.isBot && !endedRef.current) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      void pvpRoomApi({
        action: 'leave',
        code: config.roomCode,
        peerId: config.me.peerId,
        wpm: myWpmRef.current,
      });
    }
    onExit();
  };

  const leftHeroVisual = useMemo(
    () => ({
      heroClass: config.me.heroClass,
      weaponKey: config.me.weaponKey,
      auraKey: config.me.auraKey,
      anim: leftAnim,
      hasShield: myShield > 0,
      overdrive,
    }),
    [config.me, leftAnim, myShield, overdrive]
  );

  const rightHeroVisual = useMemo(
    () => ({
      heroClass: config.opponent.heroClass,
      weaponKey: config.opponent.weaponKey,
      auraKey: config.opponent.auraKey,
      anim: rightAnim,
      hasShield: oppShield > 0,
      overdrive: oppOverdrive,
    }),
    [config.opponent, oppOverdrive, oppShield, rightAnim]
  );

  return (
    <div
      className={`relative h-screen w-full overflow-hidden bg-[#0d0c10] ${
        shakeUi ? 'animate-shake' : ''
      }`}
    >
      {/* Full-bleed 3D Hero vs Hero Arena */}
      <div className="absolute inset-0">
        <PvpArenaScene
          biomeId={config.biome}
          leftHero={leftHeroVisual}
          rightHero={rightHeroVisual}
          projectiles={projectiles}
          shakeKey={shakeKey}
          timeFrozen={timeFrozen}
          suddenDeath={suddenDeath}
        />
      </div>

      {/* Top HUD vignette */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0d0c10]/90 via-[#0d0c10]/45 to-transparent" />

      {/* Top PvP HUD */}
      <div className="absolute top-4 right-4 left-4 z-20 mx-auto max-w-6xl">
        <div className="flex items-start justify-between gap-4 sm:gap-6">
          {/* Left Player Plate */}
          <div className="w-[34%] max-w-xs space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <span className="font-fantasy truncate text-[#efe9dc]">
                {config.me.username}
              </span>
              <span className="flex shrink-0 items-center gap-2 font-mono-game text-[11px]">
                {myShield > 0 && (
                  <span className="flex items-center gap-0.5 text-[#7cb8e8]">
                    <Shield className="h-3 w-3" /> {myShield}
                  </span>
                )}
                <span className="flex items-center gap-0.5 text-[#5bc496]">
                  <Heart className="h-3 w-3" /> {myHp}/{myStats.maxHp}
                </span>
              </span>
            </div>
            <SegmentedBar
              value={myHp}
              max={myStats.maxHp}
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
                onClick={() => spellCharge >= 100 && castClassSpell()}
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

          {/* Center Duel Crest */}
          <div className="rpg-frame flex shrink-0 flex-col items-center px-4 py-1.5 text-center">
            <div
              className={`text-[10px] font-bold tracking-[0.16em] uppercase ${
                suddenDeath ? 'text-[#e06c75]' : 'text-[#d9a441]'
              }`}
            >
              {suddenDeath
                ? lang === 'fr'
                  ? 'MORT SUBITE · +50% DMG'
                  : 'SUDDEN DEATH · +50%'
                : `${config.roomCode} · ${elapsedSec}s`}
            </div>
            <div className="mt-0.5 flex items-center gap-3 font-mono-game text-xs font-bold">
              <span className="text-[#f0c869]">{myWpmRef.current} WPM</span>
              <span className="flex items-center gap-0.5 text-[#d98441]">
                <Flame className="h-3 w-3" /> {combo}
              </span>
              <span className="text-[#b197fc]">{oppWpm}</span>
            </div>
          </div>

          {/* Right Opponent Plate */}
          <div className="w-[34%] max-w-xs space-y-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <span className="flex shrink-0 items-center gap-2 font-mono-game text-[11px]">
                <span className="text-[#e06c75]">
                  {oppHp}/{oppStats.maxHp}
                </span>
                {oppShield > 0 && (
                  <span className="flex items-center gap-0.5 text-[#7cb8e8]">
                    <Shield className="h-3 w-3" /> {oppShield}
                  </span>
                )}
              </span>
              <span className="font-fantasy truncate text-[#efe9dc]">
                {config.opponent.username}
              </span>
            </div>
            <SegmentedBar
              value={oppHp}
              max={oppStats.maxHp}
              fillClass="bg-gradient-to-l from-[#9e2e37] to-[#d44d56]"
              heightClass="h-3"
              showTrail
              alignRight
            />
            <div className="flex items-center justify-between text-[10px] font-semibold">
              <span className="font-mono-game text-[#9d95a8]">
                {oppCombo > 0 ? `×${oppCombo}` : ''}
              </span>
              <button
                onClick={handleLeave}
                className="inline-flex items-center gap-1 text-[#9d95a8] transition hover:text-[#e06c75]"
              >
                <ArrowLeft className="h-3 w-3" />
                {lang === 'fr' ? 'Abandonner' : 'Forfeit'}
              </button>
            </div>
          </div>
        </div>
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
              left: f.side === 'right' ? '67%' : '26%',
            }}
          >
            {f.text}
          </div>
        ))}
      </div>

      {/* Runic Word Plaques */}
      {!summary && (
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
                  chip.isCurse
                    ? 'border-[#b197fc] shadow-[0_0_24px_rgba(177,151,252,0.45)]'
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
                style={{ top: pos.top, left: pos.left }}
              >
                {chip.isCurse && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#b197fc] uppercase">
                    <Skull className="h-2.5 w-2.5" />
                    {lang === 'fr' ? 'Malédiction' : 'Curse'}
                  </div>
                )}
                {chip.isHeal && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#5bc496] uppercase">
                    <Heart className="h-2.5 w-2.5" />
                    {lang === 'fr' ? 'Soin' : 'Heal'}
                  </div>
                )}
                {chip.isSpell && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#f0c869] uppercase">
                    <Sparkles className="h-2.5 w-2.5" />
                    {lang === 'fr' ? 'Sort' : 'Spell'}
                  </div>
                )}
                <div className="font-mono-game text-lg font-bold tracking-wide sm:text-xl">
                  <span className="text-[#5bc496]">{chip.text.slice(0, matchedLen)}</span>
                  {isLocked && matchedLen < chip.text.length ? (
                    <>
                      <span className="border-b-2 border-[#f0c869] text-[#f0c869]">
                        {chip.text[matchedLen]}
                      </span>
                      <span className={chip.isCurse ? 'text-[#d8b4fe]' : 'text-[#efe9dc]'}>
                        {chip.text.slice(matchedLen + 1)}
                      </span>
                    </>
                  ) : (
                    <span
                      className={
                        chip.isCurse
                          ? 'text-[#d8b4fe]'
                          : chip.isHeal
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
                        : chip.isCurse
                        ? 'bg-[#b197fc]'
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

      {/* Bottom Live Input Bar */}
      {!summary && (
        <div className="pointer-events-none fixed right-4 bottom-6 left-4 z-20 mx-auto max-w-md">
          <div className="rpg-frame px-5 py-2.5 text-center">
            <div className="font-mono-game text-base font-bold text-[#f0c869]">
              {typed || (
                <span className="font-sans text-xs font-medium tracking-wide text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Tapez les mots pour frapper votre adversaire'
                    : 'Type words to strike your opponent'}
                </span>
              )}
              {typed && <span className="animate-caret ml-0.5 text-[#efe9dc]">|</span>}
            </div>
          </div>
        </div>
      )}

      {/* Post-Duel Summary Modal */}
      {summary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/85 p-4">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-md p-6 text-center">
            {summary.victory ? (
              <Trophy className="mx-auto h-10 w-10 text-[#f0c869]" />
            ) : (
              <Swords className="mx-auto h-10 w-10 text-[#c9444c]" />
            )}
            <h2 className="font-fantasy mt-2 text-3xl font-bold text-[#efe9dc]">
              {summary.victory
                ? lang === 'fr'
                  ? 'Victoire !'
                  : 'Victory!'
                : lang === 'fr'
                ? 'Défaite'
                : 'Defeat'}
            </h2>
            {summary.byForfeit && (
              <div className="mt-1 inline-block rounded-[3px] border border-[#d9a441]/45 bg-[#d9a441]/12 px-2.5 py-0.5 text-[10px] font-bold text-[#f0c869] uppercase">
                {lang === 'fr' ? 'Par forfait' : 'By Forfeit'}
              </div>
            )}

            <div className="rpg-divider my-4" />

            <div className="grid grid-cols-2 gap-3">
              <div className="rpg-card border-[#f0c869]/35 p-3">
                <div className="text-[10px] font-bold tracking-wider text-[#9d95a8] uppercase">
                  {lang === 'fr' ? 'Vous' : 'You'}
                </div>
                <div className="font-mono-game text-2xl font-bold text-[#f0c869]">
                  {summary.myWpm} WPM
                </div>
                <div className="text-[10px] text-[#9d95a8]">
                  {summary.myAccuracy}% · ×{summary.myMaxCombo}
                </div>
              </div>
              <div className="rpg-card border-[#8b6fd6]/35 p-3">
                <div className="truncate text-[10px] font-bold tracking-wider text-[#9d95a8] uppercase">
                  {summary.oppName}
                </div>
                <div className="font-mono-game text-2xl font-bold text-[#b197fc]">
                  {summary.oppWpm} WPM
                </div>
                <div className="text-[10px] text-[#9d95a8]">
                  {CLASSES[summary.oppClass].name[lang]}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono-game text-xs font-bold">
              {summary.isBot ? (
                <span className="rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/15 px-2 py-0.5 text-[#79d4ac]">
                  {lang === 'fr' ? 'Entraînement IA' : 'AI Practice'}
                </span>
              ) : (
                <span
                  className={`rounded-[3px] border px-2 py-0.5 ${
                    summary.eloDelta >= 0
                      ? 'border-[#3fa37a]/45 bg-[#3fa37a]/15 text-[#79d4ac]'
                      : 'border-[#c9444c]/45 bg-[#c9444c]/15 text-[#e06c75]'
                  }`}
                >
                  {summary.eloDelta >= 0 ? `+${summary.eloDelta}` : summary.eloDelta} ELO (
                  {summary.newRating})
                </span>
              )}
              <span className="text-[#7cb8e8]">+{summary.xpEarned} XP</span>
              <span className="text-[#f0c869]">+{summary.goldEarned} Or</span>
              <span className="text-[#b197fc]">+{summary.inkEarned} Encre</span>
            </div>

            {summary.lootItemKey && getShopItem(summary.lootItemKey) && (() => {
              const lootItem = getShopItem(summary.lootItemKey)!;
              return (
                <div className="mt-3 flex items-center justify-center gap-2 rounded-[4px] border border-[#d9a441]/50 bg-[#2a2319]/80 px-3 py-2 text-xs font-bold">
                  <Gift className="h-4 w-4 text-[#f0c869]" />
                  <span className="text-[#efe9dc]">
                    {lang === 'fr' ? 'Butin débloqué :' : 'Loot unlocked:'}
                  </span>
                  <span style={{ color: lootItem.color }}>{lootItem.name[lang]}</span>
                </div>
              );
            })()}

            {summary.leveledUp && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-[3px] border border-[#d9a441]/50 bg-[#d9a441]/15 px-3 py-1 text-[11px] font-bold text-[#f0c869]">
                <Sparkles className="h-3 w-3" />
                {lang === 'fr'
                  ? `Niveau ${summary.newLevel} (+1 pt)`
                  : `Level ${summary.newLevel} (+1 pt)`}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button onClick={onExit} className="rpg-btn-ghost flex-1 py-2.5 text-xs font-semibold">
                {lang === 'fr' ? 'Arène 1v1' : '1v1 Arena'}
              </button>
              {summary.isBot && onRematchBot && (
                <button
                  onClick={onRematchBot}
                  className="rpg-btn-gold flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {lang === 'fr' ? 'Rejouer' : 'Rematch'}
                </button>
              )}
              {!summary.isBot && onRematchRoom && (
                <button
                  onClick={() => {
                    void pvpRoomApi({
                      action: 'rematch',
                      code: config.roomCode,
                      peerId: config.me.peerId,
                    }).then(() => onRematchRoom(config.roomCode));
                  }}
                  className="rpg-btn-gold flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-bold"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {lang === 'fr' ? 'Rejouer ensemble' : 'Rematch Together'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
