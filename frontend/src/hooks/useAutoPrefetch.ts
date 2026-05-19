'use client';
import { useEffect, useRef } from 'react';
import { fetchMonthTimes } from '../services/prayerTimeService';
import { TTL } from '../lib/cache';

// Silently prefetches prev/current/next 2 months on mount and on zone change.
// fetchMonthTimes skips network if cache is still valid, so this is a no-op when fresh.
export function useAutoPrefetch(zone: string | null): void {
  const lastZone = useRef<string | null>(null);

  useEffect(() => {
    if (!zone || zone === lastZone.current) return;
    lastZone.current = zone;

    const now = new Date();
    const months = [
      new Date(now.getFullYear(), now.getMonth() - 1, 1),
      new Date(now.getFullYear(), now.getMonth(),     1),
      new Date(now.getFullYear(), now.getMonth() + 1, 1),
      new Date(now.getFullYear(), now.getMonth() + 2, 1),
    ];

    void (async () => {
      for (const d of months) {
        try {
          await fetchMonthTimes(zone, d.getFullYear(), d.getMonth() + 1, TTL.MONTH);
        } catch {
          break;
        }
      }
    })();
  }, [zone]);
}
