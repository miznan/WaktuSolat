'use client';
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { getCurrentLocation, resolveZone } from '../services/locationService';
import type { ZoneResolution } from '../types/index';

const ZONE_KEY = 'waktusolat_zone';
const AUTO_KEY = 'waktusolat_auto_location';

const DEFAULT_ZONE: ZoneResolution = {
  zone: 'WLY01',
  state: 'Wilayah Persekutuan',
  location: 'Kuala Lumpur & Putrajaya',
};

interface LocationCtx {
  zone: ZoneResolution;
  autoLocation: boolean;
  detecting: boolean;
  error: string | null;
  setZone: (z: ZoneResolution) => void;
  resetZone: () => void;
  detectLocation: () => Promise<void>;
  setAutoLocation: (v: boolean) => void;
}

const LocationContext = createContext<LocationCtx>({
  zone: DEFAULT_ZONE,
  autoLocation: false,
  detecting: false,
  error: null,
  setZone: () => {},
  resetZone: () => {},
  detectLocation: async () => {},
  setAutoLocation: () => {},
});

export function LocationProvider({ children }: { children: ReactNode }) {
  const [zone, setZoneState] = useState<ZoneResolution>(DEFAULT_ZONE);
  const [autoLocation, setAutoLocState] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ZONE_KEY);
      if (raw) setZoneState(JSON.parse(raw) as ZoneResolution);
    } catch {}
    setAutoLocState(localStorage.getItem(AUTO_KEY) === 'true');
    setHydrated(true);
  }, []);

  const detectLocation = useCallback(async () => {
    setDetecting(true);
    setError(null);
    try {
      const coords = await getCurrentLocation();
      const resolved = await resolveZone(coords);
      localStorage.setItem(ZONE_KEY, JSON.stringify(resolved));
      setZoneState(resolved);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Location detection failed');
    } finally {
      setDetecting(false);
    }
  }, []);

  // Auto-detect on first mount if the setting was saved
  useEffect(() => {
    if (hydrated && autoLocation) void detectLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const setZone = useCallback((z: ZoneResolution) => {
    localStorage.setItem(ZONE_KEY, JSON.stringify(z));
    setZoneState(z);
    setError(null);
  }, []);

  const resetZone = useCallback(() => {
    localStorage.removeItem(ZONE_KEY);
    setZoneState(DEFAULT_ZONE);
    setError(null);
  }, []);

  const setAutoLocation = useCallback((v: boolean) => {
    localStorage.setItem(AUTO_KEY, String(v));
    setAutoLocState(v);
    if (v) void detectLocation();
  }, [detectLocation]);

  return (
    <LocationContext.Provider value={{
      zone, autoLocation, detecting, error,
      setZone, resetZone, detectLocation, setAutoLocation,
    }}>
      {children}
    </LocationContext.Provider>
  );
}

export const useLocation = () => useContext(LocationContext);
