'use client';
import { useEffect, useState } from 'react';
import { fetchTodayTimes, fetchMonthTimes } from '../services/prayerTimeService';
import type { DayPrayerTimes } from '../types/index';

interface State {
  times: DayPrayerTimes | null;
  loading: boolean;
  error: string | null;
  isStale: boolean;
}

export function usePrayerTimes(zone: string | null, dayOffset: number = 0): State & { refresh: () => void } {
  const [state, setState] = useState<State>({ times: null, loading: false, error: null, isStale: false });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!zone) return;
    let cancelled = false;
    setState({ times: null, loading: true, error: null, isStale: false });

    (async () => {
      try {
        let times: DayPrayerTimes | null;
        let isStale = false;
        if (dayOffset === 0) {
          const today = new Date();
          const year = today.getFullYear();
          const month = today.getMonth() + 1;
          const todayStr = today.toISOString().split('T')[0];
          try {
            const result = await fetchTodayTimes(zone);
            times = result.data;
            isStale = result.isStale;
          } catch {
            // today endpoint failed — fall back to month cache (auto-prefetched)
            const result = await fetchMonthTimes(zone, year, month);
            times = result.data.days.find(d => d.date === todayStr) ?? null;
            isStale = result.isStale;
          }
        } else {
          const target = new Date();
          target.setDate(target.getDate() + dayOffset);
          const year = target.getFullYear();
          const month = target.getMonth() + 1;
          const day = target.getDate();
          const result = await fetchMonthTimes(zone, year, month);
          times = result.data.days.find(d => {
            const dd = parseInt(d.date.split('-')[2], 10);
            return dd === day;
          }) ?? null;
          isStale = result.isStale;
        }
        if (!cancelled) setState({ times, loading: false, error: null, isStale });
      } catch (e) {
        if (!cancelled) setState({ times: null, loading: false, error: (e as Error).message, isStale: false });
      }
    })();

    return () => { cancelled = true; };
  }, [zone, dayOffset, tick]);

  return { ...state, refresh: () => setTick(t => t + 1) };
}
