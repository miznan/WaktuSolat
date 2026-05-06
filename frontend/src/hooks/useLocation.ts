'use client';
import { useEffect, useState } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService';
import type { ZoneResolution } from '../types/index';

interface State {
  zone: ZoneResolution | null;
  loading: boolean;
  error: string | null;
}

export function useLocation(): State & { reload: () => void } {
  const [state, setState] = useState<State>({ zone: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState(s => ({ ...s, loading: true, error: null }));
    (async () => {
      try {
        const coords = await getCurrentLocation();
        const zone = await resolveZone(coords);
        if (!cancelled) setState({ zone, loading: false, error: null });
      } catch (e) {
        if (!cancelled) setState({ zone: null, loading: false, error: (e as Error).message });
      }
    })();
    return () => { cancelled = true; };
  }, [tick]);

  return { ...state, reload: () => setTick(t => t + 1) };
}
