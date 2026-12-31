import {
  cleanCode,
  cleanPeerId,
  generateRoomCode,
  generateSeed,
  json,
  sbFetch,
} from '../_pvpDb.js';

interface CoopPlayerJson {
  peerId: string;
  userId: string | null;
  username: string;
  heroClass: 'Berserker' | 'Tank' | 'Mage';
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
  seenAt: string;
}

interface CoopRoomRow {
  code: string;
  boss_id: string;
  difficulty: 'normal' | 'heroic' | 'mythic';
  lang: 'fr' | 'en';
  is_public: boolean;
  seed: string;
  status: 'waiting' | 'active' | 'victory' | 'defeat';
  host_peer_id: string;
  players: CoopPlayerJson[];
  boss_hp: number;
  boss_max_hp: number;
  started_at: string | null;
  created_at: string;
  updated_at: string;
}

const BOSS_BASE_HP: Record<string, number> = {
  stone_golem: 560,
  number_lich: 680,
  obsidian_dragon: 820,
  frost_archon: 940,
  ink_titan: 1120,
};

const DIFF_MULT: Record<string, number> = {
  normal: 1.2,
  heroic: 1.95,
  mythic: 2.95,
};

function cleanBossId(raw: unknown): string {
  return typeof raw === 'string' && raw in BOSS_BASE_HP ? raw : 'obsidian_dragon';
}

function cleanDiff(raw: unknown): 'normal' | 'heroic' | 'mythic' {
  if (raw === 'heroic' || raw === 'mythic') return raw;
  return 'normal';
}

function calcBossMaxHp(bossId: string, difficulty: string, playerCount: number): number {
  const base = BOSS_BASE_HP[bossId] ?? 680;
  const dm = DIFF_MULT[difficulty] ?? 1.0;
  const count = Math.max(2, Math.min(4, playerCount));
  return Math.round(base * 2.4 * dm * (0.7 + 0.45 * count));
}

function classMaxHp(heroClass: string): number {
  if (heroClass === 'Tank') return 360;
  if (heroClass === 'Mage') return 290;
  return 270;
}

function classInitShield(heroClass: string): number {
  return heroClass === 'Tank' ? 35 : 0;
}

