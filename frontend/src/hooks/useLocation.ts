'use client';
import { useState, useEffect, useCallback } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService';
import type { ZoneResolution } from '../types/index';

const STORAGE_KEY = 'waktusolat_zone';

const DEFAULT_ZONE: ZoneResolution = {
  zone: 'WLY01',
  state: 'Wilayah Persekutuan',
  location: 'Kuala Lumpur & Putrajaya',
};

function loadZone(): ZoneResolution {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as ZoneResolution;
  } catch {}
  return DEFAULT_ZONE;
}

function saveZone(z: ZoneResolution) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(z)); } catch {}
}

interface State {
  zone: ZoneResolution;
  detecting: boolean;
  error: string | null;
}

export function useLocation() {
  const [state, setState] = useState<State>({
    zone: DEFAULT_ZONE,
    detecting: false,
    error: null,
  });

  // Hydrate from localStorage on mount
  useEffect(() => {
    setState(s => ({ ...s, zone: loadZone() }));
  }, []);

  const setZone = useCallback((z: ZoneResolution) => {
    saveZone(z);
    setState(s => ({ ...s, zone: z, error: null }));
  }, []);

  const resetZone = useCallback(() => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    setState(s => ({ ...s, zone: DEFAULT_ZONE, error: null }));
  }, []);

  const detectLocation = useCallback(async () => {
    setState(s => ({ ...s, detecting: true, error: null }));
    try {
      const coords = await getCurrentLocation();
      const resolved = await resolveZone(coords);
      saveZone(resolved);
      setState({ zone: resolved, detecting: false, error: null });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Location detection failed';
      setState(s => ({ ...s, detecting: false, error: msg }));
    }
  }, []);

  return { ...state, setZone, resetZone, detectLocation };
}
