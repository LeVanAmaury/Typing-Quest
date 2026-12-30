export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const BIOME_LIST = [
  'forest',
  'cavern',
  'volcano',
  'code_sanctuary',
  'glacier',
  'citadel',
] as const;

export interface SbResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error?: string;
}

export function getSupabaseCreds() {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
  return { url, key };
}

export async function sbFetch<T>(
  path: string,
  init: RequestInit & { prefer?: string } = {}
): Promise<SbResult<T>> {
  const { url, key } = getSupabaseCreds();
  if (!url || !key) {
    return { ok: false, status: 500, data: null, error: 'SUPABASE_NOT_CONFIGURED' };
  }
  const { prefer, headers, ...rest } = init;
  const reqHeaders = new Headers(headers);
  reqHeaders.set('apikey', key);
  reqHeaders.set('Authorization', `Bearer ${key}`);
  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (prefer) {
    reqHeaders.set('Prefer', prefer);
  }
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...rest,
      headers: reqHeaders,
    });
    const text = await res.text();
    let parsed: T | null = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as T;
      } catch {
        parsed = null;
      }
    }
    if (!res.ok) {
      return { ok: false, status: res.status, data: null, error: text || `HTTP_${res.status}` };
    }
    return { ok: true, status: res.status, data: parsed };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, status: 500, data: null, error: msg };
  }
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

export function generateSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function cleanCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toUpperCase().slice(0, 6) : '';
}

export function cleanPeerId(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().slice(0, 80) : '';
}

export function cleanBiome(raw: unknown): string {
  if (typeof raw === 'string' && (BIOME_LIST as readonly string[]).includes(raw)) {
    return raw;
  }
  return 'citadel';
}
