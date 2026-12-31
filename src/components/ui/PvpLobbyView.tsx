import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  LogOut,
  MessageSquare,
  Shield,
  Sparkles,
  Sword,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import {
  BIOME_ORDER,
  BIOMES,
  CLASSES,
  PVP_BOT_PROFILES,
  getPvpRankTier,
} from '../../data/gameData';
import { useGameStore } from '../../hooks/useGameStore';
import {
  openQueueSse,
  openRoomSse,
  pvpQueueApi,
  pvpRoomApi,
  type PvpRoomRow,
} from '../../lib/pvpSse';
import { isSupabaseConfigured } from '../../lib/supabase';
import type {
  BiomeId,
  HeroClass,
  PvpBotDifficulty,
  PvpFighterInfo,
  PvpMatchConfig,
} from '../../types/game';
import { PageHeader } from './RpgPrimitives';

interface PvpLobbyViewProps {
  embedded?: boolean;
  onStartMatch: (config: PvpMatchConfig) => void;
  onOpenAuth?: () => void;
  autoJoinCode?: string | null;
  onConsumeAutoJoin?: () => void;
}

function generateSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface ActiveRoomState {
  code: string;
  isHost: boolean;
  biome: BiomeId;
  opponent: PvpFighterInfo | null;
  status: 'connecting' | 'waiting' | 'ready' | 'countdown';
  sseConnected: boolean;
  countdown: number | null;
}

