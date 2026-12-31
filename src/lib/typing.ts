const WEAK_CHARS_KEY = 'tq3d_weak_chars_v1';

export function normalizeForMatch(text: string, forgiveAccents: boolean): string {
  const base = text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
  if (!forgiveAccents) return base;
  return base.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function matchesPrefix(word: string, typed: string, forgiveAccents: boolean): boolean {
  if (!typed) return true;
  return normalizeForMatch(word, forgiveAccents).startsWith(
    normalizeForMatch(typed, forgiveAccents)
  );
}

export function matchesExact(word: string, typed: string, forgiveAccents: boolean): boolean {
  return (
    normalizeForMatch(word, forgiveAccents) === normalizeForMatch(typed, forgiveAccents)
  );
}

export function getFirstLetterKey(word: string, forgiveAccents: boolean): string {
  const norm = normalizeForMatch(word.trim(), forgiveAccents);
  return norm.charAt(0);
}

export function pickNonCollidingWord(
  candidates: string[],
  activeWords: { text: string }[],
  forgiveAccents: boolean,
  cursor?: { current: number }
): string {
  if (candidates.length === 0) return 'rune';
  const usedFirst = new Set(
    activeWords
      .map((w) => getFirstLetterKey(w.text, forgiveAccents))
      .filter((ch) => ch.length > 0)
  );

  if (cursor) {
    const startIdx = cursor.current % candidates.length;
    for (let offset = 0; offset < Math.min(candidates.length, 32); offset++) {
      const idx = (startIdx + offset) % candidates.length;
      const w = candidates[idx];
      if (!usedFirst.has(getFirstLetterKey(w, forgiveAccents))) {
        cursor.current = idx + 1;
        return w;
      }
    }
    const fallback = candidates[startIdx];
    cursor.current += 1;
    return fallback;
  }

  for (let attempt = 0; attempt < 24; attempt++) {
    const w = candidates[Math.floor(Math.random() * candidates.length)];
    if (!usedFirst.has(getFirstLetterKey(w, forgiveAccents))) {
      return w;
    }
  }
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function readWeakCharMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(WEAK_CHARS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function recordMissedChar(expectedChar: string | undefined): void {
  if (!expectedChar) return;
  const ch = normalizeForMatch(expectedChar, true).charAt(0);
  if (!ch || /\s/.test(ch)) return;
  try {
    const map = readWeakCharMap();
    map[ch] = (map[ch] ?? 0) + 1;
    localStorage.setItem(WEAK_CHARS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getWeakChars(limit = 6): { char: string; count: number }[] {
  const map = readWeakCharMap();
  return Object.entries(map)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([char, count]) => ({ char, count }));
}

export function clearWeakChars(): void {
  try {
    localStorage.removeItem(WEAK_CHARS_KEY);
  } catch {
    // ignore storage errors
  }
}