function normalizePlayer(
  raw: Record<string, unknown>,
  nowIso: string
): CoopPlayerJson {
  const hc = raw.heroClass === 'Tank' || raw.heroClass === 'Mage' ? raw.heroClass : 'Berserker';
  const mhp = classMaxHp(hc);
  return {
    peerId: cleanPeerId(raw.peerId),
    userId: typeof raw.userId === 'string' ? raw.userId : null,
    username: typeof raw.username === 'string' ? raw.username.slice(0, 32) : 'Héros',
    heroClass: hc,
    level: typeof raw.level === 'number' ? raw.level : 1,
    ascensionLevel: typeof raw.ascensionLevel === 'number' ? raw.ascensionLevel : 0,
    weaponKey: typeof raw.weaponKey === 'string' ? raw.weaponKey : 'starter',
    auraKey: typeof raw.auraKey === 'string' ? raw.auraKey : 'aura_none',
    title: typeof raw.title === 'string' ? raw.title : null,
    isBot: Boolean(raw.isBot),
    hp: mhp,
    maxHp: mhp,
    shield: classInitShield(hc),
    alive: true,
    damageDealt: 0,
    wpm: 0,
    spellsCast: 0,
    seenAt: nowIso,
  };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const langParam = url.searchParams.get('lang');
    const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const langFilter = langParam === 'fr' || langParam === 'en' ? `&lang=eq.${langParam}` : '';
    const res = await sbFetch<CoopRoomRow[]>(
      `coop_rooms?status=eq.waiting&is_public=eq.true${langFilter}&updated_at=gte.${encodeURIComponent(
        cutoff
      )}&order=updated_at.desc&limit=12`
    );
    if (!res.ok) {
      console.error('[coop/room GET]', res.error);
      return json({ ok: false, error: 'LIST_FAILED', rooms: [] }, 500);
    }
    return json({ ok: true, rooms: res.data ?? [] });
  } catch (err) {
    console.error('[coop/room GET]', err);
    return json({ ok: false, error: 'SERVER_ERROR', rooms: [] }, 500);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const nowIso = new Date().toISOString();

    if (action === 'create') {
      const peerId = cleanPeerId(body.peerId);
      const fighterRaw = body.fighter as Record<string, unknown> | undefined;
      if (peerId.length < 4 || !fighterRaw || typeof fighterRaw !== 'object') {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const bossId = cleanBossId(body.bossId);
      const difficulty = cleanDiff(body.difficulty);
      const lang = body.lang === 'en' ? 'en' : 'fr';
      const isPublic = body.isPublic !== false;

      // Best-effort cleanup of stale rooms (> 2 hours)
      const staleCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      void sbFetch(`coop_rooms?updated_at=lt.${encodeURIComponent(staleCutoff)}`, {
        method: 'DELETE',
      });

      const initialPlayer = normalizePlayer({ ...fighterRaw, peerId }, nowIso);
      const previewHp = calcBossMaxHp(bossId, difficulty, 2);

      let lastError = 'CREATE_FAILED';
      for (let attempt = 0; attempt < 4; attempt++) {
        const code = generateRoomCode();
        const seed = generateSeed();
        const res = await sbFetch<CoopRoomRow[]>('coop_rooms', {
          method: 'POST',
          prefer: 'return=representation',
          body: JSON.stringify({
            code,
            boss_id: bossId,
            difficulty,
            lang,
            is_public: isPublic,
            seed,
            status: 'waiting',
            host_peer_id: peerId,
            players: [initialPlayer],
            boss_hp: previewHp,
            boss_max_hp: previewHp,
            updated_at: nowIso,
          }),
        });
        if (res.ok && res.data?.[0]) {
          return json({ ok: true, room: res.data[0] });
        }
        lastError = res.error || 'CREATE_FAILED';
        if (res.status !== 409) break;
      }
      console.error('[coop/room create]', lastError);
      return json({ ok: false, error: lastError }, 500);
    }

    if (action === 'join') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const fighterRaw = body.fighter as Record<string, unknown> | undefined;
      if (code.length !== 6 || peerId.length < 4 || !fighterRaw || typeof fighterRaw !== 'object') {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }

      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }
      if (room.status !== 'waiting') {
        return json({ ok: false, error: 'RAID_ALREADY_STARTED' }, 409);
      }

      const players = Array.isArray(room.players) ? [...room.players] : [];
      const existingIdx = players.findIndex((p) => p.peerId === peerId);
      const normalized = normalizePlayer({ ...fighterRaw, peerId }, nowIso);
      if (existingIdx >= 0) {
        players[existingIdx] = normalized;
      } else {
        if (players.length >= 4) {
          return json({ ok: false, error: 'ROOM_FULL' }, 409);
        }
        players.push(normalized);
      }

      const previewHp = calcBossMaxHp(room.boss_id, room.difficulty, players.length);
      const upd = await sbFetch<CoopRoomRow[]>(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: JSON.stringify({
          players,
          boss_hp: previewHp,
          boss_max_hp: previewHp,
          updated_at: nowIso,
        }),
      });
      if (!upd.ok || !upd.data?.[0]) {
        console.error('[coop/room join]', upd.error);
        return json({ ok: false, error: 'JOIN_FAILED' }, 500);
      }
      return json({ ok: true, room: upd.data[0] });
    }

    if (action === 'config') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room || room.host_peer_id !== peerId) {
        return json({ ok: false, error: 'NOT_HOST' }, 403);
      }
      const bossId = body.bossId ? cleanBossId(body.bossId) : room.boss_id;
      const difficulty = body.difficulty ? cleanDiff(body.difficulty) : room.difficulty;
      const isPublic = typeof body.isPublic === 'boolean' ? body.isPublic : room.is_public;
      const previewHp = calcBossMaxHp(bossId, difficulty, Math.max(2, room.players.length));

      await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: JSON.stringify({
          boss_id: bossId,
          difficulty,
          is_public: isPublic,
          boss_hp: previewHp,
          boss_max_hp: previewHp,
          updated_at: nowIso,
        }),
      });
      await sbFetch('coop_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'room_config',
          payload: { bossId, difficulty, isPublic },
        }),
      });
      return json({ ok: true });
    }

    if (action === 'start') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const addAiAlly = Boolean(body.addAiAlly);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }
      if (room.host_peer_id !== peerId) {
        return json({ ok: false, error: 'NOT_HOST' }, 403);
      }

      const players = (Array.isArray(room.players) ? room.players : []).map((p) =>
        normalizePlayer(p as unknown as Record<string, unknown>, nowIso)
      );

      if (players.length === 1 && addAiAlly) {
        players.push(
          normalizePlayer(
            {
              peerId: 'ai_ally_1',
              userId: null,
              username: room.lang === 'fr' ? 'Sentinelle Runique' : 'Runic Sentinel',
              heroClass: 'Tank',
              level: 12,
              ascensionLevel: 0,
              weaponKey: 'weapon_astral',
              auraKey: 'aura_emerald',
              title: null,
              isBot: true,
            },
            nowIso
          )
        );
      }

      if (players.length < 2) {
        return json({ ok: false, error: 'NEED_MORE_PLAYERS' }, 409);
      }

      const bossMaxHp = calcBossMaxHp(room.boss_id, room.difficulty, players.length);
      const seed = generateSeed();

      const upd = await sbFetch<CoopRoomRow[]>(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: JSON.stringify({
          status: 'active',
          seed,
          players,
          boss_hp: bossMaxHp,
          boss_max_hp: bossMaxHp,
          started_at: nowIso,
          updated_at: nowIso,
        }),
      });
      if (!upd.ok || !upd.data?.[0]) {
        console.error('[coop/room start]', upd.error);
        return json({ ok: false, error: 'START_FAILED' }, 500);
      }

      const ev = await sbFetch<{ id: number }[]>('coop_events', {
        method: 'POST',
        prefer: 'return=representation',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'raid_start',
          payload: {
            roomCode: code,
            seed,
            bossId: room.boss_id,
            difficulty: room.difficulty,
            bossMaxHp,
            players,
          },
        }),
      });

      return json({
        ok: true,
        room: upd.data[0],
        eventId: ev.data?.[0]?.id ?? 0,
      });
    }

    if (action === 'hit') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const dmg = Math.max(1, Math.min(320, Math.round(Number(body.dmg) || 1)));
      const wpm = Math.max(0, Math.min(240, Math.round(Number(body.wpm) || 0)));
      const isCrit = Boolean(body.isCrit);
      const isSpell = Boolean(body.isSpell);
      const teamBuff =
        body.teamBuff === 'team_shield' ||
        body.teamBuff === 'team_freeze' ||
        body.teamBuff === 'team_fury'
          ? body.teamBuff
          : null;

      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }

      const rpcRes = await sbFetch<
        { new_boss_hp: number; new_status: string; updated_players: CoopPlayerJson[] }[]
      >('rpc/apply_coop_boss_hit', {
        method: 'POST',
        body: JSON.stringify({
          p_code: code,
          p_peer_id: peerId,
          p_dmg: dmg,
          p_wpm: wpm,
          p_is_spell: isSpell,
        }),
      });
      if (!rpcRes.ok) {
        console.error('[coop/room hit rpc]', rpcRes.error);
        return json({ ok: false, error: 'HIT_FAILED' }, 500);
      }
      const row = rpcRes.data?.[0];
      if (!row) {
        return json({ ok: true, bossHp: 0, status: 'ended' });
      }

      await sbFetch('coop_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'boss_hit',
          payload: {
            senderPeerId: peerId,
            dmg,
            isCrit,
            isSpell,
            wpm,
            bossHp: row.new_boss_hp,
          },
        }),
      });

      if (teamBuff) {
        await sbFetch('coop_events', {
          method: 'POST',
          prefer: 'return=minimal',
          body: JSON.stringify({
            room_code: code,
            sender_peer_id: peerId,
            event_type: 'team_buff',
            payload: { senderPeerId: peerId, buff: teamBuff },
          }),
        });
      }

      if (row.new_status === 'victory') {
        await sbFetch('coop_events', {
          method: 'POST',
          prefer: 'return=minimal',
          body: JSON.stringify({
            room_code: code,
            sender_peer_id: peerId,
            event_type: 'raid_end',
            payload: { victory: true, players: row.updated_players },
          }),
        });
      }

      return json({
        ok: true,
        bossHp: row.new_boss_hp,
        status: row.new_status,
        players: row.updated_players,
      });
    }

    if (action === 'state') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room || room.status !== 'active') {
        return json({ ok: true });
      }
      const nextHp = Math.max(0, Math.round(Number(body.hp) || 0));
      const nextShield = Math.max(0, Math.round(Number(body.shield) || 0));
      const nextAlive = Boolean(body.alive) && nextHp > 0;
      const nextWpm = Math.max(0, Math.min(240, Math.round(Number(body.wpm) || 0)));

      const nextPlayers = room.players.map((p) =>
        p.peerId === peerId
          ? { ...p, hp: nextHp, shield: nextShield, alive: nextAlive, wpm: nextWpm, seenAt: nowIso }
          : p
      );
      const allDown = nextPlayers.length > 0 && nextPlayers.every((p) => !p.alive);

      await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: JSON.stringify({
          players: nextPlayers,
          status: allDown ? 'defeat' : room.status,
          updated_at: nowIso,
        }),
      });

      await sbFetch('coop_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'player_state',
          payload: {
            senderPeerId: peerId,
            hp: nextHp,
            shield: nextShield,
            alive: nextAlive,
            wpm: nextWpm,
          },
        }),
      });

      if (allDown) {
        await sbFetch('coop_events', {
          method: 'POST',
          prefer: 'return=minimal',
          body: JSON.stringify({
            room_code: code,
            sender_peer_id: peerId,
            event_type: 'raid_end',
            payload: { victory: false, players: nextPlayers },
          }),
        });
      }

      return json({ ok: true, allDown });
    }

    if (action === 'revive') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const targetPeerId = cleanPeerId(body.targetPeerId);
      if (code.length !== 6 || peerId.length < 4 || targetPeerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room || room.status !== 'active') {
        return json({ ok: true });
      }
      let revivedHp = 0;
      const nextPlayers = room.players.map((p) => {
        if (p.peerId === targetPeerId) {
          revivedHp = Math.round((p.maxHp || 280) * 0.45);
          return { ...p, alive: true, hp: revivedHp, seenAt: nowIso };
        }
        return p;
      });
      await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: JSON.stringify({ players: nextPlayers, updated_at: nowIso }),
      });
      await sbFetch('coop_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'player_revive',
          payload: { reviverPeerId: peerId, targetPeerId, hp: revivedHp },
        }),
      });
      return json({ ok: true, hp: revivedHp });
    }

    if (action === 'chat') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const username = typeof body.username === 'string' ? body.username.slice(0, 32) : 'Héros';
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 80) : '';
      if (code.length !== 6 || peerId.length < 4 || !text) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      await sbFetch('coop_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'lobby_chat',
          payload: { username, text },
        }),
      });
      return json({ ok: true });
    }

    if (action === 'rematch') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }
      if (room.status === 'waiting') {
        return json({ ok: true, room });
      }
      const humans = room.players
        .filter((p) => !p.isBot)
        .map((p) => {
          const mhp = classMaxHp(p.heroClass);
          return {
            ...p,
            hp: mhp,
            maxHp: mhp,
            shield: classInitShield(p.heroClass),
            alive: true,
            damageDealt: 0,
            wpm: 0,
            spellsCast: 0,
            seenAt: nowIso,
          };
        });
      const previewHp = calcBossMaxHp(
        room.boss_id,
        room.difficulty,
        Math.max(2, humans.length)
      );
      const seed = generateSeed();
      const upd = await sbFetch<CoopRoomRow[]>(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: JSON.stringify({
          status: 'waiting',
          seed,
          players: humans,
          boss_hp: previewHp,
          boss_max_hp: previewHp,
          updated_at: nowIso,
        }),
      });
      return json({ ok: true, room: upd.data?.[0] ?? room });
    }

    if (action === 'leave') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) return json({ ok: true });

      const fetchRes = await sbFetch<CoopRoomRow[]>(
        `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) return json({ ok: true });

      if (room.status === 'waiting') {
        const remaining = room.players.filter((p) => p.peerId !== peerId);
        if (remaining.length === 0) {
          await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
            method: 'DELETE',
            prefer: 'return=minimal',
          });
        } else {
          const nextHost =
            room.host_peer_id === peerId
              ? remaining.find((p) => !p.isBot)?.peerId ?? remaining[0].peerId
              : room.host_peer_id;
          const previewHp = calcBossMaxHp(
            room.boss_id,
            room.difficulty,
            Math.max(2, remaining.length)
          );
          await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
            method: 'PATCH',
            prefer: 'return=minimal',
            body: JSON.stringify({
              host_peer_id: nextHost,
              players: remaining,
              boss_hp: previewHp,
              boss_max_hp: previewHp,
              updated_at: nowIso,
            }),
          });
        }
      } else if (room.status === 'active') {
        const nextPlayers = room.players.map((p) =>
          p.peerId === peerId ? { ...p, alive: false, hp: 0, seenAt: nowIso } : p
        );
        const humansAlive = nextPlayers.some((p) => !p.isBot && p.alive);
        await sbFetch(`coop_rooms?code=eq.${encodeURIComponent(code)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({
            players: nextPlayers,
            status: humansAlive ? 'active' : 'defeat',
            updated_at: nowIso,
          }),
        });
        await sbFetch('coop_events', {
          method: 'POST',
          prefer: 'return=minimal',
          body: JSON.stringify({
            room_code: code,
            sender_peer_id: peerId,
            event_type: 'player_state',
            payload: { senderPeerId: peerId, hp: 0, shield: 0, alive: false, wpm: 0 },
          }),
        });
        if (!humansAlive) {
          await sbFetch('coop_events', {
            method: 'POST',
            prefer: 'return=minimal',
            body: JSON.stringify({
              room_code: code,
              sender_peer_id: peerId,
              event_type: 'raid_end',
              payload: { victory: false, players: nextPlayers },
            }),
          });
        }
      }
      return json({ ok: true });
    }

    return json({ ok: false, error: 'UNKNOWN_ACTION' }, 400);
  } catch (err) {
    console.error('[coop/room POST]', err);
    return json({ ok: false, error: 'SERVER_ERROR' }, 500);
  }
}
