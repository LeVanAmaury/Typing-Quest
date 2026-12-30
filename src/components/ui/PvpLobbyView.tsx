import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  Bot,
  Check,
  Copy,
  KeyRound,
  Loader2,
  LogOut,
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
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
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
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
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
  autoStart: boolean;
  countdown: number | null;
}

interface QueuePresenceEntry {
  peerId: string;
  fighter: PvpFighterInfo;
  joinedAt: number;
}

export function PvpLobbyView({ embedded, onStartMatch, onOpenAuth }: PvpLobbyViewProps) {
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
  const [activeRoom, setActiveRoom] = useState<ActiveRoomState | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [searchingQueue, setSearchingQueue] = useState(false);
  const [queueCount, setQueueCount] = useState(1);

  const roomChannelRef = useRef<RealtimeChannel | null>(null);
  const queueChannelRef = useRef<RealtimeChannel | null>(null);
  const handedOffRef = useRef(false);
  const countdownTimerRef = useRef<number | null>(null);
  const autoStartedRef = useRef(false);

  const rankTier = getPvpRankTier(profile.pvp_rating);

  const cleanupQueue = useCallback(() => {
    if (queueChannelRef.current && supabase) {
      void supabase.removeChannel(queueChannelRef.current);
      queueChannelRef.current = null;
    }
    setSearchingQueue(false);
    setQueueCount(1);
  }, []);

  const cleanupRoom = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    autoStartedRef.current = false;
    if (roomChannelRef.current && !handedOffRef.current && supabase) {
      void supabase.removeChannel(roomChannelRef.current);
      roomChannelRef.current = null;
    }
    setActiveRoom(null);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      if (queueChannelRef.current && supabase) {
        void supabase.removeChannel(queueChannelRef.current);
      }
      if (roomChannelRef.current && !handedOffRef.current && supabase) {
        void supabase.removeChannel(roomChannelRef.current);
      }
    };
  }, []);

  const beginCountdownAndLaunch = useCallback(
    (payload: {
      roomCode: string;
      seed: string;
      biome: BiomeId;
      isHost: boolean;
      opponent: PvpFighterInfo;
    }) => {
      if (countdownTimerRef.current !== null) return;
      let secs = 3;
      setActiveRoom((prev) =>
        prev ? { ...prev, status: 'countdown', countdown: secs, biome: payload.biome } : prev
      );
      countdownTimerRef.current = window.setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          handedOffRef.current = true;
          const ch = roomChannelRef.current;
          roomChannelRef.current = null;
          onStartMatch({
            roomCode: payload.roomCode,
            seed: payload.seed,
            biome: payload.biome,
            lang,
            isBot: false,
            isHost: payload.isHost,
            me: myFighter,
            opponent: payload.opponent,
            channel: ch,
          });
        } else {
          setActiveRoom((prev) => (prev ? { ...prev, countdown: secs } : prev));
        }
      }, 750);
    },
    [lang, myFighter, onStartMatch]
  );

  const joinRoomChannel = useCallback(
    (code: string, isHost: boolean, biome: BiomeId, autoStart = false, presetSeed?: string) => {
      if (!supabase) {
        showToast(lang === 'fr' ? 'Supabase non configuré.' : 'Supabase not configured.');
        return;
      }
      cleanupQueue();
      if (roomChannelRef.current) {
        void supabase.removeChannel(roomChannelRef.current);
        roomChannelRef.current = null;
      }
      handedOffRef.current = false;
      autoStartedRef.current = false;

      const cleanCode = code.trim().toUpperCase().slice(0, 6);
      setActiveRoom({
        code: cleanCode,
        isHost,
        biome,
        opponent: null,
        status: 'connecting',
        autoStart,
        countdown: null,
      });

      const channel = supabase.channel(`pvp-room:${cleanCode}`, {
        config: {
          broadcast: { self: false },
          presence: { key: myPeerId },
        },
      });
      roomChannelRef.current = channel;

      channel
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState() as Record<string, { fighter?: PvpFighterInfo }[]>;
          let foundOpp: PvpFighterInfo | null = null;
          for (const [key, presences] of Object.entries(state)) {
            if (key === myPeerId) continue;
            const first = presences[0]?.fighter;
            if (first && first.peerId !== myPeerId) {
              foundOpp = first;
              break;
            }
          }
          setActiveRoom((prev) => {
            if (!prev) return prev;
            const nextStatus =
              prev.status === 'countdown' ? 'countdown' : foundOpp ? 'ready' : 'waiting';
            return { ...prev, opponent: foundOpp, status: nextStatus };
          });

          if (isHost && autoStart && foundOpp && !autoStartedRef.current) {
            autoStartedRef.current = true;
            const seed = presetSeed ?? generateSeed();
            window.setTimeout(() => {
              void channel.send({
                type: 'broadcast',
                event: 'duel_start',
                payload: {
                  roomCode: cleanCode,
                  seed,
                  biome,
                  hostFighter: myFighter,
                  guestFighter: foundOpp,
                },
              });
              beginCountdownAndLaunch({
                roomCode: cleanCode,
                seed,
                biome,
                isHost: true,
                opponent: foundOpp!,
              });
            }, 600);
          }
        })
        .on('broadcast', { event: 'room_config' }, ({ payload }) => {
          const nextBiome = (payload as { biome?: BiomeId })?.biome;
          if (nextBiome && BIOMES[nextBiome]) {
            setActiveRoom((prev) => (prev ? { ...prev, biome: nextBiome } : prev));
          }
        })
        .on('broadcast', { event: 'duel_start' }, ({ payload }) => {
          const data = payload as {
            roomCode: string;
            seed: string;
            biome: BiomeId;
            hostFighter: PvpFighterInfo;
            guestFighter: PvpFighterInfo;
          };
          if (!data?.seed) return;
          const opp = isHost ? data.guestFighter : data.hostFighter;
          if (!opp) return;
          beginCountdownAndLaunch({
            roomCode: cleanCode,
            seed: data.seed,
            biome: data.biome,
            isHost,
            opponent: opp,
          });
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({ fighter: myFighter });
            setActiveRoom((prev) =>
              prev && prev.status === 'connecting' ? { ...prev, status: 'waiting' } : prev
            );
          }
        });
    },
    [beginCountdownAndLaunch, cleanupQueue, lang, myFighter, myPeerId, showToast]
  );

  const handleCreateRoom = () => {
    joinRoomChannel(generateRoomCode(), true, selectedBiome, false);
  };

  const handleJoinRoom = () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (clean.length !== 6) {
      showToast(
        lang === 'fr' ? 'Entrez un code de 6 caractères.' : 'Enter a 6-character room code.'
      );
      return;
    }
    joinRoomChannel(clean, false, selectedBiome, false);
  };

  const handleChangeRoomBiome = (biome: BiomeId) => {
    if (!activeRoom || !activeRoom.isHost || activeRoom.status === 'countdown') return;
    setActiveRoom((prev) => (prev ? { ...prev, biome } : prev));
    if (roomChannelRef.current) {
      void roomChannelRef.current.send({
        type: 'broadcast',
        event: 'room_config',
        payload: { biome },
      });
    }
  };

  const handleHostLaunch = () => {
    if (!activeRoom || !activeRoom.isHost || !activeRoom.opponent || !roomChannelRef.current) {
      return;
    }
    const seed = generateSeed();
    void roomChannelRef.current.send({
      type: 'broadcast',
      event: 'duel_start',
      payload: {
        roomCode: activeRoom.code,
        seed,
        biome: activeRoom.biome,
        hostFighter: myFighter,
        guestFighter: activeRoom.opponent,
      },
    });
    beginCountdownAndLaunch({
      roomCode: activeRoom.code,
      seed,
      biome: activeRoom.biome,
      isHost: true,
      opponent: activeRoom.opponent,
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

  const handleStartMatchmaking = () => {
    if (!supabase) {
      showToast(lang === 'fr' ? 'Supabase non configuré.' : 'Supabase not configured.');
      return;
    }
    cleanupRoom();
    cleanupQueue();
    setSearchingQueue(true);
    const joinedAt = Date.now();
    let paired = false;

    const qChannel = supabase.channel(`pvp-queue:${lang}`, {
      config: {
        broadcast: { self: false },
        presence: { key: myPeerId },
      },
    });
    queueChannelRef.current = qChannel;

    qChannel
      .on('presence', { event: 'sync' }, () => {
        if (paired) return;
        const state = qChannel.presenceState() as Record<string, QueuePresenceEntry[]>;
        const peers: QueuePresenceEntry[] = [];
        for (const list of Object.values(state)) {
          if (list[0]) peers.push(list[0]);
        }
        setQueueCount(Math.max(1, peers.length));
        if (peers.length >= 2) {
          peers.sort((a, b) => a.joinedAt - b.joinedAt || a.peerId.localeCompare(b.peerId));
          if (peers[0].peerId === myPeerId) {
            paired = true;
            const roomCode = generateRoomCode();
            const seed = generateSeed();
            const biome = BIOME_ORDER[Math.floor(Math.random() * BIOME_ORDER.length)];
            void qChannel.send({
              type: 'broadcast',
              event: 'match_found',
              payload: {
                hostPeerId: peers[0].peerId,
                guestPeerId: peers[1].peerId,
                roomCode,
                seed,
                biome,
              },
            });
            joinRoomChannel(roomCode, true, biome, true, seed);
          }
        }
      })
      .on('broadcast', { event: 'match_found' }, ({ payload }) => {
        if (paired) return;
        const data = payload as {
          hostPeerId: string;
          guestPeerId: string;
          roomCode: string;
          seed: string;
          biome: BiomeId;
        };
        if (data?.guestPeerId === myPeerId) {
          paired = true;
          joinRoomChannel(data.roomCode, false, data.biome, true, data.seed);
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await qChannel.track({ peerId: myPeerId, fighter: myFighter, joinedAt });
        }
      });
  };

  const handleLaunchBot = (difficulty: PvpBotDifficulty) => {
    cleanupQueue();
    cleanupRoom();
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
      channel: null,
    });
  };

  const ClassIcon = (heroClass: HeroClass) =>
    heroClass === 'Berserker' ? Sword : heroClass === 'Tank' ? Shield : Sparkles;

  const wrapperClass = embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14';

  return (
    <div className={wrapperClass}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? 'Arène Temps Réel · 1v1' : 'Real-Time Arena · 1v1'}
        title={lang === 'fr' ? 'Duel 1v1' : '1v1 Duel'}
        subtitle={
          lang === 'fr'
            ? 'Affrontez un autre joueur en direct via Supabase Realtime ou entraînez-vous contre un Duelliste Fantôme.'
            : 'Battle another player live via Supabase Realtime or practice against a Ghost AI Duelist.'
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
              <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                {activeRoom.isHost
                  ? lang === 'fr'
                    ? 'Salon hébergé'
                    : 'Hosted Room'
                  : lang === 'fr'
                  ? 'Salon rejoint'
                  : 'Joined Room'}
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
                  {lang === 'fr' ? 'Copier le code' : 'Copy Code'}
                </button>
              </div>
            </div>
            <button
              onClick={cleanupRoom}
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
                  onClick={() => handleChangeRoomBiome(bid)}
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
                onClick={handleHostLaunch}
                disabled={!activeRoom.opponent || activeRoom.status === 'countdown'}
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
                onClick={handleCreateRoom}
                disabled={!isSupabaseConfigured || searchingQueue}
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
                  onClick={handleJoinRoom}
                  disabled={!isSupabaseConfigured || searchingQueue}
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
                {lang === 'fr' ? 'File Temps Réel' : 'Real-Time Queue'}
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
                  onClick={cleanupQueue}
                  className="rpg-btn-crimson flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase"
                >
                  {lang === 'fr' ? 'Annuler' : 'Cancel'}
                </button>
              ) : (
                <button
                  onClick={handleStartMatchmaking}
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
