'use client';
import { useEffect, useState } from 'react';
import { fetchTodayTimes, fetchMonthTimes } from '../services/prayerTimeService';
import type { DayPrayerTimes } from '../types/index';

interface State {
  times: DayPrayerTimes | null;
  loading: boolean;
  error: string | null;
}

export function usePrayerTimes(zone: string | null, dayOffset: number = 0): State & { refresh: () => void } {
  const [state, setState] = useState<State>({ times: null, loading: false, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!zone) return;
    let cancelled = false;
    setState({ times: null, loading: true, error: null });

    (async () => {
      try {
        let times: DayPrayerTimes | null;
        if (dayOffset === 0) {
          times = await fetchTodayTimes(zone);
        } else {
          const target = new Date();
          target.setDate(target.getDate() + dayOffset);
          const year = target.getFullYear();
          const month = target.getMonth() + 1;
          const day = target.getDate();
          const monthData = await fetchMonthTimes(zone, year, month);
          times = monthData.days.find(d => {
            const dd = parseInt(d.date.split('-')[2], 10);
            return dd === day;
          }) ?? null;
        }
        if (!cancelled) setState({ times, loading: false, error: null });
      } catch (e) {
        if (!cancelled) setState({ times: null, loading: false, error: (e as Error).message });
      }
    })();

    return () => { cancelled = true; };
  }, [zone, dayOffset, tick]);

  return { ...state, refresh: () => setTick(t => t + 1) };
}
