'use client';
import { useEffect, useState } from 'react';
import { fetchTodayTimes } from '../services/prayerTimeService';
import type { TodayResponse } from '../types/index';

interface State {
  times: TodayResponse | null;
  loading: boolean;
  error: string | null;
}

export function usePrayerTimes(zone: string | null): State & { refresh: () => void } {
  const [state, setState] = useState<State>({ times: null, loading: false, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!zone) return;
    let cancelled = false;
    setState({ times: null, loading: true, error: null });
    fetchTodayTimes(zone)
      .then(times => { if (!cancelled) setState({ times, loading: false, error: null }); })
      .catch(e => { if (!cancelled) setState({ times: null, loading: false, error: (e as Error).message }); });
    return () => { cancelled = true; };
  }, [zone, tick]);

  return { ...state, refresh: () => setTick(t => t + 1) };
}
