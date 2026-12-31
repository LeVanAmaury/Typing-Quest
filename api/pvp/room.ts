import {
  cleanBiome,
  cleanCode,
  cleanPeerId,
  generateRoomCode,
  generateSeed,
  json,
  sbFetch,
} from '../_pvpDb.js';

interface PvpRoomRow {
  code: string;
  biome: string;
  lang: string;
  seed: string;
  status: string;
  host_peer_id: string;
  host_fighter: Record<string, unknown>;
  guest_peer_id: string | null;
  guest_fighter: Record<string, unknown> | null;
  host_seen_at: string;
  guest_seen_at: string | null;
  created_at: string;
  updated_at: string;
}

const ALLOWED_CLIENT_EVENTS = new Set([
  'duel_hit',
  'duel_curse',
  'duel_hp',
  'duel_ko',
  'duel_forfeit',
  'lobby_chat',
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const nowIso = new Date().toISOString();

    if (action === 'create') {
      const peerId = cleanPeerId(body.peerId);
      const fighter = body.fighter;
      const biome = cleanBiome(body.biome);
      const lang = body.lang === 'en' ? 'en' : 'fr';
      if (peerId.length < 4 || !fighter || typeof fighter !== 'object') {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }

      // Best-effort cleanup of stale rooms (> 2 hours)
      const staleCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
      void sbFetch(`pvp_rooms?updated_at=lt.${encodeURIComponent(staleCutoff)}`, {
        method: 'DELETE',
      });

      let lastError = 'CREATE_FAILED';
      for (let attempt = 0; attempt < 4; attempt++) {
        const code = generateRoomCode();
        const seed = generateSeed();
        const res = await sbFetch<PvpRoomRow[]>('pvp_rooms', {
          method: 'POST',
          prefer: 'return=representation',
          body: JSON.stringify({
            code,
            biome,
            lang,
            seed,
            status: 'waiting',
            host_peer_id: peerId,
            host_fighter: fighter,
            host_seen_at: nowIso,
            updated_at: nowIso,
          }),
        });
        if (res.ok && res.data && res.data[0]) {
          return json({ ok: true, room: res.data[0] });
        }
        lastError = res.error || 'CREATE_FAILED';
        if (res.status !== 409) break;
      }
      console.error('[pvp/room create]', lastError);
      return json({ ok: false, error: lastError }, 500);
    }

    if (action === 'join') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const fighter = body.fighter;
      if (code.length !== 6 || peerId.length < 4 || !fighter || typeof fighter !== 'object') {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }

      const fetchRes = await sbFetch<PvpRoomRow[]>(
        `pvp_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      if (!fetchRes.ok) {
        console.error('[pvp/room join fetch]', fetchRes.error);
        return json({ ok: false, error: 'DB_ERROR' }, 500);
      }
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }

      if (room.host_peer_id === peerId) {
        const upd = await sbFetch<PvpRoomRow[]>(
          `pvp_rooms?code=eq.${encodeURIComponent(code)}`,
          {
            method: 'PATCH',
            prefer: 'return=representation',
            body: JSON.stringify({ host_seen_at: nowIso, updated_at: nowIso }),
          }
        );
        return json({ ok: true, room: upd.data?.[0] ?? room, isHost: true });
      }

      if (room.guest_peer_id && room.guest_peer_id !== peerId) {
        const seenMs = room.guest_seen_at ? new Date(room.guest_seen_at).getTime() : 0;
        const isFresh = Date.now() - seenMs < 25000;
        if (isFresh && room.status !== 'finished') {
          return json({ ok: false, error: 'ROOM_FULL' }, 409);
        }
      }

      const upd = await sbFetch<PvpRoomRow[]>(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: JSON.stringify({
          guest_peer_id: peerId,
          guest_fighter: fighter,
          guest_seen_at: nowIso,
          updated_at: nowIso,
        }),
      });
      if (!upd.ok || !upd.data?.[0]) {
        console.error('[pvp/room join update]', upd.error);
        return json({ ok: false, error: 'JOIN_FAILED' }, 500);
      }
      return json({ ok: true, room: upd.data[0], isHost: false });
    }

    if (action === 'config') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const biome = cleanBiome(body.biome);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const upd = await sbFetch(
        `pvp_rooms?code=eq.${encodeURIComponent(code)}&host_peer_id=eq.${encodeURIComponent(peerId)}`,
        {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({ biome, updated_at: nowIso }),
        }
      );
      if (!upd.ok) {
        console.error('[pvp/room config]', upd.error);
        return json({ ok: false, error: 'CONFIG_FAILED' }, 500);
      }
      await sbFetch('pvp_events', {
        method: 'POST',
        prefer: 'return=minimal',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'room_config',
          payload: { biome },
        }),
      });
      return json({ ok: true });
    }

    if (action === 'start') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<PvpRoomRow[]>(
        `pvp_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }
      if (room.host_peer_id !== peerId) {
        return json({ ok: false, error: 'NOT_HOST' }, 403);
      }
      if (!room.guest_fighter) {
        return json({ ok: false, error: 'NO_OPPONENT' }, 409);
      }
      const nextBiome = body.biome ? cleanBiome(body.biome) : room.biome;
      const seed = generateSeed();
      const upd = await sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=minimal',
        body: JSON.stringify({
          status: 'active',
          seed,
          biome: nextBiome,
          host_seen_at: nowIso,
          updated_at: nowIso,
        }),
      });
      if (!upd.ok) {
        console.error('[pvp/room start]', upd.error);
        return json({ ok: false, error: 'START_FAILED' }, 500);
      }
      const ev = await sbFetch<{ id: number }[]>('pvp_events', {
        method: 'POST',
        prefer: 'return=representation',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: 'duel_start',
          payload: {
            roomCode: code,
            seed,
            biome: nextBiome,
            hostFighter: room.host_fighter,
            guestFighter: room.guest_fighter,
          },
        }),
      });
      return json({
        ok: true,
        seed,
        biome: nextBiome,
        eventId: ev.data?.[0]?.id ?? 0,
      });
    }

    if (action === 'event') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      const eventType = typeof body.eventType === 'string' ? body.eventType : '';
      const payload =
        body.payload && typeof body.payload === 'object'
          ? (body.payload as Record<string, unknown>)
          : {};
      if (code.length !== 6 || peerId.length < 4 || !ALLOWED_CLIENT_EVENTS.has(eventType)) {
        return json({ ok: false, error: 'INVALID_EVENT' }, 400);
      }
      const ev = await sbFetch<{ id: number }[]>('pvp_events', {
        method: 'POST',
        prefer: 'return=representation',
        body: JSON.stringify({
          room_code: code,
          sender_peer_id: peerId,
          event_type: eventType,
          payload,
        }),
      });
      if (!ev.ok) {
        console.error('[pvp/room event]', ev.error);
        return json({ ok: false, error: 'EVENT_FAILED' }, 500);
      }
      if (eventType === 'duel_ko' || eventType === 'duel_forfeit') {
        void sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({ status: 'finished', updated_at: nowIso }),
        });
      }
      return json({ ok: true, id: ev.data?.[0]?.id ?? 0 });
    }

    if (action === 'rematch') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }
      const fetchRes = await sbFetch<PvpRoomRow[]>(
        `pvp_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: false, error: 'ROOM_NOT_FOUND' }, 404);
      }
      if (room.status === 'waiting') {
        return json({ ok: true, room });
      }
      const seed = generateSeed();
      const upd = await sbFetch<PvpRoomRow[]>(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
        method: 'PATCH',
        prefer: 'return=representation',
        body: JSON.stringify({
          status: 'waiting',
          seed,
          updated_at: nowIso,
        }),
      });
      return json({ ok: true, room: upd.data?.[0] ?? { ...room, status: 'waiting', seed } });
    }

    if (action === 'leave') {
      const code = cleanCode(body.code);
      const peerId = cleanPeerId(body.peerId);
      if (code.length !== 6 || peerId.length < 4) {
        return json({ ok: true });
      }
      const fetchRes = await sbFetch<PvpRoomRow[]>(
        `pvp_rooms?code=eq.${encodeURIComponent(code)}&select=*`
      );
      const room = fetchRes.data?.[0];
      if (!room) {
        return json({ ok: true });
      }
      if (room.status === 'active') {
        await sbFetch('pvp_events', {
          method: 'POST',
          prefer: 'return=minimal',
          body: JSON.stringify({
            room_code: code,
            sender_peer_id: peerId,
            event_type: 'duel_forfeit',
            payload: { senderPeerId: peerId, wpm: typeof body.wpm === 'number' ? body.wpm : 0 },
          }),
        });
        await sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({ status: 'finished', updated_at: nowIso }),
        });
      } else if (room.host_peer_id === peerId) {
        await sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
          method: 'DELETE',
          prefer: 'return=minimal',
        });
      } else if (room.guest_peer_id === peerId) {
        await sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({
            guest_peer_id: null,
            guest_fighter: null,
            guest_seen_at: null,
            updated_at: nowIso,
          }),
        });
      }
      return json({ ok: true });
    }

    return json({ ok: false, error: 'UNKNOWN_ACTION' }, 400);
  } catch (err) {
    console.error('[pvp/room]', err);
    return json({ ok: false, error: 'SERVER_ERROR' }, 500);
  }
}
