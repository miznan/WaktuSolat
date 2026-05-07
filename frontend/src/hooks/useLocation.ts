'use client';
import { useState } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService.js';
import type { ZoneResolution } from '../types/index.js';

const DEFAULT_ZONE: ZoneResolution = {
  zone: 'WLY01',
  state: 'Wilayah Persekutuan',
  location: 'Kuala Lumpur (default)',
};

interface State {
  zone: ZoneResolution;
  loading: boolean;
  error: string | null;
  isDefault: boolean;
}

export function useLocation() {
  const [state, setState] = useState<State>({
    zone: DEFAULT_ZONE,
    loading: false,
    error: null,
    isDefault: true,
  });

  async function detectLocation(): Promise<void> {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const coords = await getCurrentLocation();
      const zone = await resolveZone(coords);
      setState({ zone, loading: false, error: null, isDefault: false });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Location detection failed';
      setState(s => ({ ...s, loading: false, error: msg }));
    }
  }

  function resetToDefault(): void {
    setState({ zone: DEFAULT_ZONE, loading: false, error: null, isDefault: true });
  }

  return { ...state, detectLocation, resetToDefault };
}
