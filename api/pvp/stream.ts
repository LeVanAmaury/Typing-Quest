import { cleanCode, cleanPeerId, sbFetch } from '../_pvpDb.js';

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
  updated_at: string;
}

interface PvpEventRow {
  id: number;
  room_code: string;
  sender_peer_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

interface PvpQueueRow {
  peer_id: string;
  lang: string;
  fighter: Record<string, unknown>;
  matched_room_code: string | null;
  matched_role: string | null;
  matched_biome: string | null;
  matched_seed: string | null;
  heartbeat_at: string;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get('mode') || '';
  const peerId = cleanPeerId(url.searchParams.get('peerId'));
  const code = cleanCode(url.searchParams.get('code'));
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'fr';
  const initialLastId = Math.max(0, Number(url.searchParams.get('sinceId') || 0) || 0);

  if (peerId.length < 4 || (mode !== 'room' && mode !== 'queue')) {
    return Response.json({ ok: false, error: 'INVALID_STREAM_PARAMS' }, { status: 400 });
  }
  if (mode === 'room' && code.length !== 6) {
    return Response.json({ ok: false, error: 'INVALID_ROOM_CODE' }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const maxDurationMs = 45000;
  const startedAt = Date.now();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (chunk: string) => {
        if (closed || request.signal.aborted) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };
      const finish = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      request.signal.addEventListener('abort', () => {
        closed = true;
      });

      // Flush SSE preamble immediately
      send(': connected\n\n');

      try {
        if (mode === 'room') {
          let lastId = initialLastId;
          let lastRoomSig = '';
          let lastHeartbeatMs = 0;
          let lastKeepaliveMs = Date.now();
          let roomCheckTick = 0;
          let roomStatus = 'waiting';

          while (!closed && !request.signal.aborted && Date.now() - startedAt < maxDurationMs) {
            const now = Date.now();

            // Check room state on tick 0 and every 2nd tick
            if (roomCheckTick % 2 === 0) {
              const roomRes = await sbFetch<PvpRoomRow[]>(
                `pvp_rooms?code=eq.${encodeURIComponent(code)}&select=*`
              );
              if (roomRes.ok) {
                const room = roomRes.data?.[0];
                if (!room) {
                  send('event: room_closed\ndata: {}\n\n');
                  break;
                }
                roomStatus = room.status;
                const sig = `${room.status}|${room.biome}|${room.host_peer_id}|${room.guest_peer_id ?? ''}|${room.seed}`;
                if (sig !== lastRoomSig) {
                  lastRoomSig = sig;
                  send(`event: room_state\ndata: ${JSON.stringify(room)}\n\n`);
                }

                // Heartbeat own presence every 3s
                if (now - lastHeartbeatMs >= 3000) {
                  lastHeartbeatMs = now;
                  const nowIso = new Date(now).toISOString();
                  if (room.host_peer_id === peerId) {
                    void sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
                      method: 'PATCH',
                      prefer: 'return=minimal',
                      body: JSON.stringify({ host_seen_at: nowIso }),
                    });
                  } else if (room.guest_peer_id === peerId) {
                    void sbFetch(`pvp_rooms?code=eq.${encodeURIComponent(code)}`, {
                      method: 'PATCH',
                      prefer: 'return=minimal',
                      body: JSON.stringify({ guest_seen_at: nowIso }),
                    });
                  }
                }

                // Detect opponent disconnect during active duel
                if (room.status === 'active') {
                  const isHost = room.host_peer_id === peerId;
                  const oppSeenIso = isHost ? room.guest_seen_at : room.host_seen_at;
                  if (oppSeenIso) {
                    const oppAgeMs = now - new Date(oppSeenIso).getTime();
                    if (oppAgeMs > 14000) {
                      send('event: opponent_left\ndata: {}\n\n');
                      break;
                    }
                  }
                }
              }
            }
            roomCheckTick += 1;

            // Stream new events strictly ordered by id > lastId
            const evRes = await sbFetch<PvpEventRow[]>(
              `pvp_events?room_code=eq.${encodeURIComponent(code)}&id=gt.${lastId}&order=id.asc&limit=40`
            );
            if (evRes.ok && evRes.data && evRes.data.length > 0) {
              for (const ev of evRes.data) {
                lastId = Math.max(lastId, Number(ev.id));
                send(`id: ${ev.id}\nevent: pvp_event\ndata: ${JSON.stringify(ev)}\n\n`);
              }
            }

            if (now - lastKeepaliveMs >= 10000) {
              lastKeepaliveMs = now;
              send(': keepalive\n\n');
            }

            await sleep(roomStatus === 'active' ? 220 : 450, request.signal);
          }

          if (!closed && !request.signal.aborted) {
            send(`event: reconnect\ndata: ${JSON.stringify({ lastId })}\n\n`);
          }
        } else {
          // mode === 'queue'
          let lastCount = -1;
          let lastKeepaliveMs = Date.now();

          while (!closed && !request.signal.aborted && Date.now() - startedAt < maxDurationMs) {
            const now = Date.now();
            const nowIso = new Date(now).toISOString();

            // Refresh heartbeat
            await sbFetch(`pvp_queue?peer_id=eq.${encodeURIComponent(peerId)}`, {
              method: 'PATCH',
              prefer: 'return=minimal',
              body: JSON.stringify({ heartbeat_at: nowIso }),
            });

            // Check if matched by a joining peer
            const selfRes = await sbFetch<PvpQueueRow[]>(
              `pvp_queue?peer_id=eq.${encodeURIComponent(peerId)}&select=*`
            );
            const selfRow = selfRes.data?.[0];
            if (selfRow?.matched_room_code) {
              const roomRes = await sbFetch<PvpRoomRow[]>(
                `pvp_rooms?code=eq.${encodeURIComponent(selfRow.matched_room_code)}&select=*`
              );
              const room = roomRes.data?.[0];
              const opponent = room
                ? selfRow.matched_role === 'host'
                  ? room.guest_fighter
                  : room.host_fighter
                : null;
              send(
                `event: match_found\ndata: ${JSON.stringify({
                  roomCode: selfRow.matched_room_code,
                  isHost: selfRow.matched_role === 'host',
                  biome: selfRow.matched_biome || room?.biome || 'citadel',
                  seed: selfRow.matched_seed || room?.seed || '',
                  opponent,
                })}\n\n`
              );
              await sbFetch(`pvp_queue?peer_id=eq.${encodeURIComponent(peerId)}`, {
                method: 'DELETE',
                prefer: 'return=minimal',
              });
              break;
            }

            // Broadcast waiting count when changed
            const cutoff = new Date(now - 22000).toISOString();
            const listRes = await sbFetch<{ peer_id: string }[]>(
              `pvp_queue?lang=eq.${lang}&matched_room_code=is.null&heartbeat_at=gte.${encodeURIComponent(
                cutoff
              )}&select=peer_id`
            );
            if (listRes.ok) {
              const count = Math.max(1, listRes.data?.length ?? 1);
              if (count !== lastCount) {
                lastCount = count;
                send(`event: queue_update\ndata: ${JSON.stringify({ count })}\n\n`);
              }
            }

            if (now - lastKeepaliveMs >= 10000) {
              lastKeepaliveMs = now;
              send(': keepalive\n\n');
            }

            await sleep(750, request.signal);
          }

          if (!closed && !request.signal.aborted) {
            send('event: reconnect\ndata: {}\n\n');
          }
        }
      } catch (err) {
        console.error('[pvp/stream]', err);
        send('event: reconnect\ndata: {}\n\n');
      } finally {
        finish();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
