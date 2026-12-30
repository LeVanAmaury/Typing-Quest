import { cleanCode, cleanPeerId, sbFetch } from '../_pvpDb.js';

interface CoopPlayerJson {
  peerId: string;
  hp: number;
  shield: number;
  alive: boolean;
  damageDealt: number;
  wpm: number;
  seenAt?: string;
}

interface CoopRoomRow {
  code: string;
  boss_id: string;
  difficulty: string;
  lang: string;
  is_public: boolean;
  seed: string;
  status: string;
  host_peer_id: string;
  players: CoopPlayerJson[];
  boss_hp: number;
  boss_max_hp: number;
  updated_at: string;
}

interface CoopEventRow {
  id: number;
  room_code: string;
  sender_peer_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  created_at: string;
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
  const code = cleanCode(url.searchParams.get('code'));
  const peerId = cleanPeerId(url.searchParams.get('peerId'));
  const initialLastId = Math.max(0, Number(url.searchParams.get('sinceId') || 0) || 0);

  if (code.length !== 6 || peerId.length < 4) {
    return Response.json({ ok: false, error: 'INVALID_STREAM_PARAMS' }, { status: 400 });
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

      send(': connected\n\n');

      try {
        let lastId = initialLastId;
        let lastRoomSig = '';
        let lastKeepaliveMs = Date.now();
        let tick = 0;
        let roomStatus = 'waiting';

        while (!closed && !request.signal.aborted && Date.now() - startedAt < maxDurationMs) {
          const now = Date.now();

          if (tick % 2 === 0) {
            const roomRes = await sbFetch<CoopRoomRow[]>(
              `coop_rooms?code=eq.${encodeURIComponent(code)}&select=*`
            );
            if (roomRes.ok) {
              const room = roomRes.data?.[0];
              if (!room) {
                send('event: room_closed\ndata: {}\n\n');
                break;
              }
              roomStatus = room.status;
              const playersSig = (room.players || [])
                .map((p) => `${p.peerId}:${p.hp}:${p.shield}:${p.alive ? 1 : 0}:${p.damageDealt}`)
                .join(',');
              const sig = `${room.status}|${room.boss_id}|${room.difficulty}|${room.is_public}|${room.host_peer_id}|${room.boss_hp}|${playersSig}`;
              if (sig !== lastRoomSig) {
                lastRoomSig = sig;
                send(`event: room_state\ndata: ${JSON.stringify(room)}\n\n`);
              }
            }
          }
          tick += 1;

          const evRes = await sbFetch<CoopEventRow[]>(
            `coop_events?room_code=eq.${encodeURIComponent(code)}&id=gt.${lastId}&order=id.asc&limit=40`
          );
          if (evRes.ok && evRes.data && evRes.data.length > 0) {
            for (const ev of evRes.data) {
              lastId = Math.max(lastId, Number(ev.id));
              send(`id: ${ev.id}\nevent: coop_event\ndata: ${JSON.stringify(ev)}\n\n`);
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
      } catch (err) {
        console.error('[coop/stream]', err);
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
