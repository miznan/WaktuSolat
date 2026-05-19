const PREFIX = 'waktusolat_';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export function getCached<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry<T>;
    if (Date.now() > entry.expiresAt) {
      localStorage.removeItem(PREFIX + key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

// Returns cached data regardless of expiry — used as offline fallback.
export function getStale<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const { data } = JSON.parse(raw) as CacheEntry<T>;
    return data;
  } catch {
    return null;
  }
}

export function setCached<T>(key: string, data: T, ttlMs: number): void {
  if (typeof window === 'undefined') return;
  const entry: CacheEntry<T> = { data, expiresAt: Date.now() + ttlMs };
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(entry));
  } catch {
    // quota exceeded — silently skip
  }
}

export function clearCache(): void {
  if (typeof window === 'undefined') return;
  const keys = Object.keys(localStorage).filter(k => k.startsWith(PREFIX));
  keys.forEach(k => localStorage.removeItem(k));
}

export const TTL = {
  TODAY: 24 * 60 * 60 * 1000,       // 24 hours
  MONTH: 24 * 60 * 60 * 1000,       // 24 hours
  ZONE: 7 * 24 * 60 * 60 * 1000,    // 7 days
};

export const TTL_PREFETCH = 365 * 24 * 60 * 60 * 1000; // 12 months
