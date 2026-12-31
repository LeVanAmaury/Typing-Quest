import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Globe,
  Link2,
  Lock,
  LogOut,
  MessageSquare,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Sword,
  Users,
} from 'lucide-react';
import {
  CLASSES,
  COOP_BOSS_IDS,
  COOP_DIFFICULTIES,
  ENEMIES,
  getCoopClassKit,
} from '../../data/gameData';
import { getWordDifficultyLabel } from '../../data/wordlists';
import { useGameStore } from '../../hooks/useGameStore';
import { coopRoomApi, fetchOpenCoopRooms, openCoopSse } from '../../lib/coopSse';
import { isSupabaseConfigured } from '../../lib/supabase';
import type {
  CoopDifficulty,
  CoopMatchConfig,
  CoopPlayerState,
  CoopRoomRow,
  EnemyId,
  HeroClass,
} from '../../types/game';
import { PageHeader } from './RpgPrimitives';

interface CoopLobbyViewProps {
  embedded?: boolean;
  onStartRaid: (config: CoopMatchConfig) => void;
  autoJoinCode?: string | null;
  onConsumeAutoJoin?: () => void;
}

export function CoopLobbyView({
  embedded,
  onStartRaid,
  autoJoinCode,
  onConsumeAutoJoin,
}: CoopLobbyViewProps) {
  const { user, profile, unlocks, recentCoopRaids, showToast } = useGameStore();
  const lang = profile.preferred_lang;

  const myPeerId = useMemo(
    () => user?.id ?? `guest_${Math.random().toString(36).slice(2, 10)}`,
    [user?.id]
  );

  const myFighter = useMemo(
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
    }),
    [
      myPeerId,
      profile.ascension_level,
      profile.equipped_aura,
      profile.equipped_title,
      profile.equipped_weapon,
      profile.hero_class,
      profile.level,
      profile.username,
      user?.id,
    ]
  );

  const [selectedBoss, setSelectedBoss] = useState<EnemyId>('obsidian_dragon');
  const [selectedDiff, setSelectedDiff] = useState<CoopDifficulty>('normal');
  const [isPublic, setIsPublic] = useState(true);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [openRooms, setOpenRooms] = useState<CoopRoomRow[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatFeed, setChatFeed] = useState<{ id: number; username: string; text: string }[]>([]);
  const autoJoinHandledRef = useRef<string | null>(null);

  const [activeRoom, setActiveRoom] = useState<CoopRoomRow | null>(null);
  const [sseConnected, setSseConnected] = useState(false);

  const sseRef = useRef<{ close: () => void; getLastId: () => number } | null>(null);
  const activeCodeRef = useRef<string | null>(null);
  const launchingRef = useRef(false);

  const loadOpenRooms = useCallback(async () => {
    setLoadingRooms(true);
    const list = await fetchOpenCoopRooms();
    setOpenRooms(list);
    setLoadingRooms(false);
  }, []);

  useEffect(() => {
    void loadOpenRooms();
  }, [loadOpenRooms]);

  const closeRoom = useCallback(
    (notifyServer = false) => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      const code = activeCodeRef.current;
      activeCodeRef.current = null;
      launchingRef.current = false;
      setSseConnected(false);
      setActiveRoom(null);
      if (notifyServer && code) {
        void coopRoomApi({ action: 'leave', code, peerId: myPeerId });
      }
      void loadOpenRooms();
    },
    [loadOpenRooms, myPeerId]
  );

  useEffect(() => {
    return () => {
      if (sseRef.current) {
        sseRef.current.close();
      }
    };
  }, []);

  const enterRaidFromRoom = useCallback(
    (room: CoopRoomRow, lastEventId: number) => {
      if (launchingRef.current) return;
      launchingRef.current = true;
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
      activeCodeRef.current = null;
      onStartRaid({
        roomCode: room.code,
        bossId: ENEMIES[room.boss_id] ? room.boss_id : 'obsidian_dragon',
        difficulty: room.difficulty,
        seed: room.seed || `${Date.now().toString(36)}`,
        lang: room.lang || lang,
        isHost: room.host_peer_id === myPeerId,
        myPeerId,
        bossMaxHp: room.boss_max_hp,
        initialPlayers: room.players,
        initialLastEventId: lastEventId,
      });
    },
    [lang, myPeerId, onStartRaid]
  );

  const attachRoomSse = useCallback(
    (code: string) => {
      if (sseRef.current) sseRef.current.close();
      activeCodeRef.current = code;
      sseRef.current = openCoopSse({
        code,
        peerId: myPeerId,
        sinceId: 0,
        onStatus: setSseConnected,
        onRoomState: (room) => {
          setActiveRoom(room);
          if (room.status === 'active' && !launchingRef.current) {
            enterRaidFromRoom(room, sseRef.current?.getLastId() ?? 0);
          }
        },
        onEvent: (ev) => {
          if (ev.event_type === 'lobby_chat') {
            const p = ev.payload as { username?: string; text?: string };
            if (p?.text) {
              setChatFeed((prev) => [
                ...prev.slice(-2),
                { id: ev.id || Date.now(), username: p.username || 'Allié', text: p.text || '' },
              ]);
            }
          } else if (ev.event_type === 'raid_start') {
            const p = ev.payload as {
              roomCode: string;
              seed: string;
              bossId: EnemyId;
              difficulty: CoopDifficulty;
              bossMaxHp: number;
              players: CoopPlayerState[];
            };
            if (!launchingRef.current && p?.players) {
              launchingRef.current = true;
              if (sseRef.current) {
                sseRef.current.close();
                sseRef.current = null;
              }
              activeCodeRef.current = null;
              onStartRaid({
                roomCode: code,
                bossId: ENEMIES[p.bossId] ? p.bossId : 'obsidian_dragon',
                difficulty: p.difficulty ?? 'normal',
                seed: p.seed,
                lang,
                isHost: p.players[0]?.peerId === myPeerId,
                myPeerId,
                bossMaxHp: p.bossMaxHp,
                initialPlayers: p.players,
                initialLastEventId: ev.id,
              });
            }
          }
        },
        onRoomClosed: () => {
          if (!launchingRef.current) {
            showToast(lang === 'fr' ? 'Le salon a été fermé.' : 'Room closed.');
            closeRoom(false);
          }
        },
      });
    },
    [closeRoom, enterRaidFromRoom, lang, myPeerId, onStartRaid, showToast]
  );

  const handleCreateRoom = async () => {
    if (busy) return;
    setBusy(true);
    const res = await coopRoomApi<{ ok: boolean; room?: CoopRoomRow }>({
      action: 'create',
      peerId: myPeerId,
      fighter: myFighter,
      bossId: selectedBoss,
      difficulty: selectedDiff,
      lang,
      isPublic,
    });
    setBusy(false);
    if (!res.ok || !res.data.room) {
      showToast(lang === 'fr' ? 'Création impossible.' : 'Failed to create room.');
      return;
    }
    setActiveRoom(res.data.room);
    attachRoomSse(res.data.room.code);
  };

  const handleJoinRoom = useCallback(async (codeOverride?: string) => {
    if (busy) return;
    const clean = (codeOverride ?? joinCodeInput).trim().toUpperCase();
    if (clean.length !== 6) {
      showToast(lang === 'fr' ? 'Entrez un code de 6 caractères.' : 'Enter a 6-character code.');
      return;
    }
    setChatFeed([]);
    setBusy(true);
    const res = await coopRoomApi<{ ok: boolean; room?: CoopRoomRow; error?: string }>({
      action: 'join',
      code: clean,
      peerId: myPeerId,
      fighter: myFighter,
    });
    setBusy(false);
    if (!res.ok || !res.data.room) {
      const err = res.data.error;
      if (err === 'ROOM_NOT_FOUND') showToast(lang === 'fr' ? 'Salon introuvable.' : 'Room not found.');
      else if (err === 'ROOM_FULL') showToast(lang === 'fr' ? 'Escouade complète (4/4).' : 'Squad full (4/4).');
      else if (err === 'RAID_ALREADY_STARTED')
        showToast(lang === 'fr' ? 'Le raid a déjà commencé.' : 'Raid already started.');
      else showToast(lang === 'fr' ? 'Impossible de rejoindre.' : 'Could not join.');
      return;
    }
    setActiveRoom(res.data.room);
    attachRoomSse(res.data.room.code);
  }, [attachRoomSse, busy, joinCodeInput, lang, myFighter, myPeerId, showToast]);

  useEffect(() => {
    if (!autoJoinCode || autoJoinHandledRef.current === autoJoinCode) return;
    autoJoinHandledRef.current = autoJoinCode;
    setJoinCodeInput(autoJoinCode);
    void handleJoinRoom(autoJoinCode);
    onConsumeAutoJoin?.();
  }, [autoJoinCode, handleJoinRoom, onConsumeAutoJoin]);

  const handleConfigChange = async (patch: {
    bossId?: EnemyId;
    difficulty?: CoopDifficulty;
    isPublic?: boolean;
  }) => {
    if (!activeRoom || activeRoom.host_peer_id !== myPeerId) return;
    await coopRoomApi({
      action: 'config',
      code: activeRoom.code,
      peerId: myPeerId,
      ...patch,
    });
  };

  const handleStartRaid = async (addAiAlly = false) => {
    if (!activeRoom || activeRoom.host_peer_id !== myPeerId || busy) return;
    setBusy(true);
    const res = await coopRoomApi<{ ok: boolean; room?: CoopRoomRow; eventId?: number }>({
      action: 'start',
      code: activeRoom.code,
      peerId: myPeerId,
      addAiAlly,
    });
    setBusy(false);
    if (!res.ok || !res.data.room) {
      showToast(lang === 'fr' ? 'Impossible de lancer le raid.' : 'Failed to start raid.');
      return;
    }
    enterRaidFromRoom(res.data.room, res.data.eventId ?? 0);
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
    const url = `${window.location.origin}/?coop=${activeRoom.code}`;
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
    await coopRoomApi({
      action: 'chat',
      code: activeRoom.code,
      peerId: myPeerId,
      username: myFighter.username,
      text,
    });
  };

  const ClassIcon = (hc: HeroClass) =>
    hc === 'Berserker' ? Sword : hc === 'Tank' ? Shield : Sparkles;

  const isHost = activeRoom?.host_peer_id === myPeerId;
  const wrapperClass = embedded ? '' : 'mx-auto max-w-6xl px-4 pt-22 pb-24 md:pb-14';

  return (
    <div className={wrapperClass}>
      <PageHeader
        compact={embedded}
        kicker={lang === 'fr' ? 'Escouade 2–4 Joueurs · SSE' : '2–4 Player Squad · SSE'}
        title={lang === 'fr' ? 'Raids Co-op' : 'Co-op Boss Raids'}
        subtitle={
          lang === 'fr'
            ? 'Rassemblez jusqu’à 4 héros face aux Boss colossaux avec synergies de classe et réanimation d’alliés.'
            : 'Gather up to 4 heroes against colossal bosses with class synergies and ally revives.'
        }
      />

      {activeRoom ? (
        <div className="rpg-frame rpg-frame-ornate mb-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                <span>
                  {ENEMIES[activeRoom.boss_id]?.name[lang]} ·{' '}
                  {COOP_DIFFICULTIES[activeRoom.difficulty].name[lang]} ·{' '}
                  {getWordDifficultyLabel(
                    COOP_DIFFICULTIES[activeRoom.difficulty].wordLevel,
                    lang
                  )}
                </span>
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#3fa37a]/40 bg-[#3fa37a]/10 px-1.5 py-0.5 text-[9px] text-[#79d4ac]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      sseConnected ? 'bg-[#5bc496]' : 'bg-[#d9a441] animate-pulse'
                    }`}
                  />
                  SSE {sseConnected ? 'live' : '...'}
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
              onClick={() => closeRoom(true)}
              className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#e06c75]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {lang === 'fr' ? 'Quitter' : 'Leave'}
            </button>
          </div>

          <div className="rpg-divider my-5" />

          {/* 4-Slot Squad Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((slot) => {
              const p = activeRoom.players[slot];
              if (!p) {
                return (
                  <div
                    key={slot}
                    className="flex flex-col items-center justify-center rounded-[6px] border border-dashed border-[#ebe2d0]/18 bg-[#121017]/60 p-5 text-center text-[#9d95a8]"
                  >
                    <Users className="h-5 w-5 opacity-45" />
                    <div className="mt-2 text-xs font-semibold">
                      {lang === 'fr' ? 'Place libre' : 'Open Slot'}
                    </div>
                  </div>
                );
              }
              const Icon = ClassIcon(p.heroClass);
              const kit = getCoopClassKit(p.heroClass);
              return (
                <div
                  key={p.peerId}
                  className={`rpg-card p-4 text-center ${
                    p.peerId === myPeerId ? 'border-[#f0c869]/55' : 'border-[#8b6fd6]/35'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase text-[#d9a441]">
                    {p.peerId === activeRoom.host_peer_id && <Crown className="h-3 w-3" />}
                    <span>{p.peerId === activeRoom.host_peer_id ? (lang === 'fr' ? 'Chef' : 'Host') : (lang === 'fr' ? 'Allié' : 'Ally')}</span>
                  </div>
                  <div className="mx-auto mt-2 flex h-11 w-11 items-center justify-center rounded-[5px] border border-[#d9a441]/35 bg-[#191622] text-[#f0c869]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="font-fantasy mt-2 truncate text-sm font-bold text-[#efe9dc]">
                    {p.username}
                  </div>
                  <div className="text-[11px] text-[#9d95a8]">
                    {CLASSES[p.heroClass].name[lang]} · {lang === 'fr' ? 'Niv.' : 'Lvl'} {p.level}
                  </div>
                  <div className="mt-1.5 text-[10px] font-semibold text-[#b197fc]">
                    {kit.buffLabel[lang]}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Host Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#d9a441]/20 pt-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {COOP_BOSS_IDS.map((bid) => (
                <button
                  key={bid}
                  disabled={!isHost}
                  onClick={() => void handleConfigChange({ bossId: bid })}
                  className={`rounded-[4px] border px-2 py-1 text-[10px] font-semibold transition ${
                    activeRoom.boss_id === bid
                      ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                      : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8]'
                  } disabled:opacity-60`}
                >
                  {ENEMIES[bid].name[lang].split(' ')[0]}
                </button>
              ))}
              <span className="mx-1 h-4 w-px bg-[#ebe2d0]/15" />
              {(['normal', 'heroic', 'mythic'] as CoopDifficulty[]).map((d) => (
                <button
                  key={d}
                  disabled={!isHost}
                  onClick={() => void handleConfigChange({ difficulty: d })}
                  className={`rounded-[4px] border px-2 py-1 text-[10px] font-semibold transition ${
                    activeRoom.difficulty === d
                      ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                      : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8]'
                  } disabled:opacity-60`}
                >
                  {COOP_DIFFICULTIES[d].name[lang]}
                </button>
              ))}
            </div>

            {isHost ? (
              <div className="flex flex-wrap items-center gap-2">
                {activeRoom.players.length < 2 && (
                  <button
                    onClick={() => void handleStartRaid(true)}
                    disabled={busy}
                    className="rpg-btn-ghost inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#79d4ac]"
                  >
                    <Bot className="h-4 w-4" />
                    {lang === 'fr' ? 'Lancer avec Allié IA' : 'Launch w/ AI Ally'}
                  </button>
                )}
                <button
                  onClick={() => void handleStartRaid(false)}
                  disabled={activeRoom.players.length < 2 || busy}
                  className="rpg-btn-gold inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold tracking-wider uppercase"
                >
                  <Skull className="h-4 w-4" />
                  {lang === 'fr'
                    ? `Lancer (${activeRoom.players.length}/4)`
                    : `Launch (${activeRoom.players.length}/4)`}
                </button>
              </div>
            ) : (
              <div className="text-xs font-semibold text-[#9d95a8]">
                {lang === 'fr'
                  ? 'Le chef va lancer le raid...'
                  : 'Waiting for host to launch raid...'}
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
        <div className="mb-6 grid gap-5 lg:grid-cols-2">
          {/* Card 1: Create Squad Raid */}
          <div className="rpg-frame flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
                <Skull className="h-3.5 w-3.5" />
                {lang === 'fr' ? 'Nouvelle Escouade' : 'New Squad'}
              </div>
              <h2 className="font-fantasy mt-1 text-xl font-bold text-[#efe9dc]">
                {lang === 'fr' ? 'Créer un Raid Co-op' : 'Create Co-op Raid'}
              </h2>

              <div className="mt-4">
                <div className="mb-1.5 text-[10px] font-bold tracking-[0.16em] text-[#9d95a8] uppercase">
                  Boss
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {COOP_BOSS_IDS.map((bid) => (
                    <button
                      key={bid}
                      onClick={() => setSelectedBoss(bid)}
                      className={`rounded-[4px] border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        selectedBoss === bid
                          ? 'border-[#f0c869] bg-[#2f2618] text-[#f0c869]'
                          : 'border-[#ebe2d0]/12 bg-[#121017] text-[#9d95a8] hover:text-[#efe9dc]'
                      }`}
                    >
                      {ENEMIES[bid].name[lang]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-1.5">
                  {(['normal', 'heroic', 'mythic'] as CoopDifficulty[]).map((d) => {
                    const mythicLocked = d === 'mythic' && !unlocks.coopMythic;
                    const active = selectedDiff === d && !mythicLocked;
                    return (
                      <button
                        key={d}
                        disabled={mythicLocked}
                        onClick={() => setSelectedDiff(d)}
                        title={
                          mythicLocked
                            ? lang === 'fr'
                              ? 'Débloqué au Prestige ★1'
                              : 'Unlocks at Prestige ★1'
                            : undefined
                        }
                        className={`inline-flex items-center gap-1 rounded-[4px] border px-3 py-1.5 text-[11px] font-bold transition ${
                          mythicLocked
                            ? 'cursor-not-allowed border-[#ebe2d0]/8 bg-[#0e0c12] text-[#6d6678]'
                            : active
                            ? 'border-[#f0c869] bg-[#2f2618]'
                            : 'border-[#ebe2d0]/12 bg-[#121017] opacity-75 hover:opacity-100'
                        }`}
                        style={mythicLocked ? undefined : { color: COOP_DIFFICULTIES[d].color }}
                      >
                        {mythicLocked && <Lock className="h-3 w-3" />}
                        {COOP_DIFFICULTIES[d].name[lang]}
                        {mythicLocked ? ' ★1' : ''}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setIsPublic((v) => !v)}
                  className="rpg-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold"
                >
                  {isPublic ? (
                    <>
                      <Globe className="h-3.5 w-3.5 text-[#5bc496]" /> Public
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5 text-[#d9a441]" /> {lang === 'fr' ? 'Privé' : 'Private'}
                    </>
                  )}
                </button>
              </div>

              <div className="rpg-card mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]">
                <span className="text-[#9d95a8]">
                  {lang === 'fr' ? 'Mots :' : 'Words:'}{' '}
                  <strong style={{ color: COOP_DIFFICULTIES[selectedDiff].color }}>
                    {getWordDifficultyLabel(COOP_DIFFICULTIES[selectedDiff].wordLevel, lang)}
                  </strong>
                </span>
                <span className="font-mono-game text-[10px] text-[#f0c869]">
                  PV ×{COOP_DIFFICULTIES[selectedDiff].hpMult} · Butin ×
                  {COOP_DIFFICULTIES[selectedDiff].rewardMult}
                </span>
              </div>
            </div>

            <button
              onClick={() => void handleCreateRoom()}
              disabled={!isSupabaseConfigured || busy}
              className="rpg-btn-gold mt-5 flex w-full items-center justify-center gap-2 py-2.5 text-xs font-bold tracking-wider uppercase"
            >
              <Users className="h-4 w-4" />
              {lang === 'fr' ? 'Créer le Salon' : 'Create Room'}
            </button>
          </div>

          {/* Card 2: Join Code + Open Public Rooms */}
          <div className="rpg-frame flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-[#b197fc] uppercase">
                    {lang === 'fr' ? 'Rejoindre' : 'Join'}
                  </div>
                  <h2 className="font-fantasy mt-0.5 text-xl font-bold text-[#efe9dc]">
                    {lang === 'fr' ? 'Salons Ouverts' : 'Open Squads'}
                  </h2>
                </div>
                <button
                  onClick={() => void loadOpenRooms()}
                  disabled={loadingRooms}
                  className="rpg-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold"
                >
                  <RefreshCw className={`h-3 w-3 ${loadingRooms ? 'animate-spin' : ''}`} />
                  {lang === 'fr' ? 'Actualiser' : 'Refresh'}
                </button>
              </div>

              <div className="mt-3 flex gap-2">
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
                  disabled={!isSupabaseConfigured || busy}
                  className="rpg-btn-gold shrink-0 px-4 py-2 text-xs font-bold"
                >
                  {lang === 'fr' ? 'Rejoindre' : 'Join'}
                </button>
              </div>

              <div className="rpg-divider my-3" />

              {openRooms.length === 0 ? (
                <div className="py-5 text-center text-xs text-[#9d95a8]">
                  {lang === 'fr'
                    ? 'Aucun salon public ouvert. Créez-en un !'
                    : 'No open public squads right now. Create one!'}
                </div>
              ) : (
                <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                  {openRooms.map((r) => (
                    <div
                      key={r.code}
                      className="rpg-card flex items-center justify-between gap-2 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#efe9dc]">
                          {ENEMIES[r.boss_id]?.name[lang]}{' '}
                          <span
                            className="text-[10px]"
                            style={{ color: COOP_DIFFICULTIES[r.difficulty]?.color }}
                          >
                            {COOP_DIFFICULTIES[r.difficulty]?.name[lang]}
                          </span>
                        </div>
                        <div className="font-mono-game text-[10px] text-[#9d95a8]">
                          {r.code} · {r.players.length}/4
                        </div>
                      </div>
                      <button
                        onClick={() => void handleJoinRoom(r.code)}
                        disabled={busy || r.players.length >= 4}
                        className="rpg-btn-ghost px-3 py-1 text-[11px] font-bold text-[#f0c869]"
                      >
                        {lang === 'fr' ? 'Entrer' : 'Join'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Synergies & Recent Raids */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rpg-frame p-5">
          <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
            {lang === 'fr' ? 'Synergies d’Escouade' : 'Squad Synergies'}
          </div>
          <div className="mt-3 space-y-2.5 text-xs">
            {(['Tank', 'Mage', 'Berserker'] as HeroClass[]).map((hc) => {
              const kit = getCoopClassKit(hc);
              return (
                <div key={hc} className="rpg-card p-2.5">
                  <div className="font-bold text-[#efe9dc]">
                    {CLASSES[hc].name[lang]} ·{' '}
                    <span className="text-[#f0c869]">{kit.buffLabel[lang]}</span>
                  </div>
                  <div className="text-[11px] text-[#9d95a8]">{kit.buffDesc[lang]}</div>
                </div>
              );
            })}
            <p className="text-[11px] text-[#79d4ac]">
              {lang === 'fr'
                ? 'Un allié tombe ? Tapez le mot RANIMER pour le relever à 45% PV !'
                : 'Ally downed? Type REVIVE to bring them back at 45% HP!'}
            </p>
          </div>
        </div>

        <div className="rpg-frame p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-bold tracking-[0.2em] text-[#d9a441] uppercase">
              {lang === 'fr' ? 'Derniers Raids' : 'Recent Raids'}
            </div>
            <span className="font-mono-game text-[10px] text-[#9d95a8]">
              {recentCoopRaids.length}
            </span>
          </div>
          <div className="rpg-divider my-3" />
          {recentCoopRaids.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#9d95a8]">
              {lang === 'fr'
                ? 'Aucun raid terminé pour le moment.'
                : 'No completed raids yet.'}
            </div>
          ) : (
            <div className="space-y-2">
              {recentCoopRaids.slice(0, 6).map((r, i) => (
                <div
                  key={r.id ?? `${r.room_code}-${i}`}
                  className="rpg-card flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div>
                    <span
                      className={`mr-2 font-bold ${
                        r.victory ? 'text-[#5bc496]' : 'text-[#e06c75]'
                      }`}
                    >
                      {r.victory ? (lang === 'fr' ? 'Victoire' : 'Win') : (lang === 'fr' ? 'Défaite' : 'Loss')}
                    </span>
                    <span className="font-semibold text-[#efe9dc]">
                      {ENEMIES[r.boss_id]?.name[lang] ?? r.boss_id}
                    </span>
                    <span className="ml-2 text-[10px] text-[#9d95a8]">
                      MVP: <strong className="text-[#f0c869]">{r.mvp_name}</strong>
                    </span>
                  </div>
                  <div className="font-mono-game text-[10px] text-[#9d95a8]">
                    {r.player_count}J · {r.total_damage} DMG · {r.duration_sec}s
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
