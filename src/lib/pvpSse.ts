import type { BiomeId, Lang, PvpFighterInfo } from '../types/game';

export interface PvpRoomRow {
  code: string;
  biome: BiomeId;
  lang: Lang;
  seed: string;
  status: 'waiting' | 'countdown' | 'active' | 'finished';
  host_peer_id: string;
  host_fighter: PvpFighterInfo;
  guest_peer_id: string | null;
  guest_fighter: PvpFighterInfo | null;
  host_seen_at: string;
  guest_seen_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PvpEventRow {
  id: number;
  room_code: string;
  sender_peer_id: string;
  event_type:
    | 'room_config'
    | 'duel_start'
    | 'duel_hit'
    | 'duel_curse'
    | 'duel_hp'
    | 'duel_ko'
    | 'duel_forfeit'
    | 'lobby_chat';
  payload: Record<string, unknown>;
  created_at?: string;
}

export async function pvpRoomApi<T = Record<string, unknown>>(
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch('/api/pvp/room', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({ ok: false, error: 'BAD_JSON' }))) as T & {
      ok?: boolean;
    };
    return { ok: res.ok && Boolean(data.ok), status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { ok: false, error: 'NETWORK_ERROR' } as unknown as T,
    };
  }
}

export async function pvpQueueApi<T = Record<string, unknown>>(
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch('/api/pvp/queue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({ ok: false, error: 'BAD_JSON' }))) as T & {
      ok?: boolean;
    };
    return { ok: res.ok && Boolean(data.ok), status: res.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { ok: false, error: 'NETWORK_ERROR' } as unknown as T,
    };
  }
}

export interface RoomSseHandlers {
  code: string;
  peerId: string;
  sinceId?: number;
  onStatus?: (connected: boolean) => void;
  onRoomState?: (room: PvpRoomRow) => void;
  onEvent?: (ev: PvpEventRow) => void;
  onOpponentLeft?: () => void;
  onRoomClosed?: () => void;
}

export function openRoomSse(opts: RoomSseHandlers): { close: () => void; getLastId: () => number } {
  let closed = false;
  let lastId = opts.sinceId ?? 0;
  let es: EventSource | null = null;
  let retryTimer: number | null = null;
  const seenIds = new Set<number>();

  const clearRetry = () => {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const connect = () => {
    if (closed) return;
    clearRetry();
    const url = `/api/pvp/stream?mode=room&code=${encodeURIComponent(
      opts.code
    )}&peerId=${encodeURIComponent(opts.peerId)}&sinceId=${lastId}`;
    const source = new EventSource(url);
    es = source;

    source.onopen = () => {
      if (!closed) opts.onStatus?.(true);
    };

    source.addEventListener('room_state', (e) => {
      if (closed) return;
      try {
        const room = JSON.parse((e as MessageEvent<string>).data) as PvpRoomRow;
        opts.onRoomState?.(room);
      } catch {
        // ignore malformed frame
      }
    });

    source.addEventListener('pvp_event', (e) => {
      if (closed) return;
      try {
        const ev = JSON.parse((e as MessageEvent<string>).data) as PvpEventRow;
        const evId = Number(ev.id) || 0;
        if (evId > 0) {
          if (seenIds.has(evId)) return;
          seenIds.add(evId);
          if (evId > lastId) lastId = evId;
        }
        opts.onEvent?.(ev);
      } catch {
        // ignore malformed frame
      }
    });

    source.addEventListener('opponent_left', () => {
      if (closed) return;
      opts.onOpponentLeft?.();
    });

    source.addEventListener('room_closed', () => {
      if (closed) return;
      closed = true;
      source.close();
      opts.onRoomClosed?.();
    });

    source.addEventListener('reconnect', (e) => {
      if (closed) return;
      try {
        const data = JSON.parse((e as MessageEvent<string>).data) as { lastId?: number };
        if (typeof data.lastId === 'number' && data.lastId > lastId) {
          lastId = data.lastId;
        }
      } catch {
        // ignore
      }
      source.close();
      if (es === source) es = null;
      connect();
    });

    source.onerror = () => {
      if (closed) return;
      opts.onStatus?.(false);
      source.close();
      if (es === source) es = null;
      clearRetry();
      retryTimer = window.setTimeout(connect, 1200);
    };
  };

  connect();

  return {
    close: () => {
      closed = true;
      clearRetry();
      if (es) {
        es.close();
        es = null;
      }
    },
    getLastId: () => lastId,
  };
}

export interface QueueSseHandlers {
  lang: Lang;
  peerId: string;
  onQueueUpdate?: (count: number) => void;
  onMatchFound?: (match: {
    roomCode: string;
    isHost: boolean;
    biome: BiomeId;
    seed: string;
    opponent: PvpFighterInfo;
  }) => void;
}

export function openQueueSse(opts: QueueSseHandlers): { close: () => void } {
  let closed = false;
  let es: EventSource | null = null;
  let retryTimer: number | null = null;

  const clearRetry = () => {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const connect = () => {
    if (closed) return;
    clearRetry();
    const url = `/api/pvp/stream?mode=queue&lang=${encodeURIComponent(
      opts.lang
    )}&peerId=${encodeURIComponent(opts.peerId)}`;
    const source = new EventSource(url);
    es = source;

    source.addEventListener('queue_update', (e) => {
      if (closed) return;
      try {
        const data = JSON.parse((e as MessageEvent<string>).data) as { count?: number };
        if (typeof data.count === 'number') opts.onQueueUpdate?.(data.count);
      } catch {
        // ignore
      }
    });

    source.addEventListener('match_found', (e) => {
      if (closed) return;
      closed = true;
      source.close();
      try {
        const match = JSON.parse((e as MessageEvent<string>).data) as {
          roomCode: string;
          isHost: boolean;
          biome: BiomeId;
          seed: string;
          opponent: PvpFighterInfo;
        };
        opts.onMatchFound?.(match);
      } catch {
        // ignore
      }
    });

    source.addEventListener('reconnect', () => {
      if (closed) return;
      source.close();
      if (es === source) es = null;
      connect();
    });

    source.onerror = () => {
      if (closed) return;
      source.close();
      if (es === source) es = null;
      clearRetry();
      retryTimer = window.setTimeout(connect, 1400);
    };
  };

  connect();

  return {
    close: () => {
      closed = true;
      clearRetry();
      if (es) {
        es.close();
        es = null;
      }
    },
  };
}
