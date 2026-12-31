import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Flame,
  Gift,
  Heart,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  BIOMES,
  CLASSES,
  COOP_DIFFICULTIES,
  ENEMIES,
  getCoopClassKit,
  getShopItem,
} from '../../data/gameData';
import { SPELL_WORDS, WORDLISTS, getDifficultyWordList } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { coopRoomApi, openCoopSse } from '../../lib/coopSse';
import { createSeededRng } from '../../lib/seededRandom';
import { soundEngine } from '../../lib/sound';
import {
  matchesExact,
  matchesPrefix,
  pickNonCollidingWord,
  recordMissedChar,
} from '../../lib/typing';
import type {
  CoopMatchConfig,
  CoopPlayerState,
  CoopResultSummary,
  CoopTeamBuffType,
} from '../../types/game';
import { CoopArenaScene, type CoopProjectileEvent } from '../three/CoopArenaScene';
import type { HeroAnimState } from '../three/HeroModel';
import type { MonsterAnimState } from '../three/MonsterModel';
import { SegmentedBar } from './RpgPrimitives';

interface WordChip {
  id: number;
  text: string;
  isSpell: boolean;
  isHeal?: boolean;
  isRevive?: boolean;
  isCurse?: boolean;
  reviveTargetId?: string;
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

interface CoopCombatViewProps {
  config: CoopMatchConfig;
  onExit: () => void;
  onRematchRoom?: (roomCode: string) => void;
}

const SLOT_POSITIONS = [
  { top: '24%', left: '47%' },
  { top: '38%', left: '54%' },
  { top: '53%', left: '48%' },
  { top: '27%', left: '35%' },
  { top: '61%', left: '39%' },
];

const RAID_DURATION_SEC = 240;

export function CoopCombatView({ config, onExit, onRematchRoom }: CoopCombatViewProps) {
  const { recordCoopResult, forgiveAccents } = useGameStore();
  const lang = config.lang;
  const bossDef = ENEMIES[config.bossId] || ENEMIES.obsidian_dragon;
  const biome = BIOMES[bossDef.biome] || BIOMES.citadel;
  const diffDef = COOP_DIFFICULTIES[config.difficulty] || COOP_DIFFICULTIES.normal;

  const meInitial = config.initialPlayers.find((p) => p.peerId === config.myPeerId);
  const myClass = meInitial?.heroClass ?? 'Berserker';
  const myKit = useMemo(() => getCoopClassKit(myClass), [myClass]);

  const wordStream = useMemo(() => {
    const rng = createSeededRng(config.seed);
    const pool = getDifficultyWordList(lang, biome.wordPool, diffDef.wordLevel);
    return Array.from({ length: 220 }, () => pool[Math.floor(rng() * pool.length)]);
  }, [biome.wordPool, config.seed, diffDef.wordLevel, lang]);

  const myHpRef = useRef(meInitial?.maxHp ?? myKit.maxHp);
  const myShieldRef = useRef(meInitial?.shield ?? myKit.initialShield);
  const myAliveRef = useRef(true);
  const bossHpRef = useRef(config.bossMaxHp);
  const playersRef = useRef<CoopPlayerState[]>(config.initialPlayers);
  const wordsRef = useRef<WordChip[]>([]);
  const endedRef = useRef(false);
  const startedAtRef = useRef(Date.now());
  const wordSeqRef = useRef(1);
  const projSeqRef = useRef(1);
  const cursorRef = useRef(0);
  const comboRef = useRef(0);
  const correctKeysRef = useRef(0);
  const wordsTypedRef = useRef(0);
  const myWpmRef = useRef(0);
  const furyUntilRef = useRef(0);
  const freezeUntilRef = useRef(0);
  const sseRef = useRef<{ close: () => void; getLastId: () => number } | null>(null);

  const [players, setPlayers] = useState<CoopPlayerState[]>(config.initialPlayers);
  const [bossHp, setBossHp] = useState(config.bossMaxHp);
  const [myHp, setMyHp] = useState(meInitial?.maxHp ?? myKit.maxHp);
  const [myShield, setMyShield] = useState(meInitial?.shield ?? myKit.initialShield);
  const [myAlive, setMyAlive] = useState(true);
  const [spellCharge, setSpellCharge] = useState(0);
  const [wordsOnScreen, setWordsOnScreen] = useState<WordChip[]>([]);
  const [typed, setTyped] = useState('');
  const [lockedWordId, setLockedWordId] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [timeLeft, setTimeLeft] = useState(RAID_DURATION_SEC);
  const [furyUntil, setFuryUntil] = useState(0);
  const [freezeUntil, setFreezeUntil] = useState(0);
  const [shakeUi, setShakeUi] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [heroAnims, setHeroAnims] = useState<Record<string, HeroAnimState>>({});
  const [bossAnim, setBossAnim] = useState<MonsterAnimState>('idle');
  const [projectiles, setProjectiles] = useState<CoopProjectileEvent[]>([]);
  const [floaters, setFloaters] = useState<FloatingDmg[]>([]);
  const [summary, setSummary] = useState<CoopResultSummary | null>(null);

  const bossEnraged = bossHp <= config.bossMaxHp * 0.5;
  const teamFury = nowMs < furyUntil;
  const teamFreeze = nowMs < freezeUntil;
  furyUntilRef.current = furyUntil;
  freezeUntilRef.current = freezeUntil;

  const setWordsSync = useCallback((updater: (prev: WordChip[]) => WordChip[]) => {
    const next = updater(wordsRef.current);
    wordsRef.current = next;
    setWordsOnScreen(next);
  }, []);

  const spawnFloater = useCallback((text: string, color: string, side: 'left' | 'right') => {
    const id = Date.now() + Math.random();
    setFloaters((prev) => [...prev.slice(-6), { id, text, color, side }]);
    window.setTimeout(() => setFloaters((prev) => prev.filter((f) => f.id !== id)), 850);
  }, []);

  const pushProjectile = useCallback((ev: Omit<CoopProjectileEvent, 'id'>) => {
    const id = projSeqRef.current++;
    setProjectiles((prev) => [...prev.slice(-5), { ...ev, id }]);
    window.setTimeout(() => setProjectiles((prev) => prev.filter((p) => p.id !== id)), 900);
  }, []);

  const triggerHeroAnim = useCallback((peerId: string, anim: HeroAnimState, ms = 340) => {
    setHeroAnims((prev) => ({ ...prev, [peerId]: anim }));
    window.setTimeout(() => {
      setHeroAnims((prev) => (prev[peerId] === anim ? { ...prev, [peerId]: 'idle' } : prev));
    }, ms);
  }, []);

  const triggerBossAnim = useCallback((anim: MonsterAnimState, ms = 320) => {
    setBossAnim(anim);
    window.setTimeout(() => setBossAnim((curr) => (curr === anim ? 'idle' : curr)), ms);
  }, []);

  const finishRaid = useCallback(
    async (victory: boolean, finalSquad?: CoopPlayerState[]) => {
      if (endedRef.current) return;
      endedRef.current = true;
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      setWordsSync(() => []);
      setBossAnim(victory ? 'defeated' : 'idle');

      const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const res = await recordCoopResult({
        roomCode: config.roomCode,
        bossId: config.bossId,
        difficulty: config.difficulty,
        victory,
        durationSec,
        squad: finalSquad ?? playersRef.current,
        myPeerId: config.myPeerId,
        myWordsTyped: wordsTypedRef.current,
        myWpm: myWpmRef.current,
        shouldInsertRecord: config.isHost,
      });
      setSummary(res);
    },
    [config, recordCoopResult, setWordsSync]
  );

  const applyTeamBuff = useCallback(
    (buff: CoopTeamBuffType) => {
      if (buff === 'team_shield') {
        myShieldRef.current += 40;
        setMyShield(myShieldRef.current);
        spawnFloater(lang === 'fr' ? '+40 ÉGIDE' : '+40 AEGIS', '#7cb8e8', 'left');
      } else if (buff === 'team_freeze') {
        setFreezeUntil(Date.now() + 4500);
        spawnFloater(lang === 'fr' ? 'STASE 4.5s' : 'STASIS 4.5s', '#b197fc', 'left');
      } else if (buff === 'team_fury') {
        setFuryUntil(Date.now() + 8000);
        spawnFloater(lang === 'fr' ? 'FUREUR +30%' : 'FURY +30%', '#f0c869', 'left');
      }
    },
    [lang, spawnFloater]
  );

  // Live SSE Room Stream
  useEffect(() => {
    const handle = openCoopSse({
      code: config.roomCode,
      peerId: config.myPeerId,
      sinceId: config.initialLastEventId ?? 0,
      onRoomState: (room) => {
        if (endedRef.current) return;
        setBossHp(room.boss_hp);
        bossHpRef.current = room.boss_hp;
        if (Array.isArray(room.players)) {
          playersRef.current = room.players;
          setPlayers(room.players);
        }
        if (room.status === 'victory') {
          void finishRaid(true, room.players);
        } else if (room.status === 'defeat') {
          void finishRaid(false, room.players);
        }
      },
      onEvent: (ev) => {
        if (endedRef.current) return;
        const p = ev.payload ?? {};
        const sender = (p.senderPeerId as string | undefined) ?? ev.sender_peer_id;
        if (ev.event_type === 'boss_hit') {
          if (typeof p.bossHp === 'number') {
            bossHpRef.current = p.bossHp;
            setBossHp(p.bossHp);
          }
          if (sender !== config.myPeerId) {
            const slotIdx = Math.max(0, playersRef.current.findIndex((x) => x.peerId === sender));
            triggerHeroAnim(sender, p.isSpell ? 'spell' : 'attack', 320);
            triggerBossAnim('hit', 240);
            pushProjectile({
              fromSlot: slotIdx,
              color: p.isSpell ? '#b197fc' : p.isCrit ? '#f0c869' : '#d9a441',
              isSpell: Boolean(p.isSpell),
              isCrit: Boolean(p.isCrit),
            });
          }
        } else if (ev.event_type === 'team_buff') {
          const buff = p.buff as CoopTeamBuffType | undefined;
          if (buff && sender !== config.myPeerId) {
            applyTeamBuff(buff);
          }
        } else if (ev.event_type === 'player_revive') {
          const targetId = p.targetPeerId as string | undefined;
          const hp = typeof p.hp === 'number' ? p.hp : 140;
          if (targetId === config.myPeerId) {
            myAliveRef.current = true;
            myHpRef.current = hp;
            setMyAlive(true);
            setMyHp(hp);
            soundEngine.playHeal();
            spawnFloater(lang === 'fr' ? 'RANIMÉ !' : 'REVIVED!', '#5bc496', 'left');
          }
        } else if (ev.event_type === 'raid_end') {
          void finishRaid(Boolean(p.victory), p.players as CoopPlayerState[] | undefined);
        }
      },
    });
    sseRef.current = handle;
    return () => {
      handle.close();
      if (sseRef.current === handle) sseRef.current = null;
    };
  }, [
    applyTeamBuff,
    config.initialLastEventId,
    config.myPeerId,
    config.roomCode,
    finishRaid,
    lang,
    pushProjectile,
    spawnFloater,
    triggerBossAnim,
    triggerHeroAnim,
  ]);

  // Host-driven AI Sentinel companion (if present)
  useEffect(() => {
    if (!config.isHost || summary) return;
    const hasAi = config.initialPlayers.some((p) => p.isBot);
    if (!hasAi) return;
    let tick = 0;
    const id = window.setInterval(() => {
      if (endedRef.current) return;
      tick += 1;
      const isSpell = tick % 5 === 0;
      const dmg = isSpell ? 42 : 18 + Math.floor(Math.random() * 10);
      void coopRoomApi({
        action: 'hit',
        code: config.roomCode,
        peerId: 'ai_ally_1',
        dmg,
        isCrit: isSpell,
        isSpell,
        wpm: 44,
        teamBuff: isSpell ? 'team_shield' : undefined,
      });
      if (isSpell) applyTeamBuff('team_shield');
    }, 2400);
    return () => window.clearInterval(id);
  }, [applyTeamBuff, config.initialPlayers, config.isHost, config.roomCode, summary]);

  const applyBossDamageToMe = useCallback(
    (rawDmg: number) => {
      if (endedRef.current || !myAliveRef.current) return;
      const dmg = Math.max(8, Math.round(rawDmg * diffDef.dmgMult));
      setShakeUi(true);
      setShakeKey((k) => k + 1);
      window.setTimeout(() => setShakeUi(false), 240);
      triggerBossAnim('attack', 380);
      pushProjectile({ fromSlot: -1, color: bossDef.glowColor });
      triggerHeroAnim(config.myPeerId, 'hit', 280);

      let left = dmg;
      if (myShieldRef.current > 0) {
        soundEngine.playShieldBlock();
        const abs = Math.min(myShieldRef.current, left);
        myShieldRef.current = Math.max(0, myShieldRef.current - abs);
        setMyShield(myShieldRef.current);
        left -= abs;
      } else {
        soundEngine.playEnemyHit();
      }
      spawnFloater(left > 0 ? `-${left}` : 'BLOQUÉ', left > 0 ? '#e06c75' : '#7cb8e8', 'left');

      if (left > 0) {
        const nextHp = Math.max(0, myHpRef.current - left);
        myHpRef.current = nextHp;
        setMyHp(nextHp);
        if (nextHp <= 0) {
          myAliveRef.current = false;
          setMyAlive(false);
        }
        void coopRoomApi({
          action: 'state',
          code: config.roomCode,
          peerId: config.myPeerId,
          hp: nextHp,
          shield: myShieldRef.current,
          alive: nextHp > 0,
          wpm: myWpmRef.current,
        });
      }
    },
    [
      bossDef.glowColor,
      config.myPeerId,
      config.roomCode,
      diffDef.dmgMult,
      pushProjectile,
      spawnFloater,
      triggerBossAnim,
      triggerHeroAnim,
    ]
  );

  const spawnWord = useCallback(() => {
    if (endedRef.current || !myAliveRef.current) return;
    setWordsSync((prev) => {
      if (prev.length >= diffDef.maxWords) return prev;
      const used = new Set(prev.map((w) => w.slot));
      const free = [0, 1, 2, 3, 4].filter((s) => !used.has(s));
      const slot = free[Math.floor(Math.random() * free.length)] ?? 0;

      const downedAlly = playersRef.current.find(
        (p) => !p.alive && p.peerId !== config.myPeerId && !p.isBot
      );
      if (downedAlly && prev.every((w) => !w.isRevive)) {
        return [
          ...prev,
          {
            id: wordSeqRef.current++,
            text: lang === 'fr' ? 'ranimer' : 'revive',
            isSpell: false,
            isRevive: true,
            reviveTargetId: downedAlly.peerId,
            slot,
            createdAt: Date.now(),
            durationMs: 7000,
          },
        ];
      }

      if (config.difficulty === 'mythic' && bossEnraged && Math.random() < 0.22) {
        const curseList = WORDLISTS[lang].long_words;
        const curseText = curseList[Math.floor(Math.random() * curseList.length)];
        return [
          ...prev,
          {
            id: wordSeqRef.current++,
            text: curseText,
            isSpell: false,
            isCurse: true,
            slot,
            createdAt: Date.now(),
            durationMs: 3400,
          },
        ];
      }

      const maxHp = meInitial?.maxHp ?? myKit.maxHp;
      const canHeal = myHpRef.current < maxHp * 0.7 && prev.every((w) => !w.isHeal);
      const isHeal = canHeal && Math.random() < 0.14;
      const isSpell = !isHeal && Math.random() < 0.14 && prev.every((w) => !w.isSpell);

      let text: string;
      if (isHeal) text = lang === 'fr' ? 'soin' : 'heal';
      else if (isSpell) {
        text = pickNonCollidingWord(SPELL_WORDS[lang], prev, forgiveAccents);
      } else {
        text = pickNonCollidingWord(wordStream, prev, forgiveAccents, cursorRef);
      }

      return [
        ...prev,
        {
          id: wordSeqRef.current++,
          text,
          isSpell,
          isHeal,
          slot,
          createdAt: Date.now(),
          durationMs: bossEnraged ? diffDef.enragedTimerMs : diffDef.timerMs,
        },
      ];
    });
  }, [
    bossEnraged,
    config.difficulty,
    config.myPeerId,
    diffDef.enragedTimerMs,
    diffDef.maxWords,
    diffDef.timerMs,
    forgiveAccents,
    lang,
    meInitial?.maxHp,
    myKit.maxHp,
    setWordsSync,
    wordStream,
  ]);

  // Spawner & clock
  useEffect(() => {
    if (summary) return;
    spawnWord();
    const spawnMs = bossEnraged ? Math.round(diffDef.spawnMs * 0.84) : diffDef.spawnMs;
    const spawner = window.setInterval(spawnWord, spawnMs);
    const clock = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const elapsed = Math.floor((now - startedAtRef.current) / 1000);
      const rem = Math.max(0, RAID_DURATION_SEC - elapsed);
      setTimeLeft(rem);
      const mins = Math.max(0.05, elapsed / 60);
      myWpmRef.current = Math.round(correctKeysRef.current / 5 / mins);

      if (rem <= 0 && !endedRef.current) {
        void finishRaid(false);
        return;
      }
      if (now < freezeUntilRef.current || !myAliveRef.current) return;
      const expired = wordsRef.current.filter((w) => now - w.createdAt >= w.durationMs);
      if (expired.length > 0) {
        setWordsSync((prev) => prev.filter((w) => now - w.createdAt < w.durationMs));
        setCombo(0);
        comboRef.current = 0;
        const rawTotal = expired.reduce((s, w) => s + (w.isCurse ? 34 : 26), 0);
        applyBossDamageToMe(rawTotal);
      }
    }, 100);
    return () => {
      window.clearInterval(spawner);
      window.clearInterval(clock);
    };
  }, [applyBossDamageToMe, bossEnraged, diffDef.spawnMs, finishRaid, setWordsSync, spawnWord, summary]);

  const castClassSpell = useCallback(() => {
    if (endedRef.current || !myAliveRef.current) return;
    soundEngine.playSpell();
    setSpellCharge(0);
    setShakeKey((k) => k + 1);
    const furyMult = Date.now() < furyUntilRef.current ? 1.3 : 1.0;
    const dmg = Math.round(myKit.spellDamage * furyMult);
    applyTeamBuff(myKit.buffType);

    const mySlot = Math.max(0, playersRef.current.findIndex((x) => x.peerId === config.myPeerId));
    triggerHeroAnim(config.myPeerId, 'spell', 500);
    triggerBossAnim('hit', 340);
    pushProjectile({ fromSlot: mySlot, color: '#b197fc', isSpell: true, isCrit: true });
    spawnFloater(`-${dmg}`, '#f0c869', 'right');

    setBossHp((hp) => Math.max(0, hp - dmg));
    void coopRoomApi({
      action: 'hit',
      code: config.roomCode,
      peerId: config.myPeerId,
      dmg,
      isCrit: true,
      isSpell: true,
      wpm: myWpmRef.current,
      teamBuff: myKit.buffType,
    });
  }, [
    applyTeamBuff,
    config.myPeerId,
    config.roomCode,
    myKit,
    pushProjectile,
    spawnFloater,
    triggerBossAnim,
    triggerHeroAnim,
  ]);

  const completeWord = useCallback(
    (chip: WordChip) => {
      setWordsSync((prev) => prev.filter((w) => w.id !== chip.id));
      setTyped('');
      setLockedWordId(null);
      wordsTypedRef.current += 1;
      const newCombo = comboRef.current + 1;
      comboRef.current = newCombo;
      setCombo(newCombo);

      if (chip.isRevive && chip.reviveTargetId) {
        soundEngine.playLevelUp();
        void coopRoomApi({
          action: 'revive',
          code: config.roomCode,
          peerId: config.myPeerId,
          targetPeerId: chip.reviveTargetId,
        });
        spawnFloater(lang === 'fr' ? 'RÉANIMATION !' : 'REVIVING!', '#5bc496', 'left');
        return;
      }

      if (chip.isHeal) {
        soundEngine.playHeal();
        const maxHp = meInitial?.maxHp ?? myKit.maxHp;
        const nextHp = Math.min(maxHp, myHpRef.current + 28);
        myHpRef.current = nextHp;
        setMyHp(nextHp);
        spawnFloater('+28 PV', '#5bc496', 'left');
        void coopRoomApi({
          action: 'state',
          code: config.roomCode,
          peerId: config.myPeerId,
          hp: nextHp,
          shield: myShieldRef.current,
          alive: true,
          wpm: myWpmRef.current,
        });
        return;
      }

      if (chip.isSpell) {
        castClassSpell();
        return;
      }

      const isCrit = newCombo % 5 === 0 || chip.text.length >= 8;
      const furyMult = Date.now() < furyUntilRef.current ? 1.3 : 1.0;
      const dmg = Math.round(myKit.baseDamage * furyMult * (isCrit ? myKit.critMult : 1));
      setSpellCharge((c) => Math.min(100, c + myKit.spellChargePerWord));
      soundEngine.playAttack(myClass, isCrit);

      const mySlot = Math.max(0, playersRef.current.findIndex((x) => x.peerId === config.myPeerId));
      triggerHeroAnim(config.myPeerId, 'attack', 320);
      triggerBossAnim('hit', 240);
      pushProjectile({
        fromSlot: mySlot,
        color: isCrit ? '#f0c869' : '#d9a441',
        isCrit,
      });
      spawnFloater(isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#f0c869' : '#efe9dc', 'right');
      setBossHp((hp) => Math.max(0, hp - dmg));

      void coopRoomApi({
        action: 'hit',
        code: config.roomCode,
        peerId: config.myPeerId,
        dmg,
        isCrit,
        isSpell: false,
        wpm: myWpmRef.current,
      });
    },
    [
      castClassSpell,
      config.myPeerId,
      config.roomCode,
      lang,
      meInitial?.maxHp,
      myClass,
      myKit,
      pushProjectile,
      setWordsSync,
      spawnFloater,
      triggerBossAnim,
      triggerHeroAnim,
    ]
  );

  // Keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (summary || endedRef.current || !myAliveRef.current) return;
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
    if (!endedRef.current) {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      void coopRoomApi({ action: 'leave', code: config.roomCode, peerId: config.myPeerId });
    }
    onExit();
  };

  const myMaxHp = meInitial?.maxHp ?? myKit.maxHp;

  return (
    <div
      className={`relative h-screen w-full overflow-hidden bg-[#0d0c10] ${
        shakeUi ? 'animate-shake' : ''
      }`}
    >
      <div className="absolute inset-0">
        <CoopArenaScene
          bossId={config.bossId}
          players={players}
          heroAnims={heroAnims}
          bossAnim={bossAnim}
          bossEnraged={bossEnraged}
          projectiles={projectiles}
          shakeKey={shakeKey}
          teamFreeze={teamFreeze}
          teamFury={teamFury}
        />
      </div>

      {/* Top Boss Raid Bar */}
      <div className="absolute top-4 right-4 left-4 z-20 mx-auto max-w-4xl">
        <div className="rpg-frame px-4 py-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="font-fantasy flex items-center gap-1.5 text-[#efe9dc]">
              {bossEnraged && <Flame className="h-3.5 w-3.5 text-[#c9444c]" />}
              {bossDef.name[lang]}
              <span className="ml-1 text-[10px] uppercase" style={{ color: diffDef.color }}>
                {diffDef.name[lang]}
              </span>
            </span>
            <span className="flex items-center gap-3 font-mono-game text-[11px]">
              <span className="text-[#e06c75]">
                {bossHp}/{config.bossMaxHp}
              </span>
              <span className="text-[#f0c869]">
                {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
              </span>
              <button
                onClick={handleLeave}
                className="inline-flex items-center gap-1 text-[#9d95a8] hover:text-[#e06c75]"
              >
                <ArrowLeft className="h-3 w-3" /> {lang === 'fr' ? 'Quitter' : 'Leave'}
              </button>
            </span>
          </div>
          <div className="mt-1.5">
            <SegmentedBar
              value={bossHp}
              max={config.bossMaxHp}
              fillClass="bg-gradient-to-r from-[#9e2e37] to-[#e05a63]"
              heightClass="h-3"
              showTrail
            />
          </div>
          {(teamFury || teamFreeze) && (
            <div className="mt-1.5 flex justify-center gap-2 text-[10px] font-bold uppercase">
              {teamFury && (
                <span className="rounded-[3px] border border-[#f0c869]/55 bg-[#2f2618] px-2 py-0.5 text-[#f0c869]">
                  {lang === 'fr' ? 'Fureur Collective +30%' : 'Squad Fury +30%'}
                </span>
              )}
              {teamFreeze && (
                <span className="rounded-[3px] border border-[#7cb8e8]/55 bg-[#16273d] px-2 py-0.5 text-[#7cb8e8]">
                  {lang === 'fr' ? 'Stase Arcanique' : 'Arcane Stasis'}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Left Squad Compact Panel */}
      <div className="fixed top-28 left-4 z-20 hidden w-52 space-y-2 md:block">
        {players.map((p) => {
          const isMe = p.peerId === config.myPeerId;
          const displayHp = isMe ? myHp : p.hp;
          const displayShield = isMe ? myShield : p.shield;
          const displayAlive = isMe ? myAlive : p.alive;
          return (
            <div
              key={p.peerId}
              className={`rpg-frame px-3 py-2 text-[11px] ${
                !displayAlive ? 'border-[#c9444c]/60 opacity-75' : isMe ? 'border-[#f0c869]/55' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1 font-bold">
                <span className="truncate text-[#efe9dc]">{p.username}</span>
                <span className="font-mono-game text-[10px] text-[#f0c869]">{p.damageDealt}</span>
              </div>
              <div className="mt-1">
                <SegmentedBar
                  value={displayHp}
                  max={p.maxHp || myMaxHp}
                  fillClass={
                    displayAlive
                      ? 'bg-gradient-to-r from-[#2e8562] to-[#4cc08f]'
                      : 'bg-[#c9444c]'
                  }
                  heightClass="h-1.5"
                />
              </div>
              <div className="mt-1 flex items-center justify-between font-mono-game text-[9px] text-[#9d95a8]">
                <span>
                  {displayAlive ? `${displayHp}/${p.maxHp || myMaxHp}` : lang === 'fr' ? 'À TERRE' : 'DOWNED'}
                </span>
                {displayShield > 0 && displayAlive && (
                  <span className="text-[#7cb8e8]">+{displayShield} SHD</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floaters */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {floaters.map((f) => (
          <div
            key={f.id}
            className="animate-pop-in font-mono-game absolute text-xl font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]"
            style={{ color: f.color, top: '38%', left: f.side === 'right' ? '68%' : '28%' }}
          >
            {f.text}
          </div>
        ))}
      </div>

      {/* Word Plaques */}
      {!summary && myAlive && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {wordsOnScreen.map((chip) => {
            const pos = SLOT_POSITIONS[chip.slot] ?? SLOT_POSITIONS[0];
            const elapsed = Math.max(0, nowMs - chip.createdAt);
            const remainingPct = Math.max(0, 100 - (elapsed / chip.durationMs) * 100);
            const isLocked = lockedWordId === chip.id;
            const matchedLen = isLocked ? typed.length : 0;

            return (
              <div
                key={chip.id}
                className={`runic-plaque animate-pop-in absolute -translate-x-1/2 -translate-y-1/2 rounded-[5px] border px-4 py-2 ${
                  chip.isCurse
                    ? 'animate-urgent border-[#c9444c] shadow-[0_0_24px_rgba(201,68,76,0.55)]'
                    : chip.isRevive
                    ? 'animate-pulse border-[#5bc496] shadow-[0_0_24px_rgba(91,196,150,0.5)]'
                    : chip.isHeal
                    ? 'border-[#3fa37a]'
                    : chip.isSpell
                    ? 'border-[#d9a441] shadow-[0_0_24px_rgba(217,164,65,0.4)]'
                    : isLocked
                    ? 'border-[#f0c869]'
                    : 'border-[#d9a441]/35'
                }`}
                style={{ top: pos.top, left: pos.left }}
              >
                {chip.isCurse && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#e06c75] uppercase">
                    <Skull className="h-2.5 w-2.5" />
                    {lang === 'fr' ? 'Malédiction' : 'Curse'}
                  </div>
                )}
                {chip.isRevive && (
                  <div className="mb-0.5 text-center text-[9px] font-bold tracking-[0.2em] text-[#5bc496] uppercase">
                    {lang === 'fr' ? 'Ranimer allié' : 'Revive Ally'}
                  </div>
                )}
                {chip.isSpell && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#f0c869] uppercase">
                    <Sparkles className="h-2.5 w-2.5" /> {myKit.buffLabel[lang]}
                  </div>
                )}
                {chip.isHeal && (
                  <div className="mb-0.5 flex items-center justify-center gap-1 text-[9px] font-bold tracking-[0.2em] text-[#5bc496] uppercase">
                    <Heart className="h-2.5 w-2.5" /> {lang === 'fr' ? 'Soin' : 'Heal'}
                  </div>
                )}
                <div className="font-mono-game text-lg font-bold tracking-wide sm:text-xl">
                  <span className="text-[#5bc496]">{chip.text.slice(0, matchedLen)}</span>
                  <span className="text-[#efe9dc]">{chip.text.slice(matchedLen)}</span>
                </div>
                <div className="mt-1.5 h-[2px] w-full overflow-hidden bg-[#2b2636]">
                  <div
                    className={`h-full transition-all duration-100 ${
                      teamFreeze
                        ? 'bg-[#7cb8e8]'
                        : chip.isCurse
                        ? 'bg-[#c9444c]'
                        : chip.isRevive
                        ? 'bg-[#5bc496]'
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

      {/* Bottom Input + Spell Trigger */}
      {!summary && (
        <div className="fixed right-4 bottom-6 left-4 z-20 mx-auto flex max-w-md items-center gap-2">
          <div className="rpg-frame flex-1 px-4 py-2.5 text-center">
            <div className="font-mono-game text-base font-bold text-[#f0c869]">
              {!myAlive
                ? lang === 'fr'
                  ? 'À terre — un allié peut vous ranimer !'
                  : 'Downed — an ally can revive you!'
                : typed || (
                    <span className="font-sans text-xs font-medium text-[#9d95a8]">
                      {lang === 'fr' ? `Combo ×${combo} · Tapez pour frapper` : `Combo ×${combo} · Type to strike`}
                    </span>
                  )}
            </div>
          </div>
          <button
            onClick={() => spellCharge >= 100 && castClassSpell()}
            disabled={spellCharge < 100 || !myAlive}
            className={`rpg-frame flex h-11 items-center gap-1 px-3 font-mono-game text-xs font-bold ${
              spellCharge >= 100 && myAlive ? 'border-[#f0c869] bg-[#d9a441] text-[#141008]' : 'text-[#9d95a8]'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {spellCharge >= 100 ? 'TAB' : `${spellCharge}%`}
          </button>
        </div>
      )}

      {/* Post-Raid Damage Meter & Summary */}
      {summary && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d0c10]/86 p-4">
          <div className="rpg-frame rpg-frame-ornate animate-pop-in w-full max-w-lg p-6 text-center">
            {summary.victory ? (
              <Trophy className="mx-auto h-10 w-10 text-[#f0c869]" />
            ) : (
              <Skull className="mx-auto h-10 w-10 text-[#c9444c]" />
            )}
            <h2 className="font-fantasy mt-2 text-3xl font-bold text-[#efe9dc]">
              {summary.victory
                ? lang === 'fr'
                  ? 'Boss Terrassé !'
                  : 'Boss Defeated!'
                : lang === 'fr'
                ? 'Escouade Tombée'
                : 'Squad Fallen'}
            </h2>
            <div className="mt-1 text-xs text-[#9d95a8]">
              {ENEMIES[summary.bossId]?.name[lang]} · {summary.durationSec}s · {summary.totalDamage} DMG
            </div>

            <div className="rpg-divider my-4" />

            {/* Damage Meter */}
            <div className="space-y-2 text-left">
              {summary.squad.map((p, idx) => {
                const pct =
                  summary.totalDamage > 0
                    ? Math.round((p.damageDealt / summary.totalDamage) * 100)
                    : 0;
                return (
                  <div key={p.peerId} className="rpg-card p-2.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5 text-[#efe9dc]">
                        {idx === 0 && <Crown className="h-3.5 w-3.5 text-[#f0c869]" />}
                        {p.username}
                        <span className="text-[10px] font-normal text-[#9d95a8]">
                          {CLASSES[p.heroClass].name[lang]}
                        </span>
                      </span>
                      <span className="font-mono-game text-[#f0c869]">
                        {p.damageDealt} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1">
                      <SegmentedBar
                        value={p.damageDealt}
                        max={Math.max(1, summary.totalDamage)}
                        fillClass={idx === 0 ? 'bg-gradient-to-r from-[#c68e2d] to-[#f0c869]' : 'bg-[#8b6fd6]'}
                        heightClass="h-1.5"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 font-mono-game text-xs font-bold">
              {summary.isMvp && summary.victory && (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#f0c869]/55 bg-[#d9a441]/15 px-2 py-0.5 text-[#f0c869]">
                  <Crown className="h-3 w-3" /> MVP +25%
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

            {summary.victory && (
              <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#79d4ac]">
                <Shield className="h-3 w-3" />
                {lang === 'fr' ? 'Récompenses d’escouade attribuées' : 'Squad rewards claimed'}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                onClick={onExit}
                className="rpg-btn-ghost flex-1 py-2.5 text-xs font-semibold"
              >
                {lang === 'fr' ? 'Raids Co-op' : 'Co-op Raids'}
              </button>
              {onRematchRoom && (
                <button
                  onClick={() => {
                    void coopRoomApi({
                      action: 'rematch',
                      code: config.roomCode,
                      peerId: config.myPeerId,
                    }).then(() => onRematchRoom(config.roomCode));
                  }}
                  className="rpg-btn-gold flex-1 py-2.5 text-xs font-bold tracking-wider uppercase"
                >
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