export function PvpLobbyView({
  embedded,
  onStartMatch,
  onOpenAuth,
  autoJoinCode,
  onConsumeAutoJoin,
}: PvpLobbyViewProps) {
  const { user, profile, isGuest, recentPvpMatches, showToast } = useGameStore();
  const lang = profile.preferred_lang;

  const myPeerId = useMemo(
    () => user?.id ?? `guest_${Math.random().toString(36).slice(2, 10)}`,
    [user?.id]
  );

  const myFighter = useMemo<PvpFighterInfo>(
    () => ({
      peerId: myPeerId,
      userId: user?.id ?? null,
      username: profile.username,
      heroClass: profile.hero_class,
      level: profile.level,
      ascensionLevel: profile.ascension_level,
      weaponKey: profile.equipped_weapon,
      auraKey: profile.equipped_aura,
      title: profile.equipped_title,
      rating: profile.pvp_rating,
      ready: true,
    }),
    [
      myPeerId,
      profile.ascension_level,
      profile.equipped_aura,
      profile.equipped_title,
      profile.equipped_weapon,
      profile.hero_class,
      profile.level,
      profile.pvp_rating,
      profile.username,
      user?.id,
    ]
  );

  const [selectedBiome, setSelectedBiome] = useState<BiomeId>('citadel');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [activeRoom, setActiveRoom] = useState<ActiveRoomState | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatFeed, setChatFeed] = useState<{ id: number; username: string; text: string }[]>([]);
  const autoJoinHandledRef = useRef<string | null>(null);

  const [searchingQueue, setSearchingQueue] = useState(false);
  const [queueCount, setQueueCount] = useState(1);

  const roomSseRef = useRef<{ close: () => void; getLastId: () => number } | null>(null);
  const queueSseRef = useRef<{ close: () => void } | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const activeRoomCodeRef = useRef<string | null>(null);
  const launchingRef = useRef(false);

  const rankTier = getPvpRankTier(profile.pvp_rating);

  const closeQueueSse = useCallback((notifyServer = false) => {
    if (queueSseRef.current) {
      queueSseRef.current.close();
      queueSseRef.current = null;
    }
    setSearchingQueue(false);
    setQueueCount(1);
    if (notifyServer) {
      void pvpQueueApi({ action: 'leave', peerId: myPeerId });
    }
  }, [myPeerId]);

  const closeRoomSse = useCallback((notifyServer = false) => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (roomSseRef.current) {
      roomSseRef.current.close();
      roomSseRef.current = null;
    }
    const codeToLeave = activeRoomCodeRef.current;
    activeRoomCodeRef.current = null;
    launchingRef.current = false;
    setActiveRoom(null);
    if (notifyServer && codeToLeave) {
      void pvpRoomApi({ action: 'leave', code: codeToLeave, peerId: myPeerId });
    }
  }, [myPeerId]);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      if (queueSseRef.current) {
        queueSseRef.current.close();
        void pvpQueueApi({ action: 'leave', peerId: myPeerId });
      }
      if (roomSseRef.current) {
        roomSseRef.current.close();
      }
    };
  }, [myPeerId]);

  const beginCountdownAndLaunch = useCallback(
    (payload: {
      roomCode: string;
      seed: string;
      biome: BiomeId;
      isHost: boolean;
      opponent: PvpFighterInfo;
      initialLastEventId: number;
    }) => {
      if (launchingRef.current || countdownTimerRef.current !== null) return;
      launchingRef.current = true;
      let secs = 3;
      setActiveRoom((prev) =>
        prev
          ? {
              ...prev,
              code: payload.roomCode,
              isHost: payload.isHost,
              opponent: payload.opponent,
              status: 'countdown',
              countdown: secs,
              biome: payload.biome,
            }
          : {
              code: payload.roomCode,
              isHost: payload.isHost,
              opponent: payload.opponent,
              status: 'countdown',
              sseConnected: true,
              countdown: secs,
              biome: payload.biome,
            }
      );

      countdownTimerRef.current = window.setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          const lastEvId = Math.max(
            payload.initialLastEventId,
            roomSseRef.current?.getLastId() ?? 0
          );
          if (roomSseRef.current) {
            roomSseRef.current.close();
            roomSseRef.current = null;
          }
          activeRoomCodeRef.current = null;
          onStartMatch({
            roomCode: payload.roomCode,
            seed: payload.seed,
            biome: payload.biome,
            lang,
            isBot: false,
            isHost: payload.isHost,
            me: myFighter,
            opponent: payload.opponent,
            initialLastEventId: lastEvId,
          });
        } else {
          setActiveRoom((prev) => (prev ? { ...prev, countdown: secs } : prev));
        }
      }, 750);
    },
    [lang, myFighter, onStartMatch]
  );

  const attachRoomSse = useCallback(
    (code: string, isHost: boolean) => {
      if (roomSseRef.current) {
        roomSseRef.current.close();
        roomSseRef.current = null;
      }
      activeRoomCodeRef.current = code;

      roomSseRef.current = openRoomSse({
        code,
        peerId: myPeerId,
        sinceId: 0,
        onStatus: (connected) => {
          setActiveRoom((prev) => (prev ? { ...prev, sseConnected: connected } : prev));
        },
        onRoomState: (room: PvpRoomRow) => {
          const opp = isHost ? room.guest_fighter : room.host_fighter;
          setActiveRoom((prev) => {
            if (!prev) return prev;
            const nextStatus =
              prev.status === 'countdown' ? 'countdown' : opp ? 'ready' : 'waiting';
            return {
              ...prev,
              biome: BIOMES[room.biome] ? room.biome : prev.biome,
              opponent: opp ?? null,
              status: nextStatus,
            };
          });
          if (room.status === 'active' && room.seed && opp && !launchingRef.current) {
            beginCountdownAndLaunch({
              roomCode: room.code,
              seed: room.seed,
              biome: BIOMES[room.biome] ? room.biome : 'citadel',
              isHost,
              opponent: opp,
              initialLastEventId: roomSseRef.current?.getLastId() ?? 0,
            });
          }
        },
        onEvent: (ev) => {
          if (ev.event_type === 'room_config') {
            const b = ev.payload?.biome as BiomeId | undefined;
            if (b && BIOMES[b]) {
              setActiveRoom((prev) => (prev ? { ...prev, biome: b } : prev));
            }
          } else if (ev.event_type === 'lobby_chat') {
            const p = ev.payload as { username?: string; text?: string };
            if (p?.text) {
              setChatFeed((prev) => [
                ...prev.slice(-2),
                { id: ev.id || Date.now(), username: p.username || 'Joueur', text: p.text || '' },
              ]);
            }
          } else if (ev.event_type === 'duel_start') {
            const p = ev.payload as {
              roomCode: string;
              seed: string;
              biome: BiomeId;
              hostFighter: PvpFighterInfo;
              guestFighter: PvpFighterInfo;
            };
            if (!p?.seed) return;
            const opp = isHost ? p.guestFighter : p.hostFighter;
            if (!opp) return;
            beginCountdownAndLaunch({
              roomCode: code,
              seed: p.seed,
              biome: BIOMES[p.biome] ? p.biome : 'citadel',
              isHost,
              opponent: opp,
              initialLastEventId: ev.id,
            });
          }
        },
        onRoomClosed: () => {
          if (!launchingRef.current) {
            showToast(lang === 'fr' ? 'Le salon a été fermé.' : 'The room was closed.');
            closeRoomSse(false);
          }
        },
      });
    },
    [beginCountdownAndLaunch, closeRoomSse, lang, myPeerId, showToast]
  );

  const handleCreateRoom = async () => {
    if (busyAction) return;
    closeQueueSse(true);
    closeRoomSse(false);
    setBusyAction(true);
    const res = await pvpRoomApi<{ ok: boolean; room?: PvpRoomRow; error?: string }>({
      action: 'create',
      peerId: myPeerId,
      fighter: myFighter,
      biome: selectedBiome,
      lang,
    });
    setBusyAction(false);
    if (!res.ok || !res.data.room) {
      showToast(
        lang === 'fr'
          ? 'Impossible de créer le salon. Réessayez.'
          : 'Could not create room. Please retry.'
      );
      return;
    }
    const room = res.data.room;
    setActiveRoom({
      code: room.code,
      isHost: true,
      biome: room.biome,
      opponent: null,
      status: 'waiting',
      sseConnected: false,
      countdown: null,
    });
    attachRoomSse(room.code, true);
  };

  const handleJoinRoom = useCallback(async (codeOverride?: string) => {
    if (busyAction) return;
    const clean = (codeOverride ?? joinCodeInput).trim().toUpperCase();
    if (clean.length !== 6) {
      showToast(
        lang === 'fr' ? 'Entrez un code de 6 caractères.' : 'Enter a 6-character room code.'
      );
      return;
    }
    closeQueueSse(true);
    closeRoomSse(false);
    setChatFeed([]);
    setBusyAction(true);
    const res = await pvpRoomApi<{
      ok: boolean;
      room?: PvpRoomRow;
      isHost?: boolean;
      error?: string;
    }>({
      action: 'join',
      code: clean,
      peerId: myPeerId,
      fighter: myFighter,
    });
    setBusyAction(false);
    if (!res.ok || !res.data.room) {
      const err = res.data.error;
      if (err === 'ROOM_NOT_FOUND') {
        showToast(lang === 'fr' ? 'Salon introuvable.' : 'Room not found.');
      } else if (err === 'ROOM_FULL') {
        showToast(lang === 'fr' ? 'Ce salon est déjà complet.' : 'This room is already full.');
      } else {
        showToast(lang === 'fr' ? 'Impossible de rejoindre le salon.' : 'Could not join room.');
      }
      return;
    }
    const room = res.data.room;
    const isHost = Boolean(res.data.isHost);
    const opp = isHost ? room.guest_fighter : room.host_fighter;
    setActiveRoom({
      code: room.code,
      isHost,
      biome: room.biome,
      opponent: opp ?? null,
      status: opp ? 'ready' : 'waiting',
      sseConnected: false,
      countdown: null,
    });
    attachRoomSse(room.code, isHost);
  }, [attachRoomSse, busyAction, closeQueueSse, closeRoomSse, joinCodeInput, lang, myFighter, myPeerId, showToast]);

  useEffect(() => {
    if (!autoJoinCode || autoJoinHandledRef.current === autoJoinCode) return;
    autoJoinHandledRef.current = autoJoinCode;
    setJoinCodeInput(autoJoinCode);
    void handleJoinRoom(autoJoinCode);
    onConsumeAutoJoin?.();
  }, [autoJoinCode, handleJoinRoom, onConsumeAutoJoin]);

  const handleChangeRoomBiome = async (biome: BiomeId) => {
    if (!activeRoom || !activeRoom.isHost || activeRoom.status === 'countdown') return;
    setActiveRoom((prev) => (prev ? { ...prev, biome } : prev));
    await pvpRoomApi({
      action: 'config',
      code: activeRoom.code,
      peerId: myPeerId,
      biome,
    });
  };

  const handleHostLaunch = async () => {
    if (!activeRoom || !activeRoom.isHost || !activeRoom.opponent || busyAction) return;
    setBusyAction(true);
    const res = await pvpRoomApi<{ ok: boolean; seed?: string; biome?: BiomeId; eventId?: number }>(
      {
        action: 'start',
        code: activeRoom.code,
        peerId: myPeerId,
        biome: activeRoom.biome,
      }
    );
    setBusyAction(false);
    if (!res.ok || !res.data.seed) {
      showToast(
        lang === 'fr' ? 'Impossible de lancer le duel.' : 'Failed to start the duel.'
      );
      return;
    }
    beginCountdownAndLaunch({
      roomCode: activeRoom.code,
      seed: res.data.seed,
      biome: res.data.biome ?? activeRoom.biome,
      isHost: true,
      opponent: activeRoom.opponent,
      initialLastEventId: res.data.eventId ?? 0,
    });
  };

  const handleCopyCode = async () => {
    if (!activeRoom) return;
    try {
      await navigator.clipboard.writeText(activeRoom.code);
      setCopiedCode(true);
      showToast(lang === 'fr' ? `Code copié : ${activeRoom.code}` : `Code copied: ${activeRoom.code}`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast(activeRoom.code);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!activeRoom) return;
    const url = `${window.location.origin}/?pvp=${activeRoom.code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showToast(lang === 'fr' ? 'Lien d’invitation copié !' : 'Invite link copied!');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      showToast(url);
    }
  };

  const handleQuickChat = async (text: string) => {
    if (!activeRoom) return;
    await pvpRoomApi({
      action: 'event',
      code: activeRoom.code,
      peerId: myPeerId,
      eventType: 'lobby_chat',
      payload: { username: myFighter.username, text },
    });
  };

  const handleStartMatchmaking = async () => {
    if (busyAction) return;
    closeRoomSse(false);
    closeQueueSse(false);
    setBusyAction(true);
    setSearchingQueue(true);

    const res = await pvpQueueApi<{
      ok: boolean;
      matched?: boolean;
      roomCode?: string;
      isHost?: boolean;
      biome?: BiomeId;
      seed?: string;
      opponent?: PvpFighterInfo;
      eventId?: number;
      queueCount?: number;
    }>({
      action: 'join',
      peerId: myPeerId,
      lang,
      fighter: myFighter,
    });
    setBusyAction(false);

    if (!res.ok) {
      setSearchingQueue(false);
      showToast(
        lang === 'fr' ? 'Erreur de matchmaking. Réessayez.' : 'Matchmaking error. Please retry.'
      );
      return;
    }

    if (res.data.matched && res.data.roomCode && res.data.opponent && res.data.seed) {
      setSearchingQueue(false);
      beginCountdownAndLaunch({
        roomCode: res.data.roomCode,
        seed: res.data.seed,
        biome: res.data.biome ?? 'citadel',
        isHost: Boolean(res.data.isHost),
        opponent: res.data.opponent,
        initialLastEventId: res.data.eventId ?? 0,
      });
      return;
    }

    setQueueCount(Math.max(1, res.data.queueCount ?? 1));
    queueSseRef.current = openQueueSse({
      lang,
      peerId: myPeerId,
      onQueueUpdate: (count) => setQueueCount(count),
      onMatchFound: (match) => {
        closeQueueSse(false);
        if (!match.opponent) return;
        beginCountdownAndLaunch({
          roomCode: match.roomCode,
          seed: match.seed,
          biome: BIOMES[match.biome] ? match.biome : 'citadel',
          isHost: match.isHost,
          opponent: match.opponent,
          initialLastEventId: 0,
        });
      },
    });
  };

  const handleLaunchBot = (difficulty: PvpBotDifficulty) => {
    closeQueueSse(true);
    closeRoomSse(false);
    const bot = PVP_BOT_PROFILES[difficulty];
    const botFighter: PvpFighterInfo = {
      peerId: `bot_${difficulty}`,
      userId: null,
      username: bot.name[lang],
      heroClass: bot.heroClass,
      level: bot.level,
      ascensionLevel: difficulty === 'grandmaster' ? 2 : 0,
      weaponKey: bot.weaponKey,
      auraKey: bot.auraKey,
      title: difficulty === 'grandmaster' ? (lang === 'fr' ? 'L’Écho Runique' : 'Runic Echo') : null,
      rating: bot.rating,
      ready: true,
    };
    onStartMatch({
      roomCode: `IA-${difficulty.slice(0, 3).toUpperCase()}`,
      seed: generateSeed(),
      biome: selectedBiome,
      lang,
      isBot: true,
      botDifficulty: difficulty,
      isHost: true,
      me: myFighter,
      opponent: botFighter,
    });
  };

  const ClassIcon = (heroClass: HeroClass) =>
    heroClass === 'Berserker' ? Sword : heroClass === 'Tank' ? Shield : Sparkles;

  const wrapperClass = embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14';

  return (
    <div className={wrapperClass}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? 'Arène SSE Temps Réel · 1v1' : 'Real-Time SSE Arena · 1v1'}
        title={lang === 'fr' ? 'Duel 1v1' : '1v1 Duel'}
        subtitle={
          lang === 'fr'
            ? 'Affrontez un autre joueur en direct via flux SSE (HTTPS) ou entraînez-vous contre un Duelliste Fantôme.'
            : 'Battle another player live via SSE (HTTPS) or practice against a Ghost AI Duelist.'
        }
      />

      {/* Elo & Rank Banner */}
      <div className="rpg-frame rpg-frame-ornate mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-[5px] border border-[#d9a441]/45 bg-[#1a1622] text-[#f0c869]">
            <Swords className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-fantasy text-xl font-bold text-[#efe9dc]">
                {profile.username}
              </span>
              <span
                className="rounded-[3px] border border-current/40 bg-[#121017] px-2 py-0.5 text-[10px] font-bold tracking-[0.14em] uppercase"
                style={{ color: rankTier.color }}
              >
                {rankTier.name[lang]}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono-game text-xs text-[#9d95a8]">
              <span className="font-bold text-[#f0c869]">{profile.pvp_rating} ELO</span>
              <span className="text-[#5bc496]">
                {profile.pvp_wins} {lang === 'fr' ? 'V' : 'W'}
              </span>
              <span className="text-[#e06c75]">
                {profile.pvp_losses} {lang === 'fr' ? 'D' : 'L'}
              </span>
            </div>
          </div>
        </div>

        {isGuest && onOpenAuth && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="max-w-xs text-[11px] text-[#9d95a8]">
              {lang === 'fr'
                ? 'Mode Invité : vous pouvez jouer en 1v1 live. Connectez-vous pour enregistrer votre Elo au Panthéon.'
                : 'Guest mode: play live 1v1 duels. Sign in to save your Elo on the Pantheon.'}
            </span>
            <button onClick={onOpenAuth} className="rpg-btn-gold px-3.5 py-2 text-xs font-bold">
              {lang === 'fr' ? 'Connexion' : 'Sign In'}
            </button>
          </div>
        )}
      </div>

      {/* Active Room Staging View */}
      {activeRoom ? (
        <div className="rpg-frame rpg-frame-ornate mb-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                <span>
                  {activeRoom.isHost
                    ? lang === 'fr'
                      ? 'Salon hébergé'
                      : 'Hosted Room'
                    : lang === 'fr'
                    ? 'Salon rejoint'
                    : 'Joined Room'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/10 px-1.5 py-0.5 text-[9px] text-[#79d4ac]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      activeRoom.sseConnected ? 'bg-[#5bc496]' : 'bg-[#d9a441] animate-pulse'
                    }`}
                  />
                  SSE {activeRoom.sseConnected ? 'live' : '...'}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-3">
                <span className="font-mono-game text-3xl font-extrabold tracking-[0.2em] text-[#f0c869]">
                  {activeRoom.code}
                </span>
                <button
                  onClick={() => void handleCopyCode()}
                  className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-[#5bc496]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {lang === 'fr' ? 'Code' : 'Code'}
                </button>
                <button
                  onClick={() => void handleCopyInviteLink()}
                  className="rpg-btn-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
                  )}
                  {lang === 'fr' ? 'Lien ami' : 'Invite link'}
                </button>
              </div>
            </div>
            <button
              onClick={() => closeRoomSse(true)}
              className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#e06c75]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Quitter le salon' : 'Leave Room'}
            </button>
          </div>

          <div className="rpg-divider my-5" />

          {/* Versus Cards */}
          <div className="grid items-center gap-4 md:grid-cols-5">
            {/* Local Player */}
            <div className="rpg-card border-[#f0c869]/40 p-4 text-center md:col-span-2">
              {(() => {
                const Icon = ClassIcon(myFighter.heroClass);
                return (
                  <>
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[5px] border border-[#f0c869]/45 bg-[#231d14] text-[#f0c869]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="font-fantasy mt-2 text-lg font-bold text-[#efe9dc]">
                      {myFighter.username}
                    </div>
                    <div className="text-[11px] text-[#9d95a8]">
                      {CLASSES[myFighter.heroClass].name[lang]} ·{' '}
                      {lang === 'fr' ? 'Niv.' : 'Lvl'} {myFighter.level}
                    </div>
                    <div className="mt-2 font-mono-game text-xs font-bold text-[#f0c869]">
                      {myFighter.rating} ELO
                    </div>
                    <div className="mt-2 inline-block rounded-[3px] border border-[#3fa37a]/45 bg-[#3fa37a]/15 px-2 py-0.5 text-[10px] font-bold text-[#79d4ac] uppercase">
                      {lang === 'fr' ? 'Prêt' : 'Ready'}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* Center VS */}
            <div className="flex flex-col items-center justify-center text-center">
              {activeRoom.status === 'countdown' && activeRoom.countdown !== null ? (
                <div className="animate-pop-in font-fantasy text-5xl font-extrabold text-[#f0c869]">
                  {activeRoom.countdown}
                </div>
              ) : (
                <div className="font-fantasy text-2xl font-extrabold tracking-[0.2em] text-[#d9a441]">
                  VS
                </div>
              )}
              <div className="mt-2 text-[10px] font-bold tracking-[0.16em] text-[#9d95a8] uppercase">
                {BIOMES[activeRoom.biome].name[lang]}
              </div>
            </div>

            {/* Opponent */}
            <div className="rpg-card border-[#8b6fd6]/35 p-4 text-center md:col-span-2">
              {activeRoom.opponent ? (
                (() => {
                  const Icon = ClassIcon(activeRoom.opponent.heroClass);
                  return (
                    <>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[5px] border border-[#8b6fd6]/55 bg-[#201933] text-[#b197fc]">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="font-fantasy mt-2 text-lg font-bold text-[#efe9dc]">
                        {activeRoom.opponent.username}
                      </div>
                      <div className="text-[11px] text-[#9d95a8]">
                        {CLASSES[activeRoom.opponent.heroClass].name[lang]} ·{' '}
                        {lang === 'fr' ? 'Niv.' : 'Lvl'} {activeRoom.opponent.level}
                      </div>
                      <div className="mt-2 font-mono-game text-xs font-bold text-[#b197fc]">
                        {activeRoom.opponent.rating} ELO
                      </div>
                      <div className="mt-2 inline-block rounded-[3px] border border-[#3fa37a]/45 bg-[#3fa37a]/15 px-2 py-0.5 text-[10px] font-bold text-[#79d4ac] uppercase">
                        {lang === 'fr' ? 'Connecté' : 'Connected'}
                      </div>
                    </>
                  );
                })()
              ) : (
                <div className="flex flex-col items-center justify-center py-4 text-[#9d95a8]">
                  <Loader2 className="h-7 w-7 animate-spin text-[#d9a441]" />
                  <div className="mt-3 text-xs font-semibold">
                    {lang === 'fr'
                      ? 'En attente d’un adversaire...'
                      : 'Waiting for opponent...'}
                  </div>
                  <div className="mt-1 text-[10px] opacity-75">
                    {lang === 'fr'
                      ? 'Partagez le code ci-dessus pour inviter un ami.'
                      : 'Share the code above to invite a friend.'}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Host Biome Selector & Launch */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#d9a441]/20 pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {BIOME_ORDER.map((bid) => (
                <button
                  key={bid}
                  disabled={!activeRoom.isHost || activeRoom.status === 'countdown'}
                  onClick={() => void handleChangeRoomBiome(bid)}
                  className={`rounded-[4px] border px-2.5 py-1 text-[11px] font-semibold transition ${
                    activeRoom.biome === bid
                      ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                      : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                  } disabled:opacity-60`}
                >
                  {BIOMES[bid].name[lang].split(' ')[0]}
                </button>
              ))}
            </div>

            {activeRoom.isHost ? (
              <button
                onClick={() => void handleHostLaunch()}
                disabled={!activeRoom.opponent || activeRoom.status === 'countdown' || busyAction}
                className="rpg-btn-gold inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold tracking-wider uppercase"
              >
                <Swords className="h-4 w-4" />
                {lang === 'fr' ? 'Lancer le Duel' : 'Start Duel'}
              </button>
            ) : (
              <div className="text-xs font-semibold text-[#9d95a8]">
                {activeRoom.status === 'countdown'
                  ? lang === 'fr'
                    ? 'Le duel commence !'
                    : 'Duel starting!'
                  : lang === 'fr'
                  ? 'L’hôte va lancer le duel...'
                  : 'Waiting for host to launch...'}
              </div>
            )}
          </div>

          {/* Quick Reactions Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ebe2d0]/10 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(lang === 'fr'
                ? ['Prêt !', 'Bonne chance !', 'GG !', 'Encore une !']
                : ['Ready!', 'Good luck!', 'GG!', 'One more!']
              ).map((phrase) => (
                <button
                  key={phrase}
                  onClick={() => void handleQuickChat(phrase)}
                  className="rpg-btn-ghost px-2.5 py-1 text-[10px] font-semibold"
                >
                  {phrase}
                </button>
              ))}
            </div>
            {chatFeed.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#efe9dc]">
                <MessageSquare className="h-3 w-3 text-[#d9a441]" />
                {chatFeed.map((m) => (
                  <span
                    key={m.id}
                    className="rounded-[3px] border border-[#d9a441]/25 bg-[#121017] px-2 py-0.5 text-[10px]"
                  >
                    <strong className="text-[#f0c869]">{m.username} :</strong> {m.text}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Main 3-Card Selection Grid */
        <div className="mb-6 grid gap-5 lg:grid-cols-3">
          {/* Card 1: Private Room */}
          <div className="rpg-frame flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                <KeyRound className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Ami · Code 6 lettres' : 'Friend · 6-Char Code'}
              </div>
              <h2 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Salon Privé' : 'Private Room'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Créez une arène et partagez le code avec un ami, ou rejoignez la sienne.'
                  : 'Create an arena and share the code with a friend, or join theirs.'}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {BIOME_ORDER.map((bid) => (
                  <button
                    key={bid}
                    onClick={() => setSelectedBiome(bid)}
                    className={`rounded-[4px] border px-2 py-1 text-[10px] font-semibold transition ${
                      selectedBiome === bid
                        ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                        : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                    }`}
                  >
                    {BIOMES[bid].name[lang].split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <button
                onClick={() => void handleCreateRoom()}
                disabled={!isSupabaseConfigured || searchingQueue || busyAction}
                className="rpg-btn-gold flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase"
              >
                <Swords className="h-4 w-4" />
                {lang === 'fr' ? 'Créer un salon' : 'Create Room'}
              </button>

              <div className="rpg-divider" />

              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="ABC123"
                  maxLength={6}
                  className="font-mono-game w-full rounded-[5px] border border-[#d9a441]/30 bg-[#0d0c10] px-3 py-2 text-center text-sm font-bold tracking-[0.2em] text-[#f0c869] uppercase placeholder:text-[#9d95a8]/40 focus:border-[#f0c869] focus:outline-none"
                />
                <button
                  onClick={() => void handleJoinRoom()}
                  disabled={!isSupabaseConfigured || searchingQueue || busyAction}
                  className="rpg-btn-ghost shrink-0 px-4 py-2 text-xs font-bold"
                >
                  {lang === 'fr' ? 'Rejoindre' : 'Join'}
                </button>
              </div>
            </div>
          </div>

          {/* Card 2: Quick Matchmaking */}
          <div className="rpg-frame flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#b197fc] uppercase">
                <Users className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'File SSE Temps Réel' : 'Real-Time SSE Queue'}
              </div>
              <h2 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Matchmaking Rapide' : 'Quick Match'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Rejoignez la file publique pour affronter le prochain duelliste disponible dans votre langue.'
                  : 'Join the public queue to face the next available duelist in your language.'}
              </p>

              {searchingQueue && (
                <div className="rpg-card mt-4 border-[#8b6fd6]/45 bg-[#1c162b] p-4 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#b197fc]" />
                  <div className="mt-2 text-xs font-bold text-[#efe9dc]">
                    {lang === 'fr'
                      ? 'Recherche d’un adversaire...'
                      : 'Searching for opponent...'}
                  </div>
                  <div className="mt-1 font-mono-game text-[11px] text-[#b197fc]">
                    {queueCount} {lang === 'fr' ? 'en file' : 'in queue'} ({lang.toUpperCase()})
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5">
              {!isSupabaseConfigured ? (
                <div className="rounded-[4px] border border-[#c9444c]/40 bg-[#c9444c]/10 p-3 text-center text-[11px] text-[#e8a4a8]">
                  {lang === 'fr'
                    ? 'Multijoueur en ligne indisponible (Supabase non configuré).'
                    : 'Online multiplayer unavailable (Supabase not configured).'}
                </div>
              ) : searchingQueue ? (
                <button
                  onClick={() => closeQueueSse(true)}
                  className="rpg-btn-crimson flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase"
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
              ) : (
                <button
                  onClick={() => void handleStartMatchmaking()}
                  disabled={busyAction}
                  className="rpg-btn-gold flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase"
                >
                  <Zap className="h-4 w-4" />
                  {lang === 'fr' ? 'Trouver un adversaire' : 'Find Opponent'}
                </button>
              )}
            </div>
          </div>

          {/* Card 3: Ghost AI Duelists */}
          <div className="rpg-frame flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#5bc496] uppercase">
                <Bot className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Entraînement Solo' : 'Solo Practice'}
              </div>
              <h2 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Duelliste Fantôme' : 'Ghost AI Duelist'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Testez vos sorts, malédictions et réflexes immédiatement contre une IA calibrée (0 impact Elo).'
                  : 'Test your spells, curses, and typing speed immediately against a calibrated AI (0 Elo impact).'}
              </p>
            </div>

            <div className="mt-5 space-y-2">
              {(['apprentice', 'champion', 'grandmaster'] as PvpBotDifficulty[]).map((diff) => {
                const b = PVP_BOT_PROFILES[diff];
                return (
                  <button
                    key={diff}
                    onClick={() => handleLaunchBot(diff)}
                    className="rpg-btn-ghost flex w-full items-center justify-between px-3.5 py-2.5 text-left"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#efe9dc]">{b.name[lang]}</div>
                      <div className="text-[10px] text-[#9d95a8]">
                        {CLASSES[b.heroClass].name[lang]} · ~{b.targetWpm} WPM
                      </div>
                    </div>
                    <span className="font-mono-game text-[11px] font-bold text-[#f0c869]">
                      {b.rating}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Rules + Recent Duels */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rpg-frame p-5">
          <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
            {lang === 'fr' ? 'Règles de l’Arène' : 'Arena Rules'}
          </div>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#9d95a8]">
            <li>
              <strong className="text-[#efe9dc]">
                {lang === 'fr' ? 'Stats normalisées :' : 'Normalized stats:'}
              </strong>{' '}
              {lang === 'fr'
                ? 'l’issue dépend de votre vitesse, précision et classe (aucun pay-to-win).'
                : 'victory relies on speed, accuracy, and class kit.'}
            </li>
            <li>
              <strong className="text-[#efe9dc]">
                {lang === 'fr' ? 'Sorts & Malédictions :' : 'Spells & Curses:'}
              </strong>{' '}
              {lang === 'fr'
                ? 'combo ×8 ou Sort (TAB) envoie des mots maudits à l’adversaire.'
                : '8× combo or Spell (TAB) sends curse words to your foe.'}
            </li>
            <li>
              <strong className="text-[#efe9dc]">
                {lang === 'fr' ? 'Mort Subite (90s) :' : 'Sudden Death (90s):'}
              </strong>{' '}
              {lang === 'fr'
                ? '+50% de dégâts et chronos accélérés pour clore le duel.'
                : '+50% damage and faster timers to settle the match.'}
            </li>
          </ul>
        </div>

        <div className="rpg-frame p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
              {lang === 'fr' ? 'Derniers Duels' : 'Recent Duels'}
            </div>
            <span className="font-mono-game text-[10px] text-[#9d95a8]">
              {recentPvpMatches.length} {lang === 'fr' ? 'récents' : 'recent'}
            </span>
          </div>
          <div className="rpg-divider my-3" />

          {recentPvpMatches.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#9d95a8]">
              {lang === 'fr'
                ? 'Aucun duel enregistré pour le moment. Soyez le premier !'
                : 'No duels recorded yet. Be the first!'}
            </div>
          ) : (
            <div className="space-y-2">
              {recentPvpMatches.slice(0, 6).map((m, i) => (
                <div
                  key={m.id ?? `${m.room_code}-${i}`}
                  className="rpg-card flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#5bc496]">{m.winner_name}</span>
                    <span className="font-mono-game text-[10px] text-[#9d95a8]">
                      ({m.winner_wpm} WPM)
                    </span>
                    <span className="text-[10px] text-[#d9a441]">VS</span>
                    <span className="font-semibold text-[#e06c75]">{m.loser_name}</span>
                    <span className="font-mono-game text-[10px] text-[#9d95a8]">
                      ({m.loser_wpm} WPM)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-game text-[10px]">
                    {m.is_bot ? (
                      <span className="rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/15 px-1.5 py-0.5 text-[#79d4ac]">
                        IA
                      </span>
                    ) : (
                      <span className="rounded-[3px] border border-[#d9a441]/35 bg-[#d9a441]/10 px-1.5 py-0.5 text-[#f0c869]">
                        ±{m.elo_delta} ELO
                      </span>
                    )}
                    <span className="text-[#9d95a8]">{m.duration_sec}s</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
