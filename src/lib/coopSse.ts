import type { CoopEventRow, CoopRoomRow, Lang } from '../types/game';

export async function coopRoomApi<T = Record<string, unknown>>(
  body: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: T }> {
  try {
    const res = await fetch('/api/coop/room', {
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

export async function fetchOpenCoopRooms(lang?: Lang): Promise<CoopRoomRow[]> {
  try {
    const q = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    const res = await fetch(`/api/coop/room${q}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; rooms?: CoopRoomRow[] };
    return data.ok && Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}

export interface CoopSseHandlers {
  code: string;
  peerId: string;
  sinceId?: number;
  onStatus?: (connected: boolean) => void;
  onRoomState?: (room: CoopRoomRow) => void;
  onEvent?: (ev: CoopEventRow) => void;
  onRoomClosed?: () => void;
}

export function openCoopSse(opts: CoopSseHandlers): { close: () => void; getLastId: () => number } {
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
    const url = `/api/coop/stream?code=${encodeURIComponent(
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
        const room = JSON.parse((e as MessageEvent<string>).data) as CoopRoomRow;
        opts.onRoomState?.(room);
      } catch {
        // ignore malformed
      }
    });

    source.addEventListener('coop_event', (e) => {
      if (closed) return;
      try {
        const ev = JSON.parse((e as MessageEvent<string>).data) as CoopEventRow;
        const evId = Number(ev.id) || 0;
        if (evId > 0) {
          if (seenIds.has(evId)) return;
          seenIds.add(evId);
          if (evId > lastId) lastId = evId;
        }
        opts.onEvent?.(ev);
      } catch {
        // ignore malformed
      }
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
