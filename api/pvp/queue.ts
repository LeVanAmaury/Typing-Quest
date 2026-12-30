import {
  BIOME_LIST,
  cleanPeerId,
  generateRoomCode,
  generateSeed,
  json,
  sbFetch,
} from '../_pvpDb.js';

interface PvpQueueRow {
  peer_id: string;
  lang: 'fr' | 'en';
  fighter: Record<string, unknown>;
  matched_room_code: string | null;
  matched_role: string | null;
  matched_biome: string | null;
  matched_seed: string | null;
  heartbeat_at: string;
  created_at: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const peerId = cleanPeerId(body.peerId);
    const nowIso = new Date().toISOString();

    if (action === 'leave') {
      if (peerId.length >= 4) {
        await sbFetch(`pvp_queue?peer_id=eq.${encodeURIComponent(peerId)}`, {
          method: 'DELETE',
          prefer: 'return=minimal',
        });
      }
      return json({ ok: true });
    }

    if (action === 'join') {
      const lang = body.lang === 'en' ? 'en' : 'fr';
      const fighter = body.fighter;
      if (peerId.length < 4 || !fighter || typeof fighter !== 'object') {
        return json({ ok: false, error: 'INVALID_REQUEST' }, 400);
      }

      const staleCutoff = new Date(Date.now() - 25000).toISOString();
      await sbFetch(`pvp_queue?heartbeat_at=lt.${encodeURIComponent(staleCutoff)}`, {
        method: 'DELETE',
        prefer: 'return=minimal',
      });

      const upsertRes = await sbFetch('pvp_queue?on_conflict=peer_id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=representation',
        body: JSON.stringify({
          peer_id: peerId,
          lang,
          fighter,
          matched_room_code: null,
          matched_role: null,
          matched_biome: null,
          matched_seed: null,
          heartbeat_at: nowIso,
        }),
      });
      if (!upsertRes.ok) {
        console.error('[pvp/queue upsert]', upsertRes.error);
        return json({ ok: false, error: 'QUEUE_JOIN_FAILED' }, 500);
      }

      const listRes = await sbFetch<PvpQueueRow[]>(
        `pvp_queue?lang=eq.${lang}&matched_room_code=is.null&heartbeat_at=gte.${encodeURIComponent(
          staleCutoff
        )}&order=created_at.asc,peer_id.asc&limit=10`
      );
      if (!listRes.ok) {
        console.error('[pvp/queue list]', listRes.error);
        return json({ ok: false, error: 'QUEUE_LIST_FAILED' }, 500);
      }

      const waiting = listRes.data ?? [];
      const other = waiting.find((row) => row.peer_id !== peerId);

      if (other) {
        const roomCode = generateRoomCode();
        const seed = generateSeed();
        const biome = BIOME_LIST[Math.floor(Math.random() * BIOME_LIST.length)];

        const roomRes = await sbFetch('pvp_rooms', {
          method: 'POST',
          prefer: 'return=representation',
          body: JSON.stringify({
            code: roomCode,
            biome,
            lang,
            seed,
            status: 'active',
            host_peer_id: other.peer_id,
            host_fighter: other.fighter,
            guest_peer_id: peerId,
            guest_fighter: fighter,
            host_seen_at: nowIso,
            guest_seen_at: nowIso,
            updated_at: nowIso,
          }),
        });
        if (!roomRes.ok) {
          console.error('[pvp/queue create room]', roomRes.error);
          return json({ ok: false, error: 'MATCH_ROOM_FAILED' }, 500);
        }

        const evRes = await sbFetch<{ id: number }[]>('pvp_events', {
          method: 'POST',
          prefer: 'return=representation',
          body: JSON.stringify({
            room_code: roomCode,
            sender_peer_id: other.peer_id,
            event_type: 'duel_start',
            payload: {
              roomCode,
              seed,
              biome,
              hostFighter: other.fighter,
              guestFighter: fighter,
            },
          }),
        });

        await sbFetch(`pvp_queue?peer_id=eq.${encodeURIComponent(other.peer_id)}`, {
          method: 'PATCH',
          prefer: 'return=minimal',
          body: JSON.stringify({
            matched_room_code: roomCode,
            matched_role: 'host',
            matched_biome: biome,
            matched_seed: seed,
            heartbeat_at: nowIso,
          }),
        });

        await sbFetch(`pvp_queue?peer_id=eq.${encodeURIComponent(peerId)}`, {
          method: 'DELETE',
          prefer: 'return=minimal',
        });

        return json({
          ok: true,
          matched: true,
          roomCode,
          isHost: false,
          biome,
          seed,
          opponent: other.fighter,
          eventId: evRes.data?.[0]?.id ?? 0,
        });
      }

      return json({
        ok: true,
        matched: false,
        queueCount: Math.max(1, waiting.length),
      });
    }

    return json({ ok: false, error: 'UNKNOWN_ACTION' }, 400);
  } catch (err) {
    console.error('[pvp/queue]', err);
    return json({ ok: false, error: 'SERVER_ERROR' }, 500);
  }
}
