import { fetchMonthTimes } from '../services/prayerTimeService';
import { TTL_PREFETCH } from './cache';

const SYNC_KEY = 'waktusolat_last_sync';

export async function prefetchMonths(zone: string, count = 12): Promise<void> {
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    try {
      await fetchMonthTimes(zone, d.getFullYear(), d.getMonth() + 1, TTL_PREFETCH);
    } catch {
      break; // offline — stop trying
    }
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem(SYNC_KEY, new Date().toISOString());
  }
}

export function getLastSync(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(SYNC_KEY);
}
